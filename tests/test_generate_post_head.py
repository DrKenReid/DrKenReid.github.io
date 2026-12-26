"""generate_post_head.py: the post template --fix writes and --check holds.

A post written from an old copy (inline gtag, #preloader, lang="en", the
flat BlogPosting of 2025) must come out of one --fix pass with the
current template, keep everything a person wrote, keep the file's own
indentation, and be left alone by a second pass. These cases pin that,
plus the rules a head cannot check itself: dateModified comes from
posts.json "updated" and never from anything else, a series links to its
page, and nothing in a string can close the JSON-LD's <script>.

Run from the repo root:
    python -m unittest discover -s tests -v
"""

import json
import re
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / ".github" / "scripts"))
import generate_post_head as gph  # noqa: E402

SITE = gph.SITE


def post(**extra):
    p = {
        "title": "Ant Colony, Live",
        "date": "2026-07-19",
        "tags": ["ai"],
        "category": "Data & AI",
        "excerpt": "An interactive ant colony optimiser.",
        "url": "blog/ant-colony-live.html",
        "image": "blog/img/antcolony/antcolony-hero.webp",
        "series": {"name": "Algorithms, Live", "part": 3},
        "readMinutes": 6,
        "words": 1172,
    }
    p.update(extra)
    return p


# The head of a post as the corpus had it before this template: one-space
# indent, a flat BlogPosting whose description and keywords are
# hand-written (and differ from the excerpt and tags on purpose).
OLD_POST = """<!DOCTYPE html>
<html lang="en">
<head>
 <meta charset="UTF-8">
 <script>(function(){var t;try{t=localStorage.getItem('kr-theme');}catch(e){}if(!t)t='dark';document.documentElement.setAttribute('data-theme',t);})();</script>
 <meta name="description" content="Hand-trimmed description.">
 <meta name="keywords" content="ai">
 <title>Ant Colony, Live - Ken Reid</title>
 <meta property="og:title" content="Ant Colony, Live">
 <meta property="og:description" content="Hand-trimmed description.">
 <meta property="og:image" content="https://www.kenreid.co.uk/img/og/ant-colony-live.jpg">
 <meta property="og:url" content="https://www.kenreid.co.uk/blog/ant-colony-live.html">
 <meta property="og:type" content="article">
 <meta name="twitter:description" content="Hand-trimmed description.">
 <meta name="twitter:image" content="https://www.kenreid.co.uk/img/og/ant-colony-live.jpg">
 <meta name="DC.date" content="2026-07-19">
 <script async src="https://www.googletagmanager.com/gtag/js?id=G-PQK9NRXC9D"></script>
 <script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-PQK9NRXC9D');</script>
 <link rel="icon" href="../img/core-img/favicon.png">
 <link rel="manifest" href="../manifest.json">
 <link rel="preload" as="image" href="img/antcolony/antcolony-hero.webp">
 <link rel="stylesheet" href="../style.min.css">
 <link rel="canonical" href="https://www.kenreid.co.uk/blog/ant-colony-live.html">
 <script type="application/ld+json">
 {
 "@context": "https://schema.org",
 "@type": "BlogPosting",
 "headline": "Ant Colony, Live",
 "description": "The JSON-LD's own description.",
 "keywords": ["ant colony optimization", "stigmergy"]
 }
 </script>
</head>
<body>
 <div id="preloader"><div class="loader"></div></div>

 <div id="header-section"></div>
 <main id="main-content">
  <header class="kr-opener" style="--kr-opener-img: url(/blog/img/antcolony/antcolony-hero.webp);">
  </header>
 </main>
 <script src="../js/vendor/leaflet/leaflet.js"></script>
 <script src="../js/shared-components.js"></script>
 <script src="../js/kr-viz.js?v=20260101a"></script>
</body>
</html>
"""


def blogposting(text):
    head = gph.head_of(text)
    _match, data = gph.ld_block_of_type(head, "BlogPosting")
    return data


class FixOldPost(unittest.TestCase):
    def setUp(self):
        self.new, self.changed = gph.canonicalise(OLD_POST, post())
        self.head = gph.head_of(self.new)

    def test_every_rule_applies_once(self):
        self.assertEqual(self.changed, ["lang", "preloader", "served-files", "analytics", "asset-query",
                                        "open-graph", "preload", "theme-boot", "font+data-preload",
                                        "keywords/icons/manifest", "jsonld-BlogPosting",
                                        "jsonld-BreadcrumbList", "feed-link"])

    def test_feed_link_follows_the_canonical(self):
        # Autodiscovery: a post's URL given to a feed reader finds the feed.
        self.assertIn(' <link rel="canonical" href="https://www.kenreid.co.uk/blog/ant-colony-live.html">\n'
                      ' <link rel="alternate" type="application/rss+xml" title="Ken Reid\'s Blog" '
                      'href="https://www.kenreid.co.uk/feed.xml">\n', self.head)
        self.assertEqual(self.head.count('application/rss+xml'), 1)

    def test_a_drifted_feed_link_is_rewritten_in_place(self):
        stale = self.new.replace("Ken Reid's Blog", "Old name").replace("/feed.xml", "/rss.xml")
        again, changed = gph.canonicalise(stale, post())
        self.assertEqual(changed, ["feed-link"])
        self.assertEqual(again, self.new)

    def test_second_pass_changes_nothing(self):
        again, changed = gph.canonicalise(self.new, post())
        self.assertEqual(changed, [])
        self.assertEqual(again, self.new)

    def test_language(self):
        self.assertIn('<html lang="en-GB">', self.new)
        self.assertEqual(blogposting(self.new)["inLanguage"], "en-GB")

    def test_preloader_and_its_blank_line_go(self):
        self.assertNotIn("preloader", self.new)
        self.assertIn('<body>\n <div id="header-section"></div>', self.new)

    def test_analytics_replaces_the_snippet_in_place(self):
        self.assertNotIn("googletagmanager", self.new)
        self.assertNotIn("gtag(", self.new)
        self.assertIn(' <meta name="DC.date" content="2026-07-19">\n'
                      ' <script defer src="../min/analytics.js"></script>\n'
                      ' <link rel="icon"', self.head)

    def test_shared_assets_get_the_version_query(self):
        q = gph.ASSET_QUERY
        self.assertIn(f' <link rel="stylesheet" href="../style.post.min.css{q}">', self.head)
        self.assertIn(f' <script src="../min/shared-components.js{q}"></script>', self.new)
        # A vendored release keeps its bare name; a query already there,
        # whatever its value, is left alone.
        self.assertIn(' <script src="../js/vendor/leaflet/leaflet.js"></script>', self.new)
        self.assertIn(' <script src="../min/kr-viz.js?v=20260101a"></script>', self.new)
        self.assertIn(' <script defer src="../min/analytics.js"></script>', self.new)

    def test_open_graph_lines_in_order(self):
        props = re.findall(r'<meta property="([^"]+)"', self.head)
        self.assertEqual(props, [
            "og:title", "og:description", "og:image", "og:image:width", "og:image:height",
            "og:image:alt", "og:url", "og:type", "og:site_name", "og:locale",
            "article:published_time"])
        self.assertIn('<meta property="og:image:alt" content="Ant Colony, Live">', self.head)
        self.assertIn('<meta property="og:locale" content="en_GB">', self.head)

    def test_hero_preload_is_high_priority(self):
        self.assertIn(' <link rel="preload" as="image" href="img/antcolony/antcolony-hero.webp"'
                      ' fetchpriority="high">', self.head)

    def test_preload_follows_the_opener(self):
        stale = OLD_POST.replace('href="img/antcolony/antcolony-hero.webp"',
                                 'href="../img/photography/hero/1.webp"')
        new, _changed = gph.canonicalise(stale, post())
        self.assertIn('href="img/antcolony/antcolony-hero.webp" fetchpriority="high"', new)

    def test_hero_preload_is_a_gated_pair_with_a_phone_file(self):
        text = self.new.replace(
            'url(/blog/img/antcolony/antcolony-hero.webp);',
            'url(/blog/img/antcolony/antcolony-hero.webp); '
            '--kr-opener-img-s: url(/blog/img/antcolony/antcolony-hero-s.webp);')
        new, changed = gph.canonicalise(text, post())
        self.assertEqual(changed, ["preload"])
        head = gph.head_of(new)
        self.assertIn(
            ' <link rel="preload" as="image" href="img/antcolony/antcolony-hero-s.webp"'
            f' media="{gph.HERO_SMALL_MEDIA}" fetchpriority="high">\n'
            ' <link rel="preload" as="image" href="img/antcolony/antcolony-hero.webp"'
            f' media="{gph.HERO_LARGE_MEDIA}" fetchpriority="high">\n', head)
        self.assertEqual(head.count('rel="preload" as="image"'), 2)
        # Dropping the phone file goes back to the one plain line.
        back, _changed = gph.canonicalise(new.replace(
            ' --kr-opener-img-s: url(/blog/img/antcolony/antcolony-hero-s.webp);', ''), post())
        self.assertEqual(back, self.new)
        self.assertNotIn(("hero-preload", "missing"), gph.head_findings(head, post()))

    def test_boot_script_is_the_canonical_one_after_the_charset(self):
        self.assertIn(' <meta charset="UTF-8">\n <script>' + gph.THEME_BOOT[len('<script>'):] + '\n', self.head)
        self.assertEqual(self.head.count("kr-theme"), 1)
        self.assertNotIn("if(!t)t='dark';document", self.head)

    def test_boot_script_rule(self):
        # A stored choice wins; with none, the system's; the text size is
        # the stored s or l and nothing else.
        boot = gph.THEME_BOOT
        self.assertIn("localStorage.getItem('kr-theme')", boot)
        self.assertIn("matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'", boot)
        self.assertIn("p==='s'||p==='l'", boot)
        self.assertIn("setAttribute('data-prose',p)", boot)
        self.assertLess(boot.index("if(!t)"), boot.index("setAttribute('data-theme',t)"))

    def test_font_and_data_preloads_follow_the_stylesheet(self):
        q = gph.ASSET_QUERY
        fonts = ''.join(
            f' <link rel="preload" as="font" type="font/woff2" href="../fonts/vendor/{name}.woff2" crossorigin>\n'
            for name in gph.FONT_PRELOADS)
        self.assertLessEqual(len(gph.FONT_PRELOADS), 3)
        self.assertIn(f' <link rel="stylesheet" href="../style.post.min.css{q}">\n' + fonts
                      + ' <link rel="preload" as="fetch" href="../data/posts.json" crossorigin>\n', self.head)
        # A stray copy elsewhere in the head is gathered in.
        stray = self.new.replace(' <link rel="manifest"', ' <link rel="preload" as="font" type="font/woff2" '
                                 'href="../fonts/vendor/poppins-700.woff2" crossorigin>\n <link rel="manifest"')
        again, changed = gph.canonicalise(stray, post())
        self.assertEqual(changed, ["font+data-preload"])
        self.assertEqual(again, self.new)

    def test_every_font_preload_names_a_declared_face(self):
        css = (gph.ROOT / "css" / "local-fonts.css").read_text(encoding="utf-8")
        faces = set(gph.FONT_PRELOADS).union(*gph.PAGE_FONT_PRELOADS.values())
        for name in faces:
            self.assertIn(f"url('../fonts/vendor/{name}.woff2')", css)
        for faces_of_page in (gph.FONT_PRELOADS, *gph.PAGE_FONT_PRELOADS.values()):
            self.assertLessEqual(len(faces_of_page), 3)

    def test_hand_written_values_survive(self):
        data = blogposting(self.new)
        self.assertEqual(data["description"], "The JSON-LD's own description.")
        self.assertEqual(data["keywords"], ["ant colony optimization", "stigmergy"])
        self.assertIn('<meta name="description" content="Hand-trimmed description.">', self.head)

    def test_blogposting_links_the_site_graph(self):
        data = blogposting(self.new)
        person = {"@type": "Person", "@id": f"{SITE}/#ken", "name": "Ken Reid", "url": f"{SITE}/"}
        self.assertEqual(data["author"], person)
        self.assertEqual(data["publisher"], person)
        self.assertEqual(data["isPartOf"][0], {"@id": f"{SITE}/#website"})
        self.assertEqual(data["isPartOf"][1], {
            "@type": "CreativeWorkSeries",
            "@id": f"{SITE}/series-algorithms-live.html#series",
            "name": "Algorithms, Live",
            "url": f"{SITE}/series-algorithms-live.html",
        })
        self.assertEqual(data["image"], {"@type": "ImageObject",
                                         "url": f"{SITE}/img/og/ant-colony-live.jpg",
                                         "width": 1200, "height": 630})
        self.assertEqual((data["wordCount"], data["timeRequired"]), (1172, "PT6M"))
        self.assertEqual(data["articleSection"], "Data & AI")
        self.assertEqual(data["mainEntityOfPage"],
                         {"@type": "WebPage", "@id": f"{SITE}/blog/ant-colony-live.html"})

    def test_block_keeps_the_files_indentation(self):
        self.assertIn(' <script type="application/ld+json">\n {\n   "@context"', self.head)

    def test_breadcrumb_is_added_after_it(self):
        head = self.head
        self.assertLess(head.index('"BlogPosting"'), head.index('"BreadcrumbList"'))

    def test_nothing_left_for_a_person_but_the_absent_elements(self):
        missing = {field for field, _msg in gph.head_findings(self.head, post())}
        # The fixture leaves out lines only a person writes.
        self.assertNotIn("og:image:width", missing)
        self.assertNotIn("hero-preload", missing)
        self.assertNotIn("analytics", missing)
        self.assertIn("twitter:title", missing)


class SharedPageHead(unittest.TestCase):
    """The rules a page in the site's root shares with the posts."""

    PAGE = ('<!DOCTYPE html>\n<html lang="en-GB">\n<head>\n  <meta charset="UTF-8">\n'
            '  <script>(function(){var d=document.documentElement,t;try{t=localStorage.getItem('
            "'kr-theme');}catch(e){}if(!t)t='dark';d.setAttribute('data-theme',t);})();</script>\n"
            '  <link rel="preload" as="image" href="/img/a.webp" fetchpriority="high">\n'
            '  <link rel="stylesheet" href="/style.min.css?v=1">\n  <title>x</title>\n</head>\n'
            '<body></body>\n</html>\n')

    def run_rules(self, text, preloads=True):
        page = gph.Page(text, None, prefix='/', preloads=preloads)
        changed = [name for name, rule in gph.PAGE_RULES if rule(page)]
        return page.text, changed

    def test_boot_and_preloads_are_written_with_root_urls(self):
        new, changed = self.run_rules(self.PAGE)
        self.assertEqual(changed, ["theme-boot", "font+data-preload"])
        self.assertIn('  <script>' + gph.THEME_BOOT[len('<script>'):] + '\n', new)
        self.assertIn('  <link rel="stylesheet" href="/style.min.css?v=1">\n'
                      '  <link rel="preload" as="font" type="font/woff2" '
                      'href="/fonts/vendor/lora-var.woff2" crossorigin>\n', new)
        self.assertIn('  <link rel="preload" as="fetch" href="/data/posts.json" crossorigin>\n', new)
        self.assertEqual(self.run_rules(new)[1], [])

    def test_a_page_without_preloads_gets_only_the_boot_script(self):
        new, changed = self.run_rules(self.PAGE, preloads=False)
        self.assertEqual(changed, ["theme-boot"])
        self.assertNotIn('as="font"', new)

    def test_the_exempt_pages_exist(self):
        for name in gph.PAGES_WITHOUT_PRELOADS | gph.PAGES_WITHOUT_HEAD:
            self.assertTrue((gph.ROOT / name).is_file(), name)


class TabIndentedHead(unittest.TestCase):
    def test_inserted_lines_take_the_anchor_indent(self):
        tabbed = OLD_POST.replace("\n <meta", "\n\t<meta")
        new, _changed = gph.canonicalise(tabbed, post())
        self.assertIn('\t<meta property="og:image:width" content="1200">', new)
        self.assertIn('\t<meta property="og:site_name" content="Ken Reid">', new)


class DateModified(unittest.TestCase):
    def test_falls_back_to_the_publication_date(self):
        new, _changed = gph.canonicalise(OLD_POST, post())
        self.assertEqual(blogposting(new)["dateModified"], "2026-07-19")
        self.assertNotIn("article:modified_time", new)

    def test_comes_from_updated_and_goes_when_it_does(self):
        updated = post(updated="2026-09-01")
        new, _changed = gph.canonicalise(OLD_POST, updated)
        self.assertEqual(blogposting(new)["dateModified"], "2026-09-01")
        self.assertIn('<meta property="article:modified_time" content="2026-09-01">', new)
        again, changed = gph.canonicalise(new, post())
        self.assertIn("open-graph", changed)
        self.assertNotIn("article:modified_time", again)

    def test_bad_updated_is_reported(self):
        for value, words in (("2026-9-1", "not a YYYY-MM-DD"), ("2026-07-01", "before")):
            found = dict(gph.post_findings(post(updated=value)))
            self.assertIn(words, found.get("updated", ""), value)


class Helpers(unittest.TestCase):
    def test_series_slug_matches_the_runtime(self):
        # seriesPageHref() in js/shared-components.js: quotes dropped, runs
        # of anything else collapse to one hyphen.
        self.assertEqual(gph.sitelib.series_page("Algorithms, Live"), "series-algorithms-live.html")
        self.assertEqual(gph.sitelib.series_page("Ken’s \"Best\" Bits!"), "series-kens-best-bits.html")

    def test_no_string_can_close_the_script(self):
        block = gph.ld_block({"headline": "a </script><script>alert(1)"})
        self.assertNotIn("</script><script>", block)
        self.assertEqual(json.loads(block.split("\n", 1)[1].rsplit("\n", 1)[0])["headline"],
                         "a </script><script>alert(1)")

    def test_a_new_posts_head_is_already_canonical(self):
        # The scaffold a new post starts from is a fixed point of --fix.
        page = ('<!DOCTYPE html>\n<html lang="en-GB">\n' + gph.render_head(post())
                + '\n<body>\n<header class="kr-opener" style="--kr-opener-img: '
                'url(/blog/img/antcolony/antcolony-hero.webp);"></header>\n</body>\n</html>\n')
        new, changed = gph.canonicalise(page, post())
        self.assertEqual(changed, [])
        self.assertEqual(gph.head_findings(gph.head_of(new), post()), [])

    def test_homepage_defines_what_posts_point_at(self):
        self.assertLessEqual({gph.PERSON_ID, gph.WEBSITE_ID}, gph.homepage_ids())


if __name__ == "__main__":
    unittest.main()
