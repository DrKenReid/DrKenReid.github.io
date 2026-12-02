"""apply_post_opener.py: the phone-size hero the opener names.

A phone shows the opener as a tall box and scales the photograph by its
height, so the small file is the picture cut to its middle 4:5 column and
no taller than SMALL_HEIGHT, never enlarged. These cases pin the sizes, the
file names (a gallery hero's goes where the gallery's rendition checks do
not look) and the property the opener writes.

Run from the repo root:
    python -m unittest discover -s tests -v
"""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / ".github" / "scripts"))
import apply_post_opener as apo  # noqa: E402


class SmallSize(unittest.TestCase):
    def test_a_landscape_hero_is_cut_to_a_column_at_its_own_height(self):
        # 1200 x 798: not taller than SMALL_HEIGHT, so no scaling; the
        # middle 4:5 of it is 638 wide.
        self.assertEqual(apo.small_size(1200, 798), (638, 798))

    def test_a_tall_landscape_hero_is_scaled_down_first(self):
        w, h = apo.small_size(1920, 1277)
        self.assertEqual(h, apo.SMALL_HEIGHT)
        self.assertEqual(w, round(apo.SMALL_HEIGHT * apo.SMALL_ASPECT))

    def test_a_portrait_hero_keeps_its_width(self):
        # Already narrower than a 4:5 column: only scaled to the height.
        w, h = apo.small_size(1201, 1804)
        self.assertEqual(h, apo.SMALL_HEIGHT)
        self.assertLess(w / h, apo.SMALL_ASPECT)

    def test_never_larger_than_the_source(self):
        for size in ((1001, 300), (1600, 474), (1200, 798), (3200, 1200), (1920, 1277)):
            w, h = apo.small_size(*size)
            self.assertLessEqual(w, size[0])
            self.assertLessEqual(h, size[1])


class SmallName(unittest.TestCase):
    def test_a_gallery_hero_goes_beside_the_hero_folder(self):
        self.assertEqual(apo.small_hero_url("/img/photography/hero/135.webp"),
                         "/img/photography/opener/135.webp")

    def test_any_other_hero_gets_a_neighbour(self):
        self.assertEqual(apo.small_hero_url("/blog/img/pso/pso-hero.webp"),
                         "/blog/img/pso/pso-hero-s.webp")
        self.assertEqual(apo.small_hero_url("/blog/img/debt_total_curve.png"),
                         "/blog/img/debt_total_curve-s.webp")


class OpenerProperty(unittest.TestCase):
    POST = {"date": "2026-01-02", "category": "Data", "excerpt": "x", "readMinutes": 3}

    def test_the_second_property_follows_the_first(self):
        html = apo.build_opener(self.POST, "/img/photography/hero/1.webp", "Title",
                                small="/img/photography/opener/1.webp")
        self.assertIn('style="--kr-opener-img: url(/img/photography/hero/1.webp); '
                      '--kr-opener-img-s: url(/img/photography/opener/1.webp);"', html)

    def test_without_a_small_file_the_opener_is_as_it_was(self):
        html = apo.build_opener(self.POST, "/img/photography/hero/1.webp", "Title")
        self.assertIn('style="--kr-opener-img: url(/img/photography/hero/1.webp);"', html)
        self.assertNotIn("kr-opener-img-s", html)


if __name__ == "__main__":
    unittest.main()
