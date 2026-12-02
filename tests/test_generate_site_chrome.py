"""generate_site_chrome.py: what it reads from a page, where it writes, and
that the tracked pages are current.

The markup itself comes from js/shared-components.js under Node, so these
cases pin the parts that belong to the script: reading a page's own
renderHeader options, working out the footer's prefix and share button,
placing the marker pairs, keeping a file's line endings, ignoring the
copyright year when checking, and refusing a page it cannot write for.

Run from the repo root:
    python -m unittest discover -s tests -v
"""

import shutil
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / ".github" / "scripts"))
import generate_site_chrome as gsc  # noqa: E402

PAGE = """<!DOCTYPE html>
<html lang="en-GB">
<head><title>x</title></head>
<body>
 <div id="header-section"></div>
 <main id="main-content"><div class="blog-post">text</div></main>
 <div id="footer-section"></div>
 <script src="../js/shared-components.js"></script>
 <script>renderHeader('header-section', { basePath: '../', active: 'blog', blogChild: 'series-index' });
renderFooter('footer-section');</script>
</body>
</html>
"""


class Reading(unittest.TestCase):
    def test_options_come_from_the_pages_own_call(self):
        facts = gsc.PageFacts("blog/x.html", PAGE)
        self.assertEqual(facts.nav, {"basePath": "../", "active": "blog", "blogChild": "series-index"})
        self.assertEqual(facts.problems, [])

    def test_a_post_has_the_root_one_folder_up_and_no_share_button(self):
        facts = gsc.PageFacts("blog/x.html", PAGE)
        self.assertEqual((facts.prefix, facts.share), ("../", False))

    def test_a_top_level_page_is_dot_slash_and_has_the_share_button(self):
        text = (PAGE.replace('class="blog-post"', 'class="plain"').replace("'../'", "'/'"))
        facts = gsc.PageFacts("about.html", text)
        self.assertEqual((facts.prefix, facts.share), ("./", True))

    def test_a_declared_root_wins_wherever_the_page_lives(self):
        text = PAGE.replace('<html lang="en-GB">', '<html lang="en-GB" data-kr-root="/">').replace(
            'class="blog-post"', 'class="x"').replace("'../'", "'/'")
        facts = gsc.PageFacts("404.html", text)
        self.assertEqual(facts.prefix, "/")
        self.assertEqual(facts.problems, [])

    def test_a_class_that_only_starts_like_the_post_class_is_not_a_post(self):
        text = PAGE.replace('class="blog-post"', 'class="blog-post-meta"').replace("'../'", "'/'")
        self.assertTrue(gsc.PageFacts("about.html", text).share)

    def test_a_post_without_the_post_class_is_refused(self):
        facts = gsc.PageFacts("blog/x.html", PAGE.replace('class="blog-post"', 'class="plain"'))
        self.assertTrue(any("no .blog-post or .story-post" in p for p in facts.problems))

    def test_a_call_in_prose_is_not_a_call(self):
        text = PAGE.replace("text</div>", "<code>renderHeader('header-section', { basePath: '/' })</code></div>")
        facts = gsc.PageFacts("blog/x.html", text)
        self.assertEqual(facts.nav["basePath"], "../")
        self.assertEqual(facts.problems, [])

    def test_a_hand_written_skip_link_outside_the_markers_is_an_error(self):
        text = PAGE.replace("<body>\n", '<body>\n <a class="skip-link" href="#main-content">Skip</a>\n')
        facts = gsc.PageFacts("blog/x.html", text)
        self.assertTrue(any("skip link of its own" in p for p in facts.problems))
        baked = gsc.render_page(text, "blog/x.html", '<a class="skip-link" href="#main-content">Skip</a>', "<footer></footer>", 991)
        self.assertEqual(len(gsc.PageFacts("blog/x.html", baked).problems), 1)

    def test_the_skip_link_inside_the_markers_is_the_baked_one(self):
        baked = gsc.render_page(PAGE, "blog/x.html", '<a class="skip-link" href="#main-content">Skip</a><header></header>',
                                "<footer></footer>", 991)
        self.assertEqual(gsc.PageFacts("blog/x.html", baked).problems, [])

    def test_one_slot_without_the_other_is_an_error(self):
        facts = gsc.PageFacts("about.html", PAGE.replace('<div id="footer-section"></div>', ""))
        self.assertTrue(any("only one of the two slots" in p for p in facts.problems))

    def test_a_page_without_slots_or_call_is_not_a_chrome_page(self):
        self.assertFalse(gsc.PageFacts("offline.html", "<html><body><p>hi</p></body></html>").is_chrome_page())

    def test_an_option_the_builder_does_not_read_is_an_error(self):
        facts = gsc.PageFacts("about.html", PAGE.replace("active: 'blog'", "colour: 'red'"))
        self.assertTrue(any("'colour'" in p for p in facts.problems))


class Writing(unittest.TestCase):
    def render(self, text, header="<header>H</header>", footer="<footer>F</footer>"):
        return gsc.render_page(text, "blog/x.html", header, footer, 991)

    def test_an_empty_slot_gets_its_markers_and_the_markup(self):
        out = self.render(PAGE)
        self.assertIn(' <div id="header-section">\n <!-- BEGIN site-header -->\n <header>H</header>\n', out)
        self.assertIn(" <!-- END site-header -->\n </div>\n", out)
        self.assertIn(' <div id="footer-section">\n <!-- BEGIN site-footer -->\n <footer>F</footer>\n', out)

    def test_the_menu_layout_line_follows_the_header_inside_the_markers(self):
        out = self.render(PAGE)
        line = gsc.layout_line(991)
        self.assertIn("window.innerWidth<=991", line)
        self.assertIn("<header>H</header>\n %s\n <!-- END site-header -->" % line, out)

    def test_a_second_run_changes_nothing(self):
        once = self.render(PAGE)
        self.assertEqual(self.render(once), once)

    def test_new_markup_replaces_old_inside_the_markers_only(self):
        once = self.render(PAGE)
        twice = self.render(once, header="<header>NEW</header>")
        self.assertIn("<header>NEW</header>", twice)
        self.assertNotIn("<header>H</header>", twice)
        self.assertIn('<main id="main-content">', twice)

    def test_a_slot_that_is_neither_empty_nor_marked_is_refused(self):
        text = PAGE.replace('<div id="header-section"></div>', '<div id="header-section"><p>by hand</p></div>')
        with self.assertRaises(SystemExit):
            self.render(text)

    def test_the_marker_comments_name_neither_a_file_nor_a_tool(self):
        out = self.render(PAGE)
        for line in out.splitlines():
            if "BEGIN site-" in line or "END site-" in line:
                self.assertRegex(line.strip(), r"^<!-- (BEGIN|END) site-(header|footer) -->$")


class Checking(unittest.TestCase):
    def test_the_year_alone_does_not_make_a_page_stale(self):
        a = "<p>Copyright &copy; 2026 Ken Reid.</p>"
        b = "<p>Copyright &copy; 2027 Ken Reid.</p>"
        self.assertTrue(gsc.same_but_year(a, b))
        self.assertFalse(gsc.same_but_year(a, b.replace("Ken Reid", "Someone Else")))

    def test_line_endings_are_read_and_kept(self):
        with tempfile.TemporaryDirectory() as tmp:
            page = Path(tmp) / "page.html"
            page.write_bytes(PAGE.replace("\n", "\r\n").encode("utf-8"))
            text, newline = gsc.read_preserving_newlines(page)
            self.assertEqual(newline, "\r\n")
            self.assertNotIn("\r", text)
            page.write_bytes(PAGE.encode("utf-8"))
            self.assertEqual(gsc.read_preserving_newlines(page)[1], "\n")

    def test_the_breakpoint_is_site_js_s(self):
        self.assertEqual(gsc.breakpoint(), 991)


@unittest.skipUnless(shutil.which("node"), "needs Node, as tests/js does")
class Tracked(unittest.TestCase):
    def test_every_tracked_page_has_its_header_and_footer_baked(self):
        built, problems = gsc.build(2026)
        self.assertEqual(problems, [])
        stale = [rel for _p, rel, text, fresh, _nl in built if not gsc.same_but_year(text, fresh)]
        self.assertEqual(stale, [], "run: python .github/scripts/generate_site_chrome.py")
        self.assertGreater(len(built), 100)

    def test_the_pages_without_slots_are_left_alone(self):
        rels = {rel for _p, rel, *_ in gsc.build(2026)[0]}
        for page in ("offline.html", "slideshow.html"):
            self.assertNotIn(page, rels)


if __name__ == "__main__":
    unittest.main()
