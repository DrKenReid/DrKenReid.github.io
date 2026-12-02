# The viz engine

The interactive posts (the Algorithms, Live and Research, Live series) run
their simulations on one engine: `js/kr-viz.js` for the behaviour and the
`.kr-viz` component in `style.css` §12 for the chrome. A post supplies its
algorithm and its drawing; the engine supplies everything else.
`git grep -l "KRViz.mount" blog` lists the posts that use it.
(The essay: [How the Interactive Posts Work](https://www.kenreid.co.uk/blog/how-the-interactive-posts-work.html).)

- [Why](#why): what the engine is for, and the behaviours it owns.
- [Reference](#reference): markup, options, the context, the handle,
  keyboard, links to a run, full screen, a complete example, and how to
  check a demo.

## Why

Measured across the fourteen canvas widgets before the engine was
written:

| | count |
|---|---|
| lines of widget JavaScript | ~7,400 |
| `fitOne` copies, byte-identical | 14 |
| seeded random generator copies (4 variants, drifted) | 16 |
| `vizColors` copies (5 variants, drifted) | 16 |
| `drawChart` copies, no two the same | 16 |
| hand-written `textContent =` stat updates | 201 |
| slider and button wirings | 96 |

The drift is the part that matters. Five versions of the palette reader
existed because there was nowhere to put one, and every fix to one of
them had to be found and made fourteen times.

### Who owns what

The engine owns the chrome: canvas sizing and pixel density, the palette
and its theme changes, the run loop and speed, the controls, the stat
tiles, the charts, and the behaviours below.

The post owns the algorithm and the drawing. `init`, `step` and `draw`
stay in the post as plain functions a reader can follow in view-source.
A post that turned into a configuration file would have lost the thing
it was written to teach.

What the engine does not do: own an algorithm, own the drawing, or
replace furniture particular to one demo. Pills, boards, legends and grids
keep the post's own class prefix (`.vns-pill`) and live in the post's
`<style>`.

### Behaviours no post has to remember

These are as much the reason for the engine as the deduplication.

**Reduced motion.** Under `prefers-reduced-motion` a demo mounts paused,
draws its first frame so it is not a blank box, and says "Paused for
reduced motion." The Play button is the way in. Before the engine, not
one widget did this, and thirteen autostarted.

**Starting on screen, pausing offscreen.** A demo starts once half of its
main canvas (the first one in `canvases`) is on screen, not on the first
visible pixel of its frame: on a phone a frame is 1,200 to 1,600px tall,
and a strip of it at the foot of the screen used to start a short demo
that had finished before the reader got there. It pauses once no part of
the frame is on screen, so it keeps running while the reader is down
among its sliders and chart. Coming back, it resumes the same way, unless
the reader paused it. A demo near the top of a long post no longer runs
for the whole read.

**Finishing, and running again.** Once `ctx.finish` has stopped a demo,
the run button reads Run again and starts a fresh run in one press, and
Restart (or anything that restarts, a select or a post's own Scramble)
plays the new run straight away unless the reader had paused. Before,
a finished demo showed a Play button that did nothing, and Restart came
back paused.

**Announcing the status, and only that.** The visible status line is not
a live region. Posts that wrote a counter every step were changing it
around fifty times a second (121 mutations in two seconds on one demo),
which makes a screen reader useless. Announcements go to a hidden
`.kr-sr-only` region instead, at most one every 1.2 seconds, always the
latest text. Stat tiles stay silent while running.

**Saying what it found.** `ctx.finish(text)` pauses the run and announces
at once, with a summary built from the stat tiles ("Finished. Iteration
412, Best 1,284"). A canvas's `aria-label` says what the demo is; this
says what it did.

**Keyboard access to a clickable canvas.** A canvas with
`.kr-interactive` gets `tabindex="0"`, a hidden hint naming the keys, and
a drawn cursor. The engine replays the post's own `pointerdown`,
`pointerup` and `click` handlers at the cursor, so no post writes key
handling. Before this, eight canvases invited readers to "click or tap"
with no keyboard path at all, a WCAG 2.1.1 failure.

**A link to a run.** A demo the engine built a toolbar for gets a Copy
link to this run button. The link carries the demo's id, its seed and the
value of every control in the URL fragment; opening it sets them before
the first frame and takes the page to the demo. No post writes anything
for it ([below](#a-link-to-a-run)).

**Full screen.** A second button puts the whole frame (canvas, controls,
tiles, chart) full screen where the browser can do that for an element,
and the main canvas takes the height the rest leaves
([below](#full-screen)).

**A deterministic handle for tests.** Every mount exposes `el.krViz`
([below](#the-handle)): seed a run, step it to an iteration without
drawing every frame, read the tiles. That is what lets the smoke suite
assert that a demo converges and is reproducible, rather than only that
it drew something.

**One meaning of speed.** Speed was four incompatible scales across the
widgets. It is now steps per second everywhere; the engine decides how
many steps to run in each frame to hit it.

**One chart renderer**, configured rather than rewritten: one to three
series over iterations, linear or log scale, categorical ticks, step
plots, fills, a legend from the series labels, and a second pane that
stacks under the first below 480px instead of squeezing beside it.

**Canvas sizing.** Height is a function of the measured width, never a
constant, so a phone gets a taller canvas instead of a squashed strip.
On a screen wider than it is tall (a phone on its side, a laptop) every
canvas but a chart is held to `SHORT_SHARE` (0.65) of the screen under
the fixed header, and no less than `SHORT_MIN` (160px), so the canvas and
its buttons fit on screen together; a drawing that must stay square sizes
itself by `Math.min(c.w, c.h)`, not by the width. An upright phone is not
capped: its narrow canvases stack their panes and need the height they
ask for. The backing store follows `devicePixelRatio` up to `MAX_DPR`
(2), is reallocated only when the box or the density changes (a phone's
address bar firing `resize` no longer blanks a paused demo), and the
palette is read again when the theme changes.

### How the demos moved onto it

A widget with standard chrome was rewritten against the options below. A
widget with its own layout, or one too large to retype safely, kept its
algorithm, drawing and controls, and only lost its boilerplate: its
palette reader became a shim over the engine's, its canvas contexts were
bound per frame, and its own buttons drove the mount through its handle.
The ant colony and simulated annealing demos went that way, which is why
their markup differs from the rest.

## Reference

### Markup

```html
<div class="kr-viz" id="hello-demo">
  <canvas id="helloMain" class="kr-interactive" height="300" role="img"
          aria-label="What is drawn, and what clicking it does"></canvas>
  <p class="kr-note">What tapping the canvas does.</p>
  <div class="kr-toolbar" data-kr-toolbar></div>
  <div class="kr-sliders" data-kr-sliders></div>
  <div class="kr-stats" data-kr-stats></div>
  <canvas id="helloChart" class="kr-chart" height="120" role="img"
          aria-label="What the chart plots"></canvas>
  <p class="kr-note">What the reader is looking at.</p>
</div>
<script src="../js/kr-viz.js?v=<stamp>"></script>
<script>/* the mount, below */</script>
```

- The three `data-kr-*` slots are where the engine builds its chrome.
  Sliders go in `data-kr-sliders`; buttons, the status line, and select
  and checkbox controls go in `data-kr-toolbar`; stat tiles go in
  `data-kr-stats`. Leave a slot out only when you pass no options for it:
  the engine appends to each slot without checking, so buttons without a
  `data-kr-toolbar` slot throw at mount. (The status line alone is
  skipped when there is no toolbar.)
- Give the mount an `id`: a [link to a run](#a-link-to-a-run) names the
  demo by it.
- The `height` attributes are a no-JavaScript fallback; the engine sets
  the real height from the width.
- Every canvas has `role="img"` and an `aria-label` that says what is
  drawn and, if it takes input, what tapping does. It is all a screen
  reader gets while the demo runs, so it earns its length.
- `.kr-interactive` on a canvas that takes clicks or taps: the crosshair
  cursor and keyboard operation. Not on the chart.
- The toolbar comes straight after the main canvas (and its hint), before
  any panel of the post's own, so Pause is on screen with the canvas even
  on a phone turned on its side. Hyper-heuristics once put its probability
  bars and chart in between, and at 844 x 390 its buttons ended 533px
  below the top of the canvas, with 320px of screen under the header.
- What tapping or dragging does goes in a short `.kr-note` straight after
  that canvas, before the toolbar. A touch screen shows no crosshair, and
  the caption at the foot sits below the controls, tiles and chart, where
  a phone reader who has not been told the map responds never looks.
- `.kr-note` is the frame's small print (UI face, muted ink, 0.78em),
  whatever the post's paragraph rules say.
- `.kr-drag` only on a canvas dragged in two dimensions. It sets
  `touch-action: none`, which on a phone, where these demos are full width
  and nearly square, would trap a reader trying to scroll past a
  tap-only canvas.
- Include `js/kr-viz.js` before the post's script. It is one of the
  audit's `OPTIONAL_POST_SCRIPTS`, and `generate_post_facets.py` marks the
  post `interactive` (the blog's "posts with a live demo" filter) when it
  calls `KRViz.mount`. The `.kr-viz` class alone does not count, because
  the frame also hosts static figures.

### Colours

The engine reads `--viz-s1` to `--viz-s8` (series) and `--viz-ink`,
`--viz-muted`, `--viz-grid`, `--viz-surface`, `--viz-border`,
`--viz-cell` from the mount element with `getComputedStyle`, and reads
them again whenever `data-theme` changes, so the canvas restyles with the
page. §12 sets `s1` to `s4` (blue, green, amber, red) and the surface
tokens for both themes. A post that needs other series colours sets them
on its container, in both themes:

```css
.kr-viz { --viz-s1: #2a78d6; }
[data-theme="dark"] .kr-viz { --viz-s1: #4a97ef; }
```

In a drawing, read them from `ctx.colors` (`ctx.colors.s1`,
`ctx.colors.ink`), never as literals.

The series colours are for marks on the canvas, where 3:1 is enough.
Words in a series colour (a status cell, a highlighted label, a stat
number) mix it toward the ink, which darkens it in the light theme and
lightens it in the dark one, so the canvas keeps the raw colour:

```css
.my-ok { color: color-mix(in srgb, var(--viz-s2) 60%, var(--viz-ink)); }
```

Amber needs 50% to clear 4.5:1 on the white panel; green 60%; red 80%.
The smoke suite's `check_fill_contrast` judges every text on its
surface, at rest, in both themes.

### KRViz.mount(target, options)

`target` is a selector or an element. Returns the handle, or `null` when
the target is not on the page.

| Option | Default | Meaning |
|---|---|---|
| `seed` | 1 | seed for `ctx.rng`; the same seed gives the same run |
| `canvases` | | `{name: {el, height, mobile}}`: `el` a selector (looked up inside the mount first) or an element; `height` a number or a function of the measured width; `mobile: {height}` replaces it below 480px |
| `buttons` | | `'run'` (Pause, Play, or Run again once finished), `'step'` (one step, then paused; from the start again once finished), `'restart'`, or `{id, label, onClick(handle)}`; an `onClick` replaces the default behaviour. Give Step to a demo whose text asks the reader to look at a particular iteration |
| `controls` | | sliders `{id, label, min, max, step, value, fmt, unit, restart}`; `'speed'` (or `{id: 'speed', min, max, value}`) for steps per second; `{id, label, type: 'check', value, restart}`; `{id, label, type: 'select', options, value, restart}`. A slider or checkbox redraws on change and restarts only with `restart: true`; a select restarts unless `restart: false` |
| `stats` | | `{id, label, tone, fmt}`: a tile; `tone` (`'s1'`...) adds a swatch |
| `charts` | | `[{canvas, panes: [...]}]`, see below |
| `speed` | 6 | steps per second when there is no speed slider, or a function of `ctx.controls` (for log-scaled sliders) |
| `maxStepsPerFrame` | `max(8, ceil(rate / 20))` | cap on steps in one frame, for a demo whose progress should be watchable rather than instant |
| `maxSamples` | 300 | how many `record()` samples the charts keep |
| `autostart` | true | `false`: wait for Play (and the visibility observer will not start it either) |
| `share` | true | `false`: no Copy link to this run button, and links to this demo are ignored |
| `fullscreen` | true | `false`: no full-screen button |
| `init(ctx)` | required | build the state from `ctx.controls` and `ctx.rng`; return it |
| `step(ctx)` | required | advance one iteration of `ctx.state`; call `ctx.record`, `ctx.set` |
| `draw(ctx)` | required | draw `ctx.state` on the canvases; called on a cleared canvas |

A chart pane is `{label, series: [{key, tone, label, step, fill, width}], log, yMin, yMax, yTicks}`.
`key` names a field of the objects passed to `ctx.record`; `step: true`
draws a series as steps; `fill: true` shades under it; `yTicks` is a list
of category labels for the values 1, 2, 3...; `log: true` puts the
y axis on powers of ten. A pane with `draw(g, x, y, w, h, colors, samples)`
draws itself and still gets the engine's layout and palette. The
engine's own panes put the label 9px below the pane's top edge and start
the plot 22px down (`padT` in `drawPane`), which leaves the top tick's
label clear of it; a pane that draws itself gets the whole rectangle and
should leave the same room.

### The context

`ctx`, passed to `init`, `step` and `draw`:

| Member | Meaning |
|---|---|
| `ctx.canvas.<name>` | `{node, g, w, h, dpr}`: the element, its 2D context already scaled for the pixel ratio, and its size in CSS pixels |
| `ctx.colors` | the resolved `--viz-*` palette |
| `ctx.controls` | the current value of every control, by id |
| `ctx.rng()` | the seeded random source, 0 to 1; reset on restart |
| `ctx.state` | whatever `init` returned |
| `ctx.iteration` | steps taken since the last restart |
| `ctx.dt` | seconds since the last frame (at most 0.1), for eased motion |
| `ctx.phase` | 0 to 1, how far the clock has run toward the next step, so a drawing can glide between discrete steps |
| `ctx.set(id, value)` | write a stat tile (through its `fmt`) |
| `ctx.record(obj)` | add a sample for the charts |
| `ctx.status(text)` | the visible status line, announced politely |
| `ctx.finish(text)` | stop for good, and announce the result with the tiles' values |
| `ctx.samples()` | the recorded samples |

Never call `Math.random()` in a demo: take everything random from
`ctx.rng`, so a reload, a restart and a test all see the same run.

### The handle

The object `mount` returns is also on the element as `el.krViz`:

| Method | Does |
|---|---|
| `run()` | start or resume (and forget that the reader paused it; a finished run stays put until a restart) |
| `pause()` | pause (and remember that the reader paused it) |
| `restart()` | re-seed, rebuild the state with `init`, redraw, and play on unless the reader paused it or it is off screen |
| `draw()` | redraw now, for a post that changes the state from its own input handler |
| `seed(n)` | set a new seed and restart |
| `link()` | the fragment that reopens this run (`#run:...`), or `''` for a demo with no link button |
| `stepTo(n)` | pause, then step synchronously to iteration `n` (going back to iteration 0 first if `n` is behind, stopping early if the run finishes), drawing once; returns the iteration reached and leaves the demo paused |
| `read()` | `{iteration, finished, stats, controls, status}` |
| `ctx` | the context above |

`KRViz.rng(seed)` is the same seeded generator for code outside a mount,
and `KRViz.colors(el)` reads the palette from any element.

### Keyboard

On a canvas with `.kr-interactive`: Tab focuses it and shows the cursor;
the arrow keys move it (Shift for finer steps); Enter or Space acts at the
cursor, by replaying the post's pointer events there; Escape hides the
cursor. Handle `pointerdown`, `pointerup` or `click` in the post and the
keyboard works with no further code.

### A link to a run

The button is an icon at the right-hand end of the toolbar, after the
status line, labelled "Copy link to this run". It copies the page's
address with this fragment:

```
#run:<mount id>[:<seed>][&<control id>=<value>...]
#run:pso-demo:20260807&land=bowl&w=72&c1=150&c2=150&n=30
```

- `<mount id>` is the `id` of the `.kr-viz` element, so each demo on a
  page has its own link. `<seed>` is the current seed (the one in the
  options, or the last one passed to `seed(n)`), left out when the mount
  was given none.
- Every control follows in the order it was declared: a slider's number,
  a select's option value, `1` or `0` for a checkbox. The ids and values
  are percent-encoded.
- It is a fragment and not a query string so that the page keeps one URL
  for the service worker, the canonical link and analytics. No heading
  id holds a colon, so `#run:...` is never a contents link, and any
  other fragment is left to the browser.

Opening one, on load or when the fragment changes in an open page,
restores the controls and the seed, scrolls the demo into view, and from
there it is an ordinary mount: it starts once it is on screen, waits for
Play under `autostart: false`, and under reduced motion shows its first
frame with "Paused for reduced motion." On load the values go in before
the first frame is built; in an open page the demo restarts as Restart
does.

The fragment is text from a stranger, and is read that way:

- it has to fit the pattern as a whole (a seed is one to ten digits) and
  name this mount, or the demo ignores it: no change, no scroll, nothing
  logged;
- only the controls the demo declared are looked up, so unknown keys are
  ignored;
- a slider takes a plain decimal number, clamped to its `min` and `max`
  and rounded to its `step`, and anything else leaves the slider alone;
- a select takes one of its own option values, a checkbox `1` or `0`;
- nothing from it is written into the page as markup.

Not in a link: how far the run had got, and anything a post keeps
outside the engine (a point the reader added by clicking, an instance
dealt from a counter of the post's own). A post that wants such a thing
in its links makes it a control, or reseeds through `seed(n)` as
Scramble in tabu search does.

The button is built for a mount with an `id`, a `data-kr-toolbar` slot,
and something to put in a link: a `seed` option or at least one control.
A calculator with neither has none. A mount with its own layout and no
toolbar slot has none either, because the engine cannot see the controls
it would have to describe. `share: false` leaves the button out and
makes the demo ignore links.

A press is confirmed twice: a note above the button ("Link copied") for
two and a half seconds, and one announcement through the hidden live
region. Where the Clipboard API is missing or refuses, the link goes
into the address bar instead (`history.replaceState`, so nothing reloads
or restarts) and the note says "Link is in the address bar".

### Full screen

The second button ("Enter fullscreen", then "Exit fullscreen": an action
label, no `aria-pressed`) puts the mount itself full screen with the
Fullscreen API, so the controls, tiles and chart come with the canvas.
Escape leaves as well, and the label follows the `fullscreenchange`
event. The button is built only where `requestFullscreen` exists and
`document.fullscreenEnabled` is true, which leaves it out on an iPhone;
`fullscreen: false` leaves it out anywhere. A mount with no toolbar slot
gets it at its foot.

Sizing goes through the same `fit()` as a window resize. Full screen,
the frame is a column as tall as the screen (`.kr-viz:fullscreen`, §12)
and the main canvas, the first one named, grows over whatever the rest
of the frame leaves. A drawing therefore has to cope with a canvas
taller than its `height` function asked for: size a square by
`Math.min(c.w, c.h)`, lay a map out over the whole rectangle. When the
frame is a little taller than the screen, the main canvas is shortened
until it fits, never below `SHORT_MIN`; when nothing would make it fit
(an upright phone) it keeps its height and the frame scrolls. Charts and
the other canvases keep their heights, and a main canvas that is not a
direct child of the mount (one cell in a post's own grid of canvases) is
not stretched.

### A complete example

```html
<div class="kr-viz" id="hello-demo">
  <canvas id="helloMain" class="kr-interactive" height="300" role="img"
          aria-label="Dots drifting toward the centre. Click to add a dot."></canvas>
  <p class="kr-note">Click or tap anywhere to add a dot.</p>
  <div class="kr-toolbar" data-kr-toolbar></div>
  <div class="kr-sliders" data-kr-sliders></div>
  <div class="kr-stats" data-kr-stats></div>
  <canvas id="helloChart" class="kr-chart" height="120" role="img"
          aria-label="Chart of the mean distance to the centre over time"></canvas>
</div>
<script src="../js/kr-viz.js?v=<stamp>"></script>
<script>
(function () {
  'use strict';
  var viz = KRViz.mount('#hello-demo', {
    seed: 20260924,
    canvases: {
      main:  {el: '#helloMain', height: function (w) { return Math.max(220, Math.min(320, w * 0.5)); }},
      chart: {el: '#helloChart', height: 120, mobile: {height: 160}}
    },
    buttons: ['run', 'restart'],
    controls: [{id: 'n', label: 'Dots', min: 5, max: 60, value: 20, restart: true}, 'speed'],
    stats: [{id: 'mean', label: 'Mean distance', tone: 's1', fmt: function (v) { return v.toFixed(1); }}],
    charts: [{canvas: 'chart', panes: [{label: 'MEAN DISTANCE', yMin: 0, series: [{key: 'mean', tone: 's1'}]}]}],

    init: function (ctx) {
      var dots = [];
      for (var i = 0; i < ctx.controls.n; i++) dots.push({x: ctx.rng(), y: ctx.rng()});
      return {dots: dots};
    },
    step: function (ctx) {
      var sum = 0;
      ctx.state.dots.forEach(function (d) {
        d.x += (0.5 - d.x) * 0.05; d.y += (0.5 - d.y) * 0.05;
        sum += Math.hypot(d.x - 0.5, d.y - 0.5);
      });
      var mean = 100 * sum / ctx.state.dots.length;
      ctx.set('mean', mean);
      ctx.record({mean: mean});
      if (mean < 0.5) ctx.finish('Every dot has reached the centre.');
    },
    draw: function (ctx) {
      var c = ctx.canvas.main;
      c.g.fillStyle = ctx.colors.s1;
      ctx.state.dots.forEach(function (d) {
        c.g.beginPath(); c.g.arc(d.x * c.w, d.y * c.h, 4, 0, Math.PI * 2); c.g.fill();
      });
    }
  });
  if (!viz) return;

  // A click adds a dot; the engine replays this for keyboard users too.
  document.getElementById('helloMain').addEventListener('click', function (e) {
    var r = e.currentTarget.getBoundingClientRect();
    viz.ctx.state.dots.push({x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height});
    viz.draw();
  });
})();
</script>
```

### Layout rules

- Never give a canvas a fixed rendered height; compute it from the width
  (`Math.max(250, Math.min(360, w * 0.55))` is a common shape).
- Two panes side by side on a desktop stack below 480px, with the canvas
  taller to compensate (`mobile: {height}`). Draw a pane with a function
  of its rectangle (`drawPane(x, y, w, h)`) so both layouts share one code
  path; the engine's own chart panes already do.
- Sliders go full width on a phone and the stat tiles reflow, both in
  §12. Do not restate either in the post. The controls are drawn there too
  and are not the browser's: a slider is a 6px light track under an amber
  thumb, and a select takes the small button's pill, 36px high, 13px type.
  Put them in `data-kr-sliders` and `data-kr-toolbar` and they come
  styled.
- [Full screen](#full-screen) gives the main canvas a height its
  `height` function never returned: draw from `c.w` and `c.h`, not from
  the numbers that function works with.

### Checking a demo

- `python .github/scripts/viz_verify.py blog/tabu-search-live.html "#tabu-demo"`
  drives one demo through its handle in dark at 1200px and light at
  360px. It fails when the same seed and iteration give two different
  readouts, when `stepTo` lands on the wrong iteration, when something
  overflows, when a canvas is squashed, when the console logs an error,
  when an engine-owned status line is not a polite live region, or when
  the demo keeps running under reduced motion. It only prints the
  readout at iterations 1 and 120, and the buttons, sliders and tiles it
  found, so progress and the chrome are yours to read. Use it while
  building a demo.
- The smoke suite finds every post with a `<canvas>` by itself and checks
  it at 360px (`check_mobile`), for progress and reproducibility
  (`check_converges`), for keyboard operation, announced slider values and
  a quiet live region (`check_a11y`), and paused under reduced motion
  (`check_reduced_motion`).
- `check_post_template.py` then holds the post to the site's post template
  like any other.
- After a change to the engine itself, `node --test tests/js/kr-viz.test.js`
  holds its run rules without a browser: the run button's three labels,
  Restart playing on, Step, starting at half the main canvas, pausing
  offscreen, the short-screen cap, what a link to a run carries and what
  the engine refuses from one, and the full-screen button and sizes.
