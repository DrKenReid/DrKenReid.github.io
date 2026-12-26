"""What a page asks other sites for is pinned, and the privacy page says so.

privacy.html once said that every script and style came from this site,
while posts with code or equations fetched theirs from jsDelivr. These
cases read the tracked pages and hold the two together:

  - a script or stylesheet from another site is loaded by one of the two
    loader files, which give each file an integrity hash;
  - every language a published post highlights has its hash;
  - every site a page contacts without a click is named on privacy.html.

Run from the repo root:
    python -m unittest tests.test_third_party -v
"""

import re
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / ".github" / "scripts"))
import sitelib  # noqa: E402

LOADERS = ("js/prism-loader.js", "js/katex-loader.js")
# Embeds that load with the page and ship their own unversioned script,
# which no hash can hold: named on privacy.html instead.
EMBED_SCRIPTS = {"www.instagram.com", "embed.bsky.app"}
# How privacy.html names a host it does not spell out.
NAMED_AS = {"cdn.jsdelivr.net": "jsDelivr", "www.instagram.com": "Instagram"}


def tracked(pattern):
    return [p for p in sitelib.tracked(pattern) if p.is_file()]


def read(path):
    return path.read_text(encoding="utf-8")


def core_list(name):
    """The strings of the array or object `name` in shared-components.js."""
    body = re.search(r"var %s = ([\[{].*?[\]}]);" % name, read(ROOT / "js/shared-components.js"), re.S)[1]
    return body


class Pinned(unittest.TestCase):
    def test_every_loader_file_has_a_hash(self):
        for name in LOADERS:
            src = read(ROOT / name)
            hashes = dict(re.findall(r"'([\w./-]+)': '(sha384-[A-Za-z0-9+/]{64})'", src))
            self.assertGreaterEqual(len(hashes), 3, name)
            self.assertIn("crossOrigin = 'anonymous'", src, name)
            for used in re.findall(r"(?:fetchFile|point)\([^'\n]*'([\w./-]+)'", src):
                self.assertIn(used, hashes, name)

    def test_nothing_else_loads_a_script_or_stylesheet_from_a_cdn(self):
        for path in tracked("*.html") + tracked("js/*.js"):
            name = path.relative_to(ROOT).as_posix()
            if name in LOADERS or name == "js/analytics.js":
                continue
            self.assertNotRegex(read(path), r"cdn\.jsdelivr|unpkg\.com|cdnjs\.", name)

    def test_every_language_a_post_highlights_has_a_hash(self):
        have = set(re.findall(r"'components/prism-([\w-]+)\.min\.js'", read(ROOT / LOADERS[0])))
        have |= set(re.findall(r"'([\w-]+)'", core_list("KR_PRISM_CORE")))
        alias = dict(re.findall(r"(\w+): '([\w-]+)'", core_list("KR_PRISM_ALIASES")))
        for path in tracked("blog/*.html"):
            for lang in re.findall(r'<code class="[^"]*\blanguage-([\w-]+)', read(path)):
                self.assertIn(alias.get(lang, lang), have, path.name)


class Disclosed(unittest.TestCase):
    def test_every_site_a_page_contacts_by_itself_is_named(self):
        policy = read(ROOT / "privacy.html")
        found = {"cdn.jsdelivr.net"}
        for path in tracked("*.html"):
            if path.name == "privacy.html":
                continue
            html = re.sub(r"<pre\b.*?</pre>", "", read(path), flags=re.S)
            for host in re.findall(r'<(?:iframe|script)\b[^>]*\ssrc="https?://([^/"]+)', html):
                found.add(host)
        self.assertLessEqual(EMBED_SCRIPTS, found, "an embed has gone: update EMBED_SCRIPTS and privacy.html")
        for host in sorted(found):
            self.assertIn(NAMED_AS.get(host, host), policy, host)


if __name__ == "__main__":
    unittest.main()
