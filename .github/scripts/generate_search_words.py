#!/usr/bin/env python3
"""data/search-words.json: the distinctive words of every post's text.

The search palette (js/palette.js) and the blog's search box
(krPostSearchTexts in js/shared-components.js) find a post by its title,
summary, topics and series. A word that only the text uses ("sepsis", a
camera model) found nothing. This writes, for every published post, the
words that set its text apart, so both searches can say "mentioned in
the text" for it. The browser fetches the file on first need (the
palette's first query that finds little, the listing's search box on
focus), so a reader who never searches never downloads it.

    python .github/scripts/generate_search_words.py          # write the file
    python .github/scripts/generate_search_words.py --check  # CI: exit 1 if stale

The file is one object, post slug (blog/<slug>.html without the folder
and extension) to a string of its words, lower case, sorted, one space
between: {"my-post": "aberdeen baader ..."}. Compact, LF, keys sorted,
so a rerun on unchanged text writes the same bytes.

What is read. Each post in data/posts.json whose file is tracked, never
a draft (blog/drafts/ is untracked, and a draft added with `git add -N`
for the stylesheet pruner is skipped by name): its .blog-post article
(sitelib.post_body), less everything that is not the post's own prose:
script, style, code and pre blocks, navigation, forms, the demos
(.kr-viz), the baked related cards, the end band, the contents list and
the share rail. Alt text and attributes are not text.

What is kept. A word of MIN_LETTERS letters or more that starts with a
letter, is not a stop word, and is not already in the post's title,
tags, summary, category or series names (the searches read those
anyway). Contractions and possessives lose their ending first (doesn't
goes, Ken's is Ken). Then the most distinctive first, at most as many
a post as the size budget allows (see below): a word in few posts beats a word in many (inverse document
frequency), a proper noun (capitalised in the middle of a sentence, more
often than not) counts for more, and a word the post repeats for a
little more. Ties go by the word, so the choice never depends on file
order. The cap is the same for every post and is worked out, not set: the
largest number of words a post may keep, up to CEILING, for which the
whole file gzips to MAX_GZIP bytes or less. A word shared by many posts is
the first to go when a post has more to offer than that, so what is lost
is the common and the repeated; a word only one post uses is kept.

Run it whenever a post is published or edited (the run_checks.py fixer
does); --check is the "search-words" check there and in CI.
"""
from __future__ import annotations

import gzip
import json
import math
import re
import sys
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import generate_related_posts  # noqa: E402
import sitelib  # noqa: E402

ROOT = sitelib.ROOT
OUT = ROOT / "data" / "search-words.json"

MIN_LETTERS = 4
MAX_LETTERS = 24
# The most words a post may keep, however small the file; the cap in force
# is the largest that fits MAX_GZIP (fit()).
CEILING = 150
# The file's size budget, gzipped (what a visitor downloads).
MAX_GZIP = 35 * 1024

# Not the post's prose: dropped with everything inside them.
SKIP_TAGS = {"script", "style", "code", "pre", "textarea", "template", "svg", "nav",
             "form", "button", "select", "noscript", "iframe", "canvas"}
SKIP_CLASSES = {"kr-viz", "related-posts", "kr-post-end", "post-pagination", "kr-toc-mobile",
                "kr-share-rail", "kr-post-shelf", "kr-upnext", "kr-sr-only"}
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta",
        "source", "track", "wbr"}

# The words the related-posts ranking drops, and the ordinary ones it
# leaves in that this list keeps out of four letters up.
STOP = set(generate_related_posts.STOPWORDS) | set("""
able actually after again almost along already also although always among another anyone anything around away
back became because become becomes been before behind being better between beyond both bring brought call came
cannot certain come comes could course describe despite didn does doing done down during each either else enough
especially even ever every everyone everything example fact feel feels felt find first follow following form found
from gave give given goes going gone good great half happen happens hard have having help here high however
idea include including indeed instead into itself just keep kind knew know known large last later least less
life likely little long look looking looks made main make makes many matter maybe mean means might mind more
most much must near need needs never next none nothing often once only onto other others over part past people
perhaps place point possible quite rather real really right said same seem seems seen several shall should show
shows since small some someone something sometimes still such sure take taken takes tell than that their them
then there these they thing things think this those though thought through thus today together took toward
towards true turn turns under until upon used uses using usually very want wants well were what whatever when
whenever where whether which while whole whose will with within without work works would write year years yet
your yours
""".split())

NOT_LETTER = re.compile(r"[^\W\d_]", re.UNICODE)
TOKEN = re.compile(r"[^\W\d_][^\W_]*", re.UNICODE)
CONTRACTION = re.compile(r"\b\w+n['\u2019]t\b", re.UNICODE | re.IGNORECASE)
ENDING = re.compile(r"['\u2019](?:s|re|ve|ll|d|m)\b", re.IGNORECASE)
SENTENCE_END = ".!?:;\u2026\u201c\u201d\""


# Tags that run on inside a word or a sentence; any other tag, a span
# laid out as a badge included, ends the word before it (otherwise
# "answered</strong>in" read as one word).
INLINE = {"a", "em", "strong", "b", "i", "mark", "sub", "sup", "abbr", "cite", "q", "small",
          "u", "jargon", "del", "ins", "s", "time", "bdi"}
# Tags that end a sentence's block, for telling a sentence start from a
# capital in the middle of one.
BLOCKS = {"p", "li", "h1", "h2", "h3", "h4", "h5", "h6", "blockquote", "td", "th", "div",
          "figcaption", "ul", "ol", "table", "tr", "section", "article", "figure", "br"}


class Prose(HTMLParser):
    """The text of a post's article as blocks (a paragraph, a list item, a
    heading, a caption), case kept, the parts that are not prose left
    out. A block is joined from its text nodes, so a word in <em> keeps
    the sentence it stands in."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.stack: list[tuple[str, bool]] = []
        self.skip = 0
        self.blocks: list[str] = []
        self.buffer: list[str] = []

    def flush(self) -> None:
        text = "".join(self.buffer)
        if text.strip():
            self.blocks.append(text)
        self.buffer = []

    def handle_starttag(self, tag, attrs):
        if tag in BLOCKS:
            self.flush()
        elif tag not in INLINE:
            self.buffer.append(" ")
        if tag in VOID:
            return
        classes = set((dict(attrs).get("class") or "").split())
        skip = tag in SKIP_TAGS or bool(classes & SKIP_CLASSES)
        self.stack.append((tag, skip))
        self.skip += skip

    def handle_endtag(self, tag):
        if tag in BLOCKS:
            self.flush()
        elif tag not in INLINE:
            self.buffer.append(" ")
        if tag in VOID:
            return
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i][0] == tag:
                for _name, skip in self.stack[i:]:
                    self.skip -= skip
                del self.stack[i:]
                break

    def handle_data(self, data):
        if not self.skip:
            self.buffer.append(data)


def prose_blocks(article: str) -> list[str]:
    parser = Prose()
    parser.feed(article)
    parser.close()
    parser.flush()
    return parser.blocks


def tokens(blocks: list[str]):
    """(lower-case word, capitalised mid-sentence) for each word of the
    text. A capital at the start of a block, or after a full stop, a
    question or exclamation mark, a colon or a quote, says nothing about
    the word, so only the others count towards a proper noun."""
    for text in blocks:
        text = ENDING.sub("", CONTRACTION.sub(" ", text))
        for m in TOKEN.finditer(text):
            before = text[:m.start()].rstrip()
            start = not before or before[-1] in SENTENCE_END
            word = m.group()
            yield word.lower(), word[0].isupper() and not start


def known_words(post: dict) -> set[str]:
    """The words the searches read already: title, tags, summary,
    category and series names, as the palette's word-start rule sees
    them."""
    texts = [post.get("title", ""), post.get("excerpt", ""), post.get("category", "")]
    texts += post.get("tags") or []
    texts += [e.get("name", "") for e in sitelib.series_list(post)]
    return {w.lower() for t in texts for w in TOKEN.findall(t)}


def slug_of(post: dict) -> str:
    return Path(post["url"]).stem


def article_of(post: dict) -> str | None:
    """The .blog-post element's inner HTML of a published, tracked post,
    or None for a post whose file is not tracked (a draft never reaches
    here, and an untracked post is not published yet)."""
    path = ROOT / post["url"]
    if path not in TRACKED or not path.is_file():
        return None
    return sitelib.post_body(path.read_text(encoding="utf-8-sig").replace("\r\n", "\n"))


TRACKED: set[Path] = set()


def candidates(posts: list[dict]) -> dict[str, list[str]]:
    """{slug: its words, most distinctive first, none cut}. See the module
    docstring for what is kept."""
    per_post = {}
    for post in posts:
        article = article_of(post)
        if article is None:
            continue
        counts: Counter = Counter()
        proper: Counter = Counter()
        for word, is_proper in tokens(prose_blocks(article)):
            counts[word] += 1
            proper[word] += is_proper
        per_post[slug_of(post)] = (post, counts, proper)

    df: Counter = Counter()
    for _post, counts, _proper in per_post.values():
        df.update(counts.keys())
    n = max(1, len(per_post))

    out = {}
    for slug in sorted(per_post):
        post, counts, proper = per_post[slug]
        skip = known_words(post)
        scored = []
        for word, count in counts.items():
            if not MIN_LETTERS <= len(word) <= MAX_LETTERS or word in STOP or word in skip:
                continue
            if len(NOT_LETTER.findall(word)) < MIN_LETTERS:
                continue
            idf = math.log(1 + n / df[word])
            bonus = 1.5 if proper[word] * 2 > count else 1.0
            scored.append((-(idf * bonus * (1 + 0.1 * math.log(count))), word))
        scored.sort()
        out[slug] = [w for _s, w in scored]
    return out


def cut(ranked: dict[str, list[str]], limit: int) -> dict[str, str]:
    """The file's content with each post's `limit` best words, sorted."""
    return {slug: " ".join(sorted(words[:limit])) for slug, words in ranked.items()}


def fit(ranked: dict[str, list[str]]) -> tuple[dict[str, str], int]:
    """(content, cap): the largest cap up to CEILING whose file gzips to
    MAX_GZIP or less (size grows with the cap, so a search finds it)."""
    low, high = 1, CEILING
    while low < high:
        mid = (low + high + 1) // 2
        if gzip_size(render(cut(ranked, mid))) <= MAX_GZIP:
            low = mid
        else:
            high = mid - 1
    return cut(ranked, low), low


def render(data: dict[str, str]) -> str:
    return json.dumps(data, ensure_ascii=False, sort_keys=True, separators=(",", ":")) + "\n"


def gzip_size(text: str) -> int:
    return len(gzip.compress(text.encode("utf-8"), 9, mtime=0))


def main(argv=None) -> int:
    parser = sitelib.arg_parser(__doc__)
    parser.add_argument("--check", action="store_true",
                        help="exit 1 when data/search-words.json is stale or over its size budget; write nothing")
    args = parser.parse_args(argv)

    TRACKED.update(sitelib.tracked_posts())
    posts = sitelib.load_posts()
    content, cap = fit(candidates(posts))
    text = render(content)
    size = gzip_size(text)
    current = OUT.read_bytes().decode("utf-8").replace("\r\n", "\n") if OUT.exists() else None

    if args.check:
        if current != text:
            print("data/search-words.json no longer matches the posts' text.")
            print("run: python .github/scripts/generate_search_words.py")
            return 1
        print("data/search-words.json is current (%d posts, up to %d words each, %d bytes gzipped)."
              % (len(content), cap, size))
        return 0
    if current == text:
        print("data/search-words.json already current (up to %d words a post, %d bytes gzipped)." % (cap, size))
        return 0
    OUT.write_bytes(text.encode("utf-8"))
    print("data/search-words.json written: up to %d words a post, %d bytes, %d gzipped."
          % (cap, len(text.encode("utf-8")), size))
    return 0


if __name__ == "__main__":
    sys.exit(main())
