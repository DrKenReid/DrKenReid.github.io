#!/usr/bin/env python3
"""The post listings as plain HTML, for readers without JavaScript.

blog.html, series.html, lab.html and the series landing pages
(series-*.html) build their listings in the browser from data/posts.json:
js/blog.js, js/series-index.js, js/lab.js and renderSeriesPage() in
js/shared-components.js.
With scripting off, or when a script fails to load, those pages showed a
search box over an empty grid. This script writes the same posts into
each page as a <noscript> list, between two marker comments:

    <!-- BEGIN listing-fallback ... -->
    <!-- END listing-fallback -->

  blog.html           every post but the first BAKED_COUNT, newest first:
                      title (linked) and date; those first posts are
                      cards in the page itself (see "The baked cards")
  series.html         every series, most recently updated first (the
                      index's own default sort), each with its parts in
                      part order; the series name links to its page when
                      that page is tracked
  series-<slug>.html  that page's series (its data-series attribute), in
                      part order
  lab.html            the interactive posts in the page's own groups
                      (lab_groups, the rule labGroups in js/lab.js draws
                      by): each series of demos in part order, then the
                      rest, newest first

Why <noscript>. A browser with scripting on does not render its content
(the parser keeps it as text), so the lists cost a script reader
nothing: no layout shift under the grid, no second copy of every title
for a screen reader, no extra DOM. The markers sit after each grid, never
inside it: an element inside #blog-grid, #series-index-grid, #series-grid
or #lab-grid would defeat the :empty rule that holds the grid's height
open while posts.json loads (style.css §09, "Listing body").

The baked cards. blog.html also carries the first BAKED_COUNT posts of
its default view (first page, Cards, no filter, newest first) as real
markup inside #blog-grid, between <!-- BEGIN listing-cards --> and
<!-- END listing-cards -->, so the largest paint of the page, the first
card's photograph, no longer waits for the shared script and posts.json
(on a slow phone that wait was most of it). Each is the card the browser
builds for that post: createBlogCardElement with cardStyle 'overlay',
columnClassFor's column and heading level 2, then addExcerpt and
addSeriesChip in js/blog.js, written in the same order, with the same
escaping and no whitespace between the elements, so a card here and a
built one are the same DOM. What depends on the day or the reader is not
baked: the "New" badge (krMarkNewPost) and the "Read" mark
(krMarkReadCards) are added by blog.js when it adopts the cards, and so
is --kr-cover in its absolute form (krGlowHost). Differences from a built
card, on purpose: width and height on every photograph so nothing moves;
no loading="lazy" and fetchpriority="high" on the first (it is the
page's largest paint); decoding="async" on the others. Change one of the
two builders and change the other: tests/test_generate_listing_fallback.py
pins the hooks. The no-script list under the grid starts after the baked
posts, so a reader without script sees the cards, then the rest.
A script right after the grid empties it when the address asks for
anything but the default view (a key js/blog.js reads from the URL), so
the baked cards are never seen by a reader who asked for another list;
blog.js then builds the list that was asked for.

The markers are placed by hand, once, where a list belongs, and this
script never guesses a place for them: a target page without exactly one
pair is an error. A new series page copied from an existing one carries
its markers along; a page made from scratch has to add them, and
--check says so.

    python .github/scripts/generate_listing_fallback.py          # rewrite the pages
    python .github/scripts/generate_listing_fallback.py --check  # CI: exit 1 if stale

Idempotent: a page that already lists what posts.json holds is not
touched. Each page keeps its own newline style (CRLF in a Windows working
copy, LF in the repository), and --check compares with newlines
normalised, so it gives the same answer on both. Rerun it whenever
posts.json changes (a new post, a new title or date, a post joining a
series): publishing a post makes these lists stale with no page edited,
the same way it can make style.min.css stale, and --check (in
run_checks.py and CI) is what catches it.
"""
from __future__ import annotations

import html
import re
import struct
import sys
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import generate_photo_dims  # noqa: E402
import generate_related_posts  # noqa: E402
import sitelib  # noqa: E402

ROOT = sitelib.ROOT

# How many posts blog.html carries as cards, and the column each takes:
# the first six places of MASONRY_COLUMNS in js/blog.js. At 1440 wide the
# first two rows of the mosaic (6, 3, 3 twelfths, then 3, 3, 6) are on the
# first screen; on a phone two cards are, and a third starts just below.
BAKED_COUNT = 6
BAKED_COLUMNS = (
    "col-12 col-lg-6",
    "col-12 col-sm-6 col-lg-3",
    "col-12 col-sm-6 col-lg-3",
    "col-12 col-sm-6 col-lg-3",
    "col-12 col-sm-6 col-lg-3",
    "col-12 col-lg-6",
)

MARKER = "listing-fallback"
CARDS_MARKER = "listing-cards"
MARKER_NOTE = ("written by .github/scripts/generate_listing_fallback.py from "
               "data/posts.json; edits made here are overwritten.")

SERIES_ATTR_RE = re.compile(r'\bdata-series="([^"]+)"')


# --- the data -----------------------------------------------------------

def series_names(posts: list[dict]) -> list[str]:
    """Every series, most recently updated first: the newest part's date
    decides, as the series index's default "Updated" sort does; ties go
    by name so the output never depends on file order."""
    latest: dict[str, str] = {}
    for post in posts:
        for entry in sitelib.series_list(post):
            name = entry.get("name")
            if name and post["date"] > latest.get(name, ""):
                latest[name] = post["date"]
    return sorted(latest, key=lambda n: (-_ordinal(latest[n]), n))


def _ordinal(iso: str) -> int:
    return date.fromisoformat(iso).toordinal()


# --- the markup ---------------------------------------------------------

def text(value: str) -> str:
    return html.escape(value, quote=False)


def attr(value: str) -> str:
    return html.escape(value, quote=True)


def post_item(post: dict) -> str:
    """One post as a list item. The list elements carry no class on
    purpose: the prose link rule in style.css ("Links in running text")
    styles links in an unclassed <ul>/<ol> in <main>, so the titles read
    as the site's links with nothing added to the stylesheet."""
    return ('<li><a href="/%s">%s</a>, <time class="kr-muted" datetime="%s">%s</time></li>'
            % (attr(post["url"]), text(post["title"]), attr(post["date"]),
               sitelib.long_date(post["date"])))


def newest_first(posts: list[dict]) -> list[dict]:
    """The listing's default order: newest first, ties in posts.json order
    (a stable sort, as the browser's is)."""
    return sorted(posts, key=lambda p: p["date"], reverse=True)


def blog_lines(posts: list[dict]) -> list[str]:
    """The no-script list: every post but the ones baked as cards above."""
    rest = newest_first(posts)[BAKED_COUNT:]
    return ["<ul>", *("  " + post_item(p) for p in rest), "</ul>"] if rest else []


# --- the baked cards ----------------------------------------------------

def kr_escape(value) -> str:
    """krEscapeHtml in js/shared-components.js: the same five characters
    in the same entities, so a baked card reads as the builder's string."""
    return (str("" if value is None else value)
            .replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
            .replace('"', "&quot;").replace("'", "&#39;"))


def cover_size(src: str) -> tuple[int, int] | None:
    """(width, height) of a cover that is a file in this repository, or
    None for an address elsewhere or a file that is not there."""
    if src.startswith(("http://", "https://", "//")):
        return None
    try:
        return generate_photo_dims.image_size(ROOT / src.lstrip("/"))
    except (OSError, ValueError, struct.error):
        return None


def card_html(post: dict, index: int) -> str:
    """The listing's card for `post` in tile `index`, on one line: what
    createBlogCardElement (overlay) and js/blog.js's addExcerpt and
    addSeriesChip leave in the grid, in that order. Paths are the ones the
    builder makes at the site root (no prefix)."""
    src = post.get("image") or sitelib.DEFAULT_POST_IMAGE
    href = post.get("url", "")
    # Site-absolute: a relative url() in a custom property resolves against
    # the stylesheet, not the page. Adoption rewrites it (krGlowHost).
    cover = src if src.startswith(("http://", "https://", "//", "/")) else "/" + src

    img = '<img src="%s"' % kr_escape(src)
    srcset = sitelib.thumb_srcset(src)
    if srcset:
        img += ' srcset="%s"' % kr_escape(srcset)
    img += ' alt=""'
    size = cover_size(src)
    if size:
        img += ' width="%d" height="%d"' % size
    img += ' fetchpriority="high">' if index == 0 else ' loading="lazy" decoding="async">'

    minutes = generate_related_posts.display_minutes(post)
    meta = "<span>%s</span>" % kr_escape(sitelib.long_date(post.get("date", "1970-01-01")))
    if minutes:
        meta += "<span>%d min read</span>" % minutes
    tags = post.get("tags") or []
    chip = '<span class="btn post-catagory">%s</span>' % kr_escape(tags[0]) if tags else ""

    series = ""
    entries = sitelib.series_list(post)
    if entries and entries[0].get("name"):
        label = "Part %s · %s" % (entries[0].get("part"), entries[0]["name"])
        series = ('<a class="kr-series-chip kr-series-chip--kicker" href="%s" aria-label="%s">%s</a>'
                  % (kr_escape("/" + sitelib.series_page(entries[0]["name"])),
                     kr_escape(label + ": the whole series, in order"), kr_escape(label)))

    excerpt = ('<p class="kr-card-excerpt">%s</p>' % kr_escape(post["excerpt"])
               if post.get("excerpt") else "")
    return (
        '<div class="%s kr-glow-host" style="--kr-cover: url(\'%s\')">'
        '<div class="single-post-area kr-lit" data-href="%s">'
        '<div class="post-thumbnail">%s</div>'
        '<span class="kr-lit__ring" aria-hidden="true"></span>'
        '<div class="post-content">'
        '<h2 class="post-title"><a href="%s">%s</a></h2>'
        '%s<div class="post-meta">%s</div>%s%s'
        '</div></div></div>'
    ) % (BAKED_COLUMNS[index], kr_escape(cover), kr_escape(href), img, kr_escape(href),
         kr_escape(post.get("title", "")), excerpt, meta, chip, series)


def card_lines(posts: list[dict]) -> list[str]:
    return [card_html(p, i) for i, p in enumerate(newest_first(posts)[:BAKED_COUNT])]


def series_index_lines(posts: list[dict], linkable: set[str]) -> list[str]:
    lines: list[str] = []
    for name in series_names(posts):
        href = "/" + sitelib.series_page(name)
        # .h5 (Bootstrap) keeps a series name at list scale: the site's
        # bare h2 is a display size meant for section headings. A link in
        # a heading takes the heading's ink, so .kr-accent-link marks it
        # as one in the action red.
        label = ('<a class="kr-accent-link" href="%s">%s</a>' % (attr(href), text(name))
                 if href.lstrip("/") in linkable else text(name))
        lines.append('<h2 class="h5">%s</h2>' % label)
        lines.append("<ol>")
        lines.extend("  " + post_item(p) for p in sitelib.series_parts(posts, name))
        lines.append("</ol>")
    return lines


def series_page_lines(posts: list[dict], name: str) -> list[str]:
    parts = sitelib.series_parts(posts, name)
    if not parts:
        raise SystemExit(f"no post in data/posts.json is in the series {name!r}")
    return ["<ol>", *("  " + post_item(p) for p in parts), "</ol>"]


def lab_groups(posts: list[dict]) -> list[tuple[str | None, list[dict]]]:
    """lab.html's groups, in page order, as (series name, posts): labGroups
    in js/lab.js is the same rule, so change both. A series is a group
    when at least half its parts are interactive (most demos first, then
    by name; its interactive parts in part order). The interactive posts
    left over, in no such series, close the list under None, newest
    first."""
    demos = [p for p in posts if p.get("interactive")]
    names = {e["name"] for p in demos for e in sitelib.series_list(p) if e.get("name")}
    groups = []
    for name in names:
        parts = sitelib.series_parts(posts, name)
        live = [p for p in parts if p.get("interactive")]
        if len(live) * 2 >= len(parts):
            groups.append((name, live))
    groups.sort(key=lambda g: (-len(g[1]), g[0]))
    placed = {p["url"] for _, live in groups for p in live}
    rest = sorted((p for p in demos if p["url"] not in placed),
                  key=lambda p: p["date"], reverse=True)
    return groups + ([(None, rest)] if rest else [])


def lab_lines(posts: list[dict], linkable: set[str]) -> list[str]:
    lines: list[str] = []
    for name, group in lab_groups(posts):
        if name is None:
            label = "One-offs"
        else:
            page = sitelib.series_page(name)
            label = ('<a class="kr-accent-link" href="/%s">%s</a>' % (attr(page), text(name))
                     if page in linkable else text(name))
        # The same heading the series index's list uses, for the same reasons.
        lines.append('<h2 class="h5">%s</h2>' % label)
        lines.append("<ol>" if name else "<ul>")
        lines.extend("  " + post_item(p) for p in group)
        lines.append("</ol>" if name else "</ul>")
    return lines


def wrap(lines: list[str]) -> list[str]:
    return ["<noscript>", *("  " + ln for ln in lines), "</noscript>"]


# --- the pages ----------------------------------------------------------

def targets(posts: list[dict]) -> dict[Path, list[str]]:
    """Every page this script writes, with the lines it should hold."""
    series_pages = sitelib.tracked("series-*.html")
    linkable = {p.name for p in series_pages}
    wanted = {
        ROOT / "blog.html": blog_lines(posts),
        ROOT / "series.html": series_index_lines(posts, linkable),
        ROOT / "lab.html": lab_lines(posts, linkable),
    }
    for page in series_pages:
        if page.parent != ROOT:
            continue
        found = SERIES_ATTR_RE.search(page.read_text(encoding="utf-8"))
        if not found:
            raise SystemExit(f"{page.name}: no data-series attribute names its series")
        wanted[page] = series_page_lines(posts, html.unescape(found.group(1)))
    return wanted


def render(page: Path, text_: str, lines: list[str], posts: list[dict] | None = None) -> str:
    """`text_` with its listing-fallback block rewritten to `lines`, and,
    for blog.html (given `posts`), its baked cards."""
    out = sitelib.fill_block(text_, MARKER, wrap(lines), MARKER_NOTE, page.name)
    if posts is not None and page.name == "blog.html":
        out = sitelib.fill_block(out, CARDS_MARKER, card_lines(posts), MARKER_NOTE, page.name)
    return out


def main(argv=None) -> int:
    parser = sitelib.arg_parser(__doc__)
    parser.add_argument("--check", action="store_true",
                        help="exit 1 when a page's list differs from data/posts.json; write nothing")
    args = parser.parse_args(argv)

    posts = sitelib.load_posts()
    stale = []
    for page, lines in targets(posts).items():
        raw = page.read_bytes().decode("utf-8")
        newline = "\r\n" if "\r\n" in raw else "\n"
        current = raw.replace("\r\n", "\n")
        fresh = render(page, current, lines, posts)
        if fresh == current:
            continue
        stale.append(page.name)
        if not args.check:
            page.write_bytes(fresh.replace("\n", newline).encode("utf-8"))
            print(f"{page.name}: no-script listing rewritten")

    if args.check:
        if stale:
            print("the listings no longer match data/posts.json: " + ", ".join(stale))
            print("run: python .github/scripts/generate_listing_fallback.py")
            return 1
        print(f"no-script listings agree with data/posts.json ({len(posts)} posts).")
        return 0
    if not stale:
        print("no-script listings already current.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
