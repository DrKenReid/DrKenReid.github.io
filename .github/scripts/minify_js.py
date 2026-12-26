#!/usr/bin/env python3
"""Build min/, the scripts the pages load, from js/.

Every script in js/ opens with a page or more on what it does and why, and
is commented all the way down: about half of what a visitor used to
download was comments. This writes a copy of each without them:

    js/site.js             ->  min/site.js
    js/seasons/winter.js   ->  min/seasons/winter.js

js/ stays the source, the only place a script is edited, and the pages
name min/. js/vendor/ is served as it came.

What is removed: comments, indentation, blank lines and the space at the
end of a line. Nothing else: every name, line break and string is as
written, so a stack trace still reads, and a copy means what its source
means. tests/js/minify.test.js holds each pair to that by parsing both.

    python .github/scripts/minify_js.py            # rebuild what is stale
    python .github/scripts/minify_js.py --check    # CI: exit 1 if stale

The sources are the tracked files (git add -N a new script first, as for
the stylesheet). A copy whose source is gone is deleted.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import sitelib  # noqa: E402

ROOT = sitelib.ROOT
OUT = ROOT / "min"
BANNER = "/* js/%s without its comments (.github/scripts/minify_js.py). Read that one. */\n"

# Where a slash can open a regular expression: after an operator or an
# opening bracket (or nothing), or after one of these words. After a name,
# a number, a string or a closing bracket it divides.
REGEX_AFTER_WORD = {"return", "typeof", "case", "in", "of", "delete", "void", "throw", "new",
                    "do", "else", "instanceof", "yield", "await"}
WORD = re.compile(r"[\w$\u0080-\uffff]+")
STRING = re.compile(r'"(?:[^"\\\n]|\\[\s\S])*"|\'(?:[^\'\\\n]|\\[\s\S])*\'')
REGEX = re.compile(r"/(?:[^/\\\[\n]|\\.|\[(?:[^\]\\\n]|\\.)*\])+/[a-z]*")
LINE_BREAK = re.compile(r"[ \t]*\n\s*")


class Unreadable(ValueError):
    """The scanner met something it cannot place: better no copy than a wrong one."""


def template_end(src: str, i: int) -> int:
    """Index just past the template literal opening at src[i]. Its ${...}
    parts are code, scanned as such, so a backtick inside one is seen."""
    i += 1
    while i < len(src):
        c = src[i]
        if c == "\\":
            i += 2
        elif c == "`":
            return i + 1
        elif src.startswith("${", i):
            i = scan(src, i + 2, None)
        else:
            i += 1
    raise Unreadable("a template literal never closes")


def scan(src: str, i: int, out: list | None) -> int:
    """Read code from src[i]. With `out`, append (text, is code) pieces to
    the end of the file; without, stop just past the } that closes an
    expression in a template literal."""
    depth, before, n = 0, "", len(src)  # before: the last token, "" at the start
    start = i

    def flush(upto):
        if out is not None and upto > start:
            out.append((src[start:upto], True))

    while i < n:
        c = src[i]
        if c.isspace():
            i += 1
            continue
        if src.startswith("//", i) or src.startswith("/*", i):
            flush(i)
            if src[i + 1] == "/":
                end = src.find("\n", i)
                end = n if end < 0 else end
                gap = ""
            else:
                end = src.find("*/", i + 2) + 2
                if end < 2:
                    raise Unreadable("a comment never closes")
                # A comment stands for a space, or for the line break in it.
                gap = "\n" if "\n" in src[i:end] else " "
            if out is not None:
                out.append((gap, True))
            i = start = end
            continue
        literal = None
        if c in "\"'":
            literal = STRING.match(src, i)
            if not literal:
                raise Unreadable("a string never closes: " + src[i:i + 40])
            end = literal.end()
        elif c == "`":
            end = template_end(src, i)
        elif c == "/" and (before == "" or before in REGEX_AFTER_WORD
                           or not (WORD.fullmatch(before) or before in (")", "]", "}", "str"))):
            literal = REGEX.match(src, i)
            if not literal:
                raise Unreadable("a regular expression never closes: " + src[i:i + 40])
            end = literal.end()
        else:
            word = WORD.match(src, i)
            if word:
                # x.return is a property: a slash after it divides.
                before = "str" if before == "." else word.group()
                i = word.end()
                continue
            if c == "{":
                depth += 1
            elif c == "}":
                if depth == 0 and out is None:
                    return i + 1
                depth -= 1
            before = c
            i += 1
            continue
        flush(i)
        if out is not None:
            out.append((src[i:end], False))
        i = start = end
        before = "str"
    if out is None:
        raise Unreadable("a ${ in a template literal never closes")
    flush(n)
    return n


def strip(src: str) -> str:
    """`src` without its comments, indentation and blank lines."""
    pieces: list = []
    scan(src.replace("\r\n", "\n"), 0, pieces)
    # Join neighbouring code before the line breaks are tidied, so a
    # comment on a line of its own leaves no line behind it.
    text, code = [], ""
    for piece, is_code in pieces:
        if is_code:
            code += piece
            continue
        text += [LINE_BREAK.sub("\n", code), piece]
        code = ""
    text.append(LINE_BREAK.sub("\n", code))
    return "".join(text).strip() + "\n"


def sources() -> dict[str, Path]:
    """The site's own scripts, by their path under js/."""
    found = {}
    for path in sitelib.tracked("js/*.js"):
        name = path.relative_to(ROOT / "js").as_posix()
        if not name.startswith("vendor/"):
            found[name] = path
    return found


def build(name: str, path: Path) -> str:
    try:
        return BANNER % name + strip(path.read_text(encoding="utf-8"))
    except Unreadable as e:
        raise SystemExit(f"js/{name}: {e}")


def main(argv=None) -> int:
    parser = sitelib.arg_parser(__doc__)
    parser.add_argument("--check", action="store_true",
                        help="exit 1 when a file in min/ is not a fresh copy of its source; write nothing")
    args = parser.parse_args(argv)

    files = sources()
    stale, before, after = [], 0, 0
    for name, path in files.items():
        want, copy = build(name, path), OUT / name
        before, after = before + path.stat().st_size, after + len(want.encode("utf-8"))
        have = copy.read_text(encoding="utf-8") if copy.is_file() else None
        if have != want:
            stale.append(name)
            if not args.check:
                copy.parent.mkdir(parents=True, exist_ok=True)
                copy.write_text(want, encoding="utf-8", newline="\n")
    gone = [p for p in OUT.rglob("*.js") if p.relative_to(OUT).as_posix() not in files] if OUT.is_dir() else []
    if args.check and (stale or gone):
        for name in stale:
            print(f"min/{name} is not a fresh copy of js/{name}")
        for path in gone:
            print(f"{path.relative_to(ROOT).as_posix()} has no source in js/")
        print("run: python .github/scripts/minify_js.py")
        return 1
    for path in gone:
        path.unlink()
    print(f"min/: {len(files)} scripts, {after:,} bytes from {before:,}"
          + ("" if args.check else f" ({len(stale)} written, {len(gone)} deleted)") + ".")
    return 0


if __name__ == "__main__":
    sys.exit(main())
