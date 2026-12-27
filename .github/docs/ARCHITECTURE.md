# Architecture

kenreid.co.uk is a static site: HTML pages, one stylesheet (and a small
one per season, loaded only while it is on), a handful of
scripts and a folder of JSON, served by GitHub Pages straight from the
`master` branch. There is no framework and no build step on the server.
The things a build step would normally produce (a minified stylesheet, the
scripts without their comments,
share images, a feed, a sitemap, the metadata in every post's head) are
produced by Python scripts under `.github/scripts/`, run locally, and
committed. CI runs the same scripts in `--check` mode and fails when a
committed output no longer matches what its script would write.

Why this shape. Pages serves the repository as it is, so whatever is in
`master` is the site, byte for byte, and a reader never waits on a build
that could fail at deploy time. The cost is that a generated file can go
stale, and the checks exist to catch exactly that (see
[TESTING.md](TESTING.md)).

## Page anatomy

Every page is built from the same pieces, so a reader who knows one page
knows them all. The head carries, first to last (the order of 2, 3 and 7
varies a little between pages and does not matter):

1. An inline script that sets `data-theme` on `<html>` before anything
   paints: the stored choice (`kr-theme`), else the system's
   (`prefers-color-scheme: light` is light, everything else dark). It
   also sets `data-prose` from `kr-prose` (the reader's text size) and
   restores today's season (see item 5). One text for every page:
   `THEME_BOOT` in `generate_post_head.py`, which `--fix` writes straight
   after the charset. It has to be inline and first: a theme applied by a
   deferred script would flash the other theme on every load. (The essay:
   [Dark Mode That Doesn't Flash](https://www.kenreid.co.uk/blog/dark-mode-that-doesnt-flash.html).)
2. Meta, Open Graph and Twitter tags, the canonical link.
3. `min/analytics.js`, deferred (`min/` holds the scripts as served; see
   "Source and served scripts"). It queues the page view at once and
   loads Google's library only after `load` and an idle moment, so
   counting a visit never competes with drawing the page.
4. A preload with `fetchpriority="high"` for the opening photograph, the
   largest paint on the page, which the browser would otherwise find
   late (it is a CSS background). A post has a pair, one for each opener
   file: the phone-size one (`-s.webp`, `--kr-opener-img-s`) under
   `HERO_SMALL_MEDIA` (a portrait screen under 576px) and the full-size
   one under the rest, so a phone fetches only the small file.
5. The stylesheet, `style.min.css?v=<stamp>`, or on a post its cut,
   `style.post.min.css`, and straight after it
   the preloads `generate_post_head.py` writes: the faces above the fold
   (`lora-var`, `poppins-600`, `poppins-400`; `FONT_PRELOADS`, and
   `blog.html`, `gallery.html` and `privacy.html` skip Lora) and
   `data/posts.json`, which every page asks for as soon as the shared
   script runs. `404.html`, `offline.html` and `slideshow.html` take no
   preloads. A preload names the same url as its `@font-face`
   (`css/local-fonts.css`) or the file is fetched twice. (The seasons' shared
   rules, `css/season.css`, and the season's own,
   `css/seasons/<key>.css`, are added by `js/shared-components.js` at the
   end of the body, or by the boot script in item 1 when it remembers
   today's season; see "Seasons".)
6. `min/theme.js` and `min/palette.js`, deferred: the theme toggle and the
   Ctrl+K palette, which builds nothing until it is first opened.
7. JSON-LD.

The body is `#header-section` (the skip link and header, baked in; see
"The baked header and footer"), `main#main-content`, the page's opener and
sections, an optional `#instagram-section` (the photo strip,
`renderPhotoStrip`: the homepage and About only), and `#footer-section` (baked in as well). Then the
scripts, at the foot, in this order:

```mermaid
flowchart TD
    C["js/site.js<br/>menu, sticky header, parallax, back to top"] --> D["js/lightbox.js<br/>the lightbox, a native dialog; content images open in it"]
    D --> F["js/shared-components.js<br/>chrome, cards, post furniture, the photo strip"]
    F --> H["page script, if any<br/>js/blog.js, js/series-index.js, js/lab.js, js/albums.js, Leaflet"]
    H --> G["inline script:<br/>renderHeader, renderFooter (bind the baked markup), page renders"]
```

### Source and served scripts

`js/` is the source, the only place a script is edited, and every comment
in it stays. The pages load `min/`, where `minify_js.py` writes a copy of
each file with its comments, indentation and blank lines taken out and
nothing else changed: no renaming, so an error's stack still reads.
About half of what a visitor used to download was comments.
`js/vendor/` is served as it came. This document, like the code, names a
script by its source; `min/<name>.js` is the same program, which
`tests/js/minify.test.js` proves by parsing both.

- A page's tag, a `krLoadLazy` name and any other script address point at
  `min/`. `generate_post_head.py --fix` moves a post's tags there; a
  draft that names `js/` still works.
- After editing a script, run `minify_js.py` (or `run_checks.py --fix`),
  or the page keeps running the old copy. The check `js` fails until then.
- A new script needs `git add -N` first: only tracked files are copied.

### One stylesheet, and a cut of it for posts

`minify_css.py` writes two files from `style.css`. `style.min.css` has
every rule the site can use. `style.post.min.css` is the same rules in the
same order less those only another page can use, and the posts load it:
most visits start on a post, and nothing paints until the stylesheet is
in. It is a cut and never an addition, so it cannot change which rule
wins. `post_corpus()` decides what a post can use: the posts themselves
and every script except those only other pages have a tag for. A draft
loads the full file, since the pruner has not read it.

### The baked header and footer

The skip link, header and footer are part of each page's HTML. They are
written between two marker pairs, `site-header` and `site-footer`, by
`generate_site_chrome.py`, which loads `js/shared-components.js` under Node
(the vm context `tests/js/runtime.js` builds) and calls the pure builders
`krHeaderHtml(opts)` and `krFooterHtml(opts)`, the functions `renderHeader`
and `renderFooter` build with themselves, so the two cannot drift. A page
paints its navigation at first paint, and with scripts off it keeps a
working menu and footer (`style.css` §04, "Header without script", is the
`@media (scripting: none)` part).

What the generator reads from a page: the options of its own
`renderHeader('header-section', {...})` call, its `data-kr-root` (404.html,
which GitHub Pages serves at any depth), whether it holds a `.blog-post` or
`.story-post` (no "Share this page" button), and that a post is in `blog/`.
The header is written as the desktop bar (`breakpoint-off`); one inline
`type="module"` script after it sets `breakpoint-on` at 991px and under (the
number is read from `js/site.js`) before the first paint, and `krInitNav`
keeps it right from then on. It is a module on purpose: a classic inline
script waits for the stylesheet and holds the parser with it, which put
the largest paint half a second later on a slow phone.

At runtime `renderHeader` and `renderFooter` look in the slot: if the
header or footer is there they only bind it (`krBindHeader`,
`krBindFooter`: the skip link's focus, the toggle's label for the theme, the
menu in `js/site.js`, the copyright year, the Command key on a Mac, "Share
this page", and the lists below); if the slot is empty, as on an untracked
draft or a page the generator has not seen, they build the same markup
first. The rendered DOM is the same either way (the smoke suite's
`check_chrome_adoption` loads a page both ways and compares).

Not baked, because it comes from `data/posts.json` or the reader: the Blog
menu's recent posts and recent series and the footer's three latest posts
(baking them would rewrite every page at each publish; the footer shows a
link to every post until they arrive), the toggle's label, read marks, the
seasons, and what `js/palette.js` adds to the bar (the Search row and the
phone bar's search button). The desktop bar's menu would slide left by the
Search row's width when it arrives, so `style.css` §04 holds its place
(`--kr-nav-pill-slot`, an empty box while no `.kr-palette-hint` is in the
menu); change the pill's padding or text and that width changes with it. The copyright year is written when the generator
runs and set to the current year on load; `--check` ignores it, so run the
generator without a flag in January to refresh the HTML.

A new post or top-level page keeps the two empty slots
(`<div id="header-section"></div>`, `<div id="footer-section"></div>`) and
its `renderHeader` call; `run_checks.py --fix` (or the generator alone) writes
the markers and the markup. Pages without slots (`offline.html`,
`slideshow.html`) are left alone.

The header menu is a set of disclosure buttons on the keyboard (`js/site.js`
holds the full contract in its header comment). On a desktop, Tab steps
through the top-level items alone; ArrowDown on one opens its dropdown and
moves into it, ArrowUp and ArrowDown step through the links, Escape closes
it and hands focus back to the parent, and the parent carries
`aria-expanded` while it is open. A dropdown opened by hover and dismissed
with Escape stays shut until the pointer leaves. On a phone the open menu
takes focus and makes the rest of the page inert; under reduced motion,
where the panel's visibility flips a frame late, the first link asks for
focus again on the next few frames. The skip link moves focus to the
page's `h1` (`krBindHeader` lends it `tabindex="0"` for the visit), which
takes the focus ring where it is drawn, so the visitor sees where they
landed and Tab carries on after the breadcrumb. `main` starts at the top of
the page, under the header, so focus on `main` moved nothing on screen. A
post's `h1` is read out but not drawn, so there the page also moves to the
article (`#main-content-body`); on the homepage the drawn headline takes
the ring for it (a rule in `index.html`'s own style block). Without script
the link is a plain jump to `#main-content`.

A synchronous page script comes straight after the shared scripts and
before the inline renderers (`blog.html` also calls `initBlog()` in a
line of its own between the two). `gallery.html` is the one page that
differs: its inline `initGallery` listener sits between `js/lightbox.js`
and `js/shared-components.js`.

Two stacks use that order. Pages with a lightbox load all of it, and so do
posts, whose photographs open in the lightbox. Pages without one load only
`js/site.js` and `js/shared-components.js` (`subscribe.html`, a plain page like
`colophon.html`, among them): `404.html`, `privacy.html`,
`colophon.html`, `quotes.html`, `series.html`, `lab.html` and the series
landing pages. No page loads jQuery or a plugin library: the lightbox is a
native `<dialog>` (`js/lightbox.js`: `krLightbox.open(items, index,
options)`, which the gallery in `js/gallery.js` and `openKrLightbox` in
`js/shared-components.js` call), and the photo strip is a scroll-snap row
that `addCarouselPauseControl` advances (`renderPhotoStrip` shells the strip
in `js/shared-components.js`; `krFillPhotoStrip` and
`addCarouselPauseControl` are in `js/photo-strip.js`). The smoke suite fails if a page asks for jQuery.

| Page type | Example | Its own scripts, and where they load |
|---|---|---|
| Top-level page | `about.html` | none; the inline script calls `renderHeader`, `renderPhotoStrip`, `renderFooter` |
| Homepage | `index.html` | inline renderers for its figures, quotation and the Latest section (a lane per kind: the three newest posts in `#latest-posts`, the newest photographs in `#latest-photos`, the newest stories in `#latest-writing`, a third column on the right once there is one) with their "New" badges; `js/hero-evolve.js` deferred after the shared scripts |
| Blog listing | `blog.html` | `js/blog.js` after `js/shared-components.js`, then `initBlog()` |
| Series index | `series.html` | `js/series-index.js` after the shared scripts, then `initSeriesIndex()` |
| Series landing | `series-feedback.html` | `renderSeriesPage()` in the inline script |
| Lab | `lab.html` | `js/lab.js` after the shared scripts, then `initLab()`: every post marked `interactive` in `posts.json` as a card, under a heading for each series that is at least half interactive, in part order, then the rest as "One-offs". Its grid carries `data-live-play="view"`, so each card's sketch plays while its cover is on screen, and the script fetches the sketch files itself |
| Gallery | `gallery.html` | `js/gallery.js` deferred in the head; `initGallery()` on DOMContentLoaded |
| Reading pages | `literature.html`, `books.html` | `js/literature.js`, `js/bookshelf.js`, `js/bookwall.js`, deferred in the head. `books.html` is the cover wall with the listings' Filter and Sort panels (genre, rating, year read, year published, length, author, re-reads), its state in the query string as the blog's is |
| Music | `music.html` | `js/albums.js` and `js/listening.js` after the shared scripts |
| Slideshow | `slideshow.html` | `js/shared-components.js` then `js/slideshow.js`, which starts itself on a page marked `<html data-slideshow-page>`; no header or footer, every setting in the address. `show=` picks what it shows: photographs (the default), a tour of the places, quotes, books or albums. The Slideshow link under the title of the gallery, `map.html`, `quotes.html`, `books.html` and `music.html` (`.kr-opener-play`) loads the same script and opens that page's kind over the page (`krOpenSlideshow` in `js/shared-components.js`) |
| Photo map | `map.html` | `js/vendor/leaflet/leaflet.css` in the head, `js/vendor/leaflet/leaflet.js` and `js/kr-map.js` (the base layer, shared with the About journey) deferred in the head; the page's own script is inline, after the shared scripts |
| Post | `blog/rating-systems.html` | nothing of its own; the post furniture starts by itself (below) |
| Interactive post | `blog/particle-swarm-live.html` | `js/kr-viz.js` and an inline script that mounts the demo |
| 404 | `404.html` | inline; `<html data-kr-root="/">` (see Paths) |
| Offline fallback | `offline.html` | inline only; served by the service worker |

A deferred page script (`js/gallery.js`, `js/literature.js`) runs after
the whole document has parsed, which is after the synchronous
`js/shared-components.js` at the foot, so it may call the shared globals
directly. A page script loaded synchronously after the shared scripts
(`js/blog.js`) can too.

### Paths

- **Top-level pages use root-absolute paths** (`/min/site.js`,
  `/style.min.css`). They are served from the root, and the local server
  in the README serves from the repository root to match.
- **Posts use paths relative to `blog/`** (`../min/site.js`). This is the
  template `generate_post_head.py` writes and the audit's script-drift
  rule compares, so write them that way.
- **Script that builds a link** cannot know how deep the page is. It
  prefixes `siteRootPrefix()` (in `js/shared-components.js`) to a
  site-relative path, and fetches through `krFetchJson`, which does the
  same.
- **The 404 page** is served by Pages for every missing URL at any
  depth, so the same document arrives at `/<missing>` and
  `/blog/<missing>.html`.
  It declares `<html data-kr-root="/">`, which `siteRootPrefix()` returns
  instead of guessing.
- **A `url()` inside a CSS custom property is site-absolute**
  (`--kr-opener-img: url(/img/photography/hero/<n>.webp)`,
  `--kr-cover`). Chrome resolves a relative `url()` in a custom property
  against the stylesheet that reads it, not against the page, so a
  relative one from a post would be fetched from the wrong folder.
- **Asset stamps.** Pages request the stylesheet and first-party scripts
  with a `?v=` query. Posts get it from `ASSET_QUERY` in
  `generate_post_head.py` (`--fix` writes it); top-level pages carry it
  by hand; the three hover-sketch files use `KR_COVERS_VERSION` in
  `js/shared-components.js`. The service worker fetches code network
  first, so an ordinary deploy needs no new stamp. The stamps exist for
  one handover: change them only when replacing a worker that was not
  network first for code, and then change `ASSET_QUERY` and the pages'
  hand-written `?v=` together (`sw.js`'s header has the history).

## shared-components.js: two boot phases

`js/shared-components.js` is one classic script, loaded synchronously at
the foot of `<body>`, that defines plain globals (its header lists every
one, grouped). It starts work at two moments, and a new behaviour belongs
in one of them for a reason.

```mermaid
sequenceDiagram
    participant P as Parser
    participant S as shared-components.js
    participant I as Inline page script
    participant D as DOMContentLoaded
    P->>S: runs at the foot of body, DOM above it already parsed
    S->>S: html.kr-js set
    S->>S: phase 1: post furniture (renderBlogPostEssentials, initDropCap, jargon, code, full resolution)
    P->>I: runs next
    I->>I: renderHeader, renderFooter, page renderers
    P->>D: document finished
    D->>S: phase 2: initCardLight, initPostSidenotes, initEmbedFacades, initLiveCovers, initTopicPosts, ...
```

**Phase 1, at parse.** The last lines of the file call
`renderBlogPostEssentials()`, `renderStoryPostEssentials()`,
`renderShareButton()`, `initDropCap()`,
`autoCollapseTopJargonBox()`, `applyJargonTooltips()`,
`initCopyQuotes()`, `initLightboxFix()`, `initFullResMode()`,
`initCodeHighlighting()`, `initCodeCopy()`, `initCopyButtons()` and
`initPrintExpand()`.
The script sits below the article, so the article is already in the
DOM; running now means the end band's frame (`krPostEndFrame`: the end
mark and the baked related cards, which the progress bar, the read mark
and the contents rail measure against), the meta line, the drop cap and
the code blocks' Copy buttons are in place before the first paint, and
nothing the reader sees shifts when they arrive. Each returns at once on
a page without a post: most key on `.blog-post`,
`renderStoryPostEssentials` on `.story-post`, and `renderShareButton` on
either. `initCopyQuotes`
and `initCopyButtons` are the exceptions: the first applies to any
`blockquote` on any page, the second is one click listener for every
`button[data-kr-copy]` (it copies the attribute's text, says "Copied" on
the button for two seconds and through `krAnnounce`, the page's one polite
status region; a page needs no script of its own for it). Use this
phase for anything that changes the layout of a post.

**Phase 2, DOMContentLoaded.** The listener near the end of the file
runs the page-wide behaviours: `initCardLight`, `initPostSidenotes`,
`annotateNewTabLinks`, `updateLastfmStats`,
`renderNowStrip`, `initCountUpStats`, `initLazyImageFade`,
`initEmbedFacades`, `initHeroTransitions`, `initPlayLinks`,
`initScrollFlourishes`, `initLiveCovers`, `initTopicPosts`,
`krArmPostPrerender` (only when a card is already in the markup; cards
drawn later arm it from `createBlogCardElement`), `krLoadReader` (on a post
or a page of cards), `krAnnounce()` (which only makes its region) and
`krLabelModKeys`, and it starts a
`MutationObserver` that runs `annotateNewTabLinks` again on whatever is
added later. By then the page's inline script has run, so the header,
the footer and anything a page renderer drew are in the DOM too. Use this
phase for behaviour that has to find elements a renderer creates, or that
adds listeners rather than layout.

**The page's own renderers** (`renderHeader`, `renderFooter`,
`renderPhotoStrip`, `renderSeriesPage`) are called by name from the
inline script that follows the shared scripts. They are not self-starting
because each page decides which it wants and passes its own options
(`renderHeader('header-section', { basePath: '/', active: 'about' })`).

**Markup hosts start themselves.** A few components are driven by an
attribute instead of a call: `[data-topic-tags]` (`initTopicPosts`),
`[data-live]` (the live-cover engine), `.kr-embed-facade[data-embed-src]`
(`initEmbedFacades`). Adding one to a page is markup only; see
[CONVENTIONS.md](CONVENTIONS.md#data--hosts).

`js/site.js` runs before it and owns the header's behaviour (the phone
menu and its focus handling, `window.krNavMenu`, the sticky state);
`renderHeader` calls `window.krInitNav()` once the markup exists (baked
into the page, or built there for an empty slot).

## What loads later, or only on demand

`js/shared-components.js` holds what a page needs for its first screen.
The rest is in files fetched through `krLoadLazy(name)`: it adds
`min/<name>.js` once (`siteRootPrefix` gives the folder, `KR_LAZY` the
file's `?v=` stamp), resolves with whether the file ran, and never
rejects, so a file that cannot be fetched leaves the page as it was. When
to ask is one of `krWhenIdle` (page loaded and the browser idle),
`krWhenWanted(fn, {target, margin, idle, now})` (an element within
`margin` px of the window, optionally also when idle, or now) and
`krWhenEngaged` (the first scroll, pointer, touch or key, or idle). Every
global a lazy file defines has a stub of the same name in the core that
calls `krLazyCall`: it loads the file and calls the real function, which
replaced the stub, so an early call is queued, not lost. The files:

| File | Holds | Asked for |
|---|---|---|
| `js/post-end.js` | the end band's sign-off, Up next, related cards for a draft and comments (with the Bluesky and shelf glue), the newsletter pop-up, the share rail and the phone share sheet, a story's end (More stories, the thanks card) | on a post or story, when the end of the text is within 2500px of the window (`krPostEndLater`); at once for `#giscus-comments` or `?giscus=`; with the page idle where the rail shows on the first screen (992 to 1359px). The core builds the band's frame at parse (`krPostEndFrame`) |
| `js/post-extras.js` | the citation cards and the dot plots' cards (`initCitePreviews`, `initDotplots`) | the first scroll, pointer, touch or key, or idle, only on a post that has a citation or a dot plot (`krPostExtrasLater`) |
| `js/photo-strip.js` | the photo strip's frames (ten photographs the page does not already show) and `addCarouselPauseControl` | the strip within 1200px of the window, or idle (`renderPhotoStrip` keeps the heading and shell in the core) |
| `js/home-widgets.js` | the rotating quotation and the Bluesky feed (`krQuoteRotator`, `renderBlueskyFeed`) | the first call |
| `js/reader.js`, `js/bluesky-replies.js`, `js/post-shelf.js` | see the rows below | `krLoadReader`; `js/post-end.js` |

| Piece | When | Where |
|---|---|---|
| Google Analytics | after `load`, at the next idle moment | `js/analytics.js` |
| Hover sketches | first `pointermove` or `focusin`, only with `(hover: hover)` and motion allowed; phones never fetch them. A page whose sketches play in view (`data-live-play="view"`) calls `krLoadLiveCovers` itself, on any device: `lab.html` once its cards are drawn, `data_science.html` as its portfolio nears the screen | `krLoadLiveCovers` in `js/shared-components.js` loads `js/live-covers.js`, `js/covers.js`, `js/covers-site.js` |
| Syntax highlighting | a post with `pre code[class*="language-"]` | `initCodeHighlighting` loads `js/prism-loader.js`, which loads Prism from jsDelivr, each file held to a hash (`INTEGRITY`); a language with no hash there is left plain |
| Equations | a post that includes `js/katex-loader.js` and calls `krRenderMath` | KaTeX from jsDelivr, held to a hash as Prism is |
| Saving a diagram as a PNG | the first press of a diagram's Save as PNG button | `initDiagramExport` loads `js/kr-export.js` |
| Comments | the end band's frame is built at parse and completed by `js/post-end.js`; giscus's script is asked for once the section is within 800px of the window (at once for a link to `#giscus-comments` or the return from signing in) | `buildGiscusSection` in `js/post-end.js` |
| New since your last visit, Continue, text size | once the page has loaded and the browser is idle, on a post and on any page of post cards. The "New" badges and the line on `blog.html`, the "Continue" chip on a post and "% read" on its card, and the "Aa" text-size control; all kept in this browser only (`kr-last-visit`, `kr-pos`, `kr-prose`; session `kr-visit-ref`, `kr-new-off`) | `krLoadReader` loads `js/reader.js`, which starts itself and exposes `window.krReader` for the tests |
| Replies from Bluesky | the comments within 1250px of the window (about where a browser starts giscus's lazy frame), and only on a post `data/bluesky.json` lists | `renderPostEnd` (in `js/post-end.js`) reads `data/bluesky.json` then, and loads `js/bluesky-replies.js`, which makes one request to Bluesky's public API |
| Video and other embeds | a click on the facade | `initEmbedFacades` swaps in the iframe |
| Prerendered posts | about 200ms of hover on a post card, desktop only, never under Save-Data | `krArmPostPrerender` and `KR_PRERENDER_RULES` |
| The palette's data | posts and places at the first open; the reading data behind the author rows (`data/books.json`, `data/quotes-all.json`) at the first character typed; `data/search-words.json` (the words of the posts' text) at the first query that fills fewer rows than it could. The blog's search box reads the same file on focus, through `krFetchJson`, so one request serves both | `js/palette.js`, `krPostSearchTexts` in `js/shared-components.js` |
| From my shelf | a post whose `posts.json` record has `shelf` | `renderPostEnd` (in `js/post-end.js`) loads `js/post-shelf.js`, which reads `data/books.json` and `data/quotes-all.json` |
| Gallery tiles | a batch at a time as the reader scrolls | `js/gallery.js` |
| Seasonal decorations | only while a season is on (see "Seasons") | `js/shared-components.js` loads `js/season.js` |
| Birthday hats | 12 October only (see "The birthday") | `js/shared-components.js` loads `js/birthday.js` |

## Seasons

A season is a stretch of the calendar when the site dresses up: the four
seasons of the year and the holidays inside them. `KR_SEASONS` in
`js/shared-components.js` holds each one (its key, label and windows,
both ends included, a window may run over the new year; `years` for a
holiday that moves, Diwali; `rank`; and optionally the frames it shows,
by photo tag or by place, a gallery subject of its own, the palette's
random frame, the homepage headline's words and colours, and the words
on the coffee button at the end of a post, `coffee`).
`krSeason()` says which is on, from the reader's local date. Where two
hold one day the higher rank wins, so the site is always in exactly one:

| Rank | Seasons | When |
|---|---|---|
| 0 | spring, summer, fall, winter | 20 March to 20 June, 21 June to 21 September, 22 September to 30 November, 1 December to 19 March |
| 1 | Halloween | 17 October to 1 November |
| 2 | Burns Night, Darwin Day, International Women's Day, Pi Day, World Book Day, May the Fourth, Revenge of the Fifth, International Cat Day, Star Trek Day, Firefly Day, Hobbit Day, Bonfire Night, N7 Day, St Andrew's Day, Hogmanay | 25 January, 12 February, 8 March, 14 March, 23 April, 4 May, 5 May, 8 August, 8 September, 20 September, 22 September, 5 November, 7 November, 30 November, 31 December to 2 January |
| 3 | Diwali, Holi | Diwali's five days, Dhanteras to Bhai Dooj; Holi's two, Holika Dahan and the day of colours; each from a table by year, and each over a holiday it lands on (Holi takes International Women's Day in 2031, Diwali N7 Day in 2026 and 2029) |

The node tests refuse two seasons of one rank on the same day, fail when
a season has no `js/seasons/<key>.js` or `css/seasons/<key>.css`, and
fail when a moving holiday's table has no dates for this year or the
next two: extend Diwali's from Lakshmi Puja's date, two days either
side, and Holi's as Holika Dahan, then the day after. Both come from
Drik Panchang's pages for New Delhi, which give Holi up to 2031 only;
calendars that put the colours on the full moon itself are a day early
in some years.

While one is on, `<html>` carries `data-season="<key>"`, and four
files are fetched: `css/season.css`, the rules every season shares;
`css/seasons/<key>.css`, the season's colours (its token blocks for both
themes) and the rules for its own pieces;
`js/season.js`, the engine; and `js/seasons/<key>.js`, the season's art
(Revenge of the Fifth uses May the Fourth's files, `art`). The engine
draws nothing until both stylesheets have loaded. With seasons
turned off none of them is requested, and a reader only ever fetches
one season's pictures and styles. `shared-components.js` also keeps
today's season in `localStorage['kr-season-day']` (its key, the two
stylesheet urls and the date), and the boot script at the top of every
page's head (`THEME_BOOT` in `generate_post_head.py`, the same text in
every page) reads it: on the same day it sets `data-season` and adds both
stylesheets with `blocking="render"`, so from the second page on the
season's colours are in the first frame. On a new day, under a preview,
or with seasons off it does nothing and the script at the end of the
body takes over, which also points the stylesheets at the right season
or removes them. Every season dresses the same pieces,
documented in `season.js`'s header, and the shared rules in
`css/season.css` serve them all in the season's tokens. In season the
header's wordmark takes the bar's own action colour (`--kr-bar-action`)
rather than the season's brand gradient, so the bar reads as one accent:

- a corner piece with something dangling on a thread below it (a click
  drops it);
- things in the air over the page openers and the homepage hero, on a
  canvas: falling (leaves, petals, snow), rising (lanterns, thistledown),
  twinkling (stars, fireflies) or fireworks. They keep clear of what is
  read: `avoidRects` measures the type, links, buttons and pictures in the
  banner (and the face in the homepage portrait) and `clearance` thins a
  piece out and removes it before it reaches one, so they show in the
  margins and the free band. Winter's corner frost is cut to the same
  measurements (`kit.typeRects`, `fit` in `js/seasons/winter.js`);
- three pieces sitting on the footer's edge among small things strewn
  between them, each usually drawn with `kit.bit` (a click flares one
  and bursts something from it: most seasons toss three bits with the
  shared `kr-season-puff--scatter` rule, setting only its `--kr-puff-*`
  sizes, colours and tosses);
- a flyer that crosses once as the footer arrives;
- a favicon, a mark across the theme button's moon on hover, and a
  pointer for mouse users drawn as a thing of the day's (a lightsaber,
  a candy cane, a pencil: `kit.pointer`, its tip the hotspot, a halo
  round it for either theme; links keep the hand);
- a track in place of a post's reading bar, which still measures,
  hidden: burning down (a candle, a fuse), filling (a beam, a ribbon) or
  a line of things that change as the reader passes them;
- fog along the foot of the homepage hero and the gallery's opener, in
  the themes its tokens say;
- on the photo map, rims, a dusk on the tiles and a badge on the places
  the season owns, by tag or by name;
- the 404 page's words, and the photo strip, 404 photo and palette frame
  drawn from its photographs;
- toys of its own (`extra`), and `kit.walker` to send something along
  the footer's edge;
- on every page with margins (all but the gallery, whose grid runs the
  full width), a backdrop below the opener: the season's shapes in the
  margins beside the content (never under it, nor under a post's
  contents list), at three depths, sliding at their own pace as the page
  scrolls and swaying gently, and covered by anything opaque (a photo
  strip, the map); none on screens too narrow for margins;
- on a holiday, a ribbon across the bottom left corner of the screen:
  the one piece that is not decoration, a button that opens a short card
  about the day (`about` in the season's file) on hover, keyboard focus
  or a tap. Under the text the card has the reader's two switches, small
  ghost buttons: the sounds, on or off for this device without a reload,
  and one that turns the decorations off (it reloads with `?season=off`). On a phone it tucks into a dog-ear in the corner once the
  reader is half a screen down. The four seasons have none.

| Season | Its art | Its own |
|---|---|---|
| Spring | blossom twig and caterpillar; petals; tulips, daffodils, a robin; swallows; a vine whose buds open; morning mist (light) | a shower over an opener, then a rainbow; a click on an empty part of an opener or the hero plants a flower at its foot that grows and sways (eight at most); tagged `spring` frames |
| Summer | cherry branch and tyre swing; dandelion seeds (light) or fireflies (dark); sunflowers, a firefly jar, a sandcastle; a dragonfly; a sunbeam | a monarch by day, fireflies by night over the footer; a beach ball on the footer's edge that a click sends rolling and bouncing; tagged `summer` frames |
| Fall | oak twig and acorn; leaves; plain pumpkins; geese in a V; a twig dropping leaves; golden haze | a squirrel along the footer; a heap of leaves at the foot of the openers and the hero that a mouse sweeps up, the leaves drifting back down to settle; tagged `autumn` frames |
| Halloween | cobweb and spider; leaves; jack-o'-lanterns, gravestones, candy corn; a bat; a candle; fog (dark) | eyes in the footer that shut as the pointer nears; a black cat; ghosts rising from hovered post cards; a moon in the hero that a witch crosses; lightning on switching to dark |
| Winter | snowy branch and mitten; snow; snowmen; an owl; eaves growing icicles; frost | snow settling on the footer's edge; frost creeping in from the corners of the openers and the hero while the reader is still, cleared by a move or scroll; tagged `winter` frames |
| Burns Night | heather and a thistle, a mouse; thistledown and snow; haggis, a dram, neeps and tatties; a red grouse; a quill drawing a tartan ribbon; peat smoke (dark) | a line of Burns written out over the footer, the next one on a click |
| St Andrew's Day | saltire bunting and a fish; saltire confetti; a Highland coo, a puffin, pipes; a gannet that dives; bunting that flies out; a haar | clouds that drift into a white saltire over the hero and openers |
| Hogmanay | a clock and a lump of coal; fireworks; shortbread, black bun, coal; a shooting star; boot prints as the reader passes | the corner clock keeps time, and the hero counts down to the Bells, then bursts at midnight |
| Bonfire Night | a Catherine wheel and a toffee apple; fireworks and wood smoke; a bonfire, a sparkler, a rocket in a bottle; a rocket; a fuse burning down | sparkler trails after the pointer over the hero |
| May the Fourth, Revenge of the Fifth | twin suns over the dunes and a training remote (4th), a battle station and a probe droid (5th); stars; a floating saber that ignites, blue or red, with an astromech and a vaporator (4th) or a walker and a mouse droid (5th); a four-winged starfighter or a fighter between hexagonal wings; a lightsaber that grows as the reader goes; fighters in the margins; a nebula (dark) | 4th: a click on the corner jumps to light speed; a crawl receding into the stars on the 404 opener. 5th: a click fires the station's dish; a click on an opener cuts a saber slash that glows and fades |
| Diwali | a toran of marigolds with a star lantern; rising sky lanterns; three diyas; a sky lantern; a string of lights coming on; a warm haze (dark) | diyas along the footer lit one by one; a rangoli on the 404 page, poured from the missing address |
| Holi | a palash bough and a pouch of gulal; gulal rising (embers on the eve); a thali of colours, a pichkari in a lota, a dhol; a water balloon that bursts; a streak of colour filling as the reader goes; a haze of colour | thrown gulal that stays on the openers and builds up over the visit, never behind the type; a pyre on the footer on Holika Dahan, lit from the evening |
| Darwin Day | the "I think" tree and a beetle; peppered moths; three Galápagos finches; the Beagle; a tree of life branching as the reader goes; sea mist; finches on the places with animal photographs | a click mutates a finch's beak, kept for the visit; a tortoise along the footer; on the 404 page, biomorphs to breed by clicking; tagged `animals` frames |
| Pi Day | Archimedes' polygons about a circle and a slice of pie; digits of π; three pies; a flying pie; a wheel unrolling its rim as the reader goes | the corner's polygons doubling their sides; a Monte Carlo dartboard on the footer estimating π; Buffon's needles on the 404 page |
| World Book Day | a reading lamp and a bookworm; loose pages; a stack of books, tea, an open book; a paper plane; a shelf filling with books | a line from the quote wall on a slip over the footer, turned on a click; dog-eared openers; a torn 404 opener; the bookworm along the footer |
| International Cat Day | a ginger cat asleep on a shelf, its tail as the dangler; fluff and hearts; a cat in a box, yarn, a bowl; a kitten chasing a butterfly; paw prints as the reader goes | a tuxedo and a calico along the footer; a laser dot over the hero that a grey cat stalks and pounces on; a cat that knocks the 404 page off a table |
| Star Trek Day | a starship and a delta badge; stars; Earl Grey, a flute on its box, a PADD; a starship that jumps to warp; panel bars lit as the reader goes; a fleet in the margins | a click on the corner's starship engages, and it drops back out of warp; the footer's pieces beam in; a panel of coloured bars along the footer's top that powers up |
| International Women's Day | a sash in purple, white and green with a badge, the Venus symbol with a raised fist, and a Venus symbol on the thread; confetti and Venus symbols; mimosa in a jar, an enamel badge, a ballot box; an airship trailing a banner; a sash across a post's top; Venus symbols, fists and mimosa in the margins | a click on the badge raises the fist; a slip over the footer naming a woman whose work science and computing stand on, turned on a click |
| Firefly Day | a Firefly-class ship and a knitted hat with earflaps; stars; cargo crates, a toy dinosaur, a clay jug; a tumbleweed; a rope paying out as the reader goes; a dusty haze; ships in the margins | a click on the ship goes to full burn; the dinosaur rears when clicked; a wanted poster for the missing page on the 404 page |
| Hobbit Day | a round green door in a bank of turf, the Ring on its chain; smoke rings rising; a party cake, a basket of mushrooms, a pipe blowing smoke rings; a firework dragon; a road over a post that a traveller walks there and back again; morning mist (light); acorns, oak leaves, mushrooms and smoke rings in the margins; a long pipe for the pointer | a click on the Ring puts it on: the page greys, mist closes in and the pointer vanishes; a round door on the 404 page that swings open on a lamplit hall; a second-breakfast clock on the footer that tells the meal by the reader's clock; a hand-drawn map of the Shire along the footer |
| N7 Day | a frigate and a dog tag; blue motes rising; an armoured helmet, a fish tank, a model ship; the frigate crossing; a red and white stripe as the reader goes; frigates and chevrons in the margins; a red glow (dark) | a blue and a red prompt on the opener: the one clicked colours the drive, its trail and the stripe for the visit; fish that swim |

Every decoration is `aria-hidden`, takes no focus, keeps off post text,
the gallery, the lightbox and the slideshow, is dropped in print and
holds still under reduced motion (a season's toys check `kit.reduced`).
Winter keeps clear of Christmas: no trees, presents or red and green, the
candy-cane pointer aside. May the Fourth, Star Trek Day, Firefly Day, N7
Day and Hobbit Day evoke their films, shows, games and books in drawings
of the site's own (Star Trek Day's delta among them), never copied logos,
film designs or official art, and quote no books.

A clicked footer piece can also play a recording from `sounds/` (each
season's, credited on the colophon beside the slideshow's sounds; real
recordings only, freely licensed). Sounds are off until the reader asks:
`?season-sounds=on` stores `kr-season-sound` on the device and
`?season-sounds=off` clears it (`?spooky-sounds=` was its first name and
still works), both taken out of the address, and the palette offers
whichever applies. A recording is fetched only when it first plays.
`season.js` checks that the stylesheet knows its classes before adding
anything, so a stylesheet cached from before a season's rules shows no
half-styled decorations.

The address can override the date, once (it is stored and taken out of
the address): `?season=<key>` previews a season in this tab,
`?season=none` turns seasons off in this tab, and `?season=off` turns
them off on this device until `?season=on`. A post in memory of someone
carries `<body data-memorial>` (`krMemorialPage`), and no season, preview
or birthday hat dresses that page, while nothing about it is remembered
for other pages. The boot script in the head cannot see the body yet, so
on a reader's second page that day it adds the season's stylesheets as
usual and the script at the end of the body takes them off again. The palette offers off and
on in season, and while they are off a small grey tab in the bottom left
corner (`krSeasonOffTab`, styled by `css/season-off.css`, which it fetches
then, since the season sheets are not loaded) opens a card with a button that turns them back on. The
colophon's "The seasons" section draws every entry
in `KR_SEASONS` on this year's calendar (its inline script) with a
Preview link to each and the off and on links. The checks always run with no season
(`harness.set_season`, and `tests/js/runtime.js`), except the smoke pin
`check_season`, which shows each season on purpose.

To add a season: an entry in `KR_SEASONS` (with a rank, if it sits
inside another); `css/seasons/<key>.css` with its token blocks for both
themes (the contrast test measures them; set every `--kr-season-*` token
the shared rules read) and its own rules under banners; its art in
`js/seasons/<key>.js` (one `krSeasonKit.dress` call); `git add -N` both
before running the checks, which read only tracked files; its sounds in
`sounds/` with their credits; and its row in `SEASONS_UNDER_TEST` for
`check_season`.

### The birthday

On 12 October, Ken's birthday, `shared-components.js` (`krBirthday`)
fetches `js/birthday.js`, which puts a party hat on every photograph of
him: an svg over the picture whose viewBox is the picture's own size, so
the hat follows any width, crop (`object-fit` or `background-size`
cover) and the hero's slow zoom, left off where a crop would cut it. A
note by the pointer says it is his birthday while the pointer is over
him (a tap shows it for a moment), and the picture's alt text says he is
in a hat. Which pictures and where the hat sits are a table in that file
(`KR_BIRTHDAY_PHOTOS`, by file name), so a new photograph of Ken needs a
row there and nothing else. It is a decoration: the seasons' off switch
and `?season=none` leave it off. `?birthday=on` shows it on any day in
this tab and `?birthday=none` hides it; the smoke pin `check_birthday`
uses the first. Its rules are in `css/birthday.css`, which `birthday.js`
fetches with itself and waits for before it draws, so the stylesheet
every page loads does not carry them all year. That day the coffee button at the end
of a post asks for a slice of cake (`KR_BIRTHDAY_COFFEE`), over the
season's own words.

## The generators

Everything generated is written by a script in `.github/scripts/`, and
`run_checks.py` holds the one ordered list of them (`CHECKS`). The order
is dependency order: each generator comes after everything it reads, so
`run_checks.py --fix` can walk the list once and every step sees its
inputs already rebuilt.

```mermaid
flowchart LR
    posts["data/posts.json<br/>and the post HTML"] --> markup["normalize_post_markup.py"]
    markup --> rt["generate_read_times.py"]
    rt --> facets["generate_post_facets.py"]
    facets --> opener["apply_post_opener.py"]
    opener --> og["generate_og_images.py"]
    og --> related["generate_related_posts.py"]
    related --> renditions["generate_photo_renditions.py"]
    renditions --> dims["generate_photo_dims.py --stamp-img"]
    dims --> colours["generate_photo_colours.py"]
    colours --> feed["generate_feed.py"]
    feed --> photofeed["generate_photo_feed.py"]
    photofeed --> quotes["generate_quote_wall.py"]
    quotes --> pubs["generate_publications.py"]
    pubs --> listing["generate_listing_fallback.py"]
    listing --> words["generate_search_words.py"]
    words --> band["generate_series_band.py"]
    band --> figures["generate_page_figures.py"]
    figures --> sitemap["generate_sitemap.py"]
    sitemap --> mono["detect_monochrome.py"]
    mono --> head["generate_post_head.py --fix"]
    head --> chrome["generate_site_chrome.py"]
    chrome --> js["minify_js.py"]
    js --> css["minify_css.py"]
    css --> colophon["generate_colophon.py"]
```

Why this order, in the places it matters:

- The opener prints the read time, so it follows the read times; the
  share image draws the opener, so it follows the opener.
- The photo dimensions are stamped into post bodies, and the feed copies
  post bodies, so the feed comes after.
- The stylesheet pruner keeps only rules that tracked HTML and JS use, so
  the build follows every generator that writes HTML.
- The post head carries the word count and read time as JSON-LD, so it
  follows the read times, and it comes before the stylesheet build
  because the pruner reads every inline script, the JSON-LD it rewrites
  included.
- The listing bakes the first cards of `blog.html` (titles, dates, read
  times), so it follows the read times and the opener's inputs; the
  search words read the posts' prose, so they follow every generator that
  edits a post's text or markup, and come before the audit.
- The baked header and footer come after the post head (whose fixer leaves
  the body alone) and before the stylesheet build, because the pruner
  counts the classes that markup uses; the generator reads only the pages'
  own `renderHeader` options and `js/shared-components.js`.
- The colophon measures the repository (bytes, counts, checks per push),
  and every generator above can move one of its figures, so it is last.

`python .github/scripts/run_checks.py --list` prints the registry with
each entry's flags. [TESTING.md](TESTING.md) covers what each check
guards.

## The weekly jobs

```mermaid
flowchart TD
    cron1["Mondays 06:00 UTC<br/>.github/workflows/lastfm-refresh.yml"] --> listening["refresh_listening.py<br/>ListenBrainz: plays a week"]
    listening --> now["refresh_now.py<br/>ListenBrainz: count, track, albums"]
    cron1 --> details["refresh_book_details.py<br/>years and genres a lookup missed"]
    now --> v["validate_data.py on FILES"]
    details --> v
    cron1 --> bluesky["refresh_bluesky.py<br/>Bluesky posts that shared a post"]
    bluesky --> v
    v -->|valid| commit["commit and push FILES<br/>rebasing onto master"]
    v -->|invalid| stop["nothing committed"]
    cron2["Mondays 07:17 UTC<br/>.github/workflows/links.yml"] --> links["check_external_links.py"]
    links --> issue["one issue: External link report"]
    export["by hand: a Goodreads library export"] --> books["refresh_books.py --export<br/>books, reading, covers, books in progress"]
    books --> bdetails["refresh_book_details.py<br/>years and genres"]
```

**Live data** (`.github/workflows/lastfm-refresh.yml`). The `FILES` list
in the workflow is the eight files it writes: `data/lastfm.json`,
`data/now.json`, `data/lastfm-history.json`, `data/topalbums.json`,
`listening.json` (in `data/` too), `data/books.json`,
`data/bluesky.json` and `data/book-details.json`. Each
source fails on its own:
a failed fetch keeps that source's old values, the other sources still
update, whatever refreshed is validated against `data/schema/` and
committed, and a last step turns the run red if any source failed. It is
the only workflow that writes to the repository (`links.yml` can write
issues only), and it commits on its own, so pull before you push on a
Monday. `listening.json`, the listening history behind the music
page's calendar, is built up a week at a time: `refresh_listening.py`
counts only the weeks it does not have and the newest two, and never
drops a week on file ([DATA.md](DATA.md#listening)). Both listening
scripts read ListenBrainz through `listenbrainz.py`, which names the
account (`USER`).
`refresh_book_details.py` asks Open Library (no key) again about any
book whose year and genres a lookup missed
([DATA.md](DATA.md#years-and-genres)). `data/bluesky.json` says which Bluesky
post shared each blog post, so a post can show the replies to it with
its comments: `refresh_bluesky.py` reads my public feed with no key,
keeps every entry the feed no longer reaches, and drops one only when
Bluesky says its post was deleted
([DATA.md](DATA.md#bluesky-shares)). No step needs a key or a secret.
(The essay:
[Letting Robots Update Your Homepage](https://www.kenreid.co.uk/blog/letting-robots-update-your-homepage.html).)

**Reading data, by hand.** Goodreads retired its RSS feeds in October
2026, so nothing fetches the shelf on a schedule. After downloading my
Goodreads library export, `python .github/scripts/refresh_books.py
--export <file.csv>` merges its read shelf into `data/books.json` and
writes `data/reading.json`, keeps a cover for each new book (Open
Library's) in `img/covers/shelf/`, runs `refresh_book_details.py` with
the same export for the years and genres, and writes `data/now.json`'s
books in progress through `refresh_now.write_reading()`. Then the data
files and the covers are committed by hand
([DATA.md](DATA.md#reading)).

**External links** (`.github/workflows/links.yml`). Every link that leaves
the site, checked politely (one request at a time per host) and reported
in one issue that opens while any link is gone and closes when none is.
It never fails a run: the answer depends on other people's servers. It
is not in `run_checks.py` for the same reason.

**Site checks** (`.github/workflows/site-checks.yml`) runs on every push
to `master` and on pull requests. Pages deploys independently of it.

## The service worker

`sw.js` gives offline reading: pages a reader has seen open again without
a connection, and `offline.html` lists them when an unseen page is asked
for. Navigations, scripts, stylesheets and `data/*.json` go to the
network first and fall back to the cache, so a fresh page never runs
stale code or shows last week's data; images and fonts are served from
the cache and refreshed in the background. Three caches (`-core`, `-img`,
`-pages`), each named from `VERSION`. The file's header explains each
choice, what to bump and when, and why the `?v=` stamps protect the
first page after a new worker takes over. Every entry in its `PRECACHE`
list must be a tracked file, or the worker never installs; the audit
checks that. (The essay:
[Reading This Site Offline](https://www.kenreid.co.uk/blog/reading-this-site-offline.html).)

## Where to change what

| To change | Edit | Then run |
|---|---|---|
| Header, nav, recent posts in the menu | `krHeaderHtml` (the markup) and `krBindHeader` (the recent posts) in `js/shared-components.js`; the phone menu's behaviour in `js/site.js` | `generate_site_chrome.py`, smoke suite |
| Footer, or which pages it lists | `KR_PAGES` and `krFooterHtml` in `js/shared-components.js` | `generate_site_chrome.py`, audit, `js-tests` |
| The Ctrl+K palette | `js/palette.js` (pages come from `KR_PAGES`, authors from the reading data, the words of the text from `data/search-words.json`) | `js-tests`, smoke suite |
| Which words of a post's text the searches find | `generate_search_words.py` (the stop words, the size budget) | `generate_search_words.py`, `unit-tests` |
| The first cards baked into `blog.html` | `generate_listing_fallback.py` (`BAKED_COUNT`) and `adoptBakedCards` in `js/blog.js`, together with `createBlogCardElement` | `generate_listing_fallback.py`, `tests/test_generate_listing_fallback.py`, smoke suite |
| The reader's own conveniences (new since last visit, Continue, text size) | `js/reader.js`; the boot script's `data-prose` in `generate_post_head.py`; CSS in §10 | `js-tests`, smoke suite |
| Any colour, size or spacing | a token in `style.css` §01, or the component's section | `minify_css.py`, `check_css.py --check` |
| A post card | `createBlogCardElement` in `js/shared-components.js` and the baked copy in `generate_related_posts.py`, together | `generate_related_posts.py`, `tests/test_generate_related_posts.py` |
| The end of every post | `renderPostEnd` and its helpers in `js/post-end.js`, the frame (`krPostEndFrame`) and the trigger (`krPostEndLater`) in `js/shared-components.js`; CSS in §10 | `check_post_template.py` |
| Replies from Bluesky under a post | `js/bluesky-replies.js` (what is shown), `refresh_bluesky.py` (which Bluesky post belongs to which post), the hook in `renderPostEnd`; CSS in §10 | `js-tests`, `unit-tests`, a browser |
| From my shelf on a book post | `shelf` in `data/posts.json` (which posts, which authors); `js/post-shelf.js`; CSS in §10 | `audit` (`posts-shelf`), a browser |
| The post opener | `apply_post_opener.py`, CSS in §06 | `apply_post_opener.py` |
| The post head template | `generate_post_head.py` | `generate_post_head.py --fix` |
| Share images | `generate_og_images.py` (bump `RENDERER`) | `generate_og_images.py` |
| Blog filters, search, sort, the Cards / List layouts (`?view=list` is the archive: every post a line) and the "Start here" band (four hand-picked posts, in `blog.html`'s markup) | `js/blog.js`; the shared panel parts in `js/shared-components.js` | smoke suite |
| Gallery layout, its Order control or the lightbox | `js/gallery.js` (the gallery's strip of frames is `krLightboxStrip`), `js/lightbox.js` (`window.krLightbox`, the native `<dialog>`), CSS in §13 | `js-tests`, smoke suite |
| The gallery's colour filter | `generate_photo_colours.py` (which family a frame's pixels put it in), `COLOURS` and `renderColourBar` in `js/gallery.js`, the swatches in `style.css` §09 ("Colour filter") | `colours`, `unit-tests`, a browser |
| The exposure line in the lightbox and the gallery's "By the numbers" | `generate_photo_exif.py` (what is read from an original, and what never is; run by hand against a folder of originals), `krLightboxCaption` in `js/lightbox.js`, `renderShotFigures` in `js/gallery.js`, CSS in §13 | `data-schemas`, `unit-tests`, `js-tests`, a browser |
| The slideshow and its sounds | `js/slideshow.js` (the header lists its address settings; `MODES` holds each kind of slideshow, `SHOWS` their menu; `SOUNDS` lists each sound's file, loop length and credit), `slideshow.html`, CSS in §13 ("Slideshow"), the loops in `sounds/` (recordings under free licences, credited on the colophon under `#colo-sounds`), the Lively wallpaper package `wallpaper/kenreid-slideshow-lively.zip` (`build_lively_package.py`) | a browser: the smoke sweep only loads the page |
| The photo map | `map.html` (its script and styles are inline), `js/kr-map.js` (the base layer), `data/photo-locations.json` | smoke suite |
| Reading pages | `js/bookshelf.js`, `js/literature.js`, `js/bookwall.js`, CSS in §14 | `js-tests`, smoke suite |
| The music crate | `js/albums.js`, CSS in §15 | smoke suite |
| The listening calendar and its figures | `js/listening.js` (the page), `refresh_listening.py` (the data); CSS in §14, shared with the reading calendar, and §15 | `js-tests`, `unit-tests` |
| Publications on Data Science | `data/publications.json` | `generate_publications.py` |
| The quote wall | `data/quotes-all.json` | `generate_quote_wall.py` |
| Hover sketches | `js/covers.js` (posts), `js/covers-site.js` (elsewhere); how they play, on hover or in view, `js/live-covers.js` | `check_live_covers.py --check`, smoke suite |
| The Lab | `js/lab.js` (which posts, in which groups) and `lab_groups` in `generate_listing_fallback.py`, together | `generate_listing_fallback.py`, smoke suite |
| The interactive demo engine | `js/kr-viz.js`, CSS in §12 | `viz_verify.py`, smoke suite |
| Offline behaviour | `sw.js` (bump `VERSION` when caching changes) | `perf_budget.py` (the offline scenario) |
| Theme toggle, or the first-visit theme | `js/theme.js`, and `THEME_BOOT` in `generate_post_head.py` (the two make the same choice: stored, else the system's) | `generate_post_head.py --fix`, smoke suite |
| A season or holiday | `KR_SEASONS` in `js/shared-components.js`, `js/season.js` and `js/seasons/<key>.js`, `css/season.css` and `css/seasons/<key>.css` (see "Seasons") | `js-tests`, `tests/test_contrast.py`, smoke `check_season` |
| Analytics | `js/analytics.js` (`GA_ID`) | audit |
| Anything a check enforces | the check, and the doc that describes the rule | `run_checks.py` |

## Adding a page

1. Copy the closest existing page (`about.html` for a page with the photo
   strip, `privacy.html` for a lean one). Keep the head order and the
   script order above, and the two empty slots, `#header-section` and
   `#footer-section`: `generate_site_chrome.py` fills them (step 5).
2. Give it the page opener (`.breadcrumb-area`, markup in
   [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md#page-opener)) and section
   headings. In its `renderHeader` call, set `active` to the header's key
   for it (`about`, `data_science`, `gallery`, `literature`, `music`,
   `blog`, `contact`), with `child` naming a page inside the Photography,
   Data Science or Literature menu (`map`, `slideshow`, `lab`, `books`,
   `quotes`) or `blogChild` one inside Blog's (`series-index`), or leave it
   out for a page that is not in the menu, as `colophon.html` and
   `404.html` do.
3. Add an entry to `KR_PAGES` in `js/shared-components.js`:
   `{key, label, href, blurb, inFooter, inPalette, parent?, also?}`. It
   reaches the footer only with `inFooter` set (`'explore'` or `'fine'`)
   and the palette only with `inPalette: true`; `also` holds the words
   people type for it that its label and blurb do not ("cv", "rss"),
   which the palette matches as tags. The audit fails a top-level page
   with no entry (the `site-map` rule); the pages left out on purpose,
   `404.html` and `offline.html`, are listed in `NOT_IN_SITE_MAP` in
   `audit_site.py`. The header menu is written by hand, not built from
   `KR_PAGES`: if the page belongs in the top menu, add it to
   `krHeaderHtml` too.
4. If it should have a share card of its own, add it to `PAGES` in
   `generate_og_images.py`, run the script, and point `og:image` and
   `twitter:image` at `img/og/page-<name>.jpg`.
5. `git add -N` the new file (the stylesheet pruner and the header and
   footer generator read only tracked files), then
   `python .github/scripts/run_checks.py --fix`. The baked header and
   footer, the sitemap and the colophon pick the page up.
6. A page that draws a list of posts from `posts.json` also gets the
   list for readers without scripts: put the `listing-fallback` marker
   pair after its grid and add the page to `targets` in
   `generate_listing_fallback.py`. `lab.html` is the model: its grid,
   `#lab-grid`, also joins the rule that holds an empty grid's height
   (`style.css` §09) and the listings in the smoke suite's
   `check_listing_load_failure`.

## Adding a series

A series is a name in `data/posts.json` (`"series": {"name": ..., "part": n}`)
plus a landing page.

1. Copy an existing landing page, such as `series-feedback.html`, to
   `series-<slug>.html`. The slug is `sitelib.series_slug` of the name
   ("Algorithms, Live" is `algorithms-live`), the same rule as
   `seriesPageHref` in the browser. The copy carries the
   `data-series` attribute to change, the `renderSeriesPage()` call and
   the no-script listing markers, and keeps what every series page has:
   the crumbs Home, Blog, Series, then the series; the feed's
   autodiscovery link after the canonical; "Browse all posts" and "All
   series" at the foot. The audit fails a series page that lacks one of
   those three (`series-page-parts`). `renderSeriesPage` fills the count
   and the "Latest: Part N" line under the lede.
2. Set `blogChild` in its `renderHeader` call, as the other landing
   pages do.
3. Give the first post its `series` entry in `data/posts.json`. The blog
   menu, the series index and the post's series line pick the series up
   from there.
4. `git add -N series-<slug>.html`, then `run_checks.py --fix`: the
   sitemap, the no-script listing (`generate_listing_fallback.py`), the
   blog's "Read in order" band (`generate_series_band.py`, which shows a
   series once it has three parts and quotes the page's meta description)
   and the post heads' series JSON-LD are regenerated. The audit fails a
   series without a tracked landing page or a sitemap entry.
