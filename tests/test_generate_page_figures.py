"""generate_page_figures: the counts baked into the pages.

Run from the repo root:
    python -m unittest tests.test_generate_page_figures -v
"""

import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / ".github" / "scripts"))
import generate_page_figures as gpf  # noqa: E402

COUNTS = {"posts": 86, "words": 211937, "photos": 744, "books": 610, "rated": 607,
          "reviews": 261, "quotes": 571, "scrobbles": 50305, "citations": 191}


def about(scrobbles="50K", posts="86"):
    cells = {"books": "610", "photos": "744", "posts": posts, "words": "211K",
             "scrobbles": scrobbles, "citations": "191"}
    return "\r\n".join('<dd class="v" data-about-stat="%s">%s</dd>' % kv for kv in cells.items())


class Wording(unittest.TestCase):
    def test_each_rounding(self):
        self.assertEqual(gpf.thousands(211937), "211K")
        self.assertEqual(gpf.thousands_plus(211937), "211K+")
        self.assertEqual(gpf.tenths_plus(50305), "50.3K+")
        self.assertEqual(gpf.tenths_plus(50040), "50K+")  # JavaScript prints 50, not 50.0
        self.assertEqual(gpf.shown_number("50.3K+"), 50300)


class Filling(unittest.TestCase):
    def test_a_current_page_is_left_alone(self):
        self.assertEqual(gpf.fill("about.html", about(), COUNTS), (about(), []))

    def test_a_stale_figure_is_named_and_replaced_and_newlines_stay(self):
        fresh, stale = gpf.fill("about.html", about(posts="72"), COUNTS)
        self.assertEqual(fresh, about())
        self.assertEqual(len(stale), 1)
        self.assertIn("'72', not '86'", stale[0])

    def test_scrobbles_may_lag_and_nothing_else(self):
        self.assertEqual(gpf.fill("about.html", about(scrobbles="48K"), COUNTS)[1], [])
        self.assertEqual(len(gpf.fill("about.html", about(scrobbles="47K"), COUNTS)[1]), 1)
        self.assertEqual(len(gpf.fill("about.html", about(scrobbles="51K"), COUNTS)[1]), 1)

    def test_a_missing_element_is_an_error(self):
        with self.assertRaises(SystemExit):
            gpf.fill("about.html", about().replace("citations", "cites"), COUNTS)


if __name__ == "__main__":
    unittest.main()
