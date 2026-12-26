#!/usr/bin/env python3
"""The site's running totals, written into the pages that show them.

The homepage, the About page and the reading pages print a few counts:
posts, words, photographs, books, reviews, quotations, scrobbles,
citations. A script on each page writes the current figure from data/*.json
over the one in the markup, and until this script existed the markup's
figures were typed by hand. They are what a reader without JavaScript
keeps, what a search engine reads and what everybody sees first, and they
had fallen up to eighteen posts behind.

This writes each figure into the markup as the page's own script would
show it, so the two never differ and nothing changes width on load.
FIGURES below is the list; each row names the page, how its element is
found, and the function giving the text. Change how a page's script
rounds or words a figure and change it here too: the smoke check
check_baked_figures loads each page and compares the two.

    python .github/scripts/generate_page_figures.py          # rewrite the pages
    python .github/scripts/generate_page_figures.py --check  # CI: exit 1 if stale

Counts come from the lists themselves (posts.json, books.json and so on)
and not from colophon.json, which is measured after every page is built.

The scrobble count is the one figure a scheduled job moves with nobody
there to rerun this, so --check lets it lag by SCROBBLE_LAG; anything
else behind by one is stale. Idempotent, and each page keeps its own
newline style.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import generate_colophon  # noqa: E402  (photograph_count: the gallery's rule)
import sitelib  # noqa: E402

ROOT = sitelib.ROOT
SCROBBLE_LAG = 2500


def data(name: str):
    return json.loads((ROOT / "data" / name).read_text(encoding="utf-8"))


def totals() -> dict[str, int]:
    posts, books = sitelib.load_posts(), data("books.json")
    return {
        "posts": len(posts),
        "words": sum(p.get("words") or 0 for p in posts),
        "photos": generate_colophon.photograph_count(),
        "books": len(books),
        "rated": sum(1 for b in books if (b.get("r") or 0) > 0),
        "reviews": sum(1 for b in books if b.get("v")),
        "quotes": len(data("quotes-all.json")),
        "scrobbles": data("lastfm.json")["scrobbles"],
        "citations": data("publications.json")["scholar"]["citations"],
    }


# --- how each page's script writes a number -------------------------------

def exact(n: int) -> str:
    return str(n)


def thousands(n: int) -> str:
    """js/about.js thousands()."""
    return f"{n // 1000}K" if n >= 1000 else str(n)


def thousands_plus(n: int) -> str:
    """index.html's word count."""
    return thousands(n) + "+"


def tenths_plus(n: int) -> str:
    """updateLastfmStats() in shared-components.js: 50,305 is "50.3K+"."""
    if n < 1000:
        return str(n)
    whole, tenth = divmod(n // 100, 10)
    return f"{whole}.{tenth}K+" if tenth else f"{whole}K+"


def rated_books(n: int) -> str:
    """js/bookwall.js: the wall holds the rated ones."""
    return f"{n} rated books"


# page, the attribute that finds the element (every element carrying it is
# filled), the total it shows, how it is written
FIGURES = [
    ("index.html", 'id="blog-post-count"', "posts", exact),
    ("index.html", 'id="word-count"', "words", thousands_plus),
    ("index.html", 'id="photo-count"', "photos", exact),
    ("index.html", 'id="books-read-count"', "books", exact),
    ("index.html", 'data-lastfm="scrobbles"', "scrobbles", tenths_plus),
    ("index.html", 'id="quote-count"', "quotes", exact),
    ("index.html", 'id="book-review-count"', "reviews", exact),
    ("about.html", 'data-about-stat="books"', "books", exact),
    ("about.html", 'data-about-stat="photos"', "photos", exact),
    ("about.html", 'data-about-stat="posts"', "posts", exact),
    ("about.html", 'data-about-stat="words"', "words", thousands),
    ("about.html", 'data-about-stat="scrobbles"', "scrobbles", thousands),
    ("about.html", 'data-about-stat="citations"', "citations", exact),
    ("literature.html", 'data-lit="books"', "books", exact),
    ("literature.html", 'data-lit="reviews"', "reviews", exact),
    ("literature.html", 'data-lit="quotes"', "quotes", exact),
    ("books.html", 'id="book-wall-total"', "rated", rated_books),
]


def figure_re(attribute: str) -> re.Pattern:
    return re.compile(r"(<(\w+)\b[^<>]*\s%s[^<>]*>)([^<]*)(</\2>)" % re.escape(attribute))


def shown_number(text: str) -> float:
    """The number a figure's text stands for: '50.3K+' is 50300."""
    m = re.match(r"([\d.]+)(K?)", text.strip())
    return float(m[1]) * (1000 if m[2] else 1) if m else float("-inf")


def fill(page: str, markup: str, counts: dict[str, int]) -> tuple[str, list[str]]:
    """The page with its figures current, and a line for each that is
    stale. A scrobble count within SCROBBLE_LAG is current as it stands."""
    stale = []
    for name, attribute, key, write in FIGURES:
        if name != page:
            continue
        want, pattern = write(counts[key]), figure_re(attribute)
        if not pattern.search(markup):
            raise SystemExit(f"{page}: no element with {attribute} to hold the {key} figure")

        def put(m):
            if m[3] == want:
                return m[0]
            if key == "scrobbles" and 0 <= counts[key] - shown_number(m[3]) <= SCROBBLE_LAG:
                return m[0]
            stale.append(f"{page}: {attribute} says {m[3]!r}, not {want!r}")
            return m[1] + want + m[4]
        markup = pattern.sub(put, markup)
    return markup, stale


def main(argv=None) -> int:
    parser = sitelib.arg_parser(__doc__)
    parser.add_argument("--check", action="store_true",
                        help="exit 1 when a page's figure is behind the data; write nothing")
    args = parser.parse_args(argv)

    counts, stale = totals(), []
    for page in dict.fromkeys(row[0] for row in FIGURES):
        path = ROOT / page
        raw = path.read_bytes().decode("utf-8")
        fresh, behind = fill(page, raw, counts)
        stale += behind
        if behind and not args.check:
            path.write_bytes(fresh.encode("utf-8"))
    for line in stale:
        print(line if args.check else line.replace(" says ", " said ").replace(", not ", ", now "))
    if stale and args.check:
        print("run: python .github/scripts/generate_page_figures.py")
        return 1
    if not stale:
        print(f"{len(FIGURES)} figures on {len({r[0] for r in FIGURES})} pages are current.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
