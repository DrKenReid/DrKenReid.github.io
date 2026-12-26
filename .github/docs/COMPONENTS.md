# Post components

What goes inside a blog post: the skeleton every post shares, the
components an author writes into the text, what the runtime adds without
being asked, the `posts.json` entry, and the hover sketch every post needs.
The CSS for every component here is in `style.css` §10 (the reading column
and its furniture) and §11 (the components); each section's comments
carry the same markup.

Posts used to be started by copying the last one, and inline styles
travelled from post to post until a colour written into a `style`
attribute was unreadable in the dark theme. So the markup below is the
contract: `normalize_post_markup.py` moves the old forms onto these
classes, and the audit fails a published post that brings one back
([The audit's post rules](#the-audits-post-rules)).

## Writing a post

1. **Add the entry** at the top of `data/posts.json`
   ([fields](#postsjson)). `readMinutes` and `words` can wait: the read-time
   generator writes them.
2. **Write the head.** `python .github/scripts/generate_post_head.py <slug>`
   prints the canonical head for that entry. Paste it into
   `blog/<slug>.html`. The description and keywords it fills in come
   from the entry's excerpt and tags; rewrite those lines if they read
   badly as a search snippet, and leave the rest to the script.
3. **Write the body** from the [skeleton](#the-skeleton), using the
   components below. Every photograph of your own gets the copyright
   caption; every `<img>` gets `alt`, `loading="lazy"`, and a `width` and
   `height` (the photo-dimensions generator can stamp them). A photo that is
   a gallery frame (`img/photography/thumb/N.webp`) also gets a `srcset` of
   its 800px double and its hero, with `sizes` for the 760px column, from
   the same `--stamp-img`: the thumb stays the `src`, and the full-resolution
   toggle sets the `srcset` aside while it shows the original.
4. **Write the hover sketch** for the post's card in `js/covers.js`
   ([The hover sketch](#the-hover-sketch)). The build fails without one.
5. **`git add -N blog/<slug>.html` and every new file it references**
   (its images under `blog/img/`, a new thumbnail), so the stylesheet
   pruner, the sitemap and the audit can see them: once the post is
   tracked, the audit fails it for pointing at an untracked file
   (`untracked-ref`). Then `python .github/scripts/run_checks.py --fix`.
   That builds the read time, the facets, the opener, the share image,
   the related-post cards, the image sizes, the feed, the no-script
   listings and the cards baked into `blog.html`, the search words, the
   blog's series band, the sitemap, the head, the baked header and
   footer, and the stylesheet, in that order, and then checks everything.
   The opener step also writes the phone-size copy of the opener's
   photograph (below).
6. **Look at it** in a browser, dark and light, at a phone width and a
   desktop width, and run the browser suites
   (`run_checks.py --browser`, or `check_post_template.py blog/<slug>.html`
   for this post alone).

A later edit that changes the word count needs `run_checks.py --fix`
again: the read time, the opener's kicker and the head's `wordCount` all
copy it. Set `updated` in the entry (YYYY-MM-DD) only for a change in
substance; it becomes `dateModified` and the sitemap's `lastmod`.

## The skeleton

The body of every post, annotated. `blog/rating-systems.html` is a clean
real example.

```html
<body>
  <div id="header-section"></div>                 <!-- left empty: generate_site_chrome.py bakes the skip link and header in
                                                       between BEGIN/END site-header markers; renderHeader binds them,
                                                       or builds them while the slot is empty (a draft) -->

  <main id="main-content">
  <!-- The opener. Write this banner; apply_post_opener.py replaces it with
       the full opener (photograph, crumbs, kicker, title, standfirst),
       built from posts.json. The photograph path is site-absolute. A
       gallery hero is credited to Ken; credit any other hero by hand with
       <p class="kr-opener__credit">...</p> after the standfirst, and
       rebuilds keep that line. -->
  <section class="breadcrumb-area" style="background-image: url(/img/photography/hero/<n>.webp);">
    <h1 class="page-title">The Post Title</h1>
  </section>

  <div class="about-us-area section-padding-80 clearfix" id="main-content-body">
    <div class="container">
      <div class="blog-post">                     <!-- the article: every generator finds it by this class -->
        <h1>The Post Title</h1>                   <!-- hidden under the opener; kept for the outline -->
        <div class="blog-meta">                   <!-- renderPostMeta redraws it: tags, RSS -->
          12 April 2026 &middot; <span class="blog-tag">books</span>
        </div>

        <p>The first paragraph gets the drop cap and a small-caps lead-in.</p>

        <div class="plain-english-box">           <!-- optional glossary, folded by default -->
          <h2>Quick jargon guide</h2>
          <ul><li><strong>Term</strong>: definition.</li></ul>
        </div>

        <h2>A section</h2>                        <!-- h2s feed the contents rail -->
        <p>Prose, figures, quotations ...</p>

        <h2 class="section-heading" id="references">References</h2>
        <ol class="references"><li id="ref-1">...</li></ol>

        <!-- generate_related_posts.py bakes .related-posts here, as the
             last child; the end band is built after it at runtime. -->
      </div>
    </div>
  </div>
  </main>
  <hr>
  <div id="footer-section"></div>                 <!-- the same, between the site-footer markers -->

  <script src="../js/site.js?v=<stamp>"></script>
  <script src="../js/lightbox.js?v=<stamp>"></script>
  <script src="../js/shared-components.js?v=<stamp>"></script>
  <script>renderHeader('header-section', { basePath: '../', active: 'blog' });
renderFooter('footer-section');</script>
</body>
```

- Every post loads the same scripts, in this order; the audit warns on a
  post whose list differs (`script-drift`). The only additions allowed
  are `OPTIONAL_POST_SCRIPTS` in `audit_site.py` (each loaded from
  `min/`): `js/kr-viz.js` for a demo, `js/katex-loader.js` for equations
  (it gives the post `krRenderMath(el)`), `js/nerd-mode.js`, and
  `js/prism-loader.js` (rarely needed, see [Code](#code)).
- There is no back link at the end ("Back to all posts"): the end band's
  pager and the header do that job, and the audit rejects one.
- `data-no-toc` on `.blog-post` turns the contents rail off for a post
  whose layout it would crowd. The contents box in the text stays, shown
  at every width.
- `data-progress="belt"` on `.blog-post` draws the reading-progress bar
  as a Factorio belt, grey with yellow arrows running along it (the
  Factorio posts), in place of the plain bar and of any season's track. A
  new look is a `.kr-progress-dress--<look>` rule in style.css §10.

### The head

Written by `generate_post_head.py --fix`: `lang="en-GB"`, the removal of
`#preloader`, `js/analytics.js`, the `?v=` stamps on the stylesheet and
scripts, the Open Graph image (with its size and alt), URL, type, site
name, locale and article dates, and `twitter:image` (both images are the
share card `img/og/<slug>.jpg`),
the hero preload (a pair when the opener has a phone-size file, each
gated by a media query so a phone fetches only the small one), the
theme boot script (word for word, straight after the charset: the
reader's theme, text size and season, in the first frame), the font and
`data/posts.json` preloads after the stylesheet link, the feed's
autodiscovery link after the canonical
(`<link rel="alternate" type="application/rss+xml">`, as `blog.html`,
`index.html` and the series pages carry it), and the BlogPosting JSON-LD,
rebuilt whole. It inserts the BreadcrumbList, keywords, icon and manifest
when they are missing and never rewrites them. Its docstring lists every
element and why it is there.

What a person writes: the `<title>`, the meta description and keywords,
the Open Graph and Twitter titles and descriptions, `citation_title` and
`DC.title` (and the citation and DC dates when a date changes). The
citation and Dublin Core tags come from the head
`generate_post_head.py <slug>` prints for a new post, and after that are
only checked: `--check` requires them to be present and compares the
canonical link, the citation dates, `citation_public_url` and `DC.date`
with `posts.json`, but `citation_title` and `DC.title` only for presence,
so after a retitle they keep the old title until you change them. The
share card itself is drawn by `generate_og_images.py` from the opener's
photograph, the title and the kicker. (The essay:
[The Invisible Half of a Blog Post](https://www.kenreid.co.uk/blog/invisible-half-of-a-blog-post.html).)

## posts.json

`data/posts.json` is the list of published posts, newest first, and the
source of the listing, the cards, the palette, the opener, the head, the
feed, the sitemap and the share image. `data/schema/posts.schema.json`
defines it (`additionalProperties: false`, so a misspelt key fails the
`data-schemas` check).

| Field | Written by | Meaning |
|---|---|---|
| `title` | you | the title as the opener, the cards and the JSON-LD print it |
| `date` | you | publication date, YYYY-MM-DD |
| `updated` | you, optional | the last change in substance, YYYY-MM-DD; never taken from git |
| `tags` | you | lower-case topics, one to three (most posts need one); each must be in `ALLOWED_TAGS` in `audit_site.py` (a new tag would become a new filter button) |
| `category` | you | the opener's kicker and the JSON-LD `articleSection`: one of the schema's enum; each has sign-off routes in `KR_ROUTES` and newsletter words in `KR_INVITES` in `js/shared-components.js` |
| `excerpt` | you | the standfirst under the opener, and the card excerpt |
| `url` | you | `blog/<slug>.html` |
| `image` | you | the card picture: a gallery thumbnail (never its hero, which is several times the bytes), a `blog/img/` file, or a full URL; a photograph no other post opens on (the audit's `hero-reuse` rule) |
| `series` | you, optional | `{"name": "...", "part": n}`, or a list of them for a post in two series; each name needs a landing page ([ARCHITECTURE.md](ARCHITECTURE.md#adding-a-series)) |
| `shelf` | you, optional | the authors a post about books is about, each as `data/books.json` spells the name (`["Patrick Rothfuss"]`); the end band then carries the From my shelf strip ([below](#the-end-band)). Every name needs a rated book or a saved quote (the audit's `posts-shelf` rule) |
| `readMinutes`, `words` | `generate_read_times.py` | `words` is every word in the article (the JSON-LD `wordCount`, the homepage total); `readMinutes` is 220 words a minute, rounded up, without the code in a folded listing (`details.code-example` with no `open`) |
| `interactive`, `code` | `generate_post_facets.py` | present, as `true`, when the post mounts a demo (`KRViz.mount`) or has a `<pre><code>` block; the blog filter's Format row, the series index and the colophon read them |

The tags in use today: advice, ai, books, data science, finance, music,
personal, philosophy, photography, science, technology, television,
writing. Use as few as the post needs; most need one.

## Components

Each entry: the markup, the classes, what drives it, what it does for
accessibility, and what not to do.

### Figures

```html
<figure>
  <img src="../img/photography/thumb/<n>.webp" alt="What the photograph shows" loading="lazy" width="400" height="266">
  <figcaption class="figure-note">
    <span class="figure-copyright">&copy; Ken Reid. All rights reserved.</span>
    Caption text.
  </figcaption>
</figure>
```

- **Pairs.** Two plain figures in a row sit side by side from 768px.
  A figure that must stand alone is `figure.kr-figure--solo`: that class,
  not a `style` attribute, is the opt-out from pairing.
- **Image classes.** `.kr-figure-img` is the house image (column width,
  8px corners, flush with its caption); `.kr-figure-img--portrait` caps an
  upright frame at a landscape frame's height; `.kr-figure-img--natural`
  shows a small picture or animation at its own size, centred, rather
  than stretched to the column; `.kr-figure--center` centres a figure's
  contents (a table, an equation, a small picture).
- **Animations.** A moving picture (a GIF, or an animated WebP where that
  is lighter) sits in a `<picture>` whose first `<source>` is a
  still frame for `(prefers-reduced-motion: reduce)`, so a reader who
  asked for less motion gets the still.
- **Captions.** `.figure-note` is the house caption. Every photograph of
  Ken's carries the `.figure-copyright` span, with or without a caption
  after it. The cat photographs (kwee, chaos, yoyo and nila) and book
  covers need no copyright line. Third-party images carry their source
  and rights in the caption instead, for example "&copy; the
  photographer. Used here for commentary."
- **Lightbox.** A gallery thumbnail (`img/photography/thumb/<n>.webp`)
  opens the full-size original from the `photos-v1` release in the
  lightbox: `initLightboxFix` wraps it in a link at runtime and
  `js/lightbox.js` opens it. A post's photographs open as one set (arrows,
  swiping, a counter), each captioned with its image's `alt`, and show
  their thumbnail until the original arrives; charts and diagrams open
  one at a time. Do not link a photograph yourself, and never link the
  release PNG as a download.
- **Diagrams are not pictures.** Boxes, arrows and labels are built as
  a `.kr-diagram` ("Diagrams", below), never drawn as an image.
- **Two themes.** A picture drawn once for each theme goes in one figure
  as `img.theme-img-light` and `img.theme-img-dark`; only the theme's own
  shows. A dark chart that should read as a card in the light theme takes
  `.chart-dark`.
- Every image has `width` and `height`, so the page reserves its box
  before the file arrives; `generate_photo_dims.py --stamp-img` writes
  them from the file.
- Do not: size or space a figure with a `style` attribute; put a
  `<figure>` directly inside a list (invalid HTML, and an audit error).

### Photo grid

A contact sheet of photographs in one figure, one caption for all.

```html
<figure>
  <div class="photo-grid">
    <img src="../img/photography/thumb/<n>.webp" alt="..." loading="lazy" width="400" height="266">
    <img src="../img/photography/thumb/<m>.webp" alt="..." loading="lazy" width="400" height="266">
  </div>
  <figcaption class="figure-note"><span class="figure-copyright">&copy; Ken Reid. All rights reserved.</span></figcaption>
</figure>
```

Columns, not a grid, because photographs arrive in mixed shapes. Two up,
one up under 576px. Each thumbnail becomes its own lightbox link.

### Full resolution

`<div class="blog-post" data-fullres>` on a photography post:
`initFullResMode` adds a "Load high resolution versions" panel at the top
of the post and a link under each photograph that swaps that one
thumbnail for the release original. The panel warns how much the
originals weigh: 2.7 MB a photograph by default, or the total in MB that
`data-fullres-size="60"` gives. A failed load falls back to the thumbnail
and says so. Do not paste the script into the
post; the attribute is all of it.

### Embeds

A video loads only when asked for: a facade button stands in for the
player until it is clicked.

```html
<figure class="kr-figure--solo kr-figure--embed">
  <button type="button" class="kr-embed-facade"
          data-embed-src="https://www.youtube.com/embed/<video-id>"
          data-embed-title="What the video is">
    <span class="kr-embed-facade__play" aria-hidden="true"></span>
    <span class="kr-embed-facade__title">What the video is</span>
    <span class="kr-embed-facade__note">Click to load the YouTube player</span>
  </button>
  <figcaption class="kr-figcaption">Context for the video.</figcaption>
</figure>
```

- `initEmbedFacades` swaps the button for the iframe on click and moves
  focus into it. Facade and player are both 16:9 at full width, so the
  swap does not move the page. `data-embed-height` sets a fixed height for
  an embed that is not a 16:9 video; video players ignore it.
- Nothing is fetched from YouTube until the reader asks, which keeps the
  page fast and third-party requests out of a reading.
- The facade is a real `<button>` named by its title, so it works from
  the keyboard.
- Do not: paste a raw YouTube `<iframe>` (an audit error,
  `youtube-iframe`).

A Reddit post (a clip that lives only there) uses the same facade, with
`data-embed-src="https://embed.reddit.com/r/<sub>/comments/<id>/<slug>/?embed=true"`
and the note "Click to load the Reddit post". The frame loads in the
page's theme (`krEmbedSrc` adds `&theme=dark` or `light`) and takes the
height the post reports in its `resize.embed` message (`krEmbedResize`),
so it needs no `data-embed-height` and no Reddit script on the page.

An Instagram post is the `blockquote.instagram-media` Instagram's own
snippet writes, without its `style` attribute (§11 sizes it), inside a
`figure.kr-figure--solo.kr-figure--embed`, with Instagram's script
(`https://www.instagram.com/embed.js`) loaded once near the end of the
page.

### References and citations

```html
<p>A claim that needs a source.<sup><a href="#ref-1" class="cite-ref">[1]</a></sup></p>
...
<h2 class="section-heading" id="references">References</h2>
<ol class="references">
  <li id="ref-1">Author, A. (2024). <em>Title.</em> Publisher. <a href="https://doi.org/<doi>">https://doi.org/<doi></a></li>
</ol>
```

- The one shape: `ol.references > li#ref-N`, cited by `a.cite-ref`
  pointing at `#ref-N`. Sidenotes, citation previews and the jargon skip
  list all read it, and the audit fails a `cite-ref` whose target is not
  a `li#ref-N` in an `ol.references`.
- From 1360px `initPostSidenotes` copies each reference beside its first
  citation (compact: number, author and year, title, one link). The list
  stays the canonical copy and the sidenotes are `aria-hidden`.
- Hovering or focusing a citation shows the reference in a card
  (`initCitePreviews`). On a touch screen the first tap shows the card,
  docked at the foot of the screen with a "Go to reference" link, and a
  second tap on the citation makes the jump.
- `initReferenceBackLinks` ends each reference with a small arrow
  (`a.kr-ref-back`) back to its first citation, which gets an id
  (`cite-ref-N`) when it has none; the reference or citation a link
  lands on is tinted while it is the page's target.
- A post that folds the list away uses
  `<details class="faq-item kr-references" id="references"><summary>References</summary><ol class="references">...</ol></details>`.
- Do not: style a reference list by hand or use another list shape.

### Code

```html
<pre><code class="language-python">print("hello")</code></pre>

<details class="code-example"><summary>Python example</summary>
<pre><code class="language-python">...</code></pre>
</details>
```

- Every `pre > code` names its language (`language-text` for output);
  the audit fails one that does not (`code-language`).
- `initCodeHighlighting` loads Prism, with the language files the classes
  name, for any post with classed code. Do not call `loadPrism` yourself
  or include `js/prism-loader.js` for that; `normalize_post_markup.py`
  removes such calls. (The nerd-mode posts, which re-highlight from their
  own toggle, are the exception.)
- `details.code-example` folds a long listing away until asked for.
  Open, it is a window 70vh tall that scrolls inside itself. Its code
  does not count towards the read time while it starts closed
  (`generate_read_times.py`); one with `open` does.
- Every `pre` in a post gets a Copy button (`initCodeCopy`, which wraps
  it in `div.kr-code`), except the citation box's BibTeX, which has its
  own.
- Inline `<code>` in prose needs no class.

### Links, lists and inline code

Plain markup, no classes: the post's type rules style them.

```html
<p>See <a href="in-defense-of-audiobooks.html">my post on audiobooks</a>,
the <a href="../data_science.html">research page</a>, or
<a href="https://example.com" target="_blank" rel="noopener noreferrer">a source</a>.
The file sat in <code>Music\Rock\</code>.</p>
<ul><li>A point.</li></ul>
```

- A link to another post is relative to `blog/`; a link to a page goes
  up one level (`../data_science.html`).
- A link that opens a new tab carries `rel="noopener noreferrer"`;
  `annotateNewTabLinks` adds "(opens in new tab)" for screen readers by
  itself.
- Do not colour or underline a link by hand: a link in a post's prose is
  the action red with a drawn underline that thickens on hover (§10),
  and a citation (`a.cite-ref`) is left out of that on purpose.
- A link that should look like a button (open the app, download the
  data) is a `.kr-btn` in a `.kr-btn-row`, never a class of the post's
  own:

  ```html
  <div class="kr-btn-row kr-btn-row--below">
    <a class="kr-btn kr-btn--primary" href="https://example.com" target="_blank" rel="noopener noreferrer">Open the simulator</a>
  </div>
  ```

  The post's link colour outranks a one-class button rule, so the label
  comes out red on the button's fill (DESIGN-SYSTEM.md, "Buttons").

### Jargon

A post's terms, defined once, explained where they are used.

```html
<div class="plain-english-box">
  <h2>Quick jargon guide</h2>
  <ul>
    <li><strong>Redundant coding</strong>: never letting colour be the only cue.</li>
  </ul>
</div>
<p>... <jargon key="redundant coding">coding it twice</jargon> ...</p>
```

- The box and the post agree, both ways. Every term in the box is one the
  post uses, worded as the post words it, and every term of art the post
  leans on is in the box. A term the post never uses defines nothing, since
  the tooltips only find the box's own words. The audit holds published
  posts to it (`jargon-unused`, `jargon-marker`, below; `check_jargon`
  through `sitelib.jargon_report`), and the draft lint holds drafts to it
  before they publish. A plural, either half of `Term (ABBR)`, or either
  side of `A / B` or `A vs B` counts as a use.
- `applyJargonTooltips` reads the box (a `.plain-english-box` whose
  heading says jargon, glossary or plain English, or any of whose list
  items holds a `<strong>` term) and wraps a term's first use in each
  `h2` section in `<abbr title="definition" tabindex="0">`, which the
  CSS draws as a card on hover and keyboard focus; Escape puts a showing
  card away until the term loses both. It skips the chrome: the meta
  line, summaries, the reference list, sidenotes, captions, the pager and
  the end band.
- A short built-in list of site-wide terms (`GLOBAL_JARGON` in
  `applyJargonTooltips`: common abbreviations and tool names) is matched
  on every post, including a post with no glossary box; a post's own
  glossary overrides an entry with the same term.
- `<jargon>` marks a use the matcher would not find (a different wording,
  or a term used before its section), with `key` naming the glossary
  entry. Markers it cannot resolve keep their words and lose the tooltip.
- `autoCollapseTopJargonBox` folds the first glossary box into a closed
  `<details>`, so it does not stand between the reader and the opening.
- Do not: wrap terms in `<abbr>` by hand throughout; the matcher does it
  once per section, which is the point.

### FAQ

```html
<div class="faq-section">
  <h2>Common questions</h2>
  <details class="faq-item">
    <summary>A question?</summary>
    <p>The answer.</p>
  </details>
</div>
```

Native `<details>`, no script, except that a printed post opens every
answer and the glossary box for the print and closes them after it
(`initPrintExpand`). Keep the summary plain text: no heading inside a
`<summary>`.

### Scene box

A standing example the post returns to (the Cognitive Biases series'
dinner table), set apart from the argument.

```html
<aside class="kr-scene">
  <p class="kr-scene-label">The dinner table</p>
  <p>The scene.</p>
</aside>
```

The label is a label, not a heading, so it stays out of the outline and
the contents rail. A figure inside sits closer to the scene's text.
Introduce the scene in ordinary prose before the box.

### Content warning

```html
<p class="kr-content-warning" role="note">Content warning: this post discusses ...</p>
<p><strong class="kr-warning-label">Spoiler alert:</strong> the paragraph that gives it away.</p>
```

Amber (`--kr-caution`), because red means clickable. `role="note"` makes
the warning a region a screen reader can find or skip; `initDropCap`
skips it, so the drop cap lands on the first paragraph of the post
proper.

### In memoriam

```html
<body data-memorial>
```

For a post in memory of someone. The page drops the seasonal decorations
and the birthday hats, whatever the date (`krMemorialPage`;
ARCHITECTURE.md, "Seasons"). Its opener picture draws slowly away over
45 seconds, once (`kr-opener-recede`, style.css, "Editorial post
opener"), combined with the usual scroll drift; under reduced motion it
does not move. The attribute sits on `<body>`, which no generator rewrites.

### Audio card

```html
<div class="kr-audio-card">
  <span class="kr-audio-card__label">&#9654; The sound itself</span>
  <audio class="kr-audio-card__player" controls>
    <source src="<audio-url>" type="audio/mpeg">
    Your browser does not support the audio element.
  </audio>
  <p class="kr-audio-card__note">A sentence, or a transcript, on what you are hearing.</p>
</div>
```

Always give the note: a reader who cannot play audio still learns what
it is.

### Quotations

Every `blockquote` in a post is a centred pull quote between two short
rules, and clicking it copies the quotation with its attribution
(`initCopyQuotes`).

```html
<blockquote>
  <p>Quoted text.</p>
  <cite>Attribution, <em>Source</em></cite>
</blockquote>

<blockquote class="kr-pullquote">          <!-- quieter: a line from someone else -->
  <p>Quoted text.</p>
  <footer>Attribution</footer>
</blockquote>

<blockquote class="kr-pullquote kr-pullquote--display">   <!-- the line the post builds to -->
  <strong>Knowledge is power.</strong>
</blockquote>
```

Do not colour a quotation with a `style` attribute (the audit warns,
`inline-color`); an inline grey was 2.3:1 on the dark page.

### Notes

```html
<p class="kr-muted-note">Sources: ...</p>                    <!-- a source line, a credit -->
<p class="kr-muted-note kr-muted-note--center">The chart below ...</p>
<p class="kr-endnote"><strong>Part II is now up.</strong> ...</p>   <!-- set off by a hairline -->
```

These replace the grey paragraphs posts used to colour by hand, which
fell below 4.5:1 on the warm page.

### Tables

```html
<div style="overflow-x:auto"><table class="kr-table">
  <thead><tr><th scope="col">Option</th><th scope="col">Score</th></tr></thead>
  <tbody><tr class="kr-row-mark"><td>deep work</td><td class="kr-delta--down">&minus;8</td></tr></tbody>
</table></div>
```

Hairline rows in the theme's greys, zebra striping, a sideways scroll
with edge fades on a phone. `.kr-table--fit` sizes a table to its contents
and centres it. `.kr-delta--up`, `--down` and `--zero` colour a signed
change, which is never the only cue: the sign is in the number.
`th scope` names the headers for a screen reader.

A table whose cells are sentences (options with notes, a values grid)
adds `.kr-table--stack`, on a `.kr-table` or any other post table: under
576px each row becomes a card, its first cell the heading and every
other cell a line with its column's name beside it (`initStackTables`
copies the names onto the cells). A long header can carry
`data-short="..."` for the card label. Keep numeric tables as they are:
a row of numbers reads better scrolled than stacked. Code in a
`.kr-table` cell never wraps, so an address or hostname stays whole.

### Book covers

```html
<div class="kr-cover-row">
  <img class="kr-cover" src="img/<cover>.jpg" alt="The Name of the Wind cover" width="331" height="500">
</div>

<div class="book-cover-grid">
  <div>
    <img class="kr-cover" src="img/<cover>.jpg" alt="..." width="331" height="500">
    <p class="kr-cover-title">The Name of the Wind</p>
    <p class="kr-cover-meta">2007 &middot; Book One</p>
    <p class="kr-cover-blurb">A sentence on the book.</p>
  </div>
</div>
```

`.kr-cover-row` is a strip of a series' covers at one height;
`.book-cover-grid` is two columns of cover cards at every width. A cover that
is not the real one yet (a fan's art for an unreleased book) adds
`.kr-cover--faded`. A single cover floated beside the text is
`.book-cover--left` or `--right` inside a `.bsec` section, which contains
the float.

A review that rates the book puts the cover in `.kr-book-side` (add
`--right` to float it right) with a `dl.kr-rating` under it: my rating,
then the Goodreads average in a `div.kr-rating__crowd`. Each row's
`.kr-rating__stars` span takes `style="--kr-stars: 4.21"` (0 to 5) and
fills that share of five stars; the number beside it is the value, with
`<span class="sr-only"> out of 5</span>` after it. On a phone the column
becomes a row, the cover with the ratings beside it. The style.css
banner "Cover with ratings" has the full markup.

A ranked list of books can open with a ratings dot plot,
`figure.kr-dotplot`: one `li` per book with `style="--kr-dot-me: 4;
--kr-dot-crowd: 3.94"`, `data-rank` and `data-year`, the title in
`.kr-dotplot__label` with a `.sr-only` sentence of the same facts, and
an aria-hidden track. It is real text, so it reads at a phone's width
where a picture of a chart does not. `initDotplots` (`js/post-extras.js`)
makes each label a link to the review whose heading starts
"<rank>." (or to the row's `data-href`), and shows a card with the
year, the rank, both ratings and the gap on hover, focus or a first tap.
`tests/js/post-runtime.test.js` holds the plot to the rating cards. The
style.css banner "Ratings dot plot" has the markup.

### Cite this post

A BibTeX box with a copy button, for posts likely to be referenced:
`.kr-cite-this` with `__title`, `__intro`, a `pre`, `button.kr-cite-this__copy`
and `__apa`. The markup and the copy script are in
`blog/evolutionary-computation-identity-crisis.html`.

### Timeline

```html
<ul class="blog-timeline">
  <li><span class="tl-year">2012&ndash;2014</span><span class="tl-dot"></span><span class="tl-body">What happened.</span></li>
</ul>
```

### Diagrams

A diagram (a family tree, a flow, a labelled map: anything that explains
by boxes, arrows and labels) is HTML, not a picture, and every part of it
can say more on hover. This is the default for every new diagram; a PNG
or a light and dark image pair is for photographs, screenshots and data
charts drawn elsewhere.

```html
<figure class="kr-figure--solo">
  <div class="kr-diagram kr-diagram--tree" role="group" aria-label="What it shows">
    <div class="kr-diagram__node kr-diagram__root">Root
      <span class="kr-diagram__sub">2002</span>
      <span class="kr-diagram__detail">One or two sentences more.</span></div>
    <ol class="kr-diagram__routes">
      <li class="kr-diagram__route kr-diagram__route--1">
        <span class="kr-diagram__label">Route name</span>
        <ol class="kr-diagram__steps">
          <li class="kr-diagram__step"><div class="kr-diagram__node">Step
            <span class="kr-diagram__sub">2003</span>
            <span class="kr-diagram__detail">More about it.</span></div></li>
          <li class="kr-diagram__step"><div class="kr-diagram__group">
            <div class="kr-diagram__node">One of several</div>
            <div class="kr-diagram__node">Another</div></div></li>
        </ol>
      </li>
    </ol>
  </div>
  <figcaption class="figure-note">What it shows. Hover over, tap or tab to a box for more.</figcaption>
</figure>
```

- **Nodes.** `.kr-diagram__node` holds its name, an optional
  `.kr-diagram__sub` line and an optional `.kr-diagram__detail`. Only a
  node with a detail becomes interactive; leave the detail out rather
  than pad it.
- **Behaviour.** `js/diagrams.js`, which `initDiagrams`
  (shared-components.js) fetches only on a page with a diagram, makes
  each node with a detail focusable, gives it the detail as
  `aria-describedby`, and shows the detail in a card on hover, keyboard
  focus or a tap (a second tap, a tap elsewhere or Escape puts it away).
  The card is a `.kr-offstage` and `aria-hidden`; the detail stays in the
  page for a screen reader. Without script, and on paper, the details
  show under their nodes: the rules that hide them are screen only.
- **Tree layout.** `.kr-diagram--tree`: a root, then up to four routes
  (`--1` to `--4` pick `--kr-series-1` to `-4`, blue, green, amber and
  purple, for bars and arrows only), each a row of up to four steps from
  768px and a column below it. A step holds one node or a
  `.kr-diagram__group`.
- **Flow layout.** `.kr-diagram--flow`: a chain that runs on from one
  row to the next (a supply chain from mine to shop), with the tree's
  routes as its stages and no root. Each route's label says where the
  stage happens, a dashed arrow leads down into the next stage, and the
  steps share a row equally from 768px, however many there are
  (`blog/hidden-cost-of-cobalt-congo.html`).
- **Save as PNG.** Every `.kr-diagram` gets the corner button
  ("What the runtime adds", below) and keeps a strip above the drawing
  for it, `--kr-export-strip`, which the saved picture leaves out.
- **Map layout.** `.kr-diagram--map`: an inline `svg.kr-diagram__map`
  beside a `.kr-diagram__key` of nodes (under it on a phone). Draw in the
  svg's own units and colour shapes with the `kr-map__*` classes in
  style.css §11 "Map layout", which read tokens, so one drawing serves
  both themes. A `.kr-diagram__num` in a key node matches a numbered
  `g.kr-map__badge` on the drawing. Give the svg `role="img"` and an
  `aria-label` that describes the drawing.
- **Bar layout.** `.kr-diagram--bars`: a bar chart written as HTML, so
  it reads at a phone's width and follows the theme. A
  `p.kr-bars__title` names the measure and its scale, then
  `div.kr-bars__area > ol.kr-bars__plot` holds one `li.kr-diagram__node`
  per bar, its `style` setting `--kr-bar` (the bar's length, 0 to 1). In
  each: `span.kr-bars__fill` (`--hi` for a highlighted bar) holding the
  value as a `.kr-diagram__sub`, then `span.kr-bars__label` (the card's
  title), then the `.kr-diagram__detail` sentence. Columns by default;
  `.kr-bars--rows` lays the bars across, labels on the left;
  `.kr-bars--scale` adds a faint track for a fixed scale (an average out
  of 5, a percentage); `.kr-bars--line` draws a dot per column joined by
  an `svg.kr-bars__line` (`viewBox="0 0 100 100"`,
  `preserveAspectRatio="none"`, one point per column centre at
  `(i + 0.5) * 100 / n`). Bars on a rating scale start at 1, the bottom
  of the scale, not at a value picked to make the gaps look big. The
  chart's words count towards `words` in posts.json but not towards the
  read time. `blog/rating-systems.html` has all three variants.
- **Linked parts.** A node with `data-part="x"` owns every other element
  in the diagram with `data-part="x"`: while the node is active they get
  `.is-lit` and the rest of the drawing fades, and hovering or tapping
  one shows the node's card beside it. Parts are not focusable; the
  keyboard reaches them through their node.
- **Text.** Detail text is post prose: every house rule and ban applies,
  and every fact in it is one the post can stand behind.
- Do not: draw a diagram as a PNG; colour text with a series token; put
  links in a detail (the card cannot be clicked); add a new layout
  without its own `--name` modifier and banner in style.css §11.

### Console

A few lines of pretend code set as a terminal (the nerd-mode greeting in
the schedule posts): `.kr-console` with `__key`, `__comment`, `__code` and
`__value` spans, coloured with the same palette as the highlighted code.

### Interactive demo

A canvas demo is a `.kr-viz` block driven by `js/kr-viz.js`; the markup,
the options and the checks are in [VIZ-ENGINE.md](VIZ-ENGINE.md). The
`.kr-viz` frame and its light and dark tokens can also host a figure that
is not a canvas (`blog/leading-a-horse-to-water.html` draws a flow chart
in it): the post then keeps only its own shapes in its `<style>`. Such a
post is not `interactive` in `posts.json`: the facet comes from a
`KRViz.mount` call, not from the class, so a static figure stays out of
the blog's "posts with a live demo" filter.
A hand-built diagram like that one carries `data-kr-export="<name>"`,
which gives it the Save as PNG button every `.kr-diagram` has.

## What the runtime adds

`js/shared-components.js` builds the furniture around the text by itself
on any page with a `.blog-post`. None of it is written into the post, and
none of it should be: a hand-written copy would be a second one.

| Where | What | Built by |
|---|---|---|
| `.blog-meta` under the opener | the date and read time are dropped (the kicker has them); tags become links to `blog.html?tag=`; an RSS link | `renderPostMeta`, `renderTitleRssLink` |
| after the meta line | the series line, "Part 3 of 10 · Name", with every part in a `<details>`, for each series the post is in; "Part 1 · Name" alone while the series has one part | `renderSeriesNav` |
| top of the post, under 1240px | the contents as a collapsible box (`details.kr-toc-mobile`); from 1240px the same box is drawn only while keyboard focus is in it, and with `data-no-toc` at every width | `renderPostToc` |
| fixed left, from 1240px | the contents rail (`nav.kr-toc`) with a gradient marker on the section in view | `renderPostToc` |
| each `h2` | an anchor link (`a.kr-hlink`) | `renderHeadingAnchors` |
| top of the window | the reading-progress bar, which reaches 100% when the end mark is in view; with `data-progress` on `.blog-post`, a dressed bar (`div.kr-progress-dress`) under the header instead | `renderReadingProgress` |
| beside the post, 992 to 1359px | the share rail, in the document just before the end band so Tab reaches it; on a phone, a share sheet over the sign-off that goes down when Up next comes on screen, and stays down for the session once dismissed; the sheet waits while the newsletter pop-up is up | `renderFloatingBlogShare` |
| the right edge of the window, below 992px, on a post or story only | the share tab: the device's share sheet (Web Share) with the page's title and canonical address, or Copy link where there is none. It steps aside while the reader scrolls down and returns on a scroll up, at the top, and once the end of the text is reached; a keyboard reader on it keeps it; it is out of the Tab order while hidden, and hidden while a sheet holds the foot of the screen. Every other page has "Share this page" in its footer instead (there is none on a post) | `renderShareButton`, `krBindFooter` |
| `.blog-meta` | "Updated 12 Jan 2026" (`span.kr-post-updated`) before the tags, when the post's `updated` in `posts.json` is later than its `date` | `renderPostMeta` |
| under a post's opener, its kicker, and post cards | a "Continue where you left off" prompt under the opener (`.kr-resume`) when the reader had stopped part way, "60% read" on that post's card, an "Aa" text-size control on the kicker (Smaller, Default, Larger: a popover that sets `data-prose` on `<html>`), and, on cards and `blog.html`, "New" badges and a line for posts published since the last visit. All of it is kept in this browser only. Loaded once the page is idle | `js/reader.js` (`krLoadReader`) |
| any `button[data-kr-copy="text"]` | a click copies the text, the button's label reads "Copied" for two seconds and the status region says so (`krAnnounce`). Markup only: the publications list's "Copy citation" and the subscribe page's feed addresses use it | `initCopyButtons` |
| over the page, from the end of the text | the newsletter pop-up: a card centred at the foot of the window from 768px, a sheet on a phone, rising when the end mark is wholly on screen (the progress bar at 100%) and going down when "Up next" (the first thing after the sign-off) reaches it, so it never covers the next post, the related cards, the comments or the footer. Its words are the post's own, from `data/invites.json`, with its category's (`KR_INVITES`) as the fallback for a draft; a How This Site Is Built part offers RSS first, since that series is not emailed. A labelled region that never takes focus, in the document just before the end band. Closed (button or Escape), it rests 30 days; followed, it does not come back (`kr-invite-closed`, `kr-invite-followed` in localStorage). The Substack link carries `utm_` parameters naming the post; analytics gets `newsletter_invite_shown` and `newsletter_invite` | `renderNewsletterPopup` |
| nowhere on the post itself | a read mark: the first time the end mark is wholly on screen, the post is remembered as read in the reader's own browser (`kr-read` in localStorage, slug to date; nothing is sent). Post cards, the blog's list layout and a post's series list then say "Read" for it, and its series page counts it and offers the first unread part ("Continue: Part 4, ..."). `privacy.html` describes it and has the button that forgets it | `krWatchPostRead`, `krMarkReadCards`, `krReadMap` |
| the first paragraph | the drop cap (`p.drop-cap`, three lines or more) and a small-caps lead-in (`span.lead-in`) | `initDropCap` |
| prose | `<abbr title>` on the first use of each glossary term per section, the post's own terms and the site-wide `GLOBAL_JARGON` | `applyJargonTooltips` |
| the first glossary box | folded into a closed `<details>` | `autoCollapseTopJargonBox` |
| beside the post, from 1360px | a sidenote for each cited reference (`aside.kr-sidenote`) | `initPostSidenotes` |
| hovered, focused or tapped citations | a preview card (`div.cite-preview`) | `initCitePreviews` |
| each reference | an arrow back to its first citation (`a.kr-ref-back`) | `initReferenceBackLinks` |
| gallery thumbnails | lightbox links to the release originals | `initLightboxFix` |
| `.blog-post[data-fullres]` | the full-resolution panel and per-photo links | `initFullResMode` |
| classed code blocks | Prism, with the languages named | `initCodeHighlighting` |
| every code block | a Copy button (`div.kr-code > button.kr-code-copy`) | `initCodeCopy` |
| `table.kr-table--stack` | `data-label` on each body cell from its column header (or the header's `data-short`), and `.kr-table--labelled`, which turns rows into cards under 576px | `initStackTables` |
| every diagram (`.kr-diagram`, or any element with `data-kr-export`) | a Save as PNG button in its top right corner (`button.kr-export-btn`); the picture is the diagram as drawn in the reader's theme, with the page's address (`kenreid.co.uk/blog/<slug>`) small under it. `data-kr-export="name"` names the file `kenreid-<slug>-<name>.png`; without a name it comes from the diagram's title or caption. `js/kr-export.js` does the drawing and loads on the first press | `initDiagramExport` |
| printing | the FAQ answers and the glossary box opened, then closed again | `initPrintExpand` |
| `.kr-embed-facade` | the iframe, on click | `initEmbedFacades` |
| every `blockquote` | click to copy, with a hint | `initCopyQuotes` |
| the last child of `.blog-post` | the end band, below | `renderPostEnd` |

### The end band

`renderPostEnd` (in `js/post-end.js`) closes every post with one
`footer.kr-post-end`, its slots in this order. The core builds the frame at
parse (`krPostEndFrame`: the end mark and the baked related cards) and
asks for `js/post-end.js` when the end of the text is within 2500px of the
window, which creates the rest together before any data arrives:

| Slot | Markup | Contents |
|---|---|---|
| a. end mark | `div.kr-post-end__slot.kr-post-end__mark > .kr-fin` | the ⁂, in the brand gradient; the progress bar measures to it |
| b. sign-off | `div.kr-post-end__slot.kr-signoff` (`buildSignOff`) | portrait, name and one line about the author (`KR_TAGLINE`), three routes onward chosen by the post's category (`KR_ROUTES`), led by the post's own series page when it is in one (`postRoutes`), the Subscribe and Coffee buttons, the share row (from 1360px only, where the rail has gone), and the disclaimer as fine print |
| from my shelf, only on a post with `shelf` | `section.kr-post-end__slot.kr-post-shelf` (`js/post-shelf.js`) | one card per author the post's `shelf` names: my books by them (at most six, my highest rated first, each with its stars, the rating as a number and the year I finished it, a re-read noted), one or two passages I saved (the shortest that read whole, the same on every visit), and links to `quotes.html?author=` and `books.html?author=`; an author with nothing on the reading pages is left out |
| c. up next | `nav.kr-post-end__slot.kr-upnext` (`fillUpNext`) | the pager: the previous and next part when the post is in a series, otherwise the older and newer post (`postNeighbours`), labelled "Newer, outside the series" when the fallback leaves the post's series; each link runs its post's sketch under its text on hover |
| d. related | `div.kr-post-end__slot.kr-post-end__related` | the baked `.related-posts` block, moved in; a draft's is rendered here at runtime |
| e. comments | `section#giscus-comments.kr-post-end__slot` (`buildGiscusSection`) | giscus, backed by GitHub Discussions, with a Refresh button; its theme follows the site's |
| replies from Bluesky, inside the comments, only on a post `data/bluesky.json` lists | `div.kr-bsky-replies` (`js/bluesky-replies.js`), between the Comments heading and the giscus frame | one line of invitation with a "Reply on Bluesky" button, then the replies to my Bluesky post about this post as a threaded list (name and handle, date, the words, likes), two levels deep with a link on to Bluesky past that |

Why this order: from the post outward. The mark closes the piece; the
sign-off belongs to it (who wrote it, how to follow, how to pass it on);
then the one obvious next read, then a wider choice, and last the
conversation, which is open-ended and can be long, so nothing useful sits
below it. A slot with nothing to show removes itself. The shelf slot is
the one that is not made up front: `renderPostEnd` adds it, hidden, once
`posts.json` shows the post has a `shelf`, and loads `js/post-shelf.js`
with it, so a post without the field fetches neither the script nor the
two reading files; the script shows the slot when it has filled it. It
sits after the sign-off because it is still about this post's subject,
and before Up next, which leads away from it. The related cards
leave out the two posts the pager already offers
(`generate_related_posts.py` mirrors `postNeighbours`). The comments need
the giscus app installed on the repository and Discussions enabled; the
essay [Free Comments via GitHub Discussions](https://www.kenreid.co.uk/blog/free-comments-via-github-discussions.html)
covers the setup. `check_post_template.py` checks every post for exactly
one band with the slots in this order.

The comments have a second door, for a reader with no GitHub account:
replies on Bluesky. `refresh_bluesky.py` records, weekly, which Bluesky
post shared each blog post (`data/bluesky.json`,
[DATA.md](DATA.md#bluesky-shares)). When the comments come within
1250px of the window, about where a browser starts giscus's lazy frame,
`renderPostEnd` reads that file, and on a post it lists adds
`div.kr-bsky-replies` inside the comments section, above the giscus
frame, and loads `js/bluesky-replies.js`. The script makes one request
to Bluesky's public API (`app.bsky.feed.getPostThread`: no key, no
cookies, no referrer) and draws the replies as nested `role="list"`
boxes under a count line, the slot's one live region. It shows words
only: no avatars, pictures or link cards, so nothing more is fetched
from anyone; a reply that has one links to itself on Bluesky. Left on
Bluesky: a reply the API marks blocked or not found, one carrying any
moderation label (its own or its author's), and one I have hidden from
the thread there. Every string from the API goes into the page as
text, and a link inside a reply is kept only when its address is http
or https (`tests/js/bluesky-replies.test.js`). A post with no entry gets
no slot and asks Bluesky nothing; one with no replies, or whose request
failed, shows only the invitation. The Refresh button asks Bluesky again
as it remounts giscus. The slot is inside the comments section, so the
band's slots and their order are as the table has them.

## The hover sketch

Every post's card runs a small animated sketch over its cover while it is
hovered or focused: a picture of what the post is about. The engine is
`js/live-covers.js`; the sketches are `js/covers.js`, one per post, keyed
by the post's slug. `check_live_covers.py --check` fails the build when a
post in `posts.json` has none. (The essay:
[Every Card Has a Sketch](https://www.kenreid.co.uk/blog/every-card-has-a-sketch.html).)

```js
def('<slug>', function (w, h, rnd) {
    // w, h: the card's cover in CSS pixels; rnd: a seeded random source
    // (the same picture every time for this post).
    var t = 0, dots = [];
    for (var i = 0; i < 12; i++) dots.push({ x: rnd() * w, y: rnd() * h });
    return {
        step: function () { t++; },                  // called 60 times a second
        draw: function (ctx) {                       // called after steps, on a cleared canvas
            dots.forEach(function (d, i) {
                var p = phase(t + i * 10, 120);      // 0..1 through a 120-frame cycle
                dot(ctx, d.x, d.y, 2 + 3 * ease(p), C.a);
            });
        }
        // veil: false  to skip the dark wash drawn under the sketch
    };
});
```

- The helpers are in scope at the top of `js/covers.js`, from
  `window.krLiveCovers.helpers`: the palette `C` (`C.a`, `C.b`, `C.ink`,
  `C.dim`, `C.red`, `C.green`, `C.blue`), `TAU`, `dot`, `text`, `line`,
  `rect`, `ease`, `clamp01`, `phase(t, cycle)`, `alpha(colour, a)` and
  `makeLandscape(rnd)` for the optimisation demos' shared terrain.
- Count frames, not time: the engine steps every sketch at a fixed 60 a
  second, whatever the display's refresh rate, so a frame counter runs at
  one speed on every screen.
- Keep it to a few dozen lines, drawn with the helpers, so every card
  speaks one visual language. The interactive posts' sketches are
  miniatures of their demos, at the top of the file.
- The engine loads only where a pointer can hover and motion is welcome,
  on the first pointer move; phones and reduced-motion readers see the
  still cover. Nothing in a card may depend on the sketch.
- The smoke suite runs every registered sketch for 120 frames and fails
  one that throws or draws nothing. To try one by hand, call
  `krLoadLiveCovers()` in the console, then
  `krLiveCovers.make('<slug>', 360, 220, 7)` for an instance.

Sketches elsewhere on the site (the homepage's stat tiles, the About
cards, the publications, the book wall, the gallery's globe) are in
`js/covers-site.js`, keyed by a prefix (`stat:`, `hobby:`, `app:`,
`pub:`, `genre:`, `gallery:globe`), and any element becomes a host with
`data-live="<key>"` ([CONVENTIONS.md](CONVENTIONS.md#data--hosts)).

## The audit's post rules

`audit_site.py` holds published posts to the components above. Each
component rule's message names the `style.css` section whose comments
show the markup to use instead.

| Rule | Level | Catches |
|---|---|---|
| `inline-color` | WARN (fails with `--strict`, as CI runs it) | a literal colour in a `style` attribute |
| `back-link` | ERROR | a hand-coded "Back to all posts" link |
| `references` | ERROR | an `a.cite-ref` whose target is not an `ol.references > li#ref-N` |
| `code-language` | ERROR | a `pre > code` without a `language-*` class |
| `youtube-iframe` | ERROR | a raw YouTube iframe instead of the facade |
| `jargon-unused` | ERROR (INFO for a post in `JARGON_PENDING`, WARN once a listed post passes) | a jargon-box term the post never uses: word the box as the post does, mark a differently worded use with `<jargon key>`, or drop the term |
| `jargon-marker` | ERROR | a `<jargon key>` that names no term in the box, so its tooltip is lost |
| `figure-in-list` | ERROR | a `<figure>` directly inside a `ul` or `ol` |
| `script-drift` | WARN | a post whose scripts differ from the others' |
| `posts-shelf` | ERROR | an author in a post's `shelf` (`data/posts.json`) with no rated book in `data/books.json` and no quote in `data/quotes-all.json`, or named twice; names are compared without case, accents, spaces or punctuation |
| `banned-word` | WARN (fails with `--strict`) | a word from `BANNED_PROSE` in `audit_site.py` in the prose, on posts and top-level pages |
| `curly-quote` | WARN (fails with `--strict`) | curly quotes or apostrophes in the prose or the meta description; use straight `'` and `"` |
| `em-dash` | WARN (fails with `--strict`) | an em dash in a post's prose (posts only) |

The last three are house style rather than markup, but CI runs the audit
with `--strict`, so a post with a curly apostrophe or an em dash turns
the build red like any other rule here.

`python .github/scripts/normalize_post_markup.py blog/<slug>.html` rewrites
the old forms onto the components (figures, audio cards, reference lists,
code languages, back links, stray `loadPrism` calls), and is idempotent;
its `--check` mode runs first among the post checks in CI.
