"""generate_listing_fallback.py: the baked cards and the list after them.

blog.html carries the first posts of its default view as the listing's own
cards (createBlogCardElement, overlay style, plus addExcerpt and
addSeriesChip in js/blog.js), so the page paints them before any script
runs, and the no-script list under the grid carries only the posts after
them. These cases pin the card's hooks, its escaping and its loading
attributes, and that the two parts of the page never overlap.

Run from the repo root:
    python -m unittest discover -s tests -v
"""

import re
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / ".github" / "scripts"))
import generate_listing_fallback as glf  # noqa: E402
import sitelib  # noqa: E402


def post(**extra):
    p = {
        "url": "blog/why-you-arent-a-visual-learner.html",
        "title": "Why You Aren't a \"Visual Learner\"",
        "excerpt": "Tags <b>and</b> 'quotes' & more",
        "image": "img/photography/thumb/366.webp",
        "date": "2026-07-04",
        "readMinutes": 7.5,
        "tags": ["science", "a\"b"],
    }
    p.update(extra)
    return p


class Card(unittest.TestCase):
    def test_every_field_is_escaped(self):
        card = glf.card_html(post(), 1)
        self.assertIn("Why You Aren&#39;t a &quot;Visual Learner&quot;</a></h2>", card)
        self.assertIn('<p class="kr-card-excerpt">Tags &lt;b&gt;and&lt;/b&gt; &#39;quotes&#39; &amp; more</p>', card)
        self.assertIn('<span class="btn post-catagory">science</span>', card)
        self.assertNotIn("Visual Learner\"", card)

    def test_hooks_match_the_listing_card(self):
        card = glf.card_html(post(), 1)
        for hook in ('class="col-12 col-sm-6 col-lg-3 kr-glow-host"',
                     '<div class="single-post-area kr-lit" data-href="blog/why-you-arent-a-visual-learner.html">',
                     '<span class="kr-lit__ring" aria-hidden="true"></span>',
                     '<h2 class="post-title"><a href="blog/why-you-arent-a-visual-learner.html">',
                     '<div class="post-meta"><span>4 July 2026</span><span>8 min read</span></div>'):
            self.assertIn(hook, card)
        # The cover is decorative: the title is the link's name.
        self.assertIn('alt=""', card)

    def test_the_parts_come_in_the_builders_order(self):
        card = glf.card_html(post(series={"name": "Everyday Ethics", "part": 3}), 1)
        order = [card.index(s) for s in ("post-thumbnail", "kr-lit__ring", "post-title",
                                         "kr-card-excerpt", "post-meta", "post-catagory",
                                         "kr-series-chip")]
        self.assertEqual(order, sorted(order))
        self.assertIn('href="/series-everyday-ethics.html" aria-label="Part 3 · Everyday Ethics: '
                      'the whole series, in order">Part 3 · Everyday Ethics</a>', card)

    def test_one_line_no_whitespace_between_elements(self):
        # A space between the date and the read time spans would show.
        self.assertNotIn("\n", glf.card_html(post(), 0))
        self.assertNotRegex(glf.card_html(post(), 0), r">\s+<")

    def test_a_post_without_extras_has_none(self):
        card = glf.card_html(post(excerpt="", tags=[], readMinutes=None), 1)
        self.assertNotIn("kr-card-excerpt", card)
        self.assertNotIn("post-catagory", card)
        self.assertNotIn("kr-series-chip", card)
        self.assertIn('<div class="post-meta"><span>4 July 2026</span></div>', card)

    def test_the_first_photograph_is_eager_and_the_rest_lazy(self):
        first, other = glf.card_html(post(), 0), glf.card_html(post(), 1)
        self.assertIn('fetchpriority="high"', first)
        self.assertNotIn("loading=", first)
        self.assertIn('loading="lazy" decoding="async"', other)
        self.assertNotIn("fetchpriority", other)

    def test_a_thumb_has_its_double_and_its_size(self):
        card = glf.card_html(post(), 1)
        self.assertIn('srcset="img/photography/thumb/366.webp 1x, img/photography/thumb/366@2x.webp 2x"', card)
        self.assertRegex(card, r'<img [^>]*width="\d+" height="\d+"')
        self.assertIn("--kr-cover: url('/img/photography/thumb/366.webp')", card)

    def test_an_address_elsewhere_passes_through_without_a_size(self):
        card = glf.card_html(post(image="https://example.org/a.jpg"), 1)
        self.assertIn('src="https://example.org/a.jpg"', card)
        self.assertIn("url('https://example.org/a.jpg')", card)
        self.assertNotIn("width=", card)

    def test_no_image_falls_back_to_the_default_cover(self):
        card = glf.card_html(post(image=None), 1)
        self.assertIn('src="%s"' % sitelib.DEFAULT_POST_IMAGE, card)

    def test_columns_follow_the_masonry(self):
        # The first six places of MASONRY_COLUMNS in js/blog.js.
        blog = (sitelib.ROOT / "js" / "blog.js").read_text(encoding="utf-8")
        found = re.search(r"var MASONRY_COLUMNS = \[(.*?)\];", blog, re.S).group(1)
        classes = re.findall(r"'([^']+)'", found)
        self.assertEqual(list(glf.BAKED_COLUMNS), classes[:glf.BAKED_COUNT])


class TheList(unittest.TestCase):
    def posts(self, n):
        return [post(url="blog/p%02d.html" % i, title="P%02d" % i, date="2026-06-%02d" % (28 - i))
                for i in range(n)]

    def test_cards_then_the_rest_never_the_same_post_twice(self):
        posts = self.posts(glf.BAKED_COUNT + 4)
        cards = " ".join(glf.card_lines(posts))
        items = " ".join(glf.blog_lines(posts))
        baked = set(re.findall(r'data-href="([^"]+)"', cards))
        listed = set(re.findall(r'href="/([^"]+)"', items))
        self.assertEqual(len(baked), glf.BAKED_COUNT)
        self.assertEqual(len(listed), 4)
        self.assertFalse(baked & listed)
        self.assertEqual(baked | listed, {p["url"] for p in posts})

    def test_newest_first_with_ties_in_file_order(self):
        posts = [post(url="blog/a.html", date="2026-01-01"), post(url="blog/b.html", date="2026-02-01"),
                 post(url="blog/c.html", date="2026-02-01")]
        self.assertEqual([p["url"] for p in glf.newest_first(posts)],
                         ["blog/b.html", "blog/c.html", "blog/a.html"])

    def test_a_short_blog_has_no_list_left(self):
        self.assertEqual(glf.blog_lines(self.posts(glf.BAKED_COUNT)), [])


if __name__ == "__main__":
    unittest.main()
