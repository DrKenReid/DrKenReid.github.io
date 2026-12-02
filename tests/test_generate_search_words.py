"""generate_search_words.py: what is read, what is kept, and the size cap.

data/search-words.json lets the palette and the blog's search box find a
word that only a post's text uses. These cases pin the extraction (prose
only: no code, scripts, demos, related cards or end band), the filter (four
letters, no stop words, nothing the title, tags, summary or series already
say, contractions and possessives cut), the choice (rare words and proper
nouns first, a stable order) and the fit to the size budget.

Run from the repo root:
    python -m unittest discover -s tests -v
"""

import hashlib
import json
import sys
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / ".github" / "scripts"))
import generate_search_words as gsw  # noqa: E402


def post(slug, title="A title", **extra):
    p = {"url": "blog/%s.html" % slug, "title": title, "excerpt": "", "tags": [], "date": "2026-01-01"}
    p.update(extra)
    return p


def candidates(articles, posts=None):
    """candidates() over {slug: article html}, with no files read."""
    posts = posts or [post(slug) for slug in articles]
    by_url = {"blog/%s.html" % slug: html for slug, html in articles.items()}
    with mock.patch.object(gsw, "article_of", lambda p: by_url.get(p["url"])):
        return gsw.candidates(posts)


class Prose(unittest.TestCase):
    def words(self, html):
        return {w for w, _p in gsw.tokens(gsw.prose_blocks(html))}

    def test_paragraphs_headings_lists_and_captions_are_read(self):
        found = self.words("<h2>Sepsis</h2><p>Nikon cameras.</p><ul><li>Wrapped</li></ul>"
                           "<figure><img alt='hidden'><figcaption>Aberdeen harbour</figcaption></figure>")
        self.assertTrue({"sepsis", "nikon", "cameras", "wrapped", "aberdeen", "harbour"} <= found)
        self.assertNotIn("hidden", found)

    def test_code_scripts_styles_demos_and_the_end_band_are_not(self):
        found = self.words(
            "<p>visible <code>inlinecode</code></p><pre>blockcode</pre><script>scriptword()</script>"
            "<style>.stylerule{}</style><div class='kr-viz'><label>sliderlabel</label></div>"
            "<div class='related-posts'><h3>relatedcard</h3></div><div class='kr-post-end'>endband</div>"
            "<nav>navlink</nav><svg><text>svgtext</text></svg><p>after</p>")
        self.assertEqual({"visible", "after"}, found)

    def test_an_inline_tag_does_not_split_a_word_but_a_block_does(self):
        found = self.words("<p>Nik<em>on</em> and <span>badge</span><span>second</span></p><p>one</p><p>two</p>")
        self.assertIn("nikon", found)
        self.assertTrue({"badge", "second"} <= found)

    def test_contractions_and_possessives_lose_their_endings(self):
        found = self.words("<p>Ken's camera doesn't mind. They're wrong; we couldn't say.</p>")
        self.assertIn("ken", found)
        self.assertNotIn("doesn", found)
        self.assertNotIn("couldn", found)
        self.assertNotIn("s", found)

    def test_a_proper_noun_is_a_capital_in_the_middle_of_a_sentence(self):
        flags = dict(gsw.tokens(["The Nikon was old. Canon arrived. Then Heavy rain fell."]))
        self.assertTrue(flags["nikon"])
        self.assertFalse(flags["canon"])   # first after a full stop
        self.assertFalse(flags["the"])     # first of the block
        self.assertTrue(flags["heavy"])


class Words(unittest.TestCase):
    def test_four_letters_no_stop_words_nothing_in_the_title_tags_or_summary(self):
        article = "<p>Sepsis ward cat visits about Nikon macro lens</p>"
        posts = [post("a", title="Ward rounds", excerpt="A macro lens", tags=["Cat"], category="Health",
                      series={"name": "Hospital", "part": 1})]
        got = candidates({"a": article}, posts)["a"]
        self.assertEqual({"sepsis", "nikon", "visits"}, set(got))

    def test_digits_alone_and_short_words_are_dropped(self):
        got = candidates({"a": "<p>2026 gpt4 h264 mp3 abcd abc</p>"})["a"]
        self.assertEqual(["abcd"], got)

    def test_a_word_in_few_posts_comes_before_a_word_in_many(self):
        got = candidates({
            "a": "<p>common common common rare</p>",
            "b": "<p>common other</p>", "c": "<p>common another</p>",
        })["a"]
        self.assertEqual(["rare", "common"], got)

    def test_a_proper_noun_beats_a_plain_word_of_the_same_rarity(self):
        got = candidates({"a": "<p>We saw plain and then met Nikon yesterday.</p>", "b": "<p>other</p>"})["a"]
        self.assertLess(got.index("nikon"), got.index("plain"))

    def test_the_choice_does_not_depend_on_the_order_of_the_posts(self):
        articles = {"a": "<p>alpha beta gamma delta</p>", "b": "<p>alpha beta epsilon zeta</p>"}
        one = candidates(articles)
        two = candidates(dict(reversed(list(articles.items()))), [post("b"), post("a")])
        self.assertEqual(one, two)

    def test_a_post_without_an_article_is_left_out(self):
        self.assertEqual({}, candidates({}, [post("missing")]))


class Size(unittest.TestCase):
    # Words that do not compress to nothing: letters from a hash.
    ranked = {"p%d" % i: ["w" + hashlib.md5(("%d.%d" % (i, j)).encode()).hexdigest()[:8].translate(
        str.maketrans("0123456789", "ghijklmnop")) for j in range(300)] for i in range(40)}

    def test_cut_keeps_the_best_words_sorted(self):
        out = gsw.cut({"a": ["zulu", "alpha", "mike"]}, 2)
        self.assertEqual({"a": "alpha zulu"}, out)

    def test_fit_takes_the_largest_cap_inside_the_budget(self):
        with mock.patch.object(gsw, "MAX_GZIP", 6000):
            content, cap = gsw.fit(self.ranked)
            size = gsw.gzip_size(gsw.render(content))
            self.assertLessEqual(size, 6000)
            self.assertGreater(gsw.gzip_size(gsw.render(gsw.cut(self.ranked, cap + 1))), 6000)
        self.assertTrue(all(len(v.split()) <= cap for v in content.values()))

    def test_fit_stops_at_the_ceiling_when_everything_fits(self):
        small = {"a": ["word%d" % i for i in range(gsw.CEILING * 2)]}
        content, cap = gsw.fit(small)
        self.assertEqual(gsw.CEILING, cap)
        self.assertEqual(gsw.CEILING, len(content["a"].split()))

    def test_the_file_is_compact_sorted_and_ends_with_one_newline(self):
        text = gsw.render({"b": "x", "a": "y"})
        self.assertEqual('{"a":"y","b":"x"}\n', text)
        self.assertEqual({"a": "y", "b": "x"}, json.loads(text))


class TheFile(unittest.TestCase):
    def test_the_published_file_is_within_its_budget(self):
        path = gsw.OUT
        self.assertLessEqual(gsw.gzip_size(path.read_bytes().decode("utf-8").replace("\r\n", "\n")), gsw.MAX_GZIP)


if __name__ == "__main__":
    unittest.main()
