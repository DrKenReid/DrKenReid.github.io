#!/usr/bin/env python3
"""Bake each page's header, skip link and footer into its HTML.

Every page used to be an empty `<div id="header-section">` and
`<div id="footer-section">` that js/shared-components.js filled once it had
loaded (the last script in the page, 330 KB). The first paint had no
navigation, the header arrived late, and with scripts off there was no menu
at all. The static part of both is now in the HTML, written between marker
comments:

    <div id="header-section">
      <!-- BEGIN site-header -->
      <a class="skip-link" ...>, <header class="header-area">...</header>,
      and one line that sets the menu's layout for the viewport
      <!-- END site-header -->
    </div>
    <div id="footer-section">
      <!-- BEGIN site-footer -->
      <footer class="footer-area kr-footer">...</footer>
      <!-- END site-footer -->
    </div>

The markup is not written a second time here. This script loads
js/shared-components.js under Node (the same vm context tests/js/runtime.js
gives the script tests) and calls krHeaderHtml and krFooterHtml, the pure
builders renderHeader and renderFooter use themselves, so the baked markup
and the markup built in the browser cannot drift apart. At runtime
renderHeader and renderFooter bind what is in the slot (behaviour, the
theme toggle's label, the recent posts, the three latest posts) and build
the markup only when the slot is empty, as it is on an untracked draft.

What a page contributes: the options of its own renderHeader call (basePath,
active, child, blogChild), which this script reads from the page rather than
keeping a second list, and three facts the footer needs. The root prefix is
the page's data-kr-root where it declares one (404.html, which is served at
any depth), '../' for a post in blog/, and './' at the top level. A page
with a .blog-post or .story-post element has no "Share this page" button.
A post that has neither class is an error: siteRootPrefix() would read it
as a top-level page and its footer links would point at the wrong folder.

What stays at runtime, and is not baked: the Blog menu's recent posts and
series and the footer's three latest posts (they come from data/posts.json,
and baking them would rewrite every page at each publish), the theme
toggle's label for the theme showing, the Command key on a Mac, the search
button and the Search row (js/palette.js), read marks, the seasons.

The copyright year is written when this script runs; the page's script sets
it to the current year on load, and --check ignores it, so a new year does
not turn the build red. Run the script without a flag in January to refresh.

Pages covered: every tracked top-level page and every tracked blog/*.html
post whose body holds both slots and calls renderHeader. A new top-level
page or post needs its two empty slots (`<div id="header-section"></div>`
and `<div id="footer-section"></div>`) and its renderHeader call; the first
run writes the markers. Pages without slots (offline.html, slideshow.html,
the Search Console file) are left alone; a page with one slot and not the
other is an error.

    python .github/scripts/generate_site_chrome.py           # write every page
    python .github/scripts/generate_site_chrome.py --fix     # the same
    python .github/scripts/generate_site_chrome.py --check   # exit 1 and list stale pages

Needs Node, as the tests under tests/js do. Idempotent; each file keeps its
own line endings. run_checks.py --fix runs this after post-head and before
the stylesheet build, because the pruner reads the classes the markup uses.
"""
from __future__ import annotations

import datetime
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import sitelib  # noqa: E402

ROOT = sitelib.ROOT

HEADER_MARKER = "site-header"
FOOTER_MARKER = "site-footer"
HEADER_SLOT = "header-section"
FOOTER_SLOT = "footer-section"
NAV_KEYS = {"basePath", "active", "child", "blogChild", "hobbiesChild"}

# The menu's layout class is set from the width by js/site.js. A baked page
# paints before that script, so one line after the header sets it from the
# same width test. The breakpoint is read from site.js, not copied.
SITE_JS = ROOT / "js" / "site.js"
BREAKPOINT_RE = re.compile(r"var NAV_BREAKPOINT = (\d+);")

SCRIPT_RE = re.compile(r"<script\b([^>]*)>(.*?)</script>", re.S | re.I)
COMMENT_RE = re.compile(r"<!--.*?-->", re.S)
CALL_RE = re.compile(r"renderHeader\(\s*'" + HEADER_SLOT + r"'\s*(?:,\s*\{([^}]*)\})?\s*\)")
PAIR_RE = re.compile(r"(\w+)\s*:\s*'([^']*)'")
CLASS_RE = re.compile(r'\bclass\s*=\s*"([^"]*)"')
ROOT_RE = re.compile(r'<html\b[^>]*\bdata-kr-root="([^"]*)"', re.I)
YEAR_RE = re.compile(r"(Copyright &copy; )\d{4}")

NODE_DRIVER = """
const path = require('node:path');
const { loadRuntime } = require(path.join(process.argv[2], 'tests', 'js', 'runtime.js'));
const rt = loadRuntime('/index.html');
let input = '';
process.stdin.on('data', (c) => { input += c; });
process.stdin.on('end', () => {
    const wanted = JSON.parse(input);
    const out = {
        headers: wanted.headers.map((o) => rt.krHeaderHtml(o)),
        footers: wanted.footers.map((o) => rt.krFooterHtml(o)),
    };
    process.stdout.write(JSON.stringify(out));
});
"""


def read_preserving_newlines(path: Path) -> tuple[str, str]:
    raw = path.read_bytes().decode("utf-8")
    crlf = raw.count("\r\n")
    lf = raw.count("\n") - crlf
    return raw.replace("\r\n", "\n"), ("\r\n" if crlf and not lf else "\n")


def breakpoint() -> int:
    m = BREAKPOINT_RE.search(SITE_JS.read_text(encoding="utf-8"))
    if not m:
        raise SystemExit("js/site.js: no 'var NAV_BREAKPOINT = <number>;' to read the menu's breakpoint from")
    return int(m.group(1))


def layout_line(limit: int) -> str:
    """The one line after the header: the narrow viewport's menu layout, set
    before the first paint (krInitNav keeps it right from then on). A module
    script, which runs once the page is parsed: a classic inline script here
    would hold the parser until the stylesheet arrived, and everything below
    the header would wait for it (the largest paint came half a second later
    on a slow phone)."""
    return ("<script type=\"module\">if(window.innerWidth<=%d){var c=document.querySelector('.classy-nav-container');"
            "c.className='classy-nav-container breakpoint-on'}</script>" % limit)


# --- reading a page ------------------------------------------------------

class PageFacts:
    """What the builders need from one page, read from its HTML."""

    def __init__(self, rel: str, text: str):
        self.rel = rel
        self.text = text
        self.problems: list[str] = []
        self.has_header_slot = ('id="%s"' % HEADER_SLOT) in text
        self.has_footer_slot = ('id="%s"' % FOOTER_SLOT) in text
        scripts = [m.group(2) for m in SCRIPT_RE.finditer(text) if "src=" not in m.group(1)]
        self.calls = [m for body in scripts for m in CALL_RE.finditer(body)]
        self.nav: dict[str, str] = {}
        self.prefix = "./"
        self.share = True
        if not self.is_chrome_page():
            return
        self._read()

    def is_chrome_page(self) -> bool:
        return self.has_header_slot or self.has_footer_slot or bool(self.calls)

    def _read(self) -> None:
        if not (self.has_header_slot and self.has_footer_slot):
            self.problems.append("has only one of the two slots (#%s, #%s)" % (HEADER_SLOT, FOOTER_SLOT))
        if len(self.calls) != 1:
            self.problems.append("expected one renderHeader('%s', {...}) call in a script, found %d"
                                 % (HEADER_SLOT, len(self.calls)))
            return
        if 'class="skip-link"' in sitelib.block_re(HEADER_MARKER).sub("", self.text):
            self.problems.append("has a skip link of its own outside the header's markers, "
                                 "so the page would have two (the baked header carries one)")
        for key, value in PAIR_RE.findall(self.calls[0].group(1) or ""):
            if key not in NAV_KEYS:
                self.problems.append("renderHeader option %r is not one the header builder reads" % key)
            self.nav[key] = value
        markup = COMMENT_RE.sub("", SCRIPT_RE.sub("", self.text))
        tokens = {t for value in CLASS_RE.findall(markup) for t in value.split()}
        is_post = bool(tokens & {"blog-post", "story-post"})
        self.share = not is_post
        declared = ROOT_RE.search(self.text)
        in_blog = self.rel.startswith("blog/")
        if declared and declared.group(1):
            self.prefix = declared.group(1)
        elif in_blog:
            if not is_post:
                self.problems.append("is in blog/ but has no .blog-post or .story-post element, so its "
                                     "footer links cannot be written for the right folder")
            self.prefix = "../"
        if in_blog and self.nav.get("basePath") != "../" and not declared:
            self.problems.append("is in blog/ but renderHeader's basePath is %r, not '../'" % self.nav.get("basePath"))


def chrome_pages() -> list[Path]:
    out = [p for p in sitelib.tracked("*.html") if p.parent == ROOT]
    out += sitelib.tracked_posts()
    return sorted(set(out))


# --- the builders, under Node ------------------------------------------------

def run_builders(headers: list[dict], footers: list[dict]) -> tuple[list[str], list[str]]:
    node = shutil.which("node")
    if not node:
        raise SystemExit("generate_site_chrome.py needs Node (the same one tests/js runs under); none found on PATH")
    with tempfile.TemporaryDirectory() as tmp:
        driver = Path(tmp) / "driver.js"
        driver.write_text(NODE_DRIVER, encoding="utf-8")
        done = subprocess.run([node, str(driver), str(ROOT)], input=json.dumps({"headers": headers, "footers": footers}),
                              capture_output=True, text=True, encoding="utf-8", cwd=ROOT)
    if done.returncode != 0:
        raise SystemExit("the markup builders failed under Node:\n" + done.stderr.strip())
    got = json.loads(done.stdout)
    return got["headers"], got["footers"]


# --- writing a page ------------------------------------------------------------

def open_slot(text: str, slot: str, marker: str, where: str) -> str:
    """Give an empty slot its marker pair, once."""
    if sitelib.block_re(marker).search(text):
        return text
    empty = re.compile(r'^([ \t]*)<div id="%s"></div>[ \t]*$' % re.escape(slot), re.M)
    m = empty.search(text)
    if not m:
        raise SystemExit("%s: #%s is neither empty nor holding a BEGIN %s / END %s pair" % (where, slot, marker, marker))
    pad = m.group(1)
    return text[:m.start()] + (
        '%s<div id="%s">\n%s<!-- BEGIN %s -->\n%s<!-- END %s -->\n%s</div>' % (pad, slot, pad, marker, pad, marker, pad)
    ) + text[m.end():]


def render_page(text: str, rel: str, header: str, footer: str, limit: int) -> str:
    text = open_slot(text, HEADER_SLOT, HEADER_MARKER, rel)
    text = open_slot(text, FOOTER_SLOT, FOOTER_MARKER, rel)
    text = sitelib.fill_block(text, HEADER_MARKER, [header, layout_line(limit)], None, rel)
    return sitelib.fill_block(text, FOOTER_MARKER, [footer], None, rel)


def plan() -> tuple[list[tuple[Path, str, str, str]], list[str]]:
    """(path, rel, current text, newline) for each page that has slots, and
    the problems found while reading the pages."""
    pages, problems = [], []
    for path in chrome_pages():
        rel = path.relative_to(ROOT).as_posix()
        text, newline = read_preserving_newlines(path)
        facts = PageFacts(rel, text)
        if not facts.is_chrome_page():
            continue
        for problem in facts.problems:
            problems.append("%s: %s" % (rel, problem))
        pages.append((path, rel, text, newline, facts))
    return pages, problems


def build(year: int) -> tuple[list[tuple[Path, str, str, str, str]], list[str]]:
    """(path, rel, current, fresh, newline) for every covered page."""
    pages, problems = plan()
    ok = [p for p in pages if not p[4].problems]
    headers, footers, hkey, fkey = [], [], {}, {}
    for _path, _rel, _text, _nl, facts in ok:
        h = {k: v for k, v in facts.nav.items()}
        f = {"prefix": facts.prefix, "share": facts.share, "year": year}
        hkey.setdefault(json.dumps(h, sort_keys=True), h)
        fkey.setdefault(json.dumps(f, sort_keys=True), f)
    header_keys, footer_keys = list(hkey), list(fkey)
    built_h, built_f = run_builders([hkey[k] for k in header_keys], [fkey[k] for k in footer_keys]) if ok else ([], [])
    header_html = dict(zip(header_keys, built_h))
    footer_html = dict(zip(footer_keys, built_f))
    limit = breakpoint()
    out = []
    for path, rel, text, newline, facts in ok:
        h = json.dumps({k: v for k, v in facts.nav.items()}, sort_keys=True)
        f = json.dumps({"prefix": facts.prefix, "share": facts.share, "year": year}, sort_keys=True)
        out.append((path, rel, text, render_page(text, rel, header_html[h], footer_html[f], limit), newline))
    return out, problems


def same_but_year(a: str, b: str) -> bool:
    return YEAR_RE.sub(r"\1YEAR", a) == YEAR_RE.sub(r"\1YEAR", b)


def main(argv=None) -> int:
    parser = sitelib.arg_parser(__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--check", action="store_true",
                      help="exit 1 and list the pages whose baked header or footer is stale; write nothing")
    mode.add_argument("--fix", action="store_true", help="write every page (the default)")
    args = parser.parse_args(argv)

    built, problems = build(datetime.date.today().year)
    if problems:
        print("site chrome: pages the builders cannot be run for:")
        for line in problems:
            print("  " + line)

    if args.check:
        stale = [rel for _p, rel, text, fresh, _nl in built if not same_but_year(text, fresh)]
        if stale:
            print("the baked header or footer is stale in %d page(s):" % len(stale))
            for rel in stale:
                print("  " + rel)
            print("run: python .github/scripts/generate_site_chrome.py")
        if stale or problems:
            return 1
        print("site header, skip link and footer are baked and current in all %d pages." % len(built))
        return 0

    written = 0
    for path, rel, text, fresh, newline in built:
        if fresh == text:
            continue
        path.write_bytes(fresh.replace("\n", newline).encode("utf-8"))
        written += 1
        print("%s: header and footer written" % rel)
    print("Updated %d file(s)." % written if written else "Nothing to update.")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
