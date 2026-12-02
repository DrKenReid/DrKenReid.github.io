"""generate_publications.py: the order, the markup and the refusals.

The publication list and its JSON-LD are both written from
data/publications.json. These cases pin the parts that are easy to break
without noticing: the Selected choice and order, the marker regex (one block name is
a prefix of the other), the escaping, the newline style of the page, the
validation that stops a half-refreshed JSON reaching the page, the count
on the All button, and the sizes stated for the site's own PDFs.

Run from the repo root:
    python -m unittest discover -s tests -v
"""

import contextlib
import io
import json
import re
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / ".github" / "scripts"))
import generate_publications as gp  # noqa: E402

SCHOLAR = "https://scholar.google.com/citations?view_op=view_citation&citation_for_view="


def paper(pid, year, citations, authors, **extra):
    """A valid entry; the live key and post are real ones so validate() passes."""
    p = {
        "id": "u:" + pid, "title": "Paper " + pid, "authors": authors, "etAl": False,
        "venue": "Venue " + pid, "venueShort": None, "year": year, "citations": citations,
        "url": SCHOLAR + "u:" + pid, "doi": None, "pdf": None,
        "firstAuthor": authors[0] in gp.KEN_NAMES, "live": "pub:hybrid", "post": None,
    }
    p.update(extra)
    return p


def dataset(pubs, total=None, cited=2, recent=0):
    return {
        "scholar": {"profile": "https://scholar.google.com/citations?user=u",
                    "citations": sum(p["citations"] for p in pubs) if total is None else total},
        "selected": {"mostCited": cited, "mostRecent": recent},
        "publications": pubs,
    }


PAGE = """<head>
  <!-- BEGIN publications-jsonld: generated -->
  <!-- END publications-jsonld -->
</head>
<body>
    <!-- BEGIN publications: generated -->
    stale
    <!-- END publications -->
</body>
"""


class Order(unittest.TestCase):
    pubs = [
        paper("a", 2026, 1, ["X Other", "KN Reid"]),
        paper("b", 2023, 66, ["X Other", "K Reid"]),
        paper("c", 2019, 11, ["KN Reid", "X Other"]),
        paper("d", 2021, 9, ["KN Reid"]),
        paper("e", 2016, 9, ["KN Reid"]),
    ]

    def ids(self, pubs, **kw):
        order, shown = gp.selected_order(dataset(pubs, **kw), pubs)
        return [p["id"][2:] for p in order], shown

    def test_selected_is_the_most_cited_plus_the_newest(self):
        # b and c by citations, a as the newest; the selection by citations,
        # then the rest newest first
        self.assertEqual(self.ids(self.pubs, cited=2, recent=1), (["b", "c", "a", "d", "e"], 3))

    def test_a_paper_both_cited_and_new_counts_once(self):
        pubs = self.pubs + [paper("f", 2026, 70, ["KN Reid"], date="2026-06")]
        self.assertEqual(self.ids(pubs, cited=1, recent=1), (["f", "a", "b", "d", "c", "e"], 1))

    def test_citation_ties_go_to_the_newer_paper(self):
        # d (2021) and e (2016) both have 9
        self.assertEqual(self.ids(self.pubs, cited=4)[0][:4], ["b", "c", "d", "e"])

    def test_date_orders_papers_within_a_year(self):
        pubs = [paper("x", 2022, 1, ["KN Reid"], date="2022-03"),
                paper("y", 2022, 5, ["KN Reid"], date="2022-07-09"),
                paper("z", 2022, 5, ["KN Reid"])]
        self.assertEqual([p["id"] for p in gp.year_order(pubs)], ["u:y", "u:x", "u:z"])

    def test_year_order_is_stable(self):
        same = [paper("x", 2022, 1, ["KN Reid"]), paper("y", 2022, 5, ["KN Reid"])]
        self.assertEqual([p["id"] for p in gp.year_order(same)], ["u:x", "u:y"])


class Markup(unittest.TestCase):
    def test_ken_is_bold_and_et_al_does_not_break(self):
        p = paper("a", 2020, 0, ["J Han", "K Reid"], etAl=True)
        self.assertEqual(gp.authors_html(p), "J Han, <strong>K Reid</strong>, et&nbsp;al.")

    def test_meta_links_and_badge(self):
        p = paper("a", 2021, 1, ["KN Reid"], venueShort="GECCO '21", doi="10.1/x",
                  post="blog/factorio-live.html")
        meta = gp.meta_html(p)
        self.assertIn('<abbr class="ds-pub-venue" title="Venue a">GECCO \'21</abbr>', meta)
        self.assertIn(">1 citation<", meta)
        self.assertIn('href="https://doi.org/10.1/x"', meta)
        self.assertIn('href="/blog/factorio-live.html">Watch it run', meta)
        self.assertNotIn("PDF", meta)

    def test_no_badge_for_an_uncited_paper(self):
        self.assertNotIn("ds-citation-badge", gp.meta_html(paper("a", 2026, 0, ["KN Reid"])))

    def test_papers_past_the_selection_are_marked(self):
        pubs = Order.pubs
        lines = gp.list_lines(dataset(pubs, cited=1, recent=1), pubs)
        rows = [ln for ln in lines if "<li " in ln]
        self.assertEqual(len(rows), 5)
        self.assertEqual(sum("data-pub-more" in r for r in rows), 3)
        self.assertIn('data-live="pub:hybrid"', rows[0])

    def test_the_all_view_says_how_many_papers_it_holds(self):
        # "All, by year" did not say it held more than Selected showed.
        pubs = Order.pubs
        toolbar = "\n".join(gp.list_lines(dataset(pubs, cited=1, recent=1), pubs)[:8])
        self.assertIn('data-pub-sort="year"', toolbar)
        self.assertIn(">All 5, by year</button>", toolbar)

    def test_a_pdf_this_site_serves_states_its_size(self):
        thesis = gp.ROOT / "docs" / "KenReidThesis.pdf"
        label = gp.size_label(thesis.stat().st_size)
        for url in (gp.SITE + "/docs/KenReidThesis.pdf", "/docs/KenReidThesis.pdf"):
            with self.subTest(url=url):
                meta = gp.meta_html(paper("t", 2019, 1, ["KN Reid"], pdf=url))
                self.assertIn(">PDF (%s)</a>" % label, meta)
        meta = gp.meta_html(paper("a", 2021, 1, ["KN Reid"], pdf="https://arxiv.org/pdf/1"))
        self.assertIn(">PDF</a>", meta)

    def test_each_row_has_a_copy_citation_button(self):
        p = paper("a", 2021, 1, ["X Other", "KN Reid"], title="A & B <c>.", venue="Venue \"a\"", doi="10.1/x")
        self.assertEqual(gp.citation_text(p), 'X Other, KN Reid (2021). A & B <c>. Venue "a". https://doi.org/10.1/x')
        button = gp.copy_button_html(p)
        self.assertIn('data-kr-copy="X Other, KN Reid (2021). A &amp; B &lt;c&gt;. Venue &quot;a&quot;. https://doi.org/10.1/x"', button)
        self.assertIn(">Copy citation</button>", button)
        self.assertIn('aria-label="Copy citation for A &amp; B &lt;c&gt;."', button)
        pubs = Order.pubs
        lines = gp.list_lines(dataset(pubs), pubs)
        self.assertEqual(sum("data-kr-copy" in ln for ln in lines), len(pubs))

    def test_citation_without_a_doi_ends_on_the_scholar_page_and_marks_et_al(self):
        p = paper("b", 2020, 0, ["J Han"], etAl=True)
        self.assertEqual(gp.citation_text(p), "J Han, et al. (2020). Paper b. Venue b. " + p["url"])

    def test_size_label(self):
        self.assertEqual([gp.size_label(n) for n in (300, 26329, 999_499, 6_658_553, 12_000_000)],
                         ["1 KB", "26 KB", "999 KB", "6.7 MB", "12.0 MB"])

    def test_jsonld_parses_and_names_ken(self):
        p = paper("a", 2020, 0, ["X Other", "KN Reid"], title="A </script> title")
        lines = gp.jsonld_lines([p])
        body = "\n".join(lines[1:-1])
        self.assertNotIn("</script>", body)
        doc = json.loads(body)
        authors = doc["itemListElement"][0]["item"]["author"]
        self.assertEqual(authors[1], {"@type": "Person", "name": "KN Reid", "@id": gp.PERSON_ID})
        self.assertNotIn("@id", authors[0])
        self.assertEqual(doc["itemListElement"][0]["item"]["headline"], "A </script> title")

    def test_jsonld_type_and_date_follow_kind_and_date(self):
        pubs = [paper("t", 2019, 1, ["KN Reid"], kind="thesis", date="2019-07-31"),
                paper("p", 2018, 0, ["KN Reid"])]
        doc = json.loads("\n".join(gp.jsonld_lines(pubs)[1:-1]))
        items = [e["item"] for e in doc["itemListElement"]]
        self.assertEqual([(i["@type"], i["datePublished"]) for i in items],
                         [("Thesis", "2019-07-31"), ("ScholarlyArticle", "2018")])


class Blocks(unittest.TestCase):
    def test_short_name_does_not_match_the_longer_one(self):
        self.assertEqual(len(gp.block_re("publications").findall(PAGE)), 1)
        self.assertEqual(len(gp.block_re("publications-jsonld").findall(PAGE)), 1)

    def test_render_is_idempotent_and_keeps_indentation(self):
        pubs = Order.pubs
        once = gp.render(PAGE, dataset(pubs), pubs)
        self.assertEqual(gp.render(once, dataset(pubs), pubs), once)
        self.assertNotIn("stale", once)
        self.assertIn('\n    <ol class="ds-pub-list"', once)
        self.assertIn('\n  <script type="application/ld+json">', once)

    def test_missing_marker_is_an_error(self):
        pubs = Order.pubs
        with self.assertRaises(SystemExit):
            gp.render(PAGE.replace("<!-- END publications -->", ""), dataset(pubs), pubs)


class Validation(unittest.TestCase):
    def errors(self, pubs, **kw):
        return gp.validate(dataset(pubs, **kw), pubs)

    def test_valid(self):
        self.assertEqual(self.errors(Order.pubs), [])

    def test_first_author_flag_must_match_the_list(self):
        errs = self.errors([paper("a", 2020, 0, ["X Other", "KN Reid"], firstAuthor=True)], cited=1)
        self.assertTrue(any("firstAuthor" in e for e in errs), errs)

    def test_unknown_sketch_and_post(self):
        errs = self.errors([paper("a", 2020, 0, ["KN Reid"], live="pub:nope",
                                  post="blog/nope.html")], cited=1)
        self.assertTrue(any("no sketch" in e for e in errs), errs)
        self.assertTrue(any("not in data/posts.json" in e for e in errs), errs)

    def test_url_must_be_the_papers_own(self):
        errs = self.errors([paper("a", 2020, 0, ["KN Reid"], url=SCHOLAR + "u:zzz")], cited=1)
        self.assertTrue(any("url" in e for e in errs), errs)

    def test_total_below_the_papers_sum(self):
        errs = self.errors([paper("a", 2020, 10, ["KN Reid"])], total=5, cited=1)
        self.assertTrue(any("below the papers' own sum" in e for e in errs), errs)

    def test_a_boolean_is_not_a_count(self):
        errs = self.errors([paper("a", 2020, True, ["KN Reid"])], total=1, cited=1)
        self.assertTrue(any("citations: expected integer" in e for e in errs), errs)

    def test_venue_label_carries_no_year(self):
        # The year is printed beside it: "GECCO '21 · 2021" said it twice.
        for label in ("GECCO '21", "CEEC 2018"):
            with self.subTest(label=label):
                errs = self.errors([paper("a", 2020, 0, ["KN Reid"], venueShort=label)], cited=1)
                self.assertTrue(any("venueShort" in e for e in errs), errs)
        self.assertEqual(self.errors([paper("a", 2020, 0, ["KN Reid"], venueShort="GECCO")],
                                     cited=1), [])

    def test_selection_counts_are_bounded(self):
        errs = self.errors([paper("a", 2020, 0, ["KN Reid"])], cited=2)
        self.assertTrue(any("selected.mostCited (2)" in e for e in errs), errs)
        errs = self.errors([paper("a", 2020, 0, ["KN Reid"])], cited=0, recent=0)
        self.assertTrue(any("picks no papers" in e for e in errs), errs)

    def test_doi_must_be_bare(self):
        errs = self.errors([paper("a", 2020, 0, ["KN Reid"], doi="https://doi.org/10.1/x")], cited=1)
        self.assertTrue(any("doi" in e for e in errs), errs)

    def test_a_pdf_on_this_site_must_be_in_the_repository(self):
        errs = self.errors([paper("a", 2020, 0, ["KN Reid"], pdf=gp.SITE + "/docs/nope.pdf")], cited=1)
        self.assertTrue(any("not in the repository" in e for e in errs), errs)


class StatedSizes(unittest.TestCase):
    """A link to one of the site's own PDFs that states a size states the
    file's size. The generator measures the publication rows; the thesis
    block's link is typed by hand, and a replaced PDF would leave it
    claiming the old size."""

    LINK = r'<a [^>]*href="(?:%s)?/(docs/[^"#?]+\.pdf)"[^>]*>(.*?)</a>'

    def test_every_stated_size_is_the_files(self):
        pages = [gp.PAGE, gp.ROOT / "contact.html"]
        found = 0
        for page in pages:
            text = page.read_text(encoding="utf-8")
            for rel, label in re.findall(self.LINK % re.escape(gp.SITE), text, re.S):
                size = re.search(r"\d+(?:\.\d)? [KM]B", label)
                if not size:
                    continue
                found += 1
                with self.subTest(page=page.name, file=rel):
                    self.assertEqual(size.group(0), gp.size_label((gp.ROOT / rel).stat().st_size))
        self.assertGreaterEqual(found, 2, "the thesis links should state their size")


class NewlineStyle(unittest.TestCase):
    """main() keeps the page's own newlines, and --check ignores them."""

    def test_crlf_page_stays_crlf(self):
        pubs = Order.pubs
        with tempfile.TemporaryDirectory() as tmp:
            page, data = Path(tmp) / "page.html", Path(tmp) / "pubs.json"
            page.write_bytes(PAGE.replace("\n", "\r\n").encode("utf-8"))
            data.write_text(json.dumps(dataset(pubs)), encoding="utf-8")
            saved = gp.PAGE, gp.DATA
            gp.PAGE, gp.DATA = page, data
            try:
                with contextlib.redirect_stdout(io.StringIO()):
                    self.assertEqual(gp.main(["--check"]), 1)
                    self.assertEqual(gp.main([]), 0)
                    self.assertEqual(gp.main(["--check"]), 0)
            finally:
                gp.PAGE, gp.DATA = saved
            raw = page.read_bytes()
            self.assertNotIn(b"\n", raw.replace(b"\r\n", b""))


if __name__ == "__main__":
    unittest.main()
