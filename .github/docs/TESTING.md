# Testing

The site has no build server, so everything a build would guarantee is a
check instead: a script that reads the tree and fails when something is
stale, broken or missing. They run in one order from one list,
`CHECKS` in `.github/scripts/run_checks.py`, and the same list runs in
CI on every push to `master` and every pull request
(`.github/workflows/site-checks.yml`). (The essay:
[My Website Has a Test Suite](https://www.kenreid.co.uk/blog/my-website-has-a-test-suite.html).)

## Running them

```sh
python .github/scripts/run_checks.py               # every static check
python .github/scripts/run_checks.py --fix         # regenerate what is stale, then check
python .github/scripts/run_checks.py --browser     # add the three browser suites
python .github/scripts/run_checks.py --only feed   # one check (comma-separate, or repeat)
python .github/scripts/run_checks.py --fast        # the pre-commit subset
python .github/scripts/run_checks.py --list        # the plan, with each check's flags
```

Each check prints one line as it finishes, a failing one prints the tail
of its own output, and the run ends with a timing table. Every check is
also a script you can run on its own; the command is in the table below.

**Read a failure from the top.** The list is in dependency order, so one
cause fails every check downstream of it: an edited post fails
`read-times`, then `opener` (the kicker prints the read time), then
`post-head` (the JSON-LD carries the word count). The first red line is
the one to fix, and `--fix` usually is the fix.

**What `--fix` does.** It walks the list once, top to bottom. For each
check with a generator it runs the check, and runs the generator only if
the check fails; then it runs every check again. A current output is
never rewritten, so `--fix` on a clean tree changes nothing. To force one
generator, run its script directly.

**Before every commit.** The tracked hook `.github/hooks/pre-commit` runs
`run_checks.py --fast`: every check that needs no third-party package and
takes about a second, a few seconds together. Install it once per clone:

```sh
python .github/hooks/install.py           # copies the hook into .git/hooks
python .github/hooks/install.py --check   # exit 1 if the installed one differs
```

It reads the working tree, not the staged snapshot. It fails when an
output is stale on disk, but it cannot see a regenerated file you forgot
to stage: the commit goes in without it and CI, which reads only what was
committed, fails. Check `git status` for generated files before you
commit. What it leaves to CI is the monochrome check (Pillow), the Python
and JavaScript unit tests and the browser suites.

**Setting up.** The static checks need Python 3.12 or later (CI runs
3.12) and git, and the JavaScript tests need Node 21 or later. The browser
suites, the monochrome check and four generators (the share cards, the
icon font subsets, the monochrome tags, the photo colours) need the
packages in `.github/scripts/requirements.txt`:

```sh
python -m venv .venv
.venv/Scripts/pip install -r .github/scripts/requirements.txt   # .venv/bin/pip elsewhere
.venv/Scripts/python -m playwright install chromium
```

## Every check

In registry order. "Fixer" is what `--fix` runs when the check fails.
"Fast" checks are in the pre-commit subset.

| Check | Command | Fixer | What breaks without it |
|---|---|---|---|
| `data-schemas` | `validate_data.py` | none | A data file the pages parse with no fallback changes shape (a weekly refresh, a hand edit, a typo'd key in `posts.json`) and a page renders blank. Every `data/<name>.json` with a `data/schema/<name>.schema.json` is checked. Fast. |
| `post-markup` | `normalize_post_markup.py --check` | the script | A post copied from an old one brings back style attributes, a second shape of reference list, a bare code block or a hand-made back link. First of the post checks, because it rewrites bodies the others count. Fast. |
| `read-times` | `generate_read_times.py --check` | the script | `words` and `readMinutes` in `posts.json` drift from the post after an edit; the badge, the Length filter and the homepage total lie. Fast. |
| `facets` | `generate_post_facets.py --check` | the script | A post gains a demo or a code block and the blog's Format filter does not find it. Fast. |
| `opener` | `apply_post_opener.py --check` | the script | A post keeps an old banner, or its opener disagrees with `posts.json` (title, kicker, read time). Fast. |
| `og-images` | `generate_og_images.py --check` | the script (needs Pillow and fontTools) | A post has no share card, or a card drawn from an old title. Compares an input manifest, not JPEG bytes, so the check needs no package. Fast. |
| `related` | `generate_related_posts.py --check` | the script | The related-post cards baked into each post fall behind: publishing a post changes what its neighbours should recommend. Fast. |
| `photo-dims` | `generate_photo_dims.py --check` | `--stamp-img` | A new photograph has no recorded size (the gallery lays it out at 3:2 and the row jumps), or a post image has no `width` and `height` and shifts the page as it loads. Fast. A post photo that is a gallery frame must also carry the srcset of its tracked double and hero, with sizes for its layout; a hand-written sizes is kept. After `renditions`. |
| `renditions` | `generate_photo_renditions.py --check` | the script (fetches originals from the release) | A photograph has no `@2x` thumb, so its gallery tile is soft on a high-density screen, or a frame has no hero (or one smaller than its original allows), so its banner, share image, in-post copy or slideshow slide is a stretched thumbnail. Offline. Fast. |
| `colours` | `generate_photo_colours.py --check` | the script (needs Pillow) | A photograph added without its colour family, so the gallery's Colour filter shows it under no colour: every thumbnail must be in one family of `data/photo-colours.json`, or under `none`. Reads the list, not the pixels, so a thumbnail replaced in place keeps its old family until the script is rerun. Fast. |
| `feed` | `generate_feed.py --check` | the script | `feed.xml` carries the full body of the twenty newest posts, so any post edit makes it stale. Fast. |
| `photo-feed` | `generate_photo_feed.py --check` | the script | `feed-photos.xml` and the `KR_NEW_PHOTOS` line both come from `data/photosets.json`; it also fails when frames were added past the newest set without an entry. Fast. |
| `lively` | `build_lively_package.py --check` | the script | `wallpaper/kenreid-slideshow-lively.zip`, the slideshow as a Lively wallpaper, lists what it can show, the subjects, places and sounds in its Customise menu: a new kind of slideshow, place, subject or sound leaves the menu without it. Fast. |
| `quote-wall` | `generate_quote_wall.py --check` | the script | A quotation added to `data/quotes-all.json` is missing from the static `quotes.html`, or the count in its lede is stale. Fast. |
| `publications` | `generate_publications.py --check` | the script | The publication list on `data_science.html` and its JSON-LD disagree with `data/publications.json`. Fast. |
| `listing` | `generate_listing_fallback.py --check` | the script | A reader without JavaScript cannot find a new post: the `<noscript>` lists on `blog.html`, `series.html` and the series pages are stale; or the first cards baked into `blog.html` (between its `listing-cards` markers, `BAKED_COUNT` of them) are not what `createBlogCardElement`, `addExcerpt` and `addSeriesChip` in `js/blog.js` would build for the newest posts. Fast. |
| `search-words` | `generate_search_words.py --check` | the script | `data/search-words.json`, the distinctive words of each post's text that the palette and the blog's search box read, is not what the posts' prose now yields: a post was added or edited. After every generator that edits a post's text, before the audit. Fast. |
| `series-band` | `generate_series_band.py --check` | the script | The "Read in order" band under the blog grid names the wrong three series, or a stale part count, reading time or summary: a part was published, or a series page's meta description changed, without rebuilding it. Fast. |
| `figures` | `generate_page_figures.py --check` | the script | A running total in the markup of the homepage, About or a reading page (posts, words, photographs, books, reviews, quotations, citations) is behind the data: the scripts correct it at load, so only a first paint, a crawler or a reader without JavaScript sees the old one. The scrobble count may lag, since a scheduled job moves it. Fast. |
| `sitemap` | `generate_sitemap.py --check` | the script | A new page or post is missing from `sitemap.xml`, a deleted one stays, or a `lastmod` is wrong. Fast. |
| `monochrome` | `detect_monochrome.py --check` | the script | The gallery's B&W filter disagrees with the pixels. Needs Pillow, so CI runs it in the browser job. |
| `post-head` | `generate_post_head.py --check` | `--fix` | A post's head is missing a canonical element (share card, BreadcrumbList, manifest, feed link, asset stamps) or its JSON-LD disagrees with `posts.json`. What it cannot derive (a missing share card, a bad `updated` date) stays a failure for a person. Before the stylesheet build, because the pruner reads the JSON-LD it rewrites. Fast. |
| `site-chrome` | `generate_site_chrome.py --check` | `--fix` | A page's baked skip link, header or footer (between its `site-header` / `site-footer` markers) differs from what `krHeaderHtml` / `krFooterHtml` in `js/shared-components.js` build, or a page's slots or `renderHeader` call cannot be read. Needs Node, as `js-tests` does. The copyright year is not compared. Fast. |
| `js` | `minify_js.py --check` | the script | A page would run an old script: a file in `min/` is not a fresh copy of its source in `js/` without the comments, or has no source left. Fast. |
| `css-prune` | `css_prune.py --selftest` | none | The pruner loses a pattern (mixed quotes, a `'stem-' + n` class) and the build silently drops live rules. Fast. |
| `css-rules` | `check_css.py --check` | `--update-baseline` | A `var()` of a property nothing sets, a property nothing reads, a duplicate rule, a second print block, or a rise in the raw-colour, `!important` or hand-written dark-rule counts (`.github/css-baseline.json`), over `style.css` and the sheets loaded only on occasion (`css/season.css`, `css/seasons/*.css`, `css/birthday.css`, `css/season-off.css`) read as one. Fast. |
| `css` | `minify_css.py --check` | the script | `style.min.css`, or the posts' cut of it, `style.post.min.css`, is not a fresh build of `style.css`, including when new HTML uses a class the last build pruned. After every generator that writes HTML. Fast. |
| `live-covers` | `check_live_covers.py --check` | none | A post in `posts.json` has no hover sketch in `js/covers.js`. Fast. |
| `docs` | `check_docs.py --check` | none | These docs, the README or a code comment name a path under a tracked top-level folder that git does not track (a rename left a pointer behind), name a private file, or carry a review label. A path into an ignored folder is not seen at all. Fast. |
| `unit-tests` | `python -m unittest discover -s tests -v` | none | See [The unit tests](#the-unit-tests). |
| `js-tests` | `node --test "tests/js/*.test.js"` | none | The browser scripts' pure helpers, under Node's own runner. Keep the quotes: Node expands the glob, and a bare directory is read as one file. |
| `ci-parity` | `run_checks.py --ci-parity` | none | A check added to the registry and not to CI, or the reverse, and so never run where it counts. Fast. |
| `audit` | `audit_site.py --strict` | none | Broken links, missing metadata, invalid JSON-LD, accessibility basics, feed and sitemap coverage, post component rules, retired markup (`#preloader`, an inline analytics snippet), a page missing from `KR_PAGES`, a series without a page (or a series page without its Series crumb, feed link or "All series" link), a Markdown file Pages would publish, and the house-style prose rules (banned words and curly quotes in posts and pages, em dashes in posts). `--strict` fails on warnings too: the baseline is zero of both. Fast. |
| `smoke` | `smoke_test.py` | browser | See [The browser suites](#the-browser-suites). |
| `template` | `check_post_template.py` | browser | Every post against the one post template. |
| `perf` | `perf_budget.py` | browser | Layout shift, weight and requests per template, layout shift on a slow phone for the pages drawn from data, the offline scenario, the manifest. |
| `colophon` | `generate_colophon.py --check` | the script | `colophon.html` publishes measurements of the repository; any change to what it measures makes a figure false. Always last. Fast. |

**The colophon moves with almost everything.** It counts and weighs the
tracked HTML, CSS, JavaScript, images, fonts, data files and build
scripts, and the check steps in `site-checks.yml`. So any edit to one of
those needs `python .github/scripts/generate_colophon.py` (or
`run_checks.py --fix`, which runs it last) before the commit. Commit
counts may lag by `LAG` in `generate_colophon.py`, because the weekly
workflow commits without regenerating it.

## The browser suites

All three use Playwright's Chromium through `.github/scripts/harness.py`,
which serves the tree the way Pages does (a missing path gets `404.html`
with status 404), watches the console, and aborts third-party requests
where a suite asks it to.

- **`smoke_test.py`** loads the pages whose interface is built by script
  and checks that it appears, fits a phone and stays quiet in the
  console; sweeps every top-level page at 360 and 1280 pixels; checks
  every canvas post for fit, progress, reproducibility, keyboard
  operation and reduced motion; runs every hover sketch for 120 frames;
  and runs the regression pins, one per bug that shipped and was fixed
  (its docstring lists each with its bug; among them the baked header,
  skip link and footer present with scripts off, a single one of each with
  scripts on, and the same DOM whether the page was served with them or
  built them, `check_no_jquery`, `check_theme_default`,
  `check_share_surfaces`, `check_copy_buttons`, `check_comments_lazy`,
  `check_skip_link`, `check_lightbox_strip_stop`, `check_strip_shows_others` (the photo strip draws only photographs the page does not already show), `check_baked_figures` (the counts `generate_page_figures.py` writes read the same once a page's script has run) and `check_lazy_parts`: each lazy file asked for once, from the folder the page is in, only by a page that uses it, not at load for a post's end band, and with every one blocked a page keeps its header, footer, baked related cards and the strip's heading). `--only` runs one part:
  `pages`, `sweep`, `canvas`, `sketches`, `pins` or `classes`.
- **`check_post_template.py`** reads every post in `posts.json` at
  1440x900 in dark (and five spread through the list in light): one end
  band with its slots in order, opener colours, no tooltip in the
  chrome, one sidenote per cited reference, reading progress reaching
  the end mark, the cursor-lit ring (`.kr-lit`) on every related card, a
  contents rail where
  there are four or more sections, no overflow, a quiet console. The end
  band is completed by `js/post-end.js` only when the end is within 2500px,
  so the suite scrolls to `NEAR_END` (2200px short of the foot) before it
  reads the band; the smoke suite's `NEAR_END` is the same wait. Give it
  paths to check only those posts:
  `check_post_template.py blog/<slug>.html`.
- **`perf_budget.py`** measures six templates at a phone and a desktop
  size against `.github/perf-budgets.json`: median layout shift, first-party
  bytes and requests at load, nothing fetched twice, no font twice under
  two names, no blocking script in the head. Then layout shift on a slow
  phone (throttled network and CPU) for the reading pages, whose sections
  wait on JSON that lands long after the first paint there; then the
  offline scenario (the service worker must still answer after the
  gallery overfills its image cache) and the web app manifest.
  `--report` prints a table, `--only gallery,blog` runs some templates,
  `--only slow-phone` the slow-phone pass alone.

For one interactive demo while you build it,
`python .github/scripts/viz_verify.py blog/tabu-search-live.html "#tabu-demo"`
drives it through its handle; see [VIZ-ENGINE.md](VIZ-ENGINE.md#checking-a-demo).

## The unit tests

`tests/` holds standard-library `unittest` cases for the scripts, each
module's docstring naming the decision or incident it pins; `tests/js/`
holds Node tests for the browser scripts' pure helpers, which load the
real files in a `vm` (`tests/js/runtime.js` is the shared loader).

| Module | Pins |
|---|---|
| `test_audit_rules.py` | the audit's structural rules on small inputs, and that a book's cover on the shelf is not reported as an orphan |
| `test_prose_rules.py` | the audit's house-style rules, by example |
| `test_check_css.py` | each stylesheet rule on something it must catch and something it must pass |
| `test_check_docs.py` | which words in the docs and comments count as paths, and what may never be named |
| `test_css_prune.py` | selector splitting, and the classes the pruner must never drop |
| `test_contrast.py` | every text token and the focus ring clear AA on every surface, in both themes, and so do they and each season's brand pair under every season's token blocks |
| `test_decisions.py` | decisions that look like mistakes (`overflow: clip` on the opener, gradient text inside `@supports`, derived tokens restated in the dark block) |
| `test_generate_post_head.py` | the post head template, one `--fix` pass from an old post, idempotence |
| `test_apply_post_opener.py` | the phone-size opener photograph: its size (the middle 4:5 column, no taller than `SMALL_HEIGHT`, never enlarged), its file name (a gallery hero's goes where the gallery's rendition checks do not look) and the property the opener writes; its credit (a gallery hero is credited to Ken, any other hero keeps its hand-written credit through a rebuild) |
| `test_generate_listing_fallback.py` | the cards baked into `blog.html`: their hooks, escaping and loading attributes, and that the baked cards and the no-script list never overlap |
| `test_generate_search_words.py` | what is read from a post (prose only), what is kept (no stop words, nothing the title, tags or summary already say), the order, and the size cap |
| `test_generate_site_chrome.py` | what the generator reads from a page (options, footer prefix, share button), the marker pairs, line endings, the year left out of `--check`, and that every tracked page is current |
| `test_generate_publications.py` | the publication list's order, markup and refusals, the All button's count, and every stated size of the site's own PDFs |
| `test_generate_quote_wall.py` | the baked quote wall: cards in order, and the lede's count following the collection |
| `test_generate_page_figures.py` | the counts baked into the homepage, About and the reading pages: each is found in its page, a stale one is corrected, and the scrobble count may lag |
| `test_generate_read_times.py` | which words count: every word for `words`, and for `readMinutes` all but the code in a folded listing |
| `test_hero_caption.py` | the homepage's evolved-headline caption states the script's triangle count and has a reduced-motion wording |
| `test_generate_related_posts.py` | the baked card stays `createBlogCardElement`'s card |
| `test_generate_series_band.py` | which series the blog's "Read in order" band shows (three parts or more, most recently updated, ties by name), its escaped card, and the refusal of a series with no tracked page or no description |
| `test_invites.py` | every post has its own newsletter pop-up words in `data/invites.json`, short enough for a phone and within the house rules |
| `test_jargon_rule.py` | the jargon rule: what counts as a use of a box term, the stray `<jargon>` marker, the grandfathered list; its label cases (`tests/jargon_aliases.json`) also run against the tooltips' `krJargonAliases` in `tests/js/jargon.test.js` |
| `test_photo_colours.py` | which colour family painted frames land in (a sky over a field, a grey street with one red coat, wood and skin as brown, olive with the greens), and what the `colours` check refuses |
| `test_photo_dims.py` | the image header readers and the `--stamp-img` scanner |
| `test_photo_exif.py` | the camera data read from stand-in originals (a PNG chunk, a JPEG named as a PNG, a TIFF, a raw profile, XMP; a new set read from its own files with `--first`), that a position, a serial number, a name and a date in the same block never reach the entry, the merge that keeps what the folder cannot speak for, and `data/photo-exif.json` as committed |
| `test_photo_renditions.py` | the hero size (never enlarged), the edge a small original allows, the thumb list that leaves out the `@2x` doubles, and `--check` on a stand-in tree |
| `test_post_body.py` | finding a post's article in its HTML |
| `test_post_components.py` | each markup transform, and the audit rules that hold them |
| `test_reading_parity.py` | `refresh_books.py` (`reading.json`'s `thisYear`) and `js/bookshelf.js` (the reading page's "this year" and calendar) count reading sessions the same way (needs Node) |
| `test_refresh_books.py` | the shelf from a Goodreads library export (a made-up one, `tests/fixtures/goodreads_library_export.csv`, with the real column names): only the public fields read, never a lost re-read (the union of the dates on file and in the export), what the record keeps over the export, a book being read again kept, a short or wrong file refused; the site's copies of the covers (fetched once, a mark only where the file is, Open Library's for a new book, shrunk to the shelf's heights, or none, never a failed run, a run cut short picked up again); and `now.json`'s books in progress and track written by the export and the weekly run without undoing each other, to the schema |
| `test_refresh_book_details.py` | each book's first year and genres: the genre table (narrow rules first, LitRPG under fantasy votes, weak labels, never more than two), an export's original year over the edition's, the sources in order, Open Library asked once a book and given up on when down, with the network replaced; and the real files agreeing (`books.json` says what the details and overrides say, the page's genre list and the schemas' are the script's) |
| `test_refresh_listening.py` | the weekly listening files, with the network mocked: Last.fm's weeks are never counted again, a run that fetched nothing writes nothing, a week on file is never dropped or emptied, and the scrobble count carries on from Last.fm's with no play counted twice |
| `test_third_party.py` | everything a page fetches from someone else's server: pinned to a version and a hash where it is a script or a sheet, and named on `privacy.html` |
| `test_refresh_bluesky.py` | the weekly Bluesky shares, with the network replaced: which of my posts count as sharing a blog post, the most recent share winning, an entry out of the feed's reach kept, a failed run writing nothing, and an entry dropped only when Bluesky says its post is gone |
| `test_run_checks.py` | the registry's order and the parity parser |
| `test_sitelib.py` | the shared helpers, on the cases their old copies disagreed on |
| `test_structured_data.py` | the homepage and Data Science describe the same person |
| `test_external_links.py` | what the weekly link report counts as gone, a redirect that never arrives or stops at a sign-in page included |
| `tests/js/lazy.test.js` | the lazy loader and the stubs: `krLoadLazy` asks for `js/<name>.js` once, from the right folder, and never rejects; a stub waits for its file, then calls the real function, and ends the call when the file did not define the name; the files' own entry points. `runtime.js` loads the lazy files after the core by default (`lazy: false` for the core alone) |
| `tests/js/reader.test.js` | `js/reader.js`'s pure helpers: which posts are new since the last visit, the saved position and when "Continue" is offered, and the "% read" note on a card |
| `tests/js/palette.test.js`, `palette-fuzzy.test.js`, `palette-text.test.js` | the palette's ranking, its typo tolerance ("Did you mean", the edit distance, page aliases), and the rows for words found only in a post's text (`data/search-words.json`) |
| `tests/js/site-markup.test.js` | the header, skip link and footer builders: the current item and `aria-current`, links under each page's base path, the baked item classes, nothing from `posts.json` in the markup, the footer from `KR_PAGES`, the share button on a page and not on a post |
| `tests/js/bookshelf.test.js` | ISO weeks and reading sessions on the calendar; how the shelf's year buttons group the years; which copy of a cover each use shows, and that none is asked of Goodreads |
| `tests/js/bookwall.test.js` | the cover wall's filters and sorts: a re-read in each year it was read, a Read Count the dates do not show, the publication and length bands, rows OR within and AND across, an author matched whole, titles without articles and authors by surname, and a book with no year or page count last both ways |
| `tests/js/listening.test.js` | the listening calendar: which ISO week a week from Sunday noon is drawn in, months adding up to the weeks they replace, the shades, and the figures (streaks, the busiest year and week, who led most weeks) |
| `tests/js/bluesky-replies.test.js` | the Bluesky replies under a post: which are shown (none blocked, labelled or hidden), two levels and the links on, links cut by UTF-8 bytes, and that an answer of any shape cannot become markup, a script address or an exception |
| `tests/js/kr-viz.test.js` | the demo engine's run button (Run again once finished), Restart playing on, Step, starting at half the main canvas, the short-screen height cap, what a link to a run carries and what the engine refuses from one, and the full-screen button and sizes |
| `tests/js/lightbox.test.js` | the photographs' lightbox caption markup, its exposure line (and none for a frame with no camera data), which thumbnail stands in while a full frame loads, the words an item announces, where a contained picture sits in its box, and that a browser with no `<dialog>` leaves links alone |
| `tests/js/minify.test.js` | every script in `min/` parses to the same program as its source in `js/`, and keeps one comment, the banner naming it |
| `tests/js/post-runtime.test.js` | the end band's routes and neighbours (and the pager saying when it leaves the series), related cards' series chips, lead-ins, sidenote references |
| `tests/js/site-chrome.test.js` | `KR_PAGES`, the pager's page list, topic rows, the prerender rules, `krThumbSrcset` |

```sh
python -m unittest discover -s tests -v            # all
python -m unittest tests.test_check_css -v         # one module
node --test "tests/js/*.test.js"                   # the JavaScript tests
```

## Outside the registry

- **The weekly link report** (`.github/workflows/links.yml`, Mondays
  07:17 UTC) runs `check_external_links.py` over every link that leaves
  the site and keeps one issue, "External link report", open while any
  link is gone. It never fails a run and is not in the registry: its
  answer depends on other people's servers, not on the push. Run it by
  hand with `--list` (what it would check), `--limit N` or `--no-issue`.
- **The weekly data refresh** validates its own files before it commits
  ([DATA.md](DATA.md#the-weekly-files)).

## Adding a check

1. Give the script a `--check` mode that writes nothing and exits 1 when
   the output would change (or when the rule is broken), and parse
   arguments with `sitelib.arg_parser(__doc__)`.
2. Add a `Check(...)` to `CHECKS` in `run_checks.py`, placed after every
   generator whose output it reads, with its fixer if it has one. Mark it
   `fast=True` only if it needs no third-party package and runs in about
   a second. A check that is not a Python script names its program
   (`program="node"`).
3. Add the same command as a named step in `site-checks.yml`, in the same
   position, with `if: ${{ !cancelled() }}` and a comment saying what it
   stops. `run_checks.py --ci-parity` fails until the two agree.
4. `git add -N` the new script, run `run_checks.py --fix` (the colophon
   counts the new step and the new script), and see the check fail on the
   breakage it exists for before trusting it to pass.

## Adding a smoke assertion

- **A pin** for a bug that shipped: a `check_*` function in the "Regression
  pins" section of `smoke_test.py`, taking `(browser, base, rep)`, called
  from `run_pins()`, with the bug named in its docstring and in the module
  docstring. Open pages with `site_context` and `open_page`, which abort
  third parties and block the service worker so the page is the page as
  served, with no season whatever the date (`set_season`; call it again
  with a key to show one).
- **A page check**: a predicate in the `CHECKS` table at the top of
  `smoke_test.py`, for a page whose interface script builds.
- **Prove it bites.** Break the fix in the served response with a
  Playwright route (rewrite one file as it is served; the working tree is
  never touched), watch the assertion fail, then remove the route. An
  assertion that has never failed has not been shown to test anything.
  The service worker script cannot be rerouted, so an offline check needs
  a server handler instead.
- **Waiting.** No fixed sleeps: wait on a predicate with
  `wait_for_function`, so a healthy page moves on at once and a slow one
  fails with a name.

A post-wide rule belongs in `check_post_template.py` instead (its
docstring pins each assertion to its bug); a cost belongs in
`perf_budget.py`.

## Raising a budget

Budgets are about 15% above what was measured when they were set. When a
change is meant to cost more, run `perf_budget.py --report`, raise only
the numbers that change warrants in `.github/perf-budgets.json`, and say
in the commit which change needed the room. Never raise one to make an
unexplained failure pass: the failure names the heaviest files, so find
what grew. The procedure is in `perf_budget.py`'s docstring.

The stylesheet ratchets work the other way: they may only fall.
`check_css.py --report` lists every counted instance by line, and
`check_css.py --update-baseline` lowers `.github/css-baseline.json`
after a change that removed some. A rise is a hand edit to that file,
with the reason in the commit.

## Third-party noise

A third party failing is not this site breaking. `NOISE` in
`.github/scripts/harness.py` is the one list of console text from hosts
the site does not control (analytics, embeds, map tiles, the Bluesky
feed, cover images), and every browser suite ignores a console line
that contains one of its entries. Failed responses need no entry: they
are judged by host. Add to `NOISE` only when a new third-party service
logs errors of its own that the site cannot prevent; never to quiet an
error from `js/` or `data/`, which is exactly what the suites exist to
catch.
