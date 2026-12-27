#!/usr/bin/env python3
"""Headless smoke tests: load the site in a real browser and assert that
what the scripts build actually appears, fits and stays quiet.

The static audit (audit_site.py) reads markup. This catches what only
exists at runtime: content in the DOM that never becomes visible, a page
that runs off a phone screen, a script that throws on load.

The checks, and the regression each one guards:

  CHECKS            Per-page predicates on the pages whose UI is built by
                    script. Content stuck at opacity 0 (the reveal-animation
                    regressions), the related-posts block injected twice,
                    a hand-coded back link copied into a post, and a second
                    slide or a carousel back in the homepage hero.
  check_sweep       Every tracked top-level page at 360 and 1280 wide in the
                    dark theme, and at 360 in light: nothing runs past the
                    right edge, no console error, uncaught exception or
                    failed request of our own, and no em dash placeholder
                    left in a figure filled from data ([data-colo],
                    [data-lit], [data-count]), which is what a data file
                    that failed to load looks like.
  check_mobile      Every canvas post at 360: no element overflow, canvases
                    fit and keep a usable height (a squashed or zero-height
                    canvas renders "successfully"), no console errors.
  check_converges   Engine demos make progress and are reproducible.
  check_a11y        Sliders announce the value the reader sees, focus rings
                    survive the cascade, a clickable canvas works from the
                    keyboard (WCAG 2.1.1), the live region does not flood.
  check_reduced_motion
                    Demos mount paused under prefers-reduced-motion.
  check_sketches    Every hover sketch runs 120 frames without throwing and
                    paints something.

Every one of the accessibility checks has been broken here before; running
this suite against the tree from before those fixes produces 24 failures.

Regression pins (run_pins). Each pins one bug that shipped and was fixed,
and each was proved against its bug before it was trusted: the fix broken
again in a rewritten response (or, for the stylesheet check, a build made
without one class), and the pin seen to fail.

  check_opener_colours      Opener title #fff and kicker #ffe89e in both
                            themes (the dark paragraph default once turned
                            them grey); share rail buttons and phone sheet
                            not white in dark (they read an undefined
                            --card-bg and fell back to white).
  check_focus_rings         A real Tab press rings .btn, .gallery-filter-btn,
                            .alime-btn, .kr-btn, nav links and the pager in
                            both themes (vendor rules set outline:0 above the
                            site ring's specificity); a mouse click on the
                            quote arrows leaves no ring (Bootstrap's native
                            one on :focus).
  check_gallery_keyboard_and_rows
                            Tab from the filters reaches a photograph once
                            past them (hidden tab stops in between); no lone
                            photograph on a row at 375 and 393 but the last
                            (rounding pushed frames onto rows of their own);
                            ?photo=<stem> opens that frame as a modal dialog.
  check_photo_lightboxes    A post's photographs open as one set with their
                            caption (each opened alone, captionless); the
                            gallery lightbox counts and wraps the whole view
                            ("1 of 25", then back to the last tile loaded);
                            a map marker is one tab stop, Enter puts focus
                            in its popup and Escape hands it back (two stops
                            a marker, the popup reached past every other).
  check_photo_swipes        At 390 on a touch screen a sideways swipe pages a
                            post's set, not while zoomed, and again on the
                            frame after a zoomed one (it stopped there for
                            good).
  check_gallery_edits       A photograph with edits, opened in the gallery's
                            lightbox at desktop sizes: every Edit button is on
                            top where it is drawn, and one click shows that
                            edit (a tall frame's caption wrapped to a third row
                            that ran under the filmstrip, unclickable up to
                            1600 x 900).
  check_filter_rows         At 390 the quote wall's author pills are one row
                            that scrolls (they stood 376px tall); ?tag=winter
                            shows Winter pressed in the gallery's row; Tab
                            along a row keeps each ring inside it (a pill
                            half past the edge kept focus there); a click in
                            the blog's facet row leaves it where it was (it
                            jumped back to the first pressed pill).
  check_palette_paths       Ctrl+K on a post: every destination answers 200
                            (links resolved against /blog/) and Escape hands
                            focus back (it was left on the body).
  check_not_found_page      404.html at /blog/no-such-post.html: footer links
                            and posts.json answer 200 (relative paths broke
                            one folder down); a mistyped post and a retired
                            page name get guesses from their own words (the
                            page offered only the three newest posts).
  check_nav_dropdowns       At 1440 hovering Photography opens its menu
                            and hovering Blog then opens Blog's alone, and
                            Escape shuts a hovered one (one menu stayed open
                            under the next, and Escape did nothing). By
                            keyboard, Tab from About reaches Blog with its
                            menu shut, ArrowDown opens it and enters it,
                            Escape shuts it and returns to Blog, and Tab out
                            of an open one shuts it (focus on a parent link
                            used to open its menu, and Tab then walked every
                            dropdown on the way to the page).
  check_skip_link           The skip link lands on the page's title where
                            the visitor can see it: the ring on a drawn
                            h1, the article scrolled up on a post, the
                            ring on the homepage's headline (focus on
                            main alone moved nothing on screen, and Tab
                            went on to the breadcrumb).
  check_chrome_without_scripts
                            With scripts off the skip link, header and
                            footer are in the page: one of each, every
                            section and page reachable, the current page
                            marked; at 1440 one line and a dropdown's pages
                            by keyboard, at 390 the sections wrapped inside
                            the screen; script-only controls hidden (the
                            whole chrome was built by the last script).
  check_chrome_with_scripts With scripts on, still one of each; the bar is
                            there at the first frame, before the shared
                            script, and its box, the wordmark and the menu
                            button do not move on load.
  check_chrome_adoption     A page served baked and the same page served
                            with empty slots end as the same header and
                            footer DOM, in both themes, at both widths and
                            on the 404 page at a nested address.
  check_lightbox_strip_stop The gallery lightbox's thumbnail strip is one
                            Tab stop (roving tabindex), not one per frame.
  check_share_surfaces      A post has the share tab and no footer share
                            button; any other page has the footer's
                            "Share this page" and no tab.
  check_copy_buttons        A button[data-kr-copy] reads "Copied" after a
                            click, on contact, subscribe and a
                            publication row.
  check_comments_lazy       giscus is not requested while the comments are
                            far off screen, and is once they come near.
  check_lazy_parts          Each lazy file (post-end, post-extras, photo-strip,
                            home-widgets) is asked for once, from the folder
                            the page is in, only by a page that has a use for
                            it, and not at load for the end of a post; with
                            every one blocked a page keeps its header, footer,
                            baked related cards and the strip's heading.
  check_strip_shows_others  The photo strip draws only photographs the page
                            does not already show (the homepage's strip drew
                            from every frame, now and then one of the Latest
                            frames above it, whose thumbnail was then asked
                            for a second time).
  check_baked_figures       The counts in the markup of the homepage, About and
                            the reading pages are what their scripts write
                            over them (they were typed by hand, and fell up to
                            eighteen posts behind).
  check_back_to_top         At 390 the back-to-top button hides while the
                            reader scrolls down, shows on the way up, and
                            hides under a jargon card (it sat over the text
                            and the jargon sheet for the whole read); the
                            focus a press leaves on it does not keep it up.
  check_data_fetched_once   Each data/*.json requested once per load on the
                            homepage, the listing and a post (the homepage
                            fetched posts.json twice).
  check_strip_holds         An unpaused photo strip advances; under reduced
                            motion it does not move in 12s; a frame focused
                            off screen is scrolled in and holds it; on a
                            touch screen a tap on Pause holds (a carousel
                            library's touch handlers restarted autoplay).
  check_no_jquery           No tracked page has a script tag for jQuery,
                            Owl or Magnific, and eleven pages request none.
  check_theme_toggle        The toggle flips data-theme and theme-color
                            (#faf7f2 in light, not white) and persists, and
                            another open tab follows (it kept the old theme
                            until reloaded).
  check_theme_default       With no stored choice the site follows the
                            system: light under a light system, dark under
                            a dark one, and a live change of the system
                            setting is followed; a stored choice beats the
                            system either way. The head's boot script also
                            sets the stored text size (kr-prose) before
                            any script runs, and ignores other values.
  check_phone_menu          At 390 the open menu hangs from the bar's foot:
                            the theme toggle clear of it, bar and panel one
                            colour (the panel cut through the bar's row);
                            the bar's search button opens the palette
                            (nothing outside the menu offered search) and
                            gets focus back, from the open menu too.
  check_blog_url_state      blog.html's filters round-trip through the query
                            string, and values the corpus lacks are dropped.
  check_listing_arrivals    At 390 (320 for ?not=code), a filtered link's
                            pressed pills are in view and the count names
                            the filter (the tag, or an excluded Format
                            button, sat past the row's edge); an empty
                            search offers Clear search and the palette on
                            the same words ("No posts found." was the end).
  check_listing_load_failure
                            With posts.json failing, the blog, series index
                            and a series page show a note, Try again and
                            their no-script list, and the footer says so
                            (the grids were a blank screen, the footer an
                            empty column).
  check_series_crumbs       At 320 with the web fonts refused, each series
                            page's crumbs stay on one line (in the wider
                            fallback font they wrapped, and the opener
                            jumped when the web font arrived).
  check_series_without_scripts
                            With scripts off, a series page's empty count
                            holds one line at most (the room kept for its
                            "Latest" line was a blank band on a phone).
  check_reading_walls       On a phone: a shared quotes.html#q-N link ends
                            with its card on screen (it glided through
                            undrawn cards and stopped 3,025px short); the
                            book wall hangs every rated book (it left out
                            those with no ISBN) and restores ?q= and
                            ?rating=; the quote wall restores ?author=;
                            the shelf is one Tab stop (it was 604); a tap
                            on a crate sleeve pulls that sleeve out and
                            stays on the page (it went straight to Last.fm,
                            and under reduced motion pulled out the one
                            behind), and a second tap opens it; each sleeve
                            Tab reaches is in view with its label (the
                            browser's scroll left half of them cut off).
  check_print              A post printed from the dark theme keeps its
                            title (the print sheet hid every <header>, the
                            opener included) and prints headings in ink.
  check_post_reach          Tab reaches the contents at 1440 and the share
                            rail at 1200 (both fixed after the footer, and
                            hidden by the time Tab got there); jargon terms
                            are Tab stops that show their card, and Escape
                            puts it away; a tapped
                            citation on a phone shows its card instead of
                            jumping; printing opens the FAQ answers.
  check_code_blocks         At 320 and 1440 each code block's Copy button
                            sits in its own top right corner, above the
                            first line, and an open listing is a window no
                            taller than 70vh (the button hung off a listing
                            narrowed by its bar's wrapped label, and the
                            longest listing opened 12,000px tall).
  check_desktop_geometry    At 1440x900: first blog post above 600px, gallery
                            grid above 900px, measure at most 78 characters,
                            no overflow, header transparent over an opener.
  check_contrast            Buttons, links outside posts, eyebrows, chips,
                            footer headings and opener type clear AA in both
                            themes, on flat colour or on a photograph.
  check_fill_contrast       On every page and post, in both themes, at rest,
                            hovered and focused, text on its own fill (a
                            button, pill or chip) clears AA against it (the
                            post link colour outranked a one-off button
                            class, red type on a red gradient; the skip link
                            was red on blue in the dark theme). At rest, all
                            other text clears AA on the surface beneath it,
                            a card's tint and faded ancestors counted (a
                            demo's series colours used as text, stat numbers
                            on accent-washed cards, rating stars, Leaflet's
                            attribution in the dark theme, captions faded
                            with opacity).
  check_season              Each season (KR_SEASONS) dresses the site without
                            getting in the way, Halloween and the fall both:
                            the decorations appear on a page, a post, the
                            404 page and the homepage in both themes, every
                            one aria-hidden and taking no clicks (bar the
                            dangler and the pumpkins, which drop and burst,
                            silently unless ?season-sounds=on), none over the
                            post's text, and no console error; the post's
                            track (a candle, a twig) follows its reading bar;
                            the fog shows in the season's themes; the 404
                            page is dressed; the photo map is marked in a
                            few places; the season's gallery subject leads
                            its row; reduced motion sends no flyer and no
                            burst; ?season=off takes it all away; a memorial
                            post (<body data-memorial>) shows none of it, and
                            a post that dresses its own reading bar
                            (data-progress) has no track, so the post
                            dressed is the newest that is neither.
                            Every other
                            check runs with no season (harness.set_season),
                            so none of them changes when a season starts.
  check_birthday            On 12 October (?birthday=on here) each photograph
                            of Ken (the homepage hero, the About portrait,
                            the kilts photograph and a post's author photo)
                            wears a hat inside the page, taking no clicks,
                            and a note says it is his birthday while the
                            pointer is over him; ?birthday=none, or any other
                            day, fetches none of it.
  check_live_classes        No rule is missing from either built sheet for a class
                            a live page uses (the pruner cannot see classes
                            assembled at runtime; the hero's bounceInDown
                            lost its animation that way).

Run one part with --only (pages, sweep, canvas, sketches, pins, classes),
for example `smoke_test.py --only pins` while working on one of them.

Waiting. There are no fixed sleeps. Each page waits on its own predicates
with wait_for_function, given the sleep it used to have plus MARGIN_MS, so
a healthy page moves on as soon as it is ready and a page that is not ready
in time is reported as a failure rather than checked half-built. What
remains are windows that measure behaviour over time (the live-region
count, the reduced-motion watch), which no predicate can shorten. The sweep
opens a few pages at once so they load while earlier ones are measured.
The hero pins watch twelve seconds of carousel time and spend none of it:
they run on Playwright's fake clock (page.clock), installed before the
page loads, and jump it forward.

Run locally:  .venv/Scripts/python.exe .github/scripts/smoke_test.py
CI:           see .github/workflows/site-checks.yml (smoke job)
Siblings:     check_post_template.py (every post's template) and
              perf_budget.py (bytes, layout shift, offline) share harness.py.
"""

import io
import json
import re
import sys
import time
from pathlib import Path

from playwright.sync_api import TimeoutError as PlaywrightTimeout
from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parent))
import css_prune  # noqa: E402
import generate_page_figures  # noqa: E402
import minify_css  # noqa: E402
import sitelib  # noqa: E402
from audit_site import EXEMPT_PAGES  # noqa: E402
from harness import (OPENER_COLOURS, ROOT, THEMES, Reporter,  # noqa: E402
                     block_third_parties, contrast_ratio, describe_overflow,
                     element_overflow, is_own, next_frames, open_ahead,
                     own_errors, relative_luminance, serve, set_season,
                     set_theme, site_context, watch_console)

# 0 lets the OS pick a free port, so two runs (CI and a local one, or two
# people) never collide. Set a number only to reach the server by hand.
PORT = 0

# Added to the fixed sleep each wait replaced. Generous, because a wait that
# runs out is a failure now, and CI runners are slower than a laptop.
MARGIN_MS = 2000

# How long to let late requests (a lazy image, a data file) land before
# console errors are read. Running out is not a failure: map tiles and
# embeds can keep a page's network busy for as long as it is open.
IDLE_MS = 3000

# Engine demos mount from an inline script at the end of the body, so by
# DOMContentLoaded every .kr-viz either has its handle or its mount threw.
# Not the load event: that waits on third-party scripts too, and a slow
# analytics host is not a broken demo. Pages without a demo pass at once.
DEMOS_MOUNTED = ("document.readyState !== 'loading'"
                 " && [...document.querySelectorAll('.kr-viz')].every(e => e.krViz)")

# What a page used to get as a fixed sleep before its checks ran. Kept as
# the base of every page-level wait budget, the sweep's included.
PAGE_BUDGET_MS = 3500

# A reader scrolls, and content drawn on scroll (the section headings'
# scroll flourishes, lazy images, blocks that load as they come into view)
# only settles once it crosses the viewport line. Part of the CHECKS wait rather
# than done once up front, because a page still being built may not yet be
# tall enough to hold the position. Instant, since the site scrolls smoothly.
READER_SCROLL = ("(window.scrollY >= 700"
                 " || (window.scrollTo({top: 700, behavior: 'instant'}), true))")

# Top-level pages the sweep leaves out. The verification stub is not a page
# (the audit exempts it for the same reason), and offline.html is the
# service worker's no-network fallback, only ever shown with the network
# gone, with no main or footer for the overflow walk to measure.
SWEEP_SKIP = EXEMPT_PAGES | {"offline.html"}

# (theme, width, height). Dark is the default theme, so it gets both
# widths; light gets the width where layouts are tightest.
SWEEP_MODES = (("dark", 360, 800), ("dark", 1280, 900), ("light", 360, 800))

# Pages kept loading ahead of the one being measured: enough to hide load
# time, few enough that a two-core runner is not measuring a starved page.
SWEEP_AHEAD = 4

# Overflow that already has an owner and a planned fix. It is reported as
# "known" rather than failed, so the rest of the page stays guarded, and the
# suite says when an entry stops overflowing so the entry can be deleted.
# Page -> the selector the known overflow sits inside. Empty: the record
# crate on music.html fits a 360px screen since its phone spacing, and the
# canvas posts' reference DOIs wrap (ol.references, overflow-wrap:
# anywhere), so both allowances are gone and either would now fail.
KNOWN_OVERFLOW = {}

# A figure filled from a data file reads as an em dash until the data lands,
# so one still showing it after load is a fetch that failed.
PLACEHOLDERS_LEFT = ("[...document.querySelectorAll('[data-colo], [data-lit], [data-count]')]"
                     ".filter(e => e.textContent.trim() === '\\u2014')")

# Every post used to close on a hand-coded "Back to all posts" pair (a rule
# and p > a.post-cta), inside .blog-post in some posts and after it in
# others. The end band under every post routes the reader on now, and
# audit_site.py's back-link rule fails a post that copies the pair back;
# this pins it on the two layouts in the rendered page.
NO_BACK_LINK = ("no hand-coded back link",
                "!document.querySelector('main .post-cta')")

CHECKS = [
    ("index.html", [
        ("hero renders", "!!document.querySelector('.welcome-area')"),
        ("now strip has items or cleared", "document.querySelectorAll('#now-strip .kr-skel-bar').length === 0"),
        ("stats visible", "document.querySelectorAll('.home-stat-value').length >= 4"),
        ("blog cards visible", "Array.from(document.querySelectorAll('.blog-card, .single-post-area')).filter(e => getComputedStyle(e).opacity !== '0').length >= 1"),
        ("footer grid", "!!document.querySelector('.kr-footer-grid')"),
        # The hero is one section with the evolved headline in it, not a
        # carousel: a second slide or an Owl wrapper here would bring back
        # the rotation the headline used to wait behind.
        ("hero is a single static slide",
         "document.querySelectorAll('.welcome-area .single-welcome-slide').length === 1"
         " && !document.querySelector('.welcome-area .owl-item')"
         " && !!document.querySelector('.welcome-area canvas.kr-hero-evolve')"),
        # The photo strip is a native scrolling row that snaps to a frame
        # (style.css section 07), with no carousel library behind it.
        ("photo strip is a native scroll-snap row",
         "(() => { const t = document.querySelector('.follow-area .kr-photo-strip');"
         "  return !!t && getComputedStyle(t).scrollSnapType.startsWith('x')"
         "    && t.querySelectorAll('a.single-instagram-item').length >= 6"
         "    && !document.querySelector('.owl-carousel, .owl-item'); })()"),
    ]),
    ("blog.html", [
        ("blog tiles visible", "Array.from(document.querySelectorAll('#blog-grid .single-post-area')).filter(e => getComputedStyle(e).opacity !== '0').length >= 3"),
        ("filter buttons", "document.querySelectorAll('.gallery-filter-btn').length >= 3"),
    ]),
    ("gallery.html", [
        ("gallery tiles", "document.querySelectorAll('.single_gallery_item').length >= 12"),
        ("filter buttons", "document.querySelectorAll('.gallery-filter-btn').length >= 5"),
        # The thumbnail is the lightbox link (gallery.js buildTile): one
        # tab stop and one tap per tile, the place name out of the order.
        ("each tile is one link around its thumbnail",
         "(() => { const t = [...document.querySelectorAll('#gallery-grid .single_gallery_item')];"
         "  return t.length > 0 && t.every(c => c.querySelectorAll('a.portfolio-img > img').length === 1"
         "    && [...c.querySelectorAll('a, button')].filter(e => e.tabIndex >= 0).length === 1); })()"),
    ]),
    # frodo-sam keeps its generated related-posts block just outside
    # .blog-post, which is exactly the shape that once got a second block
    # injected on top of it. Worth pinning on a post that has that layout.
    ("blog/frodo-sam-and-love.html", [
        ("exactly one related-posts block",
         "document.querySelectorAll('.related-posts').length === 1"),
        NO_BACK_LINK,
    ]),
    ("blog/rating-systems.html", [
        ("post body visible", "(() => { const p = document.querySelector('.blog-post > p'); return p && getComputedStyle(p).opacity !== '0'; })()"),
        ("exactly one related-posts block",
         "document.querySelectorAll('.related-posts').length === 1"),
        NO_BACK_LINK,
        ("toc built", "document.querySelectorAll('.kr-toc a').length >= 4"),
        ("footer latest posts", "document.querySelectorAll('.kr-footer-posts span').length >= 3"),
        ("progress bar", "!!document.querySelector('.kr-progress-bar')"),
    ]),
    ("series-how-this-site-is-built.html", [
        ("series parts render", "document.querySelectorAll('#series-grid .blog-card').length >= 4"),
        ("part chips", "document.querySelectorAll('#series-grid .kr-series-chip').length >= 4"),
        # A long run's newest part is one tap from the top, and the crumbs
        # pass through the series index, as series.html's own do.
        ("newest part linked under the count",
         "!!document.querySelector('#series-count .kr-series-count__newest a[href$=\".html\"]')"),
        ("crumbs run Home, Blog, Series",
         "[...document.querySelectorAll('.breadcrumb-item')].map(e => e.textContent.trim()).slice(0, 3).join()"
         " === 'Home,Blog,Series'"),
    ]),
    ("lab.html", [
        ("a card for every demo", "document.querySelectorAll('#lab-grid a.blog-card').length >= 10"),
        ("a heading for each group, a series' linked to its page",
         "document.querySelectorAll('#lab-grid .section-heading h2').length >= 2"
         " && !!document.querySelector('#lab-grid .section-heading h2 a[href^=\"/series-\"]')"),
        ("part chips", "document.querySelectorAll('#lab-grid .kr-series-chip').length >= 10"),
        # The grid asks for sketches that play while on screen
        # (data-live-play, js/live-covers.js), so a cover in view has its
        # canvas with no pointer anywhere near it.
        ("a sketch on a cover in view, with no pointer",
         "[...document.querySelectorAll('#lab-grid canvas.kr-live-cover')].some(c => {"
         "  const r = c.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; })"),
    ]),
    ("quotes.html", [
        ("quote cards", "document.querySelectorAll('.kr-quote-card').length >= 500"),
    ]),
    ("map.html", [
        ("leaflet initialized", "!!document.querySelector('.leaflet-container')"),
        # Places close together share one marker (map.html, gather), so a
        # whole-world view shows only a handful.
        ("region markers", "document.querySelectorAll('.kr-map-marker').length >= 3"),
    ]),
]


def interactive_posts():
    """Blog posts with a <canvas> demo. Auto-discovered so future
    interactive posts (simulated annealing, genetic algorithms, ...)
    get the mobile check without anyone remembering to add them."""
    posts = []
    for f in sorted((ROOT / "blog").glob("*.html")):
        if "<canvas" in f.read_text(encoding="utf-8", errors="replace"):
            posts.append(f"blog/{f.name}")
    return posts


def all_of(exprs):
    """One JS predicate that holds when every expression in `exprs` does.

    An expression that throws counts as false here; run_assertions evaluates
    each one again afterwards and reports the error against its own name.
    """
    return " && ".join(
        f"(() => {{ try {{ return !!({e}); }} catch (_) {{ return false; }} }})()"
        for e in exprs)


def wait_until(page, predicate, budget_ms):
    """Wait until the JS expression `predicate` holds, instead of sleeping.

    `budget_ms` is the fixed sleep the wait replaced, and MARGIN_MS goes on
    top, so nothing that passed before can fail for want of time. Returns
    whether it held; the caller decides how to report it.
    """
    try:
        page.wait_for_function(f"() => {predicate}", timeout=budget_ms + MARGIN_MS)
        return True
    except PlaywrightTimeout:
        return False


def settle(page, scope, rep, predicate, budget_ms, what="ready"):
    """wait_until, with running out reported as a failure: the page was not
    ready, and checking it anyway only moves the failure somewhere less
    informative."""
    if wait_until(page, predicate, budget_ms):
        return True
    rep.check(scope, f"{what} within {(budget_ms + MARGIN_MS) / 1000:g}s", False)
    return False


def let_network_settle(page):
    """Give late requests IDLE_MS to finish before console errors are read."""
    try:
        page.wait_for_load_state("networkidle", timeout=IDLE_MS)
    except PlaywrightTimeout:
        pass


def check_converges(page, base, path, rep):
    """A demo that renders but never gets anywhere still looks fine in a
    screenshot. Widgets on the kr-viz engine expose a handle, so drive one
    deterministically and assert it actually moved: same seed twice gives
    the same readout, and 150 steps change something.

    Posts not yet on the engine are skipped rather than failed.
    """
    page.set_viewport_size({"width": 1100, "height": 900})
    page.goto(f"{base}/{path}", wait_until="domcontentloaded")
    if not settle(page, path, rep, DEMOS_MOUNTED, 700, "demos mounted"):
        return
    handles = page.evaluate(
        "() => [...document.querySelectorAll('.kr-viz')]"
        "        .filter(e => e.krViz).map(e => e.id)")
    for wid in handles:
        js = """(id) => {
            const v = document.getElementById(id).krViz;
            v.seed(20260807); v.stepTo(1);   const a = v.read();
            v.stepTo(150);                   const b = v.read();
            v.seed(20260807); v.stepTo(150); const c = v.read();
            return {a, b, c};
        }"""
        try:
            r = page.evaluate(js, wid)
        except Exception as e:  # noqa: BLE001 - report, do not abort the suite
            rep.check(path, f"#{wid} handle threw", False, e)
            continue
        moved = r["a"]["stats"] != r["b"]["stats"] or r["b"]["iteration"] > r["a"]["iteration"]
        same = r["b"] == r["c"]
        rep.check(path, f"#{wid} demo advances", moved)
        rep.check(path, f"#{wid} same seed, same run", same)


def check_a11y(page, base, path, rep):
    """The demos hold most of the site's interaction, so they hold most of its
    accessibility risk, and none of it is visible in a screenshot.

    Each of these has been broken in the past:
      - a canvas advertising "click or tap to add points" that ignored the
        keyboard entirely (WCAG 2.1.1, level A)
      - a status span written every step while marked aria-live, which meant
        around fifty announcements a second
      - sliders whose screen-reader value was the raw slider integer rather
        than the temperature or the log-scaled rate the reader can see
      - a focus ring stripped by a vendor rule further down the stylesheet
    """
    page.set_viewport_size({"width": 1280, "height": 900})
    page.goto(f"{base}/{path}", wait_until="domcontentloaded")
    if not settle(page, path, rep, DEMOS_MOUNTED, 1200, "a11y demos mounted"):
        return

    def report(name, ok, detail=""):
        return rep.check(path, f"a11y {name}", ok, detail)

    # --- sliders announce what the reader can see -----------------------
    mute = page.evaluate(
        "() => [...document.querySelectorAll('.kr-viz input[type=range]')]"
        "      .filter(r => !r.hasAttribute('aria-valuetext'))"
        "      .map(r => r.id || '(no id)')")
    report("sliders have aria-valuetext", not mute, mute)

    # --- focus stays visible on every control type ----------------------
    # The site's focus style is an outline plus a halo. Accepting the halo
    # alone would have let the original bug through: two vendor rules stripped
    # outline from links and inputs and left only the faint box-shadow, which
    # is why this insists on the outline itself.
    dim = page.evaluate("""() => {
        const out = [];
        for (const sel of ['.kr-viz .kr-btn', '.kr-viz input[type=range]',
                           '.kr-viz select', '.kr-viz input[type=checkbox]',
                           'main a']) {
            const n = document.querySelector(sel);
            if (!n) continue;
            n.focus();
            const cs = getComputedStyle(n);
            if (cs.outlineStyle === 'none' || parseFloat(cs.outlineWidth) < 1)
                out.push(sel + ' (outline: ' + cs.outlineStyle + ' ' + cs.outlineWidth + ')');
            n.blur();
        }
        return out;
    }""")
    report("focus ring is visible on controls", not dim, dim)

    # --- a clickable canvas is operable from the keyboard ---------------
    canvases = page.evaluate(
        "() => document.querySelectorAll('.kr-viz canvas.kr-interactive').length")
    if canvases:
        info = page.evaluate("""() => {
            const c = document.querySelector('.kr-viz canvas.kr-interactive');
            const d = c.getAttribute('aria-describedby');
            return {tabindex: c.getAttribute('tabindex'),
                    hint: !!(d && document.getElementById(d.split(' ').pop()))};
        }""")
        report("interactive canvas is focusable", info["tabindex"] == "0", info)
        report("interactive canvas describes its keys", info["hint"], info)

        # freeze it, so any pixel change is the keypress and not the animation
        page.evaluate("() => document.querySelectorAll('.kr-viz')"
                      ".forEach(r => r.krViz && r.krViz.pause())")
        next_frames(page)
        target = page.query_selector(".kr-viz canvas.kr-interactive")
        target.focus()
        for _ in range(3):
            page.keyboard.press("ArrowRight")
        next_frames(page)
        canvas = "document.querySelector('.kr-viz canvas.kr-interactive')"
        before = page.evaluate(f"() => {canvas}.toDataURL()")
        page.keyboard.press("Enter")
        # Polled every 50ms rather than every frame: toDataURL encodes a PNG.
        try:
            page.wait_for_function(f"before => {canvas}.toDataURL() !== before",
                                   arg=before, polling=50,
                                   timeout=500 + MARGIN_MS)
            acted = True
        except PlaywrightTimeout:
            acted = False
        report("Enter acts on the canvas", acted)

    # --- the live region does not flood ---------------------------------
    # Posts not on the engine have no live region to measure; a post that is
    # on the engine and has lost one is a regression, so the two are separated.
    on_engine = page.evaluate(
        "() => [...document.querySelectorAll('.kr-viz')].some(e => e.krViz)")
    if not on_engine:
        rep.skip(path, "a11y live region", "post is not on the engine")
        return
    # Instant, because the page scrolls smoothly by default and a smooth
    # scroll is still travelling when the next line runs.
    page.evaluate("() => {const r = document.querySelector('.kr-viz');"
                  "       if (r) r.scrollIntoView({block: 'center', behavior: 'instant'});}")
    # The engine pauses a demo its IntersectionObserver reports off screen;
    # that report must arrive before run(), or it lands after and stops it.
    next_frames(page)
    page.evaluate("() => document.querySelectorAll('.kr-viz')"
                  ".forEach(r => r.krViz && r.krViz.run())")
    # A deliberate window, not a wait: count announcements over 3s.
    churn = page.evaluate("""() => new Promise(res => {
        const live = document.querySelector('.kr-viz .kr-sr-only[aria-live]');
        if (!live) return res(-1);
        let n = 0;
        const mo = new MutationObserver(() => n++);
        mo.observe(live, {childList: true, characterData: true, subtree: true});
        setTimeout(() => { mo.disconnect(); res(n); }, 3000);
    })""")
    # throttled to one every 1.2s, so three in three seconds is the ceiling
    report("live region exists", churn != -1, "no .kr-sr-only[aria-live] found")
    if churn != -1:
        report("live region is throttled", churn <= 3,
               f"{churn} announcements in 3s")


def check_sketches(page, base, rep):
    """Every registered hover sketch draws: instantiate each at card size
    through the engine's own factory, step it 120 frames and require that
    it threw nothing and painted something. One sketch once sat blank for
    most of its cycle and only an eye caught it; this is the check that
    would have."""
    scope = "js/covers.js sketches"
    page.set_viewport_size({"width": 1280, "height": 900})
    page.goto(f"{base}/blog.html", wait_until="domcontentloaded")
    page.wait_for_function("() => typeof krLoadLiveCovers === 'function'", timeout=15000)
    page.evaluate("() => krLoadLiveCovers()")
    page.wait_for_function("() => window.krLiveCovers && window.krLiveCovers.kinds.length > 60", timeout=15000)
    result = page.evaluate("""() => {
        const api = window.krLiveCovers, out = { count: 0, bad: [] };
        const args = { 'gallery:globe': { lat: 56.1, lng: -3.9 } };
        for (const kind of api.kinds) {
            out.count++;
            const c = document.createElement('canvas'); c.width = 360; c.height = 220;
            const ctx = c.getContext('2d');
            try {
                const s = api.make(kind, 360, 220, 7, args[kind] || null);
                let painted = 0;
                for (let i = 0; i < 120; i++) {
                    s.step();
                    if (i % 30 === 29) {
                        ctx.clearRect(0, 0, 360, 220); s.draw(ctx);
                        const d = ctx.getImageData(0, 0, 360, 220).data; let n = 0;
                        for (let k = 3; k < d.length; k += 16) if (d[k] > 0) n++;
                        painted = Math.max(painted, n / (d.length / 16));
                    }
                }
                if (painted < 0.001) out.bad.push(kind + ' (blank)');   // a lone glyph or a pin is enough; blank is blank
            } catch (e) { out.bad.push(kind + ' (' + (e && e.message) + ')'); }
        }
        return out;
    }""")
    rep.check(scope, f"all {result['count']} sketches run and draw",
              not result["bad"], ", ".join(result["bad"][:6]))


def check_reduced_motion(browser, base, path, rep):
    """Under prefers-reduced-motion the demos must mount paused and stay put,
    showing the first frame rather than a blank box."""
    page = browser.new_page(viewport={"width": 1280, "height": 900},
                            reduced_motion="reduce")
    page.goto(f"{base}/{path}", wait_until="domcontentloaded")
    settle(page, path, rep, DEMOS_MOUNTED, 1400, "reduced-motion demos mounted")
    first = page.evaluate("() => {const r = document.querySelector('.kr-viz');"
                          "return r && r.krViz ? r.krViz.read().iteration : -1;}")
    # A deliberate window, not a wait: a running demo steps dozens of times
    # in this long, and a paused one not at all.
    page.wait_for_timeout(1600)
    later = page.evaluate("() => {const r = document.querySelector('.kr-viz');"
                          "return r && r.krViz ? r.krViz.read().iteration : -1;}")
    page.close()
    if first == -1:
        rep.skip(path, "a11y reduced motion", "post is not on the engine")
        return
    rep.check(path, "a11y honours reduced motion", first == later,
              f"advanced {first} -> {later}")


def run_assertions(page, scope, assertions, rep):
    """Evaluate a table of (name, js-expression) pairs against the open page.

    This is the shape most checks want, so both the CHECKS table and the
    phone-width pass go through it rather than each writing its own loop.
    """
    for name, expr in assertions:
        try:
            ok = page.evaluate(f"() => {expr}")
        except Exception as e:  # noqa: BLE001 - a bad expression is a failure
            ok = False
            name += f" (evaluate error: {e})"
        rep.check(scope, name, ok)


def overflow(page, known=None):
    """(unexpected, known) boxes running past the right edge; see
    harness.element_overflow for how they are found."""
    found = element_overflow(page, known=known)
    return ([f for f in found if not f["known"]],
            [f for f in found if f["known"]])


def check_overflow(page, scope, rep, known=None):
    """Nothing in main or footer runs past the right edge.

    Offenders inside `known` are listed as known instead of failing. Returns
    how many there were, so a caller can tell when an allowance has become
    unnecessary.
    """
    new, old = overflow(page, known)
    rep.check(scope, "no element overflow", not new, describe_overflow(new))
    if old:
        rep.known(scope, f"overflow inside {known}", describe_overflow(old))
    return len(old)


def check_mobile(page, base, path, console_errors, rep, tokens=None):
    """Interactive demos must scale to phone width: nothing runs off the
    screen, no console errors, and every visible canvas both fits the
    viewport and keeps a usable height (a squashed or zero-height canvas
    renders 'successfully' and is still broken).

    Overflow is measured per element (harness.element_overflow); the page's
    own scrollWidth cannot show it, because html and body clip overflow-x.
    `tokens` (a LiveTokens) collects the page's classes on the way past.
    """
    console_errors.clear()
    scope = f"{path} @360px"
    page.set_viewport_size({"width": 360, "height": 780})
    try:
        page.goto(f"{base}/{path}", wait_until="domcontentloaded", timeout=30000)
    except Exception as e:  # noqa: BLE001
        rep.check(scope, "navigation", False, e)
        return
    settle(page, scope, rep, DEMOS_MOUNTED, PAGE_BUDGET_MS, "demos mounted")
    let_network_settle(page)
    check_overflow(page, scope, rep)
    run_assertions(page, scope, [
        ("canvases fit viewport",
         "Array.from(document.querySelectorAll('canvas'))"
         ".every(c => c.getBoundingClientRect().width <= 362)"),
        ("canvases keep usable height",
         "Array.from(document.querySelectorAll('canvas'))"
         ".filter(c => c.getBoundingClientRect().width > 0)"
         ".every(c => c.getBoundingClientRect().height >= 100)"),
    ], rep)
    rep.console_errors(scope, console_errors)
    if tokens:
        tokens.add(page, scope)


def sweep_pages():
    """Every tracked top-level page, read from git as the audit and the CSS
    pruner do, so a page still being written is not swept before it ships."""
    return [p.name for p in sitelib.tracked("*.html")
            if p.parent == ROOT and p.name not in SWEEP_SKIP]


def sweep_one(page, scope, sink, rep, known=None):
    """One page in one theme at one width: it fits, its data-filled figures
    are filled, and nothing of ours errored. One line when all three hold,
    a line per problem when not."""
    # Waiting on the placeholders is also the page's readiness: the figures
    # are the last thing a data page fills in. A timeout shows up below as
    # the placeholders still being there.
    wait_until(page, f"document.readyState !== 'loading' && !{PLACEHOLDERS_LEFT}.length",
               PAGE_BUDGET_MS)
    let_network_settle(page)
    new, old = overflow(page, known)
    left = page.evaluate(f"() => {PLACEHOLDERS_LEFT}.map(e => e.outerHTML.slice(0, 60))")
    if not (new or left or own_errors(sink)):
        rep.check(scope, "fits, figures filled, no errors", True)
    else:
        if new:
            rep.check(scope, "no element overflow", False, describe_overflow(new))
        if left:
            rep.check(scope, "data figures filled", False,
                      f"{len(left)} still a placeholder: {left[0]}")
        rep.console_errors(scope, sink)
    if old:
        rep.known(scope, f"overflow inside {known}", describe_overflow(old))
    return len(old)


def check_sweep(browser, base, rep, tokens=None):
    """Every top-level page in every SWEEP_MODES pass; `tokens` (a
    LiveTokens) collects each page's classes on the way past."""
    pages = sweep_pages()
    known_seen = {path: 0 for path in KNOWN_OVERFLOW}
    for theme, width, height in SWEEP_MODES:
        context = browser.new_context(viewport={"width": width, "height": height})
        set_theme(context, theme)
        for path, page, sink in open_ahead(context, base, pages, SWEEP_AHEAD):
            known = KNOWN_OVERFLOW.get(path)
            scope = f"{path} {theme}@{width}"
            count = sweep_one(page, scope, sink, rep, known)
            if known:
                known_seen[path] += count
            if tokens:
                tokens.add(page, scope)
            page.close()
        context.close()
    for path, count in known_seen.items():
        if not count and path in pages:
            rep.note(f"note {path} :: no overflow inside {KNOWN_OVERFLOW[path]} "
                     f"any more; delete its KNOWN_OVERFLOW entry")


# ---------------------------------------------------------------------------
# Regression pins
# ---------------------------------------------------------------------------
# One function per bug this site has shipped and fixed; the module
# docstring lists them with the bug each one pins. They run after the
# page checks and the sweep, each in a context of its own (site_context):
# third parties aborted, since a slow analytics host or an embed is not
# what any of them measures, and the service worker blocked, so a page is
# always the page as served rather than whatever an earlier navigation
# left in a cache (perf_budget.py owns the offline behaviour).
#
# Adding a pin: write a check_* function that takes (browser, base, rep),
# name the regression in its docstring and in the module docstring, call it
# from run_pins(), and prove it bites: break the fix in a copy of the page
# (a Playwright route that rewrites one response is enough) and watch the
# pin fail before trusting it.

# The post the pins read: it has an opener, a contents rail, references
# with sidenotes, and code-free prose, so it exercises most of the template.
PIN_POST = "blog/rating-systems.html"

# A second long read for the measure check, with a different layout
# (paintings in figures between the paragraphs).
PIN_POST_2 = "blog/frodo-sam-and-love.html"

# The post the reading pins use: four or more sections (so a contents
# rail), citations into a reference list, a glossary box and a FAQ.
READING_POST = "blog/sleep-science.html"

# Tab presses from the meta line's last link to the contents box: the
# series line's name and its parts toggle come between.
TOC_TAB_SLACK = 4

# The code block pins: two folded listings, the first titled "The
# JavaScript (js/palette.js)", which wraps its bar at 320, and at 600
# lines the one that opened 12,000px tall.
CODE_POST = "blog/ctrl-k-for-a-static-site.html"

# How far in from the block's right edge the Copy button may sit (8px in
# style.css, §11 "Code"), with a pixel either side for rounding.
CODE_COPY_INSET = (7, 9)

# theme-color follows the theme so the phone's browser chrome matches the
# page (theme.js). Light is the warm off-white surface, not #fff.
THEME_COLOR_LIGHT = "#faf7f2"

# Elements that must show the site's keyboard ring after a real Tab
# press, each with the pages to find one on (the first page that has a
# visible match is used). Every one of these once had no ring at all:
# Bootstrap's .btn:focus and classy-nav's link rule set outline:0 at a
# specificity the element-level ring could not beat (style.css, "Focus
# ring, restated last"). .alime-btn survives as an alias of .kr-btn, so
# it is looked for where old markup still carries it.
FOCUS_TARGETS = (
    ("Bootstrap .btn", ("blog.html",), "button.btn, a.btn"),
    (".gallery-filter-btn", ("gallery.html",), ".gallery-filter-btn"),
    # The template's button survives as an alias of .kr-btn (style.css §03)
    # on one post only; every page moved to .kr-btn.
    (".alime-btn", ("blog/50-blogs-an-infographic.html",), ".alime-btn"),
    (".kr-btn", ("about.html", "music.html", "colophon.html", "404.html"), ".kr-btn"),
    ("nav link", ("blog.html",), "#nav > li > a[href]"),
    ("pagination", ("blog.html",), "#blog-pagination a[href], #blog-pagination button"),
)

# Clicked with a mouse, this button must not keep a ring: Bootstrap's
# reboot gives a focused button the browser's own outline, and the site's
# ring waits for :focus-visible (style.css, button:focus:not(:focus-visible)).
MOUSE_NO_RING = ("index.html", ".kr-home-quote__nav")

# How many Tab presses past the filter buttons it may take to reach the
# first photograph. The gallery's tiles are one link each and the tile
# captions are out of the Tab order (gallery.js buildTile); a place link
# or a hidden control between the two once made keyboard users walk
# through dozens of invisible stops first.
GALLERY_TAB_SLACK = 2

# Phone widths at which the justified gallery must never leave one photo
# alone on a row, except the last. packRows closes a row only once it has
# two frames; a width rounding error that pushed the second frame down
# gave phones a column of lone frames.
GALLERY_PHONE_WIDTHS = (375, 393)

# A post with a run of release photographs, for the lightbox pin: they
# must open as one set (js/lightbox.js, PHOTO_SET).
PHOTO_POST = "blog/abandoned-places-i-photograph.html"

# The photos release, whose originals the swipe check serves from the
# repository's thumbnails: a frame must have loaded to be zoomed.
RELEASE_GLOB = "https://github.com/DrKenReid/DrKenReid.github.io/releases/download/photos-v1/*"

# Fixed length for the photo strip checks: several of the carousel's
# autoplayTimeout (3s, renderPhotoStrip in js/shared-components.js), so a
# rotation the pause failed to stop has had time to happen. Run on
# Playwright's fake clock, so they cost nothing in real time.
STRIP_WATCH_MS = 12000

# Geometry at a desktop size, the budgets named in the design review:
# the first post on the blog above 600px, the gallery grid starting on
# the first screen, a reading measure of at most 78 characters a line.
DESKTOP = (1440, 900)
BLOG_FIRST_CARD_MAX = 600
GALLERY_GRID_TOP_MAX = 900
MEASURE_MAX_CPL = 78

# Scrolls a post to where its end is a few screens below the window, which
# is when js/post-end.js is asked for (krPostEndLater, 2500px): the
# sign-off, Up next, the comments, the pop-up and the share sheet and rail
# are drawn only then. A check of any of them scrolls here first and waits
# for the piece it reads.
NEAR_END = "scrollTo({top: document.documentElement.scrollHeight - innerHeight - 2200, behavior: 'instant'})"

# Named elements whose text must clear WCAG AA in both themes: 4.5:1, or
# 3:1 for large text (24px, or 18.66px bold). The pages are the templates
# where each kind appears.
CONTRAST_PAGES = ("index.html", "blog.html", "gallery.html", "literature.html", PIN_POST)
PROSE_LINKS = (":where(main :is(p, dd, figcaption, :is(ul, ol):not([class]) > li))"
               " a:not([class]):not(.blog-post *)")
CONTRAST_TARGETS = (
    ("button", ".kr-btn, .alime-btn, .btn.gallery-filter-btn"),
    ("link", PROSE_LINKS + ", .kr-accent-link"),
    ("eyebrow", ".section-eyebrow"),
    ("chip", ".post-catagory, .blog-tag, .kr-series-chip"),
    ("footer heading", ".kr-footer-heading"),
    ("opener", ".kr-opener__title, .kr-opener__kicker, .kr-opener__standfirst,"
               " .page-title, .breadcrumb-item a, .breadcrumb-item.active"),
)
# Per kind and page, so a page with forty chips does not take all day.
CONTRAST_SAMPLE = 5
# Containers that paint a photograph beneath their text from a sibling
# layer or an <img>, which an ancestor walk cannot see: the post and page
# openers, the hero, the photo bands, the overlay post cards. Text inside
# one of these without an opaque colour of its own is judged on pixels.
PHOTO_GROUNDS = (".kr-opener, .breadcrumb-area, .welcome-area, .kr-photo-band,"
                 " .single-post-area, .bg-overlay")
# On a photograph, the ground is the lightest 10% of the pixels under the
# letters for light text (the darkest 10% for dark text): the worst of
# the photo that the letters actually cross, not its average.
GROUND_PERCENTILE = 0.9


def open_page(context, base, path, rep, scope, ready="true", budget_ms=PAGE_BUDGET_MS):
    """New page at `path`, waited on `ready` (a JS expression). Returns
    (page, sink), or (None, sink) when it never got ready, which has
    already been reported as a failure against `scope`."""
    page = context.new_page()
    sink = []
    watch_console(page, sink, base)
    try:
        page.goto(f"{base}/{path}", wait_until="domcontentloaded", timeout=30000)
    except Exception as e:  # noqa: BLE001 - reported, the suite goes on
        rep.check(scope, "navigation", False, e)
        page.close()
        return None, sink
    if not settle(page, scope, rep, f"document.readyState !== 'loading' && ({ready})",
                  budget_ms):
        page.close()
        return None, sink
    return page, sink


def check_opener_colours(browser, base, rep):
    """The opener's title is white and its kicker gold in BOTH themes, and
    in the dark theme the share rail's buttons and the phone share sheet
    are not white. Pins: the dark theme's paragraph default repainting the
    opener's type grey; the share UI reading --card-bg, which nothing
    defines, and falling back to a white disc on the dark page."""
    for theme in THEMES:
        context = site_context(browser, base, theme, DESKTOP)
        scope = f"{PIN_POST} {theme}"
        page, sink = open_page(context, base, PIN_POST, rep, scope,
                               "!!document.querySelector('.kr-opener__title')")
        if page:
            got = page.evaluate("""() => {
                const c = s => { const e = document.querySelector(s); return e && getComputedStyle(e).color; };
                return {title: c('.kr-opener .kr-opener__title'), kicker: c('.kr-opener .kr-opener__kicker')};
            }""")
            rep.check(scope, "opener title #fff and kicker #ffe89e", got == OPENER_COLOURS, got)
            if theme == "dark":
                # Built by renderFloatingBlogShare at every width, once the
                # end of the post is near (js/post-end.js); the rail shows
                # from 992px and the sheet under it, but a computed
                # background is there to read whichever is on screen.
                page.evaluate(NEAR_END)
                wait_until(page, "!!document.querySelector('.kr-share-modal')", PAGE_BUDGET_MS)
                bgs = page.evaluate("""() => [...document.querySelectorAll(
                        '.kr-share-rail .kr-share-btn, .kr-share-modal')]
                    .map(e => getComputedStyle(e).backgroundColor)""")
                white = [b for b in bgs if b in ("rgb(255, 255, 255)", "rgba(255, 255, 255, 1)")]
                rep.check(scope, "share rail and sheet are not white", bgs and not white,
                          f"{len(bgs)} backgrounds, {len(white)} white" if bgs else "no share UI")
            rep.console_errors(scope, sink)
            page.close()
        context.close()


def check_focus_rings(browser, base, rep):
    """A real Tab press gives every kind of control in FOCUS_TARGETS a
    visible outline, in both themes; a mouse click on the quote arrows
    leaves none. Focus is placed on the control, moved back one stop with
    Shift+Tab and returned with Tab, so the ring is the one :focus-visible
    draws for a keyboard, not the programmatic-focus case."""
    for theme in THEMES:
        context = site_context(browser, base, theme)
        pages = {}

        def page_for(path):
            if path not in pages:
                pages[path] = open_page(context, base, path, rep, f"{path} {theme}",
                                        "document.readyState === 'complete'")[0]
            return pages[path]

        for label, candidates, selector in FOCUS_TARGETS:
            scope = f"focus {theme}"
            found = None
            for path in candidates:
                page = page_for(path)
                if page and page.evaluate(FIND_FOCUSABLE, selector) >= 0:
                    found = (path, page)
                    break
            if not found:
                rep.skip(scope, f"{label} ring", f"no visible {selector} on {', '.join(candidates)}")
                continue
            path, page = found
            page.evaluate(FIND_FOCUSABLE_AND_FOCUS, selector)
            page.keyboard.press("Shift+Tab")
            page.keyboard.press("Tab")
            got = page.evaluate(FOCUS_RING)
            rep.check(scope, f"{label} ring on Tab ({path})",
                      got["target"] and got["visible"] and got["ring"], got["detail"])

        path, selector = MOUSE_NO_RING
        page = page_for(path)
        if page and page.evaluate(FIND_FOCUSABLE, selector) >= 0:
            page.click(f"{selector} >> visible=true", timeout=5000)
            got = page.evaluate("""sel => { const e = document.activeElement, cs = getComputedStyle(e);
                return {on: e.matches(sel), outline: cs.outlineStyle + ' ' + cs.outlineWidth}; }""", selector)
            rep.check(f"focus {theme}", f"no ring after a mouse click on {selector} ({path})",
                      got["on"] and got["outline"].startswith("none"), got)
        for page in pages.values():
            if page:
                page.close()
        context.close()


# The index of the first visible, focusable match of a selector, or -1.
# A disabled button keeps tabIndex 0 but cannot take focus (the pager's
# Previous on page one), so it is passed over.
FIND_FOCUSABLE = """sel => [...document.querySelectorAll(sel)].findIndex(e => {
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && e.tabIndex >= 0 && !e.matches(':disabled')
        && !e.closest('[inert], [hidden]') && getComputedStyle(e).visibility !== 'hidden'; })"""

FIND_FOCUSABLE_AND_FOCUS = """sel => {
    const i = (""" + FIND_FOCUSABLE + """)(sel);
    const e = document.querySelectorAll(sel)[i];
    e.setAttribute('data-kr-focus-target', '');
    e.scrollIntoView({block: 'center', behavior: 'instant'});
    e.focus({preventScroll: true});
}"""

FOCUS_RING = """() => {
    const want = document.querySelector('[data-kr-focus-target]');
    want.removeAttribute('data-kr-focus-target');
    const e = document.activeElement, cs = getComputedStyle(e);
    const width = parseFloat(cs.outlineWidth) || 0;
    const colour = cs.outlineColor.replace(/\\s/g, '');
    return {target: e === want, visible: e.matches(':focus-visible'),
            ring: cs.outlineStyle !== 'none' && width >= 1
                  && !/rgba\\([^)]*,0\\)$/.test(colour) && colour !== 'transparent',
            detail: e.tagName.toLowerCase() + '.' + [...e.classList].join('.')
                    + ' outline ' + cs.outlineStyle + ' ' + cs.outlineWidth + ' ' + cs.outlineColor};
}"""


def check_gallery_keyboard_and_rows(browser, base, rep):
    """Five gallery regressions: the filter rows start closed and Tab from
    the filter toggles reaches the first photograph within the toggles plus
    GALLERY_TAB_SLACK presses; ?place= opens on that place, its trail
    climbs back up a level, and every tile left is from there; ?shape=
    leaves only frames of that shape; at
    phone widths no row holds a single photograph except the last; and
    gallery.html?photo=<stem> opens that frame in the lightbox as a named
    modal dialog, paging through batches to find it: the deep link the
    photo strip on every other page uses."""
    context = site_context(browser, base)
    scope = "gallery.html"
    page, sink = open_page(context, base, "gallery.html", rep, scope,
                           "document.querySelectorAll('#gallery-grid a.portfolio-img').length >= 12"
                           " && document.querySelectorAll('#gallery-filters .gallery-filter-btn').length >= 3")
    if page:
        open_rows = page.evaluate("[...document.querySelectorAll('.kr-gallery-panel > .kr-facet-row')]"
                                  ".filter(r => !r.hidden).map(r => r.id)")
        rep.check(scope, "the filter rows start closed", not open_rows, open_rows)
        filters = page.evaluate("[...document.querySelectorAll('.kr-gallery-panel button, .kr-gallery-panel a[href]')]"
                                ".filter(e => e.tabIndex >= 0 && e.getBoundingClientRect().width > 0).length")
        page.focus("#gallery-filter-toggles .gallery-filter-btn")
        presses, stops = 0, []
        for presses in range(1, filters + GALLERY_TAB_SLACK + 1):
            page.keyboard.press("Tab")
            where = page.evaluate("(() => { const e = document.activeElement; return [e.matches('#gallery-grid a'),"
                                  " e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + '.' + [...e.classList].join('.')]; })()")
            stops.append(where[1])
            if where[0]:
                break
        else:
            presses = -1
        rep.check(scope, f"Tab from the filters reaches a photograph within {filters + GALLERY_TAB_SLACK}",
                  presses > 0, f"stops: {', '.join(stops[-4:])}")
        rep.console_errors(scope, sink)
        page.close()

    scope = "gallery.html?place=scotland.stirling"
    page, sink = open_page(context, base, scope, rep, scope,
                           "document.querySelectorAll('#gallery-grid a.portfolio-img').length >= 3"
                           " && !!document.querySelector('.kr-place-crumb[data-place=scotland]')")
    if page:
        counter = page.evaluate("document.getElementById('gallery-counter').textContent")
        rep.check(scope, "the counter names the place", counter.endswith("photos from Stirling"), counter)
        page.click("#gallery-filter-toggles button[aria-controls=gallery-places]")
        page.click(".kr-place-crumb[data-place=scotland]")
        page.wait_for_function("location.search === '?place=scotland'"
                               " && !!document.querySelector('#gallery-places button[data-filter-key=\"scotland.stirling\"]')")
        got = page.evaluate("""async () => {
            const places = await fetch('data/photo-locations.json').then(r => r.json());
            const scots = new Set(places.regions.filter(r => (r.path || [])[0] === 'Scotland').flatMap(r => r.photos));
            const stems = [...document.querySelectorAll('#gallery-grid .single_gallery_item')].map(t => t.dataset.stem);
            return { shown: stems.length, outside: stems.filter(s => !scots.has(s)) };
        }""")
        rep.check(scope, "the trail's Scotland shows only Scottish frames",
                  got["shown"] > 0 and not got["outside"], got)
        rep.console_errors(scope, sink)
        page.close()

    scope = "gallery.html?shape=portrait"
    page, sink = open_page(context, base, scope, rep, scope,
                           "document.querySelectorAll('#gallery-grid .single_gallery_item').length >= 3")
    if page:
        got = page.evaluate("""async () => {
            const dims = await fetch('data/photo-dims.json').then(r => r.json());
            const stems = [...document.querySelectorAll('#gallery-grid .single_gallery_item')].map(t => t.dataset.stem);
            return { shown: stems.length, wide: stems.filter(s => dims[s] && dims[s][0] >= dims[s][1]) };
        }""")
        rep.check(scope, "only portrait-format frames are left", got["shown"] > 0 and not got["wide"], got)
        shown = page.evaluate("!document.getElementById('gallery-reset-filters').hidden")
        rep.check(scope, "Reset filters shows while a filter is on", shown)
        if shown:
            page.click("#gallery-reset-filters")
            page.wait_for_function("location.search === '' && document.getElementById('gallery-reset-filters').hidden"
                                   " && document.querySelectorAll('#gallery-grid .single_gallery_item').length >= 12")
            rep.check(scope, "Reset filters clears the address and leaves", True)
        rep.console_errors(scope, sink)
        page.close()
    context.close()

    for width in GALLERY_PHONE_WIDTHS:
        context = site_context(browser, base, size=(width, 800))
        scope = f"gallery.html @{width}"
        page, _ = open_page(context, base, "gallery.html", rep, scope,
                            "document.querySelectorAll('#gallery-grid .single_gallery_item').length >= 12")
        if page:
            rows = page.evaluate("""() => {
                const rows = [];
                for (const t of document.querySelectorAll('#gallery-grid .single_gallery_item')) {
                    const top = t.getBoundingClientRect().top;
                    const row = rows.find(r => Math.abs(r.top - top) < 2);
                    if (row) row.n++; else rows.push({top, n: 1});
                }
                return rows.sort((a, b) => a.top - b.top).map(r => r.n);
            }""")
            lone = [i + 1 for i, n in enumerate(rows[:-1]) if n < 2]
            rep.check(scope, "no lone photograph on a row but the last", rows and not lone,
                      f"rows {lone[:5]} of {len(rows)} hold one frame" if lone else "no rows")
            page.close()
        context.close()

    # A frame past the first batch, so the deep link has to page for it.
    files = json.loads((ROOT / "data" / "photography-files.json").read_text(encoding="utf-8"))
    stem = Path(files[min(59, len(files) - 1)]).stem
    context = site_context(browser, base)
    scope = f"gallery.html?photo={stem}"
    page, sink = open_page(context, base, f"gallery.html?photo={stem}", rep, scope,
                           "!!document.querySelector('dialog.kr-lightbox[open]')",
                           PAGE_BUDGET_MS + 1500)
    if page:
        got = page.evaluate("""() => { const d = document.querySelector('dialog.kr-lightbox');
            return {label: d.getAttribute('aria-label'), modal: d.matches(':modal'), search: location.search}; }""")
        rep.check(scope, "opens the frame as a named modal dialog",
                  bool(got["label"]) and got["modal"] and f"photo={stem}" in got["search"], got)
        page.close()
    context.close()


LIGHTBOX_OPEN = "!!window.krLightbox && !!krLightbox.current && krLightbox.current.isOpen"
LIGHTBOX_INDEX = "krLightbox.current.index"
LIGHTBOX_STATE = """() => { const m = krLightbox.current, q = s => document.querySelector(s);
    const bar = q('.kr-lightbox__bar'), d = q('dialog.kr-lightbox');
    return {open: m.isOpen, index: m.index, set: m.count() > 1,
            skin: !!d && d.matches(':modal'), counter: (q('.kr-lightbox__counter') || {}).textContent || '',
            caption: !!bar && getComputedStyle(bar).display !== 'none'
                     && !!(q('.kr-lightbox__title') || {}).textContent}; }"""


def check_photo_lightboxes(browser, base, rep):
    """The photographs' lightboxes, three regressions. A post's photographs
    open as one set in the site's skin, with their caption showing (each
    opened alone, captionless, with a 30px close button: lightbox.js
    rebound them as single images). The gallery's lightbox pages the whole
    view (it held only the tiles loaded so far, said "1 of 25", and wrapped
    from the first frame to the last loaded tile). Each photo map marker is
    one tab stop, and Enter puts focus in its popup and Escape hands it
    back (two stops a marker, and a popup's photographs came after every
    other marker). The originals are third-party requests the context
    aborts; none of this waits for one."""
    context = site_context(browser, base)
    scope = f"{PHOTO_POST} lightbox"
    page, sink = open_page(context, base, PHOTO_POST, rep, scope,
                           "document.querySelectorAll('.blog-post a.img-lightbox.portfolio-img').length >= 3")
    if page:
        page.locator(".blog-post a.img-lightbox.portfolio-img").nth(1).click()
        got = page.evaluate(LIGHTBOX_STATE) if wait_until(page, LIGHTBOX_OPEN, PAGE_BUDGET_MS) else {}
        rep.check(scope, "a photograph opens in a skinned set with its caption",
                  got.get("set") and got["skin"] and got["caption"] and got["counter"].startswith("2 of "), got)
        page.keyboard.press("ArrowRight")
        rep.check(scope, "the arrow key pages the set",
                  wait_until(page, f"{LIGHTBOX_INDEX} === 2", PAGE_BUDGET_MS))
        page.keyboard.press("Escape")
        rep.console_errors(scope, sink)
        page.close()

    scope = "gallery.html lightbox"
    page, sink = open_page(context, base, "gallery.html", rep, scope,
                           "document.querySelectorAll('#gallery-grid a.portfolio-img').length >= 12")
    if page:
        total = page.evaluate("galleryView.length")
        page.locator("#gallery-grid a.portfolio-img").first.click()
        first = page.evaluate(LIGHTBOX_STATE)["counter"] if wait_until(page, LIGHTBOX_OPEN, PAGE_BUDGET_MS) else None
        page.keyboard.press("ArrowLeft")
        wait_until(page, f"{LIGHTBOX_INDEX} === {total - 1}", PAGE_BUDGET_MS)
        got = page.evaluate(LIGHTBOX_STATE)
        rep.check(scope, f"counts the whole view and wraps to its last frame ({total})",
                  first == f"1 of {total}" and got["index"] == total - 1 and got["counter"] == f"{total} of {total}",
                  f"opened at {first!r}, back one: {got['counter']!r}")
        page.keyboard.press("Escape")
        rep.console_errors(scope, sink)
        page.close()

    scope = "map.html keyboard"
    page, sink = open_page(context, base, "map.html", rep, scope,
                           "document.querySelectorAll('.leaflet-marker-pane .leaflet-marker-icon').length >= 3")
    if page:
        stops = page.evaluate("""() => { const pins = [...document.querySelectorAll('.leaflet-marker-pane .leaflet-marker-icon')];
            const stops = [...document.querySelectorAll('.leaflet-marker-pane *')].filter(e => e.tabIndex >= 0);
            return {pins: pins.length, stops: stops.length, named: pins.every(p => stops.includes(p) && !!p.getAttribute('aria-label'))}; }""")
        rep.check(scope, "each marker is one named tab stop",
                  stops["stops"] == stops["pins"] and stops["named"], stops)
        # A marker for several places zooms in on Enter, and they part.
        if page.query_selector(".kr-map-pin--group"):
            before = page.evaluate("document.querySelectorAll('.leaflet-marker-pane .leaflet-marker-icon').length")
            page.focus(".kr-map-pin--group")
            page.keyboard.press("Enter")
            parted = wait_until(page, "document.querySelectorAll('.leaflet-marker-pane .leaflet-marker-icon').length > "
                                      + str(before), PAGE_BUDGET_MS)
            rep.check(scope, "Enter on a marker for several places zooms in until they part", parted)
            page.wait_for_timeout(400)
        page.focus(".leaflet-marker-pane .leaflet-marker-icon:not(.kr-map-pin--group)")
        page.keyboard.press("Enter")
        inside = wait_until(page, "!!document.activeElement.closest('.leaflet-popup .kr-map-grid')", PAGE_BUDGET_MS)
        rep.check(scope, "Enter opens the popup with focus on its first photograph", inside)
        page.keyboard.press("Escape")
        back = wait_until(page, "!document.querySelector('.leaflet-popup')"
                                " && document.activeElement.matches('.leaflet-marker-icon')", PAGE_BUDGET_MS)
        rep.check(scope, "Escape closes it and focus returns to the marker", back)
        rep.console_errors(scope, sink)
        page.close()
    context.close()


def swipe(cdp, x0, x1, y):
    """One finger dragged from x0 to x1 at height y, in steps, as a phone
    reports it."""
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x0, "y": y}]})
    for k in range(1, 7):
        cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x0 + (x1 - x0) * k / 6, "y": y}]})
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})


def check_gallery_edits(browser, base, rep):
    """The lightbox's Edit buttons take clicks at desktop sizes (see the
    module docstring). The originals come from the repository's heroes."""
    groups = json.loads((ROOT / "data" / "photo-variants.json").read_text(encoding="utf-8"))
    groups = groups.get("groups", groups) if isinstance(groups, dict) else groups
    stem = str(groups[0][0])

    def hero_for_original(route):
        name = route.request.url.rsplit("/", 1)[-1].rsplit(".", 1)[0]
        hero = ROOT / "img" / "photography" / "hero" / f"{name}.webp"
        if name.isdigit() and hero.exists():
            route.fulfill(status=200, body=hero.read_bytes(), headers={"content-type": "image/webp"})
        else:
            route.abort()
    for size in ((1280, 600), (1366, 768), (1440, 900), (1920, 1080)):
        context = site_context(browser, base, size=size)
        context.route(RELEASE_GLOB, hero_for_original)
        scope = f"gallery.html?photo={stem} @{size[0]}x{size[1]}"
        page, sink = open_page(context, base, f"gallery.html?photo={stem}", rep, scope,
                               "document.querySelectorAll('.kr-lightbox-edit').length > 1")
        if page:
            ready = wait_until(page, "[...document.querySelectorAll('.kr-lightbox-edit')]"
                                     ".every(b => b.getBoundingClientRect().height > 0)", PAGE_BUDGET_MS)
            page.wait_for_timeout(400)
            hits = page.evaluate("""() => [...document.querySelectorAll('.kr-lightbox-edit')].map(b => {
                const r = b.getBoundingClientRect();
                const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
                return { edit: b.textContent, on: !!top && b.contains(top), under: top ? String(top.className || top.tagName) : null };
            })""")
            rep.check(scope, "every Edit button is on top where it is drawn",
                      ready and all(h["on"] for h in hits), hits)
            second = page.locator(".kr-lightbox-edit").nth(1)
            second.click()
            rep.check(scope, "a click on Edit 2 shows that edit",
                      wait_until(page, "document.querySelectorAll('.kr-lightbox-edit')[1]"
                                       ".getAttribute('aria-pressed') === 'true'", PAGE_BUDGET_MS))
            rep.console_errors(scope, sink)
            page.close()
        context.close()


def check_photo_swipes(browser, base, rep):
    """Swiping through a post's set on a phone (js/lightbox.js, Swiping):
    a swipe to the left pages on, none pages a zoomed frame (its drag pans
    it), and the frame after a zoomed one swipes again. Pin: the zoom test
    read a class the zoom leaves on the dialog when its frame is paged
    away by an arrow, so swiping stopped on every frame after it. The
    originals come from the repository's thumbnails here."""
    context = site_context(browser, base, size=(390, 844), has_touch=True, is_mobile=True)

    def thumb_for_original(route):
        stem = route.request.url.rsplit("/", 1)[-1].rsplit(".", 1)[0]
        thumb = ROOT / "img" / "photography" / "thumb" / f"{stem}.webp"
        if stem.isdigit() and thumb.exists():
            route.fulfill(status=200, body=thumb.read_bytes(), headers={"content-type": "image/webp"})
        else:
            route.abort()
    context.route(RELEASE_GLOB, thumb_for_original)
    scope = f"{PHOTO_POST} swipe @390"
    page, sink = open_page(context, base, PHOTO_POST, rep, scope,
                           "document.querySelectorAll('.blog-post a.img-lightbox.portfolio-img').length >= 4")
    if page:
        cdp = context.new_cdp_session(page)
        page.locator(".blog-post a.img-lightbox.portfolio-img").first.click()
        loaded = "!!document.querySelector('.kr-lightbox__img') && document.querySelector('.kr-lightbox__img').complete"
        wait_until(page, f"{LIGHTBOX_OPEN} && {loaded}", PAGE_BUDGET_MS)
        index = LIGHTBOX_INDEX
        swipe(cdp, 300, 100, 420)
        rep.check(scope, "a swipe to the left pages on",
                  wait_until(page, f"{index} === 1", PAGE_BUDGET_MS), page.evaluate(index))
        wait_until(page, loaded, PAGE_BUDGET_MS)
        box = page.locator(".kr-lightbox__img").bounding_box()
        page.mouse.click(box["x"] + box["width"] / 2, box["y"] + box["height"] / 3)
        zoomed = wait_until(page, "!!document.querySelector('.kr-lightbox__img.kr-zoomed')", PAGE_BUDGET_MS)
        swipe(cdp, 300, 100, 420)
        page.wait_for_timeout(300)
        rep.check(scope, "not while the frame is zoomed",
                  zoomed and page.evaluate(index) == 1, f"zoomed {zoomed}, at {page.evaluate(index)}")
        page.keyboard.press("ArrowRight")
        wait_until(page, f"{index} === 2 && {loaded}", PAGE_BUDGET_MS)
        swipe(cdp, 300, 100, 420)
        rep.check(scope, "the frame after a zoomed one swipes",
                  wait_until(page, f"{index} === 3", PAGE_BUDGET_MS), page.evaluate(index))
        page.keyboard.press("Escape")
        rep.console_errors(scope, sink)
        page.close()
    context.close()


# The phone width for the filter rows pin, and the most a row of pills that
# scrolls sideways may stand: one row of pills and its padding, where the
# wrapping rows stood 232 to 568px.
FILTER_ROW_WIDTH = 390
FILTER_ROW_MAX_H = 64

# Where a pill sits in its row, in px from the row's edges less the focus
# ring (3px out, 3px thick): negative is clipped.
PILL_INSET = """(pill) => { const row = pill.parentElement, r = pill.getBoundingClientRect(),
    b = row.getBoundingClientRect(), ring = 6;
    return {label: pill.textContent.trim(), left: Math.round(r.left - ring - b.left),
            right: Math.round(b.right - r.right - ring)}; }"""


def check_filter_rows(browser, base, rep):
    """The pill rows that scroll sideways on a phone (.gallery-filters--scroll
    and the listings' facet rows, renderFilterBar in shared-components.js).
    Pins: the quote wall's thirteen author pills wrapping to 376px and
    pushing the first quotation below the fold; a ?tag= deep link arriving
    with its pill pressed off the edge; Tab leaving a pill that was partly
    in view half past the edge, its ring clipped (the browser scrolls a row
    only for a pill wholly out of view); and a click in a multi-select facet
    row scrolling the row back to the first pressed pill, away from the one
    just clicked."""
    context = site_context(browser, base, size=(FILTER_ROW_WIDTH, 844))
    scope = f"quotes.html @{FILTER_ROW_WIDTH}"
    page, sink = open_page(context, base, "quotes.html", rep, scope,
                           "document.querySelectorAll('#quote-filters button').length >= 5")
    if page:
        height = page.evaluate("document.getElementById('quote-filters').getBoundingClientRect().height")
        rep.check(scope, f"the author pills are one row (at most {FILTER_ROW_MAX_H}px)",
                  height <= FILTER_ROW_MAX_H, f"{height:.0f}px")
        pills = page.locator("#quote-filters button")
        pills.first.focus()
        clipped = []
        for i in range(1, pills.count()):
            page.keyboard.press("Tab")
            got = page.evaluate(PILL_INSET, pills.nth(i).element_handle())
            if got["left"] < 0 or got["right"] < 0:
                clipped.append(got)
        rep.check(scope, "Tab along the row keeps each ring inside it", not clipped, clipped[:2])
        rep.console_errors(scope, sink)
        page.close()

    scope = f"gallery.html?tag=winter @{FILTER_ROW_WIDTH}"
    page, sink = open_page(context, base, "gallery.html?tag=winter", rep, scope,
                           "!!document.querySelector('#gallery-filters button[data-filter-key=winter][aria-pressed=true]')")
    if page:
        page.click("#gallery-filter-toggles button[aria-controls=gallery-subject-row]")
        got = page.evaluate(PILL_INSET, page.locator("#gallery-filters button[data-filter-key=winter]").element_handle())
        rep.check(scope, "the linked pill is in view", got["left"] >= 0 and got["right"] >= 0, got)
        rep.console_errors(scope, sink)
        page.close()

    scope = f"blog.html facet row @{FILTER_ROW_WIDTH}"
    page, sink = open_page(context, base, "blog.html", rep, scope,
                           f"{LISTING_DRAWN} && document.querySelectorAll('.kr-facet-row__btns button').length >= 3")
    if page:
        page.click("#kr-filter-toggle")
        row = page.locator(".kr-facet-row__btns").first
        more = row.locator("button[data-filter-more]")
        if more.count():
            more.click()
        row.locator("button[data-filter-key]").nth(1).click()
        # Scroll on so that a pill from the middle of the row starts at the
        # row's edge, wholly in view: the row snaps each pill's start there
        # on a phone, so that is a place it can rest (at 390 the row is
        # ~266px and a pill up to ~155px, so a fixed scroll can leave none
        # wholly inside, and snapping moves a centred one). Then press it.
        pill = row.evaluate_handle("""r => {
            const all = [...r.querySelectorAll('button[data-filter-key]')];
            const x = all[Math.floor(all.length / 2)];
            r.scrollLeft += x.getBoundingClientRect().left - r.getBoundingClientRect().left;
            return x; }""")
        next_frames(page, 3)
        before = row.evaluate("r => r.scrollLeft")
        pill.as_element().click()
        after = row.evaluate("r => r.scrollLeft")
        got = page.evaluate(PILL_INSET, pill)
        rep.check(scope, "a click leaves the row where it was",
                  abs(after - before) < 2 and got["left"] >= 0 and got["right"] >= 0,
                  f"scrollLeft {before:.0f} -> {after:.0f}, {got}")
        rep.console_errors(scope, sink)
        page.close()
    context.close()


def check_palette_paths(browser, base, rep):
    """On a post (one directory down), Ctrl+K opens the command palette,
    every destination it can offer answers 200, and Escape hands focus
    back to the link that had it. Pins: palette links resolved against
    the post's own folder (/blog/index.html), and focus left on the page
    body after closing, which drops a keyboard user at the top."""
    context = site_context(browser, base)
    scope = f"palette on {PIN_POST}"
    page, sink = open_page(context, base, PIN_POST, rep, scope,
                           "typeof window.krPalette === 'object' && !!document.querySelector('.blog-post a[href]')")
    if page:
        page.evaluate("""() => { const a = [...document.querySelectorAll('.blog-post a[href]')]
                .find(e => e.getBoundingClientRect().width > 0);
            a.setAttribute('data-kr-before', ''); a.focus(); }""")
        page.keyboard.press("Control+k")
        opened = wait_until(page, "window.krPalette.isOpen()", 1000)
        rep.check(scope, "Ctrl+K opens it", opened)
        if opened:
            hrefs = page.evaluate(PALETTE_DESTINATIONS)
            bad = page.evaluate(STATUS_OF_URLS, hrefs)
            rep.check(scope, f"all {len(hrefs)} destinations answer 200", hrefs and not bad,
                      ", ".join(bad[:4]))
            page.keyboard.press("Escape")
            back = page.evaluate("!window.krPalette.isOpen() && document.activeElement"
                                 " && document.activeElement.hasAttribute('data-kr-before')")
            rep.check(scope, "Escape closes it and restores focus", back)
        rep.console_errors(scope, sink)
        page.close()
    context.close()


# Every destination the palette can show: the pages it lists before a
# query, then the results for each series, photo subject and place and
# a few post titles, resolved against the page. krPalette.search() is its
# documented test surface.
PALETTE_DESTINATIONS = """async () => {
    await window.krPalette.ready();
    const out = new Set([...document.querySelectorAll('.kr-palette-item')].map(a => a.href));
    const posts = await loadBlogPosts();
    const places = await krFetchJson('data/photo-locations.json').catch(() => ({regions: []}));
    const queries = [
        ...new Set(posts.flatMap(p => postSeriesList(p).map(s => s.name))),
        ...KR_PHOTO_CATEGORIES.map(c => c.label),
        ...(places.regions || []).slice(0, 5).map(r => r.name),
        ...posts.slice(0, 3).map(p => p.title),
    ];
    for (const q of queries)
        for (const r of window.krPalette.search(q)) out.add(new URL(r.href, location.href).href);
    return [...out];
}"""

# The URLs among `urls` that do not answer 200, each with its status.
STATUS_OF_URLS = """async urls => {
    const bad = [];
    await Promise.all([...new Set(urls.map(u => u.split('#')[0]))].map(async u => {
        try { const r = await fetch(u, {method: 'HEAD', cache: 'no-store'});
              if (r.status !== 200) bad.push(r.status + ' ' + u); }
        catch (e) { bad.push('failed ' + u); }
    }));
    return bad;
}"""


def check_not_found_page(browser, base, rep):
    """404.html, served where readers meet it: at a missing address one
    folder down, as GitHub Pages does (harness.serve does the same). Its
    footer links answer 200, posts.json loads, and none of its own
    requests fails. Pins: the page's relative paths resolving against the
    missed URL (/blog/css/..., /blog/data/posts.json), which is what
    <html data-kr-root="/"> is for."""
    context = site_context(browser, base)
    path = "blog/no-such-post.html"
    scope = f"404 at /{path}"
    data = []
    page = context.new_page()
    sink = []
    watch_console(page, sink, base)
    page.on("response", lambda r: data.append((r.status, r.url)) if "/data/posts.json" in r.url else None)
    response = page.goto(f"{base}/{path}", wait_until="domcontentloaded")
    rep.check(scope, "answers 404 with the site's page",
              response.status == 404 and page.evaluate("!!document.documentElement.dataset.krRoot"),
              response.status)
    if settle(page, scope, rep, "document.querySelectorAll('.kr-footer a[href]').length >= 5", PAGE_BUDGET_MS):
        let_network_settle(page)
        links = page.evaluate("[...document.querySelectorAll('.kr-footer a[href]')].map(a => a.href)")
        own = [u for u in links if is_own(u, base)]
        bad = page.evaluate(STATUS_OF_URLS, own)
        rep.check(scope, f"all {len(own)} footer links answer 200", own and not bad, ", ".join(bad[:4]))
        rep.check(scope, "posts.json loads", bool(data) and all(s == 200 for s, _u in data), data)
    # The page's own address is the one 404 that is meant to happen.
    rep.console_errors(scope, [e for e in sink if not e.endswith(f"/{path}")])
    page.close()

    # A mistyped or retired address gets guesses from its own words.
    for missed, want, box in NOT_FOUND_GUESSES:
        scope = f"404 at /{missed}"
        page, sink = open_page(context, base, missed, rep, scope,
                               "(g => !!g && !g.hidden)(document.getElementById('lost-guess'))"
                               " && !!(document.querySelector('.kr-lost__search input') || {}).value")
        if page:
            got = page.evaluate("""() => ({
                guesses: [...document.querySelectorAll('#lost-guess-list a')].map(a => a.getAttribute('href')),
                box: document.querySelector('.kr-lost__search input').value})""")
            rep.check(scope, f"guesses /{want} and fills the search with '{box}'",
                      f"/{want}" in got["guesses"] and got["box"] == box, got)
            rep.console_errors(scope, [e for e in sink if not e.endswith(f"/{missed}")])
            page.close()
    context.close()


# (missed address, a page it should guess, what fills the blog search).
# A typo in a post's slug, and a page that never existed under that name.
NOT_FOUND_GUESSES = (
    ("blog/sleep-sciense.html", "blog/sleep-science.html", "sleep"),
    ("research.html", "data_science.html", "research"),
)


# The desktop dropdown under the top-level item `label`, once its
# transition has ended, is open (or shut). Settled, because visibility
# reads hidden on the first frame of the fade in: a check made then passed
# with the dropdown on its way open.
def dropdown_is(label, want_open):
    return (f"(d => !d.getAnimations().length && (getComputedStyle(d).visibility === 'visible') === {str(want_open).lower()})"
            "([...document.querySelectorAll('.classynav > ul > li')]"
            f".find(li => li.firstElementChild.textContent.trim() === '{label}').querySelector(':scope > .dropdown'))")


def check_nav_dropdowns(browser, base, rep):
    """At 1440 hovering Photography opens its dropdown, and hovering Blog
    then opens Blog's alone; Escape closes a dropdown the pointer holds
    open. From the keyboard, Tab from About reaches Blog with its dropdown
    shut, ArrowDown opens it and focuses its first link, Escape shuts it
    and returns focus to Blog, and Tab out of an open one shuts it. Pins:
    a dropdown that stayed open under the next one hovered, Escape closing
    neither kind, and focus on a parent link opening its dropdown."""
    context = site_context(browser, base, size=(1440, 900))
    scope = "desktop dropdowns"
    page, sink = open_page(context, base, "about.html", rep, scope,
                           "!!document.querySelector('.kr-palette-hint')")
    if page:
        away = (700, 600)
        page.locator(".classynav > ul > li > a", has_text="Photography").hover()
        rep.check(scope, "hovering Photography opens its dropdown",
                  wait_until(page, dropdown_is("Photography", True), 1000))
        page.locator(".classynav > ul > li > a", has_text="Blog").first.hover()
        alone = wait_until(page, f"{dropdown_is('Blog', True)} && {dropdown_is('Photography', False)}", 1000)
        rep.check(scope, "hovering Blog opens Blog's alone", alone)
        page.keyboard.press("Escape")
        rep.check(scope, "Escape shuts the dropdown the pointer holds open",
                  wait_until(page, dropdown_is("Blog", False), 1000))
        page.mouse.move(*away)
        wait_until(page, dropdown_is("Blog", False), 1000)
        # Keyboard: Tab passes along the top-level items without opening a
        # submenu; ArrowDown opens it and enters it; Escape shuts it and
        # hands focus back; Tab out of an open one shuts it.
        in_blog = ("(li => !!li && li.contains(document.activeElement) && "
                   "document.activeElement !== li.firstElementChild)"
                   "([...document.querySelectorAll('.classynav > ul > li')]"
                   ".find(li => li.firstElementChild.textContent.trim() === 'Blog'))")
        on_blog = "document.activeElement.textContent.trim() === 'Blog'"
        page.locator(".classynav > ul > li > a", has_text="About").focus()
        page.keyboard.press("Tab")
        rep.check(scope, "Tab from About reaches Blog and leaves its dropdown shut",
                  wait_until(page, f"{on_blog} && {dropdown_is('Blog', False)}", 1000),
                  page.evaluate("document.activeElement.textContent.trim()"))
        page.keyboard.press("ArrowDown")
        rep.check(scope, "ArrowDown on Blog opens its dropdown and focuses its first link",
                  wait_until(page, f"{dropdown_is('Blog', True)} && {in_blog}", 1000),
                  page.evaluate("document.activeElement.textContent.trim()"))
        page.keyboard.press("Escape")
        rep.check(scope, "Escape inside it shuts it and focuses Blog",
                  wait_until(page, f"{dropdown_is('Blog', False)} && {on_blog}", 1000),
                  page.evaluate("document.activeElement.textContent.trim()"))
        page.keyboard.press("ArrowDown")
        wait_until(page, in_blog, 1000)
        for _ in range(40):
            if not page.evaluate(in_blog):
                break
            page.keyboard.press("Tab")
        rep.check(scope, "Tab out of an open dropdown shuts it",
                  wait_until(page, dropdown_is("Blog", False), 1000),
                  page.evaluate("document.activeElement.textContent.trim()"))
        rep.console_errors(scope, sink)
        page.close()
    context.close()


def check_skip_link(browser, base, rep):
    """Activating the skip link puts focus on the page's h1 and shows the
    visitor where they landed. Pins: focus went to main, which starts at
    the top of the page under the header, so nothing moved on screen, no
    ring showed and the next Tab stop was the breadcrumb's Home link."""
    context = site_context(browser, base, size=(1280, 900))
    scope = "skip link"
    ready = "!!document.querySelector('.skip-link') && !!document.querySelector('#main-content h1')"
    state = """() => {
        const a = document.activeElement, h = document.querySelector('#main-content h1');
        const cs = getComputedStyle(a), r = a.getBoundingClientRect();
        const body = document.getElementById('main-content-body');
        const hero = document.querySelector('.kr-hero-title');
        return {
            onTitle: a === h,
            drawn: r.width > 1 && r.height > 1,
            ring: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2,
            inView: r.top >= 0 && r.bottom <= innerHeight,
            articleTop: body ? Math.round(body.getBoundingClientRect().top) : null,
            heroRing: hero ? getComputedStyle(hero).outlineStyle !== 'none' : null,
            hash: location.hash,
            what: a.tagName + '.' + a.className
        };
    }"""
    after = """() => {
        const a = document.activeElement, h = document.querySelector('#main-content h1');
        return {
            inMain: document.getElementById('main-content').contains(a),
            pastTitle: !!(h.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING),
            lent: h.hasAttribute('tabindex'),
            what: a.tagName + '.' + a.className
        };
    }"""
    for path, kind in (("about.html", "page"), (READING_POST, "post"), ("index.html", "home")):
        page, sink = open_page(context, base, path, rep, scope, ready)
        if not page:
            continue
        page.focus(".skip-link")
        page.keyboard.press("Enter")
        wait_until(page, "document.activeElement === document.querySelector('#main-content h1')", 1000)
        if kind == "post":
            wait_until(page, "document.getElementById('main-content-body').getBoundingClientRect().top < 200", 3000)
        got = page.evaluate(state)
        rep.check(scope, f"{path}: Enter on the skip link puts focus on the page's h1, without a fragment in the address",
                  got["onTitle"] and got["hash"] == "", got)
        if kind == "page":
            rep.check(scope, f"{path}: the title is on screen with the focus ring round it",
                      got["drawn"] and got["ring"] and got["inView"], got)
        elif kind == "post":
            rep.check(scope, f"{path}: the page moves to the article, clear of the header",
                      got["articleTop"] is not None and 60 <= got["articleTop"] < 200, got)
        else:
            rep.check(scope, f"{path}: the drawn headline takes the ring for the h1 that is only read out",
                      not got["drawn"] and got["heroRing"] is True, got)
        page.keyboard.press("Tab")
        went = page.evaluate(after)
        rep.check(scope, f"{path}: Tab then carries on after the title, inside the page",
                  went["inMain"] and went["pastTitle"], went)
        rep.check(scope, f"{path}: the title gives back the tabindex it was lent", not went["lent"], went)
        rep.console_errors(scope, sink)
        page.close()
    context.close()


# The skip link, header and footer are in each page's HTML
# (generate_site_chrome.py), so they exist before and without script. The
# pages are one at the top level and one post; the adoption pin adds the
# 404 page at a nested address, whose links go by its declared root.
CHROME_PAGES = ("about.html", "blog/rating-systems.html")

# Every page the header and the footer reach on their own, as paths under
# the site root.
HEADER_REACHES = ("/index.html", "/about.html", "/blog.html", "/series.html", "/gallery.html", "/map.html",
                  "/slideshow.html", "/data_science.html", "/lab.html", "/literature.html", "/books.html",
                  "/quotes.html", "/music.html", "/contact.html")
FOOTER_REACHES = ("/about.html", "/data_science.html", "/gallery.html", "/map.html", "/slideshow.html",
                  "/music.html", "/literature.html", "/books.html", "/quotes.html", "/blog.html", "/series.html",
                  "/lab.html", "/contact.html", "/subscribe.html", "/colophon.html", "/privacy.html", "/feed.xml")

CHROME_COUNTS = """() => ({
    headers: document.querySelectorAll('header.header-area').length,
    skips: document.querySelectorAll('.skip-link').length,
    footers: document.querySelectorAll('footer.kr-footer').length,
    navs: document.querySelectorAll('#alimeNav').length,
    toggles: document.querySelectorAll('#theme-toggle').length,
    searches: document.querySelectorAll('.kr-bar-search').length,
    hints: document.querySelectorAll('.kr-palette-hint').length,
    skipTarget: document.querySelector('.skip-link').getAttribute('href'),
    hasMain: !!document.getElementById('main-content')
})"""

PATHS_UNDER = """sel => [...document.querySelectorAll(sel + ' a[href]')]
    .map(a => new URL(a.getAttribute('href'), location.href))
    .filter(u => u.origin === location.origin).map(u => u.pathname)"""

# Where the page's own place is marked in the header: the links carrying
# aria-current.
CURRENT_LINKS = """() => [...document.querySelectorAll('#alimeNav a[aria-current="page"]')]
    .map(a => new URL(a.getAttribute('href'), location.href).pathname)"""


def check_chrome_without_scripts(browser, base, rep):
    """With scripts off the header, skip link and footer are in the page:
    one of each, with every section and page of the site reachable and the
    current page marked. At 1440 the bar is on one line and a dropdown's
    pages are reached from the keyboard (focus inside the item opens it);
    at 390 the seven sections wrap beneath the wordmark inside the screen,
    each a target of at least 24px. The controls that need script (the
    theme toggle, the menu button, "Share this page", the Ctrl K hint) are
    not shown. Pin: the whole chrome used to be built by the last script in
    the page, so a visit without script had no menu at all."""
    for size in ((1440, 900), (390, 844)):
        context = site_context(browser, base, "light", size, java_script_enabled=False)
        for path in CHROME_PAGES:
            scope = f"{path} without scripts @{size[0]}"
            page, _sink = open_page(context, base, path, rep, scope, "!!document.querySelector('footer.kr-footer')")
            if not page:
                continue
            got = page.evaluate(CHROME_COUNTS)
            rep.check(scope, "one header, one skip link to main, one footer",
                      (got["headers"], got["skips"], got["footers"], got["navs"], got["toggles"]) == (1, 1, 1, 1, 1)
                      and got["skipTarget"] == "#main-content" and got["hasMain"], got)
            rep.check(scope, "no search button or hint is made without script",
                      got["searches"] == 0 and got["hints"] == 0, got)
            header = set(page.evaluate(PATHS_UNDER, "#alimeNav"))
            footer = set(page.evaluate(PATHS_UNDER, ".kr-footer"))
            rep.check(scope, "the header links reach every section and page",
                      not set(HEADER_REACHES) - header, sorted(set(HEADER_REACHES) - header))
            rep.check(scope, "the footer links reach every page it lists",
                      not set(FOOTER_REACHES) - footer, sorted(set(FOOTER_REACHES) - footer))
            want = ["/about.html"] if path == "about.html" else ["/blog.html"]
            rep.check(scope, "the current page is marked", page.evaluate(CURRENT_LINKS) == want,
                      page.evaluate(CURRENT_LINKS))
            shown = page.evaluate("""() => ['#theme-toggle', '.classy-navbar-toggler', '.kr-footer-hint', '.kr-footer-share']
                .filter(s => document.querySelector(s) && getComputedStyle(document.querySelector(s)).display !== 'none')""")
            rep.check(scope, "the controls that need script are not shown", not shown, shown)
            tops = page.evaluate("""() => [...document.querySelectorAll('#nav > li > a')].map(a => {
                const r = a.getBoundingClientRect();
                return {name: a.textContent.trim(), left: Math.round(r.left), right: Math.round(r.right),
                        top: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height)};
            })""")
            inside = all(t["width"] >= 24 and t["height"] >= 24 and t["left"] >= 0 and t["right"] <= size[0] for t in tops)
            rep.check(scope, "the seven sections are on screen, each at least 24px",
                      len(tops) == 7 and inside, tops)
            if size[0] == 1440:
                rows = {t["top"] for t in tops}
                rep.check(scope, "the bar is on one line", len(rows) == 1, sorted(rows))
                page.locator("#nav > li > a", has_text="Photography").focus()
                page.keyboard.press("Tab")
                reached = page.evaluate("""() => { const a = document.activeElement;
                    return {name: a.textContent.trim(), shown: getComputedStyle(a.closest('.dropdown') || a).visibility}; }""")
                rep.check(scope, "Tab from Photography reaches Photo Map, in an open dropdown",
                          reached == {"name": "Photo Map", "shown": "visible"}, reached)
            else:
                over = page.evaluate("document.documentElement.scrollWidth - innerWidth")
                rep.check(scope, "the page does not scroll sideways", over <= 0, f"{over}px")
            page.close()
        context.close()


# The bar's boxes: where the header, the wordmark and the menu button sit.
BAR_BOXES = """() => {
    const box = s => { const e = document.querySelector(s); if (!e) return null;
        const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); };
    return {header: box('.header-area'), bar: box('.main-header-area'), brand: box('.nav-brand'),
            burger: box('.classy-navbar-toggler'), link: box('#nav > li:first-child > a'),
            last: box('#nav > li:nth-child(7) > a')};
}"""

# The scripts that touch the bar: with these refused a page stays as it was
# painted at the first frame, before any of them had run.
BAR_SCRIPTS = re.compile(r".*/min/(site|shared-components|palette)\.js(\?.*)?$")


def check_chrome_with_scripts(browser, base, rep):
    """With scripts on there is still exactly one header, skip link and
    footer (binding the baked markup builds nothing a second time), and the
    bar does not change shape when the scripts arrive: the page is loaded
    once with the scripts that touch the bar refused (the bar as painted at
    the first frame) and once as served, and the header's box, the
    wordmark's and, on a phone, the menu button's are where they were, and
    on a desktop so are the menu's links (palette.js adds the Search pill
    to the menu, whose place the stylesheet holds until it does). The
    menu's layout class follows the width in both (the bar at 991px and
    under is the phone bar from the first paint). Pin: the bar used to be
    built after load, so it arrived late and, written for one width, would
    have jumped on the other."""
    for size, phone in (((1440, 900), False), ((390, 844), True)):
        kw = {"is_mobile": True, "has_touch": True} if phone else {}
        painted = site_context(browser, base, "light", size, **kw)
        painted.route(BAR_SCRIPTS, lambda r: r.abort())
        context = site_context(browser, base, "light", size, **kw)
        for path in CHROME_PAGES:
            scope = f"{path} with scripts @{size[0]}"
            first_page, _ = open_page(painted, base, path, rep, scope + " (painted)",
                                      "!!document.querySelector('.header-area') && document.readyState === 'complete'")
            first = first_page.evaluate(BAR_BOXES) if first_page else None
            first_class = first_page.evaluate("document.querySelector('.classy-nav-container').className") if first_page else ""
            first_scripted = first_page.evaluate("document.documentElement.classList.contains('kr-js')") if first_page else True
            if first_page:
                first_page.close()
            page, sink = open_page(context, base, path, rep, scope,
                                   "!!document.querySelector('.kr-palette-hint') && !!document.querySelector('.kr-nav-recent')")
            if not page:
                continue
            got = page.evaluate(CHROME_COUNTS)
            rep.check(scope, "one header, one skip link, one footer, one toggle",
                      (got["headers"], got["skips"], got["footers"], got["navs"], got["toggles"]) == (1, 1, 1, 1, 1), got)
            rep.check(scope, "one Search row and at most one bar search button",
                      got["hints"] == 1 and got["searches"] <= 1, got)
            klass = page.evaluate("document.querySelector('.classy-nav-container').className")
            rep.check(scope, "the menu's layout class matches the width, painted and bound",
                      all(("breakpoint-on" in c) == phone and ("breakpoint-off" in c) != phone for c in (klass, first_class)),
                      (first_class, klass))
            now = page.evaluate(BAR_BOXES)
            rep.check(scope, "the bar was painted without any script",
                      bool(first) and not first_scripted and first["header"][3] > 0, (first, first_scripted))
            if first:
                keys = ("header", "bar", "brand") + (("burger",) if phone else ("link", "last"))
                moved = [k for k in keys if first[k] != now[k]]
                rep.check(scope, "the bar's box, the wordmark, the menu button (phone) and the menu's links (desktop, "
                          "the Search pill's place held) did not move when the scripts arrived",
                          not moved, {k: (first[k], now[k]) for k in moved})
            rep.console_errors(scope, sink)
            page.close()
        context.close()
        painted.close()


# The baked blocks, taken out of a page as it is served: the slot left
# empty, as it is on a draft, so the browser builds the chrome itself.
BAKED_BLOCK = re.compile(r"[ \t]*<!-- BEGIN site-(header|footer) -->.*?<!-- END site-\1 -->\n?", re.S)

# One slot's markup as the page holds it once bound: comments, scripts and
# whitespace between tags left out (the baked page also carries a line that
# sets the menu's layout, which the built one has no need of).
BOUND_SLOT = """id => {
    const el = document.getElementById(id).cloneNode(true);
    const walk = n => [...n.childNodes].forEach(c => {
        if (c.nodeType === 8 || (c.nodeType === 3 && !c.nodeValue.trim())) c.remove();
        else if (c.nodeType === 1) { if (c.tagName === 'SCRIPT') c.remove(); else walk(c); }
    });
    walk(el);
    return el.innerHTML;
}"""


def serve_without_chrome(context):
    """Answer every HTML request in `context` with the page's slots empty."""
    def route(r):
        response = r.fetch()
        if "text/html" in response.headers.get("content-type", ""):
            r.fulfill(response=response, body=BAKED_BLOCK.sub("", response.text()))
        else:
            r.fulfill(response=response)
    context.route(re.compile(r".*\.html(\?.*)?$"), route)


def first_difference(a, b, span=70):
    for i, (x, y) in enumerate(zip(a, b)):
        if x != y:
            return f"at {i}: ...{a[max(0, i - 20):i + span]}... | ...{b[max(0, i - 20):i + span]}..."
    return f"lengths {len(a)} and {len(b)}"


def check_chrome_adoption(browser, base, rep):
    """The header and footer are the same DOM whether the page was served
    with them baked in (bound as they stand) or with the slots empty (built
    by renderHeader and renderFooter, as a draft's are): each page is
    loaded both ways and the bound slots compared, in each theme, at both
    widths, and on the 404 page at a nested address (links by its declared
    root). Pin: a baked page and a built one drifting apart, which the
    generator alone cannot see since it writes what the builders return."""
    ready = ("!!document.querySelector('.kr-nav-recent') && !!document.querySelector('.kr-palette-hint')"
             " && !!document.querySelector('#kr-footer-posts span')")
    for theme, size, phone, path in (("light", (1440, 900), False, "about.html"),
                                     ("dark", (390, 844), True, "blog/rating-systems.html"),
                                     ("light", (1440, 900), False, "blog/not-a-page.html"),
                                     ("dark", (1440, 900), False, "series-feedback.html")):
        kw = {"is_mobile": True, "has_touch": True} if phone else {}
        bound = {}
        for how in ("baked", "built"):
            context = site_context(browser, base, theme, size, **kw)
            if how == "built":
                serve_without_chrome(context)
            scope = f"{path} chrome {how} @{size[0]} {theme}"
            page, sink = open_page(context, base, path, rep, scope, ready)
            if page:
                bound[how] = {slot: page.evaluate(BOUND_SLOT, slot) for slot in ("header-section", "footer-section")}
                if path.endswith("not-a-page.html"):
                    sink = [e for e in sink if not e.startswith("HTTP 404") or not e.endswith("/" + path)]
                rep.console_errors(scope, sink)
                page.close()
            context.close()
        scope = f"{path} chrome @{size[0]} {theme}"
        if len(bound) == 2:
            for slot in ("header-section", "footer-section"):
                a, b = bound["baked"][slot], bound["built"][slot]
                rep.check(scope, f"{slot} is the same DOM baked and built", a == b and len(a) > 500,
                          "" if a == b else first_difference(a, b))


def check_lightbox_strip_stop(browser, base, rep):
    """The gallery lightbox's thumbnail strip is one Tab stop: the frame in
    view is tabbable and the rest are reached by the arrow keys. Pins: every
    thumbnail was its own stop, so Tab walked the whole view before it
    left the lightbox."""
    context = site_context(browser, base, size=(1440, 900))
    scope = "gallery.html lightbox strip"
    page, sink = open_page(context, base, "gallery.html", rep, scope,
                           "document.querySelectorAll('#gallery-grid a.portfolio-img').length >= 12")
    if page:
        page.locator("#gallery-grid a.portfolio-img").first.click()
        wait_until(page, f"{LIGHTBOX_OPEN} && document.querySelectorAll('.kr-lightbox-strip__item').length > 3",
                   PAGE_BUDGET_MS)
        got = page.evaluate("""() => { const items = [...document.querySelectorAll('.kr-lightbox-strip__item')];
            return {items: items.length, stops: items.filter(e => e.tabIndex >= 0).length}; }""")
        rep.check(scope, "the strip is one Tab stop", got["items"] > 3 and got["stops"] == 1, got)
        page.keyboard.press("Escape")
        rep.console_errors(scope, sink)
        page.close()
    context.close()


def check_share_surfaces(browser, base, rep):
    """Sharing: a post carries the share tab and no footer button; any
    other page carries the footer's "Share this page" and no tab. Pins: the
    tab was on every page, and the footer had no way to share one."""
    context = site_context(browser, base, "light", (390, 844), has_touch=True, is_mobile=True)
    facts = """() => ({tab: !!document.querySelector('.kr-share-tab'),
        foot: [...document.querySelectorAll('.kr-footer-bottom button.kr-footer-share')].map(b => b.textContent.trim())})"""
    for path, tab, foot in ((PIN_POST, True, []), ("about.html", False, ["Share this page"])):
        scope = f"share surfaces on {path}"
        page, sink = open_page(context, base, path, rep, scope, "!!document.querySelector('.kr-footer-bottom')")
        if page:
            wait_until(page, "document.readyState === 'complete'", 1000)
            got = page.evaluate(facts)
            rep.check(scope, "the share tab and the footer button are where they belong",
                      got["tab"] == tab and got["foot"] == foot, got)
            rep.console_errors(scope, sink)
            page.close()
    context.close()


def check_copy_buttons(browser, base, rep):
    """A button[data-kr-copy] says "Copied" once pressed, and puts its
    label back. Pins: the copy buttons were wired by one page's own script,
    so a row drawn by another page never worked."""
    context = site_context(browser, base, size=(1280, 900))
    for path, selector in (("contact.html", "button[data-kr-copy]"),
                           ("subscribe.html", "button[data-kr-copy]"),
                           ("data_science.html", ".ds-pub-meta button[data-kr-copy]")):
        scope = f"copy button on {path}"
        page, sink = open_page(context, base, path, rep, scope, f"!!document.querySelector('{selector}')")
        if page:
            button = page.locator(f"{selector} >> visible=true").first
            before = button.text_content().strip()
            button.scroll_into_view_if_needed()
            button.click()
            rep.check(scope, "reads Copied after a click",
                      wait_until(page, f"document.querySelector('{selector}').textContent.trim() === 'Copied'", 1000),
                      page.evaluate(f"document.querySelector('{selector}').textContent.trim()"))
            rep.check(scope, "and the label comes back",
                      wait_until(page, f"document.querySelector('{selector}').textContent.trim() === {before!r}", 2500),
                      before)
            rep.console_errors(scope, sink)
            page.close()
    context.close()


def check_comments_lazy(browser, base, rep):
    """giscus is not asked for while the comments are far below the window,
    and is once they come within reach. Pins: every reader of a post was
    sent to giscus.app at load, most of them for comments they never
    scrolled to."""
    context = site_context(browser, base, size=(1280, 900))
    scope = f"comments on {PIN_POST}"
    page = context.new_page()
    asked = []
    page.on("request", lambda r: asked.append(r.url) if "giscus.app" in r.url else None)
    sink = []
    watch_console(page, sink, base)
    page.goto(f"{base}/{PIN_POST}", wait_until="domcontentloaded", timeout=30000)
    if wait_until(page, "!!document.getElementById('giscus-comments')", PAGE_BUDGET_MS):
        let_network_settle(page)
        far = page.evaluate("document.getElementById('giscus-comments').getBoundingClientRect().top - innerHeight")
        rep.check(scope, "not requested at load", far > 800 and not asked, (far, asked))
        page.evaluate("document.getElementById('giscus-comments').scrollIntoView()")
        rep.check(scope, "requested once the comments are near",
                  wait_until(page, "!!document.querySelector('#giscus-comments script[src*=\"giscus.app\"]')",
                             PAGE_BUDGET_MS), asked)
    else:
        rep.check(scope, "the comments section is built", False)
    rep.console_errors(scope, sink)
    page.close()
    context.close()


# The files js/shared-components.js fetches when they are wanted, and the
# page that asks for each (see "Lazy parts" in the script).
LAZY_FILES = ("post-end", "post-extras", "photo-strip", "home-widgets")
LAZY_URL = re.compile(r"/min/(" + "|".join(LAZY_FILES) + r")\.js")


def check_lazy_parts(browser, base, rep):
    """Each lazy file is asked for once, from the right path, by the pages
    that need it and by no other, and a page whose lazy files cannot be
    fetched still works. Pins: the end of a post, the photo strip, the
    citation cards and the home page's quotation moved out of the script
    every page runs first, so a stub that asked twice, from the wrong
    folder, on a page with no use for the file, or that took the page down
    with it when the request failed, would go unseen."""
    def watch(page):
        asked = []
        page.on("request", lambda r: asked.append(LAZY_URL.search(r.url).group(1)) if LAZY_URL.search(r.url) else None)
        return asked

    # A post: none at load, post-end.js once the end is near, and the
    # post-extras and home-widgets files only where they have something to do.
    for path, size, extras in ((PIN_POST, (390, 844), False), (READING_POST, (1440, 900), True)):
        context = site_context(browser, base, "light", size,
                               **(dict(has_touch=True, is_mobile=True) if size[0] < 500 else {}))
        scope = f"lazy parts on {path} at {size[0]}"
        page = context.new_page()
        sink = []
        watch_console(page, sink, base)
        asked = watch(page)
        page.goto(f"{base}/{path}", wait_until="domcontentloaded", timeout=30000)
        if not wait_until(page, "!!document.querySelector('.kr-post-end .kr-fin')", PAGE_BUDGET_MS):
            rep.check(scope, "the end band's frame is built at parse", False)
            page.close()
            context.close()
            continue
        let_network_settle(page)
        rep.check(scope, "the end band is a frame at load: the mark and the baked related cards, no sign-off",
                  page.evaluate("!!document.querySelector('.kr-post-end__related .related-posts')"
                                " && !document.querySelector('.kr-signoff, .kr-invite, #giscus-comments')"),
                  asked)
        rep.check(scope, "post-end.js is not asked for at load", "post-end" not in asked, asked)
        page.evaluate(NEAR_END)
        rep.check(scope, "the end of the post being near, the band is completed",
                  wait_until(page, "!!document.querySelector('.kr-signoff') && !!document.querySelector('#giscus-comments')"
                                   " && !!document.querySelector('.kr-upnext a')", PAGE_BUDGET_MS), asked)
        rep.check(scope, "post-end.js was asked for once", asked.count("post-end") == 1, asked)
        rep.check(scope, "post-extras.js only where there is a citation or a dot plot",
                  (asked.count("post-extras") == 1) == extras and asked.count("post-extras") <= 1, asked)
        rep.check(scope, "a post has no use for the photo strip's or the home page's files",
                  "photo-strip" not in asked and "home-widgets" not in asked, asked)
        rep.console_errors(scope, sink)
        page.close()
        context.close()

    # The pages with the strip and the quotation.
    context = site_context(browser, base, "dark", (800, 700))
    for path, wants in (("index.html", {"photo-strip": 1, "home-widgets": 1}),
                        ("about.html", {"photo-strip": 1, "home-widgets": 0})):
        scope = f"lazy parts on {path}"
        page = context.new_page()
        sink = []
        watch_console(page, sink, base)
        asked = watch(page)
        page.goto(f"{base}/{path}", wait_until="domcontentloaded", timeout=30000)
        wait_until(page, "!!document.querySelector('.follow-area')", PAGE_BUDGET_MS)
        let_network_settle(page)
        page.evaluate("document.querySelector('.follow-area').scrollIntoView({block: 'center'})")
        rep.check(scope, "the strip is filled once it is near",
                  wait_until(page, "document.querySelectorAll('.follow-area .kr-photo-strip a').length >= 4", PAGE_BUDGET_MS),
                  asked)
        let_network_settle(page)
        got = {name: asked.count(name) for name in LAZY_FILES if name != "post-end" and name != "post-extras"}
        rep.check(scope, "each file the page needs was asked for once, and no other", got == wants, (got, asked))
        rep.check(scope, "no post file on a page that is not a post", "post-end" not in asked and "post-extras" not in asked, asked)
        rep.console_errors(scope, sink)
        page.close()
    context.close()

    # A draft's folder is two or three deep: the file is found from there.
    # (Drafts are not tracked, so the pin reads the address the loader builds.)
    context = site_context(browser, base, "light", (1280, 900))
    page = context.new_page()
    page.goto(f"{base}/index.html", wait_until="domcontentloaded", timeout=30000)
    built = page.evaluate("""() => { const seen = [];
        const add = document.head.appendChild.bind(document.head);
        document.head.appendChild = function(el) { if (el.tagName === 'SCRIPT') seen.push(el.getAttribute('src')); return el; };
        history.replaceState(null, '', '/blog/drafts/series/example.html');
        krLoadLazy('post-end'); krLoadLazy('post-end');
        document.head.appendChild = add;
        return seen; }""")
    rep.check("lazy parts from a draft's folder", "one request, three folders up", len(built) == 1 and built[0].startswith("../../../min/post-end.js"), built)
    page.close()
    context.close()

    # Blocked: the page keeps its header, footer and baked related cards, the
    # strip keeps its heading, and nothing is thrown.
    for path in (PIN_POST, "index.html", READING_POST):
        context = site_context(browser, base, "dark", (1280, 900))
        scope = f"lazy parts blocked on {path}"
        page = context.new_page()
        for name in LAZY_FILES:
            context.route(f"**/min/{name}.js*", lambda route: route.abort())
        thrown = []
        page.on("pageerror", lambda e: thrown.append(str(e)))
        page.goto(f"{base}/{path}", wait_until="domcontentloaded", timeout=30000)
        let_network_settle(page)
        page.mouse.move(200, 200)
        for _ in range(10):
            page.mouse.wheel(0, 3000)
            next_frames(page)
        let_network_settle(page)
        got = page.evaluate("""() => ({ header: !!document.querySelector('.header-area'), footer: !!document.querySelector('.kr-footer .kr-footer-grid'),
            related: !document.querySelector('.blog-post') || !!document.querySelector('.kr-post-end__related .related-posts'),
            heading: !document.querySelector('.follow-area') || !!document.querySelector('.follow-area .section-heading') })""")
        rep.check(scope, "the page still works with every lazy file blocked", all(got.values()) and not thrown, (got, thrown))
        page.close()
        context.close()


# The back-to-top button, once any fade has ended: 'shown' (displayed,
# visible and opaque), 'hidden', or 'moving' while it fades.
# The photographs a page shows, by frame number: `strip` in the photo strip,
# `page` everywhere else (a card's picture, the homepage's newest frames).
STRIP_FRAMES = r"""() => {
    const frame = img => (/(?:^|\/)img\/photography\/thumb\/(\d+)(?:@2x)?\.webp/.exec(img.getAttribute('src') || '') || [])[1];
    const out = {strip: [], page: []};
    for (const img of document.images) {
        const n = frame(img);
        if (n) out[img.closest('.kr-photo-strip') ? 'strip' : 'page'].push(n);
    }
    return out;
}"""

# Frames for the strip's pool that no page shows anywhere else: the oldest
# in the list the strip draws from.
STRIP_SPARES = 12


def check_strip_shows_others(browser, base, rep):
    """The photo strip draws only photographs the page does not already
    show. The homepage is opened once to learn which gallery frames it shows
    outside the strip, then again with the strip's pool served as those
    frames and STRIP_SPARES old ones: the ten in the strip must all be
    spares. Pin: the strip drew from every frame, so on the homepage it now
    and then held one of the Latest frames or a card's photograph. That
    photograph was on the page twice and its thumbnail was asked for twice,
    which the performance suite's "no same-origin URL fetched twice" saw
    only on the visits where the draw fell that way."""
    scope = "photo strip on index.html"
    pool = json.loads((ROOT / "data" / "photography-standard-files.json").read_text(encoding="utf-8"))
    context = site_context(browser, base, "dark", (1440, 900))
    page, _sink = open_page(context, base, "index.html", rep, scope,
                            "document.querySelectorAll('#latest-photos-row img').length > 0")
    if not page:
        context.close()
        return
    let_network_settle(page)
    shown = sorted(set(page.evaluate(STRIP_FRAMES)["page"]), key=int)
    page.close()
    context.close()
    spares = [f for f in pool if f.rsplit(".", 1)[0] not in shown][-STRIP_SPARES:]
    served = [f"{n}.png" for n in shown] + spares
    context = site_context(browser, base, "dark", (1440, 900))
    context.route("**/data/photography-standard-files.json",
                  lambda route: route.fulfill(status=200, content_type="application/json", body=json.dumps(served)))
    page, sink = open_page(context, base, "index.html", rep, scope,
                           "document.querySelectorAll('#latest-photos-row img').length > 0")
    if not page:
        context.close()
        return
    let_network_settle(page)
    page.evaluate("document.querySelector('.follow-area').scrollIntoView({block: 'center'})")
    filled = wait_until(page, "document.querySelectorAll('.follow-area .kr-photo-strip img').length >= 10", PAGE_BUDGET_MS)
    got = page.evaluate(STRIP_FRAMES)
    both = sorted(set(got["strip"]) & set(got["page"]), key=int)
    rep.check(scope, "the homepage shows gallery frames outside the strip, and the strip has its ten",
              filled and len(shown) >= 2 and len(got["strip"]) == 10 and len(set(got["page"])) >= 2,
              (shown, got))
    rep.check(scope, "the strip holds no photograph the page already shows", not both, (both, got))
    rep.console_errors(scope, sink)
    page.close()
    context.close()


# The text of every element matching any of the selectors, by selector.
FIGURE_TEXTS = """selectors => Object.fromEntries(selectors.map(s =>
    [s, [...document.querySelectorAll(s)].map(e => e.textContent.trim())]))"""


def check_baked_figures(browser, base, rep):
    """Each page generate_page_figures.py fills reads the same with and
    without its scripts, once the data has arrived: the generator writes a
    figure as the page's script does. The scrobble count is left out, since
    the generator lets it lag. Pin: the figures in the markup were typed by
    hand, and the homepage said 68 posts when there were 86."""
    pages = {}
    for page_name, attribute, key, _write in generate_page_figures.FIGURES:
        if key != "scrobbles":
            pages.setdefault(page_name, []).append(f"[{attribute}]")
    for name, selectors in pages.items():
        scope = f"counts on {name}"
        context = site_context(browser, base, "dark", DESKTOP, java_script_enabled=False)
        plain = context.new_page()
        plain.goto(f"{base}/{name}", wait_until="domcontentloaded")
        baked = {s: [t.strip() for t in plain.locator(s).all_text_contents()] for s in selectors}
        context.close()
        context = site_context(browser, base, "dark", DESKTOP, reduced_motion="reduce")
        page, _sink = open_page(context, base, name, rep, scope)
        if page:
            let_network_settle(page)
            live = page.evaluate(FIGURE_TEXTS, selectors)
            rep.check(scope, "the figures in the markup are the ones the scripts write", live == baked,
                      {s: (baked[s], live[s]) for s in selectors if live[s] != baked[s]})
            page.close()
        context.close()


SCROLL_UP_STATE = """(b => {
    if (b.getAnimations().length) return 'moving';
    const s = getComputedStyle(b);
    return s.display !== 'none' && s.visibility === 'visible' && +s.opacity > 0 ? 'shown' : 'hidden';
})(document.getElementById('scrollUp'))"""
SCROLL_UP_SHOWN = f"({SCROLL_UP_STATE}) === 'shown'"
SCROLL_UP_HIDDEN = f"({SCROLL_UP_STATE}) === 'hidden'"


def check_back_to_top(browser, base, rep):
    """On a phone, the back-to-top button stays hidden while the reader
    scrolls down a post, shows once they scroll back up, and hides again
    while a jargon card is docked at the foot of the screen. Focus left on
    it by a press does not hold it up; only keyboard focus does. Pins:
    shown for the whole read past 300px, it sat over the ends of lines,
    and on top of the jargon sheet."""
    context = site_context(browser, base, "light", (390, 844), has_touch=True, is_mobile=True)
    scope = f"back to top on {PIN_POST} at 390"
    page, sink = open_page(context, base, PIN_POST, rep, scope,
                           "!!document.getElementById('scrollUp') && !!document.querySelector('.blog-post abbr')")
    if page:
        for _ in range(12):
            page.mouse.wheel(0, 200)
            next_frames(page)
        rep.check(scope, "hidden while the reader scrolls down",
                  wait_until(page, f"scrollY > 1500 && {SCROLL_UP_HIDDEN}", 1000),
                  page.evaluate("scrollY"))
        page.mouse.wheel(0, -120)
        rep.check(scope, "shown once they scroll back up", wait_until(page, SCROLL_UP_SHOWN, 1000))
        # Pressed and let go off it, so it has the focus a click leaves
        # but nothing scrolled to the top; that focus must not hold it up.
        box = page.locator("#scrollUp").bounding_box()
        if box:
            page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
            page.mouse.down()
            page.mouse.move(8, 400)
            page.mouse.up()
            page.mouse.wheel(0, 200)
            rep.check(scope, "the focus a press leaves on it does not keep it up",
                      wait_until(page, f"document.activeElement.id === 'scrollUp' && {SCROLL_UP_HIDDEN}", 1000),
                      page.evaluate("document.activeElement.id || document.activeElement.tagName"))
        term = page.evaluate(VISIBLE_ABBR)
        if term > -1:
            # Down and back up, so the button is showing, then onto the
            # term. A wheel does not wait for its scroll, so each step
            # waits for scrollY to move before the term is measured.
            y = page.evaluate("scrollY")
            page.mouse.wheel(0, 200)
            wait_until(page, f"scrollY > {y}", 1000)
            y = page.evaluate("scrollY")
            page.mouse.wheel(0, -120)
            wait_until(page, f"scrollY < {y} && {SCROLL_UP_SHOWN}", 1000)
            page.mouse.move(*page.evaluate(ABBR_CENTRE, term))
            rep.check(scope, "hidden while a jargon card is up",
                      wait_until(page, SCROLL_UP_HIDDEN, 1000))
        else:
            rep.check(scope, "the post has a jargon term on screen to hover", False)
        rep.console_errors(scope, sink)
        page.close()
    context.close()


# The first jargon term that, scrolled to 300px from the top, has nothing
# over it: its index among the post's terms, or -1. Instant, because the
# page scrolls smoothly and a smooth scroll has not moved yet on return.
VISIBLE_ABBR = """() => [...document.querySelectorAll('.blog-post abbr')].findIndex(a => {
    window.scrollTo({top: a.getBoundingClientRect().top + scrollY - 300, behavior: 'instant'});
    const r = a.getBoundingClientRect();
    return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === a;
})"""

# The centre of the post's jargon term number `i`, where it is now.
ABBR_CENTRE = """i => { const r = document.querySelectorAll('.blog-post abbr')[i].getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2]; }"""


def check_data_fetched_once(browser, base, rep):
    """No data file is requested twice in one page load. Pins: the
    homepage fetching posts.json from an inline script and again through
    loadBlogPosts, and the Bluesky feed twice; every reader now goes
    through krFetchJson, which shares one request per URL."""
    context = site_context(browser, base)
    for path in ("index.html", "blog.html", PIN_POST):
        counts = {}

        def count(request, counts=counts):
            url = request.url.split("?")[0]
            if "/data/" in url and url.endswith(".json"):
                counts[url] = counts.get(url, 0) + 1

        page = context.new_page()
        page.on("request", count)
        try:
            page.goto(f"{base}/{path}", wait_until="load", timeout=30000)
        except Exception as e:  # noqa: BLE001
            rep.check(path, "navigation", False, e)
            page.close()
            continue
        let_network_settle(page)
        twice = {Path(u).name: n for u, n in counts.items() if n > 1}
        rep.check(path, f"each of {len(counts)} data files fetched once", counts and not twice, twice)
        page.close()
    context.close()


# The photo strip's position (in frames) and its pause button's label. The
# strip is the site's one carousel that moves by itself (the homepage hero
# was the other until it became a single slide), so the carousel contract
# is held here.
STRIP_STATE = """() => {
    const row = document.querySelector('.follow-area .kr-photo-strip'), first = row && row.firstElementChild;
    const btn = document.querySelector('.follow-area .carousel-pause-btn');
    return {at: first ? Math.round(row.scrollLeft / first.getBoundingClientRect().width) : null,
            label: btn && btn.getAttribute('aria-label'),
            scrolls: !!row && row.scrollWidth > row.clientWidth + 1};
}"""
STRIP_READY = ("document.querySelectorAll('.follow-area .kr-photo-strip a.single-instagram-item').length > 3"
               " && !!document.querySelector('.follow-area .carousel-pause-btn')")

# Wide enough that the strip shows a few frames of its ten and scrolls,
# narrow enough to be a laptop (at 1200px and up every frame fits).
STRIP_SIZE = (800, 900)


def check_strip_holds(browser, base, rep):
    """The photo strip stays put when it has been told to, and moves when it
    has not.

    Under prefers-reduced-motion it starts paused and does not move in
    STRIP_WATCH_MS. A frame off screen can be focused (it stays in the Tab
    order), which scrolls it into view and holds the strip. On a touch
    screen, a tap on Pause holds through a touch on the strip and a tap
    elsewhere on the page. A strip nobody has paused does advance, so the
    holds are not passing because nothing ever moved. Pins: the pause being
    a suggestion on phones (a carousel library restarting itself from its
    touch handlers), and the reduced-motion start that relied on turning
    autoplay off alone.

    Each runs on Playwright's fake clock, installed before the page loads
    so the strip's timer is one of its timers: fast_forward() then fires
    every timer due in the window at once, and twelve seconds cost nothing.
    The scroll itself is the browser's, so a step is waited for in real
    time.
    """
    context = site_context(browser, base, size=STRIP_SIZE)
    scope = "index.html photo strip"
    page = context.new_page()
    page.clock.install()
    page.goto(f"{base}/index.html", wait_until="domcontentloaded")
    if settle(page, scope, rep, STRIP_READY, PAGE_BUDGET_MS):
        page.locator(".follow-area").scroll_into_view_if_needed()
        before = page.evaluate(STRIP_STATE)
        page.clock.fast_forward(4000)
        stepped = wait_until(page, "(() => { const r = document.querySelector('.follow-area .kr-photo-strip');"
                                   " return r.scrollLeft > 0; })()", PAGE_BUDGET_MS)
        rep.check(scope, "a strip nobody has paused advances by itself", before["scrolls"] and stepped, before)
        # A frame off screen takes focus, is scrolled into view, and holds.
        page.evaluate("document.querySelector('.follow-area .kr-photo-strip').scrollLeft = 0")
        page.evaluate("document.querySelector('.follow-area .kr-photo-strip').lastElementChild.focus()")
        shown = wait_until(page, "(() => { const r = document.querySelector('.follow-area .kr-photo-strip');"
                                 " const f = r.lastElementChild.getBoundingClientRect(), b = r.getBoundingClientRect();"
                                 " return f.right <= b.right + 2 && f.left >= b.left - 2; })()", PAGE_BUDGET_MS)
        at = page.evaluate(STRIP_STATE)["at"]
        page.clock.fast_forward(STRIP_WATCH_MS)
        page.wait_for_timeout(600)
        rep.check(scope, "a frame focused off screen is scrolled into view and holds the strip",
                  shown and page.evaluate(STRIP_STATE)["at"] == at, f"{at} -> {page.evaluate(STRIP_STATE)}")
    page.close()
    context.close()

    context = site_context(browser, base, size=STRIP_SIZE, reduced_motion="reduce")
    scope = "index.html reduced motion"
    page = context.new_page()
    page.clock.install()
    page.goto(f"{base}/index.html", wait_until="domcontentloaded")
    if settle(page, scope, rep, STRIP_READY, PAGE_BUDGET_MS):
        page.locator(".follow-area").scroll_into_view_if_needed()
        before = page.evaluate(STRIP_STATE)
        page.clock.fast_forward(STRIP_WATCH_MS)
        page.wait_for_timeout(600)
        after = page.evaluate(STRIP_STATE)
        rep.check(scope, f"photo strip does not advance in {STRIP_WATCH_MS // 1000}s",
                  before["scrolls"] and before["at"] is not None and before["at"] == after["at"]
                  and (before["label"] or "").startswith("Play"), f"{before} -> {after}")
    page.close()
    context.close()

    context = site_context(browser, base, size=(390, 800), has_touch=True, is_mobile=True)
    scope = "index.html touch"
    page = context.new_page()
    page.clock.install()
    page.goto(f"{base}/index.html", wait_until="domcontentloaded")
    if settle(page, scope, rep, STRIP_READY, PAGE_BUDGET_MS):
        # Every frame in the strip is a link into the gallery: the touch
        # below is on one, and it must not take the page away.
        page.evaluate("document.querySelector('.follow-area').addEventListener('click',"
                      " e => { if (e.target.closest('a.single-instagram-item')) e.preventDefault(); }, true)")
        page.tap(".follow-area .carousel-pause-btn")
        before = page.evaluate(STRIP_STATE)
        # A touch on the strip, then a tap on plain page content outside it.
        frame = page.evaluate("(() => { const r = document.querySelector('.follow-area .kr-photo-strip')"
                              ".getBoundingClientRect(); return [r.left + 20, r.top + r.height * 0.5]; })()")
        page.touchscreen.tap(*frame)
        page.evaluate("window.scrollBy(0, -500)")
        outside = page.evaluate(PLAIN_POINT)
        if outside:
            page.touchscreen.tap(*outside)
        page.clock.fast_forward(STRIP_WATCH_MS)
        page.wait_for_timeout(600)
        after = page.evaluate(STRIP_STATE)
        rep.check(scope, "a tap on Pause holds the photo strip",
                  bool(outside) and before["scrolls"] and before["label"] == after["label"]
                  and before["at"] == after["at"] and (before["label"] or "").startswith("Play"),
                  f"{before} -> {after}")
    page.close()
    context.close()


# A point on plain page content outside the carousel, for a tap that should
# do nothing: no link, control or anything with a handler of its own.
PLAIN_POINT = """() => {
    for (let y = innerHeight - 40; y > 40; y -= 20)
        for (let x = 30; x < innerWidth - 30; x += 40) {
            const el = document.elementFromPoint(x, y);
            if (el && !el.closest('.welcome-area, .follow-area, header, a, button, input, select, textarea,'
                                  + ' label, summary, [tabindex], [role=button]')) return [x, y];
        }
    return null;
}"""


# The pages the no-jQuery check loads for real: the homepage, a listing, a
# prose post, an interactive post, the gallery, the map, the literature page,
# About, Data Science, the slideshow and the 404 page.
NO_JQUERY_PAGES = ("index.html", "blog.html", PHOTO_POST, "blog/ant-colony-live.html", "gallery.html",
                   "map.html", "literature.html", "about.html", "data_science.html", "slideshow.html",
                   "404.html")
OLD_LIBRARIES = ("jquery", "alime.bundle", "default-assets/active")


def check_no_jquery(browser, base, rep):
    """No page loads jQuery, Owl Carousel or Magnific Popup. The lightbox is
    a native <dialog> (js/lightbox.js) and the photo strip a scrolling row,
    so no page names the old libraries in a script tag, and the pages
    above request none of them. A tag copied back from an old page would
    cost every visitor the 150 KB again with nothing using it."""
    named = []
    for page_file in sitelib.tracked("*.html"):
        text = page_file.read_text(encoding="utf-8", errors="replace").lower()
        if any(re.search(r"<script[^>]*" + re.escape(name), text) for name in OLD_LIBRARIES):
            named.append(page_file.relative_to(ROOT).as_posix())
    rep.check("no jQuery", "no tracked page has a script tag for jQuery, Owl or Magnific", not named, named[:5])
    context = site_context(browser, base, size=DESKTOP)
    for path in NO_JQUERY_PAGES:
        page = context.new_page()
        sink, asked = [], []
        watch_console(page, sink, base)
        page.on("request", lambda r, asked=asked: asked.append(r.url))
        try:
            page.goto(f"{base}/{path}", wait_until="domcontentloaded", timeout=30000)
        except Exception as e:  # noqa: BLE001 - reported, the suite goes on
            rep.check(f"{path} no jQuery", "navigation", False, e)
            page.close()
            continue
        let_network_settle(page)
        old = [u for u in asked if any(name in u.lower() for name in OLD_LIBRARIES)]
        rep.check(f"{path} no jQuery", "requests no jQuery, Owl or Magnific and no jQuery global",
                  not old and page.evaluate("typeof window.jQuery") == "undefined", old[:3])
        rep.console_errors(f"{path} no jQuery", sink)
        page.close()
    context.close()


def check_theme_toggle(browser, base, rep):
    """The toggle flips data-theme both ways and keeps <meta
    name=theme-color> in step (THEME_COLOR_LIGHT in light, the page's own
    dark value back again), and the choice survives a reload. Another open
    tab of the site follows the switch. Pins: the light theme-color left
    at #fff when the light surface became warm, a toggle whose label and
    meta fell out of step with the page, and other tabs left in the old
    theme until they were reloaded."""
    context = site_context(browser, base, theme=None)
    scope = "theme toggle"
    other, other_sink = open_page(context, base, "about.html", rep, scope,
                                  "!!document.getElementById('theme-toggle')")
    page, sink = open_page(context, base, "index.html", rep, scope,
                           "!!document.getElementById('theme-toggle')")
    if page:
        state = "() => [document.documentElement.dataset.theme, document.querySelector('meta[name=theme-color]').content]"
        start = page.evaluate(state)
        page.click("#theme-toggle")
        flipped = wait_until(page, "document.documentElement.dataset.theme === 'light'", 1500)
        light = page.evaluate(state)
        rep.check(scope, f"dark to light, theme-color {THEME_COLOR_LIGHT}",
                  start[0] == "dark" and flipped and light[1].lower() == THEME_COLOR_LIGHT, f"{start} -> {light}")
        if other:
            followed = wait_until(other, "document.documentElement.dataset.theme === 'light'"
                                         " && document.getElementById('theme-toggle').getAttribute('aria-label')"
                                         " === 'Switch to dark mode'", 1000)
            rep.check(scope, "another open tab follows the switch", followed,
                      other.evaluate("document.documentElement.dataset.theme"))
            rep.console_errors(scope, other_sink)
            other.close()
        page.reload(wait_until="domcontentloaded")
        rep.check(scope, "the choice survives a reload",
                  page.evaluate("document.documentElement.dataset.theme") == "light")
        wait_until(page, "!!document.getElementById('theme-toggle')", 1000)
        page.click("#theme-toggle")
        back = wait_until(page, "document.documentElement.dataset.theme === 'dark'", 1500)
        dark = page.evaluate(state)
        rep.check(scope, "light to dark, theme-color back", back and dark[1] == start[1], dark)
        rep.console_errors(scope, sink)
        page.close()
    context.close()


def check_theme_default(browser, base, rep):
    """The theme rule, in the page head's boot script and in js/theme.js:
    a stored choice (kr-theme) wins; with none, the system's
    prefers-color-scheme (light if it says light, else dark), and while
    nothing is stored a live change of the system setting is followed.
    The text size the reader stored (kr-prose, s or l) is on <html> before
    any script runs: js/reader.js is blocked here to prove the head did it."""
    scope = "theme default"
    theme = "() => document.documentElement.dataset.theme"

    def fresh(scheme, stored=None, block=()):
        context = browser.new_context(service_workers="block", color_scheme=scheme,
                                      viewport={"width": 1280, "height": 900})
        set_season(context)
        if stored:
            context.add_init_script(
                "try { %s } catch (e) {}"
                % " ".join("localStorage.setItem('%s', '%s');" % kv for kv in stored))
        block_third_parties(context, base)
        for pattern in block:
            context.route(pattern, lambda r: r.abort())
        return context

    # System light, nothing stored: light. System dark: dark.
    for scheme in ("light", "dark"):
        context = fresh(scheme)
        page, sink = open_page(context, base, "about.html", rep, scope,
                               "!!document.getElementById('theme-toggle')")
        if page:
            rep.check(scope, f"system {scheme}, no stored choice: {scheme}",
                      page.evaluate(theme) == scheme, page.evaluate(theme))
            rep.check(scope, f"system {scheme}: nothing stored by looking",
                      page.evaluate("() => localStorage.getItem('kr-theme')") is None)
            if scheme == "dark":
                # A live change is followed while there is no choice...
                page.emulate_media(color_scheme="light")
                followed = wait_until(page, "document.documentElement.dataset.theme === 'light'", 1000)
                rep.check(scope, "no stored choice: a change of the system setting is followed",
                          followed, page.evaluate(theme))
                # ...and ignored once the toggle has stored one.
                page.click("#theme-toggle")
                wait_until(page, "document.documentElement.dataset.theme === 'dark'", 1500)
                page.emulate_media(color_scheme="dark")
                page.emulate_media(color_scheme="light")
                page.wait_for_timeout(300)
                rep.check(scope, "a stored choice is not moved by the system setting",
                          page.evaluate(theme) == "dark", page.evaluate(theme))
            rep.console_errors(scope, sink)
            page.close()
        context.close()

    # A stored choice beats the system, in both directions.
    for stored, scheme in (("dark", "light"), ("light", "dark")):
        context = fresh(scheme, [("kr-theme", stored)])
        page, sink = open_page(context, base, "about.html", rep, scope,
                               "!!document.getElementById('theme-toggle')")
        if page:
            rep.check(scope, f"stored {stored} beats a {scheme} system",
                      page.evaluate(theme) == stored, page.evaluate(theme))
            rep.console_errors(scope, sink)
            page.close()
        context.close()

    # The stored text size is in place with no script of the site's run.
    for value, want in (("l", "l"), ("s", "s"), ("x", None)):
        context = fresh("dark", [("kr-prose", value)], block=("**/min/*.js",))
        page, _sink = open_page(context, base, "blog/cma-es-live.html", rep, scope)
        if page:
            got = page.evaluate("() => document.documentElement.getAttribute('data-prose')")
            rep.check(scope, f"kr-prose {value!r} gives data-prose {want!r} before any script",
                      got == want, got)
            page.close()
        context.close()


# The open phone menu, measured once its slide in has ended: the panel's
# box, the bar's, the theme toggle's, and the colours of the bar's surface
# and the panel's.
PHONE_MENU_FACTS = """() => {
    const box = el => { const r = el.getBoundingClientRect();
                        return {top: r.top, bottom: r.bottom, left: r.left, right: r.right}; };
    const panel = document.querySelector('.classy-menu');
    const bar = document.querySelector('.main-header-area');
    return {panel: box(panel), bar: box(bar),
            toggle: box(document.getElementById('theme-toggle')),
            panelColour: getComputedStyle(panel).backgroundColor,
            barColour: getComputedStyle(bar, '::after').backgroundColor};
}"""


def check_phone_menu(browser, base, rep):
    """At 390px the open menu hangs from the bar's foot, so the bar's row
    (wordmark, search button, theme toggle, menu button) is one surface in
    the menu's own colour. The bar's search button opens the palette, with
    the menu open or shut, and gets focus back when it closes. Pins: the
    panel slid in from the top of the screen and cut through the bar's
    row, leaving the theme toggle half on the panel and half on the bar,
    with the panel's shadow across the bar; with the menu open, closing
    the palette sent focus to the menu button instead."""
    for theme in THEMES:
        context = site_context(browser, base, theme, (390, 844), reduced_motion="reduce")
        scope = f"phone menu ({theme})"
        page, sink = open_page(context, base, "about.html", rep, scope,
                               "!!document.querySelector('.classy-navbar-toggler')")
        if page:
            page.click(".classy-navbar-toggler")
            # Under reduced motion too, focus lands on the first link.
            rep.check(scope, "opening it puts focus on its first link",
                      wait_until(page, "document.activeElement === document.querySelector('.classynav a[href]')", 1000),
                      page.evaluate("document.activeElement.tagName + '.' + document.activeElement.className"))
            wait_until(page, "(() => { const m = document.querySelector('.classy-menu.menu-on');"
                             " return !!m && m.getBoundingClientRect().left >= 0; })()", 1000)
            facts = page.evaluate(PHONE_MENU_FACTS)
            panel, bar, toggle = facts["panel"], facts["bar"], facts["toggle"]
            rep.check(scope, "the panel starts at the bar's foot",
                      abs(panel["top"] - bar["bottom"]) <= 1, (panel["top"], bar["bottom"]))
            overlaps = (toggle["left"] < panel["right"] and toggle["right"] > panel["left"]
                        and toggle["top"] < panel["bottom"] and toggle["bottom"] > panel["top"])
            rep.check(scope, "the theme toggle is clear of the panel", not overlaps, (toggle, panel))
            rep.check(scope, "bar and panel are one colour",
                      facts["barColour"] == facts["panelColour"],
                      (facts["barColour"], facts["panelColour"]))
            # With the menu shut, the bar's own search button opens the
            # palette: nothing else in the phone bar said there was one.
            page.click(".classy-navbar-toggler")
            wait_until(page, "!window.krNavMenu.isOpen()", 1000)
            search = page.evaluate(BAR_SEARCH_FACTS)
            rep.check(scope, "the bar has a search button beside the theme toggle",
                      search and search["shown"] and search["size"] >= 24 and search["clear"], search)
            if search and search["shown"]:
                page.click(".kr-bar-search")
                rep.check(scope, "the bar's search button opens the palette",
                          wait_until(page, "window.krPalette.isOpen()", 1000))
                page.keyboard.press("Escape")
                # With the menu open too: the menu closes, and closing the
                # palette hands focus back to the search button, not the
                # menu button that stands in for the menu's own Search row.
                page.click(".classy-navbar-toggler")
                wait_until(page, "window.krNavMenu.isOpen()", 1000)
                page.click(".kr-bar-search")
                opened = wait_until(page, "window.krPalette.isOpen() && !window.krNavMenu.isOpen()", 1000)
                page.keyboard.press("Escape")
                back = wait_until(page, "!window.krPalette.isOpen()"
                                        " && document.activeElement.matches('.kr-bar-search')", 1000)
                rep.check(scope, "from the open menu it shuts the menu, and focus comes back to it",
                          opened and back, page.evaluate("document.activeElement.className"))
            rep.console_errors(scope, sink)
            page.close()
        context.close()


# The phone bar's search button (palette.js): shown, its smaller side, and
# clear of the theme toggle beside it.
BAR_SEARCH_FACTS = """() => {
    const b = document.querySelector('.kr-bar-search');
    if (!b) return null;
    const r = b.getBoundingClientRect();
    const t = document.getElementById('theme-toggle').getBoundingClientRect();
    return {shown: getComputedStyle(b).display !== 'none' && r.width > 0,
            size: Math.min(r.width, r.height), clear: r.right <= t.left};
}"""


# (query string, what the address bar must say after the first render).
# The listing validates every key against the corpus and writes back only
# what it kept (js/blog.js, VALIDATION). Length keys are short, medium and
# long; 'quick' is not one ("Quick read" is the short button's label).
BLOG_URLS = (
    ("tag=books&len=long&sort=title", {"tag": "books", "len": "long", "sort": "title", "dir": "asc"}),
    ("tag=books&len=quick&sort=title", {"tag": "books", "sort": "title", "dir": "asc"}),
    ("tag=nonsense&len=forever&only=everything&in=nowhere&series=Nope&sort=bogus&dir=sideways", {}),
)

# The listing has rendered: cards, or its "no posts" line. The grid ships
# empty (the no-script list sits outside it), so anything in it was drawn.
LISTING_DRAWN = "!!document.querySelector('#blog-grid > :not(noscript)')"


def check_blog_url_state(browser, base, rep):
    """blog.html's query string round-trips: a valid filter set is applied
    (the matching buttons are pressed) and written back as it came, a
    reload of the written URL gives the same URL, and values the corpus
    does not offer are dropped rather than obeyed (an empty list is never
    the answer to a stale link)."""
    context = site_context(browser, base)
    for query, want in BLOG_URLS:
        scope = f"blog.html?{query[:40]}"
        page, sink = open_page(context, base, f"blog.html?{query}", rep, scope, LISTING_DRAWN)
        if not page:
            continue
        # syncUrl runs once the first render has clamped the page number.
        wait_until(page, f"location.search.length !== {len(query) + 1}", 500)
        got = page.evaluate("Object.fromEntries(new URLSearchParams(location.search))")
        rep.check(scope, f"address bar keeps {sorted(want) or 'nothing'}", got == want, got)
        if want:
            pressed = page.evaluate("""want => {
                const on = sel => { const b = document.querySelector(sel);
                    return !!b && b.getAttribute('aria-pressed') === 'true'; };
                return (!want.tag || on(`button[data-filter-key="${want.tag}"]`))
                    && (!want.len || on(`button[data-length-key="${want.len}"]`));
            }""", want)
            rep.check(scope, "its filters show as pressed", pressed)
            written = page.evaluate("location.search")
            page.reload(wait_until="domcontentloaded")
            wait_until(page, LISTING_DRAWN, PAGE_BUDGET_MS)
            rep.check(scope, "a reload of the written URL writes the same URL",
                      page.evaluate("location.search") == written)
        rep.console_errors(scope, sink)
        page.close()
    context.close()


# Where each pressed filter pill sits against its sideways-scrolling row,
# and what the count above the cards says.
# Pressed by look: the Format buttons are three-way and carry no
# aria-pressed ("only" is .active, as every pressed button is, and
# excluded has its own class), as krRevealPressed finds them.
PRESSED_IN_VIEW = """() => {
    const rows = [...document.querySelectorAll('#blog-filters .kr-facet-row__btns')];
    const pressed = rows.flatMap(row => [...row.querySelectorAll('.active, .kr-facet-btn--excluded')]
        .filter(b => b.dataset.filterKey !== '*').map(b => {
            const r = row.getBoundingClientRect(), p = b.getBoundingClientRect();
            return { label: b.textContent.trim(), inView: p.left >= r.left - 1 && p.right <= r.right + 1 };
        }));
    return { pressed, counter: document.getElementById('blog-counter').textContent };
}"""


def check_listing_arrivals(browser, base, rep):
    """A link that arrives filtered, at 390 wide (and 320 for an excluded
    Format button): every pressed pill is in view in its row and the count
    above the cards names the filter; a search that finds nothing offers
    the ways on, and the whole-site one opens the palette on the same
    words. Pins: the pressed tag sat past the right edge of the Topic row,
    with nothing on screen naming it ("books" at x=487 in a row ending at
    360), an excluded "Code" past the Format row's edge at 320, and "No
    posts found." was a dead end. The tag is the one the Topic row lists
    last, behind "+N more"."""
    posts = sitelib.load_posts()
    counts = {}
    for post in posts:
        for tag in post.get("tags", []):
            counts[tag] = counts.get(tag, 0) + 1
    last_tag = sorted(counts, key=lambda t: (-counts[t], t))[-1]
    arrivals = {390: ((f"tag={last_tag}", f"tagged {last_tag}"), ("len=long", "Deep dive")),
                320: (("not=code", "without code samples"),)}
    for width, cases in arrivals.items():
        context = site_context(browser, base, "light", (width, 844))
        for query, words in cases:
            scope = f"blog.html?{query} at {width}"
            page, sink = open_page(context, base, f"blog.html?{query}", rep, scope, LISTING_DRAWN)
            if not page:
                continue
            facts = page.evaluate(PRESSED_IN_VIEW)
            rep.check(scope, "the pressed pill is in view in its row",
                      bool(facts["pressed"]) and all(p["inView"] for p in facts["pressed"]), facts["pressed"])
            rep.check(scope, "the count names the filter", facts["counter"].endswith(words), facts["counter"])
            rep.console_errors(scope, sink)
            page.close()
        context.close()

    context = site_context(browser, base, "light", (390, 844))
    scope = "blog.html empty search"
    page, sink = open_page(context, base, "blog.html?q=zzzqqq", rep, scope, LISTING_DRAWN)
    if page:
        labels = page.evaluate("[...document.querySelectorAll('#blog-grid .kr-list-empty button')]"
                               ".map(b => b.textContent)")
        rep.check(scope, "offers Clear search and Search the whole site",
                  "Clear search" in labels and "Search the whole site" in labels, labels)
        # The box's placeholder, which a reader sees when filters alone
        # empty the list: out of every post, not "0 of 0 posts".
        hint = page.evaluate("document.getElementById('blog-search').placeholder")
        rep.check(scope, "the search box counts out of every post",
                  hint == f"0 of {len(posts)} posts", hint)
        if "Search the whole site" in labels:
            page.get_by_role("button", name="Search the whole site").click()
            opened = wait_until(page, "window.krPalette.isOpen() && "
                                      "document.querySelector('.kr-palette-input').value === 'zzzqqq'", 1000)
            rep.check(scope, "the palette opens on the same words", opened)
        rep.console_errors(scope, sink)
        page.close()
    context.close()


def check_card_cover_fallback(browser, base, rep):
    """A post card whose cover fails shows the fallback photograph. Pin:
    with a srcset on the cover (its @2x double), the error handler's new
    src was never used, and the card stayed a broken image."""
    context = site_context(browser, base, "dark", (1280, 900), device_scale_factor=2)
    context.route(re.compile(r"/img/photography/thumb/\d+(@2x)?\.webp$"), lambda route: route.fulfill(status=404))
    scope = "blog.html, thumb covers missing"
    page, _sink = open_page(context, base, "blog.html", rep, scope, LISTING_DRAWN)
    if page:
        # The cards' images are lazy: bring them all in, then let them settle.
        page.evaluate("document.querySelectorAll('#blog-grid img').forEach(i => { i.loading = 'eager'; })")
        wait_until(page, "[...document.querySelectorAll('#blog-grid img')].every(i => i.complete && i.naturalWidth > 0)", 4000)
        got = page.evaluate("""() => [...document.querySelectorAll('#blog-grid img')].map(i => ({
            src: (i.currentSrc || '').split('/img/').pop(), ok: i.naturalWidth > 0 }))""")
        broken = [g for g in got if not g["ok"]]
        fell_back = [g for g in got if g["src"].endswith("hero/97.webp")]
        rep.check(scope, "every card shows a picture, the fallback where its cover failed",
                  bool(got) and not broken and bool(fell_back), {"broken": broken[:3], "fallbacks": len(fell_back)})
        page.close()
    context.close()


def check_listing_load_failure(browser, base, rep):
    """With data/posts.json failing, the listings show a note, a Try again
    link and their own no-script list, and the footer's Latest writing
    says so too. Pins: the blog and series grids stayed a blank screen-tall
    hole, with only a console line, and Latest writing an empty column."""
    context = site_context(browser, base, "dark", (390, 844))
    context.route("**/data/posts.json", lambda route: route.abort())
    for path, grid, least in (("blog.html", "#blog-grid", 20), ("series.html", "#series-index-grid", 10),
                              ("series-how-this-site-is-built.html", "#series-grid", 4),
                              ("lab.html", "#lab-grid", 10)):
        scope = f"{path} without posts.json"
        page, _sink = open_page(context, base, path, rep, scope,
                                f"!!document.querySelector('{grid} > .kr-load-failed')")
        if not page:
            continue
        facts = page.evaluate("""grid => {
            const box = document.querySelector(grid + ' > .kr-load-failed');
            const again = box.querySelector('p > a');
            return { links: box.querySelectorAll('li a').length,
                     again: again ? again.textContent : null,
                     footer: !!document.querySelector('#kr-footer-posts .kr-load-failed a') };
        }""", grid)
        rep.check(scope, "a Try again link", facts["again"] == "Try again", facts["again"])
        rep.check(scope, f"the no-script list, {least}+ links", facts["links"] >= least, facts["links"])
        rep.check(scope, "the footer says so too", facts["footer"])
        page.close()
    context.close()


def check_series_crumbs(browser, base, rep):
    """At 320 wide, with the web fonts refused, every series page keeps
    its crumbs (Home, Blog, Series, its name) on one line inside the
    column, the name ending in an ellipsis where it must. Pin: in the
    fallback font, which sets about 3% wider, six of the eight rows took
    two lines, and on three of them the opener jumped up a line when the
    web font arrived (a layout shift of 0.23 at 320)."""
    names = sorted({entry["name"] for post in sitelib.load_posts()
                    for entry in sitelib.series_list(post) if entry.get("name")})
    context = site_context(browser, base, "dark", (320, 640))
    context.route(re.compile(r"\.(woff2?|ttf)(\?|$)"), lambda route: route.abort())
    for rel in [sitelib.series_page(name) for name in names] + ["series.html"]:
        scope = f"{rel} at 320, no web fonts"
        page, _sink = open_page(context, base, rel, rep, scope,
                                "!!document.querySelector('.breadcrumb-area .breadcrumb')")
        if not page:
            continue
        row = page.evaluate("""() => {
            const ol = document.querySelector('.breadcrumb-area .breadcrumb');
            const col = ol.closest('.breadcrumb-content').getBoundingClientRect();
            const tops = [...ol.children].map(li => Math.round(li.getBoundingClientRect().top));
            return { lines: new Set(tops).size, right: Math.round(ol.getBoundingClientRect().right),
                     column: Math.round(col.right) };
        }""")
        rep.check(scope, "the crumbs keep to one line inside the column",
                  row["lines"] == 1 and row["right"] <= row["column"], row)
        page.close()
    context.close()


def check_series_without_scripts(browser, base, rep):
    """A series page with scripts off, at 390: the count under the lede,
    which only renderSeriesPage fills, holds one line at most, so the
    no-script list of parts follows the lede as it did. Pin: the room held
    for the count and its "Latest" line applied without scripts too, a
    64px blank band on a phone (44px at 1440)."""
    context = site_context(browser, base, "light", (390, 844), java_script_enabled=False)
    rel = "series-how-this-site-is-built.html"
    scope = f"{rel} without scripts"
    page, _sink = open_page(context, base, rel, rep, scope)
    if page:
        height = page.evaluate("Math.round(document.getElementById('series-count').getBoundingClientRect().height)")
        rep.check(scope, "the empty count holds one line at most", height <= 20, f"{height}px")
        page.close()
    context.close()


# The reading and music pages' pin (check_reading_walls) runs on a phone.
# Album sleeves on music.html: the Cover Art Archive's, and Last.fm's while
# topalbums.json still holds a crate from before December 2026.
SLEEVES = re.compile(r"^https://(coverartarchive\.org|lastfm[^/]*)/")
READING_PHONE = {"viewport": {"width": 390, "height": 844}, "is_mobile": True, "has_touch": True}

# The quote a shared link is opened at: near the foot of the wall, where
# the estimated height of every undrawn card above it adds up to the
# widest miss.
QUOTE_LINK = "q-560"

# Resolves once the page has not scrolled for 30 frames (or after 600),
# with the box of the element whose id is given: where a #q-N link ended.
SCROLL_SETTLED = """id => new Promise(done => {
    let last = scrollY, still = 0, frames = 0;
    const tick = () => {
        frames++;
        if (scrollY === last) still++; else { still = 0; last = scrollY; }
        if (still < 30 && frames < 600) { requestAnimationFrame(tick); return; }
        const r = document.getElementById(id).getBoundingClientRect();
        done({top: Math.round(r.top), bottom: Math.round(r.bottom), height: innerHeight});
    };
    requestAnimationFrame(tick);
})"""


def check_reading_walls(browser, base, rep):
    """The collections on a phone, one regression each: a #q-N link that
    lands short, a book wall missing the books with no ISBN, the walls'
    filters lost from the address bar, a shelf of 604 Tab stops, and a
    crate whose tap left for Last.fm before any label showed, or (under
    reduced motion) pulled out the sleeve behind the one tapped, or whose
    sleeves Tab reached sat past its edge."""
    context = site_context(browser, base, "dark", None, **READING_PHONE)

    scope = f"quotes.html#{QUOTE_LINK}"
    page, sink = open_page(context, base, f"quotes.html#{QUOTE_LINK}", rep, scope)
    if page:
        box = page.evaluate(SCROLL_SETTLED, QUOTE_LINK)
        rep.check(scope, "the linked quote is on screen once the page settles",
                  box["top"] >= 0 and box["bottom"] <= box["height"], box)
        rep.console_errors(scope, sink)
        page.close()

    scope = "quotes.html?author="
    page, sink = open_page(context, base, "quotes.html?author=ursula+k.+le+guin", rep, scope,
                           "!!document.querySelector('#quote-filters button')")
    if page:
        got = page.evaluate("""() => ({
            pressed: [...document.querySelectorAll('#quote-filters [aria-pressed=true]')].map(b => b.dataset.filterKey),
            count: (document.getElementById('quote-wall-count') || {}).textContent || '',
            search: location.search })""")
        rep.check(scope, "the author is pressed, counted and kept in the address bar",
                  got["pressed"] == ["ursula k. le guin"] and got["count"].startswith("Showing")
                  and got["search"] == "?author=ursula+k.+le+guin", got)
        page.close()

    rated = sum(1 for b in json.loads((ROOT / "data" / "books.json").read_text(encoding="utf-8"))
                if b.get("r"))
    tiles = "document.querySelectorAll('#book-wall-grid a.book-wall-item').length"
    scope = "books.html"
    page, sink = open_page(context, base, "books.html", rep, scope, f"{tiles} > 0")
    if page:
        got = page.evaluate(tiles)
        rep.check(scope, f"every rated book is on the wall ({rated})", got == rated, got)
        page.close()
    scope = "books.html?q=&rating="
    page, sink = open_page(context, base, "books.html?q=the&rating=4", rep, scope, f"{tiles} > 0")
    if page:
        got = page.evaluate("""() => ({
            pressed: [...document.querySelectorAll('#book-wall-filters [aria-pressed=true]')].map(b => b.dataset.filterKey),
            input: document.getElementById('book-wall-search').value, search: location.search })""")
        rep.check(scope, "the search and the rating are applied and kept",
                  got == {"pressed": ["4"], "input": "the", "search": "?q=the&rating=4"}, got)
        page.close()

    scope = "literature.html shelf"
    page, sink = open_page(context, base, "literature.html", rep, scope,
                           "document.querySelectorAll('.kr-spine').length > 0")
    if page:
        stops = page.evaluate("[...document.querySelectorAll('#kr-shelf a')].filter(a => a.tabIndex >= 0).length")
        rep.check(scope, "the shelf is one Tab stop", stops == 1, f"{stops} stops")
        rep.console_errors(scope, sink)
        page.close()

    context.close()

    # The crate, under reduced motion: with no transition to wait for, a
    # hover lift set by the tap took the sleeve from under the finger
    # before its click, which then pulled out the sleeve behind.
    context = site_context(browser, base, "dark", None, reduced_motion="reduce", **READING_PHONE)
    # The crate's sleeves are another site's images, and one whose image
    # fails is taken out, so they are answered with one of ours.
    thumb = (ROOT / "img" / "photography" / "thumb" / "1.webp").read_bytes()
    context.route(SLEEVES, lambda r: r.fulfill(body=thumb, content_type="image/webp"))
    scope = "music.html crate"
    page, sink = open_page(context, base, "music.html", rep, scope,
                           "document.querySelectorAll('.kr-crate__sleeve').length > 1")
    if page:
        page.evaluate("document.getElementById('kr-crate').scrollIntoView({block: 'center', behavior: 'instant'})")
        next_frames(page)
        # The crate opens at its front, so the sleeve behind the front one
        # is on screen at any width; it is tapped in the middle of the strip
        # it shows.
        at = page.evaluate("""() => { const all = document.querySelectorAll('.kr-crate__sleeve');
            const s = all[all.length - 2].getBoundingClientRect(), n = all[all.length - 1].getBoundingClientRect();
            return {x: (s.left + Math.min(n.left, s.right)) / 2, y: s.top + s.height * 0.45}; }""")
        out = """[...document.querySelectorAll('.kr-crate__sleeve')].map((s, i, all) =>
            s.classList.contains('is-out') ? all.length - i : 0).filter(Boolean)"""
        opened = []
        page.on("popup", lambda pg: opened.append(pg.url))
        page.touchscreen.tap(at["x"], at["y"])
        wait_until(page, "!!document.querySelector('.kr-crate__sleeve.is-out')", 1000)
        got = page.evaluate(out)
        rep.check(scope, "a tap pulls out the sleeve tapped and stays on the page",
                  got == [2] and not opened,
                  f"opened {opened}" if opened else f"out, counting from the front: {got}")
        if got == [2]:
            at = page.evaluate("""() => { const s = document.querySelector('.kr-crate__sleeve.is-out').getBoundingClientRect();
                return {x: s.left + s.width / 2, y: s.top + s.height / 2}; }""")
            try:
                with page.expect_popup(timeout=PAGE_BUDGET_MS):
                    page.touchscreen.tap(at["x"], at["y"])
                second = True
            except PlaywrightTimeout:
                second = False
            rep.check(scope, "a second tap on it opens it", second, "nothing opened")
        rep.console_errors(scope, sink)
        page.close()
    context.close()

    # The same crate from the keyboard, at the phone width where it
    # scrolls: the browser's own scroll to a focused sleeve left the
    # lifted sleeve or its label past the crate's edge for half of them.
    context = site_context(browser, base, "dark", (390, 844), reduced_motion="reduce")
    context.route(SLEEVES, lambda r: r.fulfill(body=thumb, content_type="image/webp"))
    scope = "music.html crate, keyboard"
    page, sink = open_page(context, base, "music.html", rep, scope,
                           "document.querySelectorAll('.kr-crate__sleeve').length > 1")
    if page:
        page.focus("#kr-crate .kr-crate__sleeve")
        page.keyboard.press("Shift+Tab")
        cut = []
        for _ in range(page.evaluate("document.querySelectorAll('.kr-crate__sleeve').length")):
            page.keyboard.press("Tab")
            next_frames(page, 3)
            got = page.evaluate("""() => {
                const s = document.activeElement.closest('.kr-crate__sleeve');
                if (!s) return 'focus left the crate';
                const c = s.closest('.kr-crate').getBoundingClientRect();
                const inside = r => r.left >= c.left - 1 && r.right <= c.right + 1;
                return inside(s.getBoundingClientRect()) && inside(s.querySelector('.kr-crate__label').getBoundingClientRect())
                    ? '' : 'sleeve ' + s.style.getPropertyValue('--i'); }""")
            if got:
                cut.append(got)
        rep.check(scope, "each sleeve Tab reaches is in view with its label", not cut, ", ".join(cut))
        page.close()
    context.close()


def check_print(browser, base, rep):
    """A post printed from the dark theme: the opener's title prints, and
    headings print in ink. Pins: the print sheet hiding the bare <header>
    element (which is what the post opener is), so the title vanished from
    paper; and the dark theme's pale headings printed pale on white."""
    context = site_context(browser, base, "dark", DESKTOP)
    scope = f"{PIN_POST} print"
    page, _ = open_page(context, base, PIN_POST, rep, scope,
                        "!!document.querySelector('.kr-opener__title') && !!document.querySelector('.blog-post h2')")
    if page:
        page.emulate_media(media="print")
        got = page.evaluate("""() => {
            const t = document.querySelector('.kr-opener__title'), r = t.getBoundingClientRect();
            const h = [...document.querySelectorAll('.blog-post h2')].find(e => !e.closest('.kr-post-end'));
            return {title: r.width > 0 && r.height > 0 && getComputedStyle(t).visibility !== 'hidden',
                    h2: getComputedStyle(h).color};
        }""")
        rep.check(scope, "the opener's title prints", got["title"], got)
        ink = [int(v) for v in re.findall(r"\d+", got["h2"])[:3]]
        rep.check(scope, "h2 prints in ink", contrast_ratio(tuple(ink), (255, 255, 255)) >= 4.5, got["h2"])
        page.close()
    context.close()


def keyboard_focus(page, js_element):
    """Give an element keyboard focus, so :focus-visible matches: focus it
    from script, step back one stop and return with a real Tab."""
    page.evaluate(f"(() => {{ const e = {js_element}; e.scrollIntoView({{block: 'center', behavior: 'instant'}}); e.focus(); }})()")
    page.keyboard.press("Shift+Tab")
    page.keyboard.press("Tab")


def check_post_reach(browser, base, rep):
    """What a post offers beside its text can be reached without a mouse,
    and a citation can be read on a touch screen without leaving the
    sentence. Pins: from 1240px the contents lived only in the fixed rail,
    appended after the footer and hidden by the time Tab got there (no
    stop in 200 presses); from 992 to 1359px the share rail was built the
    same way; a jargon card showed on :hover only, on an <abbr> that was
    no Tab stop, and one shown on focus has to clear with Escape (WCAG
    1.4.13); on a phone a tap on [1] jumped thousands of pixels into
    the reference list; and a printed post lost its FAQ answers. Also
    that the only part so far of a series names it (the series line was
    drawn from the second part on)."""
    scope = f"{READING_POST} reach"
    # The series line fills in from posts.json; the pager is in the end
    # band, which is completed when the end is near.
    ready = "!!document.querySelector('.kr-toc-mobile') && !!document.querySelector('.blog-post abbr')"
    context = site_context(browser, base, "light", DESKTOP)
    page, sink = open_page(context, base, READING_POST, rep, scope, ready)
    if page:
        page.evaluate(NEAR_END)
        wait_until(page, "!!document.querySelector('.post-pagination a')", PAGE_BUDGET_MS)
        page.evaluate("scrollTo(0, 0)")
        line = page.evaluate("(document.querySelector('.kr-series') || {}).textContent || ''")
        rep.check(scope, "a series' only part names its series", "Part 1" in line, line or "no series line")
        keyboard_focus(page, "[...document.querySelectorAll('.blog-post .blog-meta a')].pop()")
        reached = None
        for _ in range(TOC_TAB_SLACK):
            page.keyboard.press("Tab")
            if page.evaluate("!!document.activeElement.closest('.kr-toc-mobile')"):
                reached = page.evaluate("""() => { const r = document.querySelector('.kr-toc-mobile').getBoundingClientRect();
                    return [Math.round(r.width), Math.round(r.height)]; }""")
                break
        rep.check(scope, f"Tab reaches the contents at 1440 within {TOC_TAB_SLACK} presses, drawn",
                  bool(reached) and reached[0] > 100, reached)
        abbrs = page.evaluate("[...document.querySelectorAll('.blog-post abbr')].map(a => a.tabIndex)")
        rep.check(scope, "every jargon term is a Tab stop", abbrs and min(abbrs) >= 0, abbrs)
        keyboard_focus(page, "document.querySelector('.blog-post abbr')")
        page.wait_for_timeout(350)
        card = page.evaluate("""() => { const a = document.activeElement;
            return a.tagName === 'ABBR' ? getComputedStyle(a, '::before').opacity : 'focus on ' + a.tagName; }""")
        rep.check(scope, "a focused term shows its card", card == "1", card)
        page.keyboard.press("Escape")
        page.wait_for_timeout(350)
        card = page.evaluate("""() => { const a = document.activeElement;
            return a.tagName === 'ABBR' ? getComputedStyle(a, '::before').opacity : 'focus on ' + a.tagName; }""")
        rep.check(scope, "Escape puts the card away, focus staying on the term", card == "0", card)
        page.emulate_media(media="print")
        page.evaluate("window.dispatchEvent(new Event('beforeprint'))")
        opened = page.evaluate("[...document.querySelectorAll('.faq-item')].map(d => d.open)")
        page.evaluate("window.dispatchEvent(new Event('afterprint'))")
        closed = page.evaluate("[...document.querySelectorAll('.faq-item')].map(d => d.open)")
        rep.check(scope, "print opens every FAQ answer, and closes them after",
                  opened and all(opened) and not any(closed), {"print": opened, "after": closed})
        rep.console_errors(scope, sink)
        page.close()
    context.close()

    context = site_context(browser, base, "light", (1200, 900))
    page, sink = open_page(context, base, READING_POST, rep, scope, ready)
    if page:
        # The rail is drawn by js/post-end.js, which arrives once the page is
        # idle at this width.
        wait_until(page, "!!document.querySelector('.kr-share-rail')", PAGE_BUDGET_MS)
        # The last Tab stop in the text before the rail.
        keyboard_focus(page, """(() => {
            const rail = document.querySelector('.kr-share-rail');
            const stops = [...document.querySelectorAll('.blog-post :is(a[href], button, summary, [tabindex="0"])')]
                .filter(e => e.compareDocumentPosition(rail) & Node.DOCUMENT_POSITION_FOLLOWING)
                .filter(e => e.getClientRects().length && !e.closest('details:not([open]) > :not(summary)'));
            return stops.pop();
        })()""")
        page.keyboard.press("Tab")
        next_frames(page)
        got = page.evaluate("""() => { const a = document.activeElement, r = a.closest('.kr-share-rail');
            return r ? [a.getAttribute('aria-label'), getComputedStyle(r).visibility] : [a.className, null]; }""")
        rep.check(scope, "Tab reaches the share rail at 1200, shown", got[1] == "visible", got)
        rep.console_errors(scope, sink)
        page.close()
    context.close()

    context = site_context(browser, base, "light", (390, 844), has_touch=True, is_mobile=True)
    page, sink = open_page(context, base, READING_POST, rep, scope, "!!document.querySelector('.cite-preview')")
    if page:
        page.evaluate("document.querySelector('a.cite-ref').scrollIntoView({block: 'center', behavior: 'instant'})")
        next_frames(page)
        before = page.evaluate("scrollY")
        page.locator("a.cite-ref").first.tap()
        next_frames(page)
        got = page.evaluate("""() => ({hash: location.hash, y: scrollY,
            card: !!document.querySelector('.cite-preview.is-visible .cite-preview__go')})""")
        rep.check(scope, "a tapped citation shows its card and stays put",
                  got["card"] and not got["hash"] and abs(got["y"] - before) < 2, got)
        rep.console_errors(scope, sink)
        page.close()
    context.close()


def check_code_blocks(browser, base, rep):
    """Each code block's Copy button is over its own block's top right
    corner and clear of the first line, and an open listing scrolls
    inside a window of at most 70vh. Pins: at 320 the bar's floated
    "Hide code" dropped below the wrapped title and hung beside the
    listing, which (a scroller, so it keeps clear of floats) lost that
    width and left the button 69px off its corner, over the page; the
    button sat on the end of the first line, which the code scrolls
    under; the palette.js listing opened 12,000px tall."""
    facts = """() => [...document.querySelectorAll('.blog-post .kr-code')].map(w => {
        const pre = w.querySelector(':scope > pre'), b = w.querySelector(':scope > .kr-code-copy');
        if (!pre || !b) return {missing: true};
        const p = pre.getBoundingClientRect(), r = b.getBoundingClientRect(), ww = w.getBoundingClientRect();
        const pad = parseFloat(getComputedStyle(pre).paddingTop);
        return {inset: Math.round(p.right - r.right), narrowed: Math.round(ww.width - p.width),
                clear: r.bottom <= p.top + pad, height: Math.round(p.height),
                listing: !!w.closest('details.code-example')};
    })"""
    for size in ((320, 640), DESKTOP):
        scope = f"{CODE_POST} @{size[0]}"
        context = site_context(browser, base, "light", size)
        page, sink = open_page(context, base, CODE_POST, rep, scope,
                               "!!document.querySelector('.kr-code-copy')")
        if page:
            page.evaluate("document.querySelectorAll('.blog-post details.code-example').forEach(d => { d.open = true; })")
            next_frames(page)
            blocks = page.evaluate(facts)
            lo, hi = CODE_COPY_INSET
            rep.check(scope, "every code block has its Copy button, in its own corner",
                      blocks and all(not b.get("missing") and b["narrowed"] <= 1 and lo <= b["inset"] <= hi
                                     for b in blocks), blocks)
            rep.check(scope, "the code starts below the Copy button",
                      blocks and all(b.get("clear") for b in blocks), blocks)
            limit = round(size[1] * 0.7) + 2
            rep.check(scope, f"an open listing is at most {limit}px tall",
                      all(b.get("height", 0) <= limit for b in blocks if b.get("listing")), blocks)
            rep.console_errors(scope, sink)
            page.close()
        context.close()


def check_desktop_geometry(browser, base, rep):
    """At 1440x900: the blog's first post starts above BLOG_FIRST_CARD_MAX,
    the gallery grid starts on the first screen, two long posts keep a
    median measure of at most MEASURE_MAX_CPL characters a line, nothing
    runs past the right edge, and the header is transparent at the top of
    a post, over its photograph. Pins: the listing's banner and filters
    pushing every post below the fold; a 90-character measure on wide
    screens; the dark theme's solid nav bar covering the opener."""
    context = site_context(browser, base, "dark", DESKTOP)
    for path, ready, js, limit, what in (
            ("blog.html", "document.querySelectorAll('#blog-grid .single-post-area').length >= 3",
             "document.querySelector('#blog-grid .single-post-area').getBoundingClientRect().top",
             BLOG_FIRST_CARD_MAX, "first post starts above"),
            ("gallery.html", "document.querySelectorAll('#gallery-grid .single_gallery_item').length >= 3",
             "document.querySelector('#gallery-grid').getBoundingClientRect().top",
             GALLERY_GRID_TOP_MAX, "grid starts above")):
        scope = f"{path} @{DESKTOP[0]}"
        page, _ = open_page(context, base, path, rep, scope, ready)
        if page:
            top = page.evaluate(js)
            rep.check(scope, f"{what} {limit}px", top < limit, f"{top:.0f}px")
            check_overflow(page, scope, rep)
            page.close()
    for path in (PIN_POST, PIN_POST_2):
        scope = f"{path} @{DESKTOP[0]}"
        page, _ = open_page(context, base, path, rep, scope,
                            "document.fonts.status === 'loaded' && !!document.querySelector('.blog-post > p')")
        if not page:
            continue
        cpl = page.evaluate(MEASURE_CPL)
        rep.check(scope, f"median measure at most {MEASURE_MAX_CPL} characters",
                  cpl is not None and cpl <= MEASURE_MAX_CPL, cpl)
        check_overflow(page, scope, rep)
        if path == PIN_POST:
            solid = page.evaluate(SOLID_HEADER)
            rep.check(scope, "header is transparent over the opener at the top", not solid, solid[:3])
        page.close()
    context.close()


# The median characters a line across a post's own paragraphs: each
# paragraph's content width over the average advance of its own text set
# on one line in its own font. Paragraphs shorter than two lines say
# nothing about the measure and are left out.
MEASURE_CPL = """() => {
    const probe = document.createElement('span');
    probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;left:-99999px';
    document.body.appendChild(probe);
    const out = [];
    for (const p of document.querySelectorAll('.blog-post > p')) {
        const text = p.textContent.replace(/\\s+/g, ' ').trim();
        const cs = getComputedStyle(p);
        const width = p.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        if (text.length < 160 || !width) continue;
        probe.style.font = cs.font;
        probe.style.letterSpacing = cs.letterSpacing;
        probe.style.wordSpacing = cs.wordSpacing;
        probe.textContent = text;
        const advance = probe.getBoundingClientRect().width / text.length;
        if (advance && probe.getBoundingClientRect().width > width * 2) out.push(width / advance);
    }
    probe.remove();
    out.sort((a, b) => a - b);
    return out.length ? Math.round(out[Math.floor(out.length / 2)] * 10) / 10 : null;
}"""

# Elements in the site header that paint a solid colour across most of
# its width at the top of the page. A gradient scrim is allowed (it fades
# to nothing); a background colour with any real opacity is not.
SOLID_HEADER = """() => {
    window.scrollTo({top: 0, behavior: 'instant'});
    const header = document.querySelector('#header-section') || document.querySelector('.header-area');
    if (!header) return ['no header'];
    const width = header.getBoundingClientRect().width;
    const out = [];
    for (const el of [header, ...header.querySelectorAll('*')]) {
        const cs = getComputedStyle(el), r = el.getBoundingClientRect();
        if (cs.display === 'none' || cs.visibility === 'hidden' || r.width < width * 0.5 || r.height < 20) continue;
        const m = cs.backgroundColor.match(/rgba?\\(([^)]+)\\)/);
        const alpha = m ? (m[1].split(/[ ,/]+/).filter(Boolean)[3] ?? 1) : 0;
        if (Number(alpha) > 0.05)
            out.push(el.tagName.toLowerCase() + '.' + [...el.classList].slice(0, 2).join('.') + ' ' + cs.backgroundColor);
    }
    return out;
}"""


def check_contrast(browser, base, rep):
    """Named text (CONTRAST_TARGETS) clears WCAG AA on CONTRAST_PAGES in
    both themes. The ground is found by walking up from the text until an
    opaque background colour; when the walk meets a photograph first (an
    ancestor or its ::before/::after with a background image, or one of
    PHOTO_GROUNDS), the ground is read from pixels instead: the page is
    screenshotted once as it is and once with the text made transparent,
    the pixels that changed are the letters, and the ground is the
    GROUND_PERCENTILE of the transparent shot under them. Pins, among
    others: the light theme's stone eyebrow on the homepage's dark photo
    band, the homepage promo button in ink on a dark photograph, and
    light-theme links set in ink rather than the link colour."""
    for theme in THEMES:
        context = site_context(browser, base, theme, DESKTOP, reduced_motion="reduce")
        for path in CONTRAST_PAGES:
            scope = f"{path} {theme}"
            page, _ = open_page(context, base, path, rep, scope, "document.readyState === 'complete'")
            if not page:
                continue
            let_network_settle(page)
            low = []
            items = page.evaluate(CONTRAST_COLLECT, {
                "targets": [list(t) for t in CONTRAST_TARGETS], "photo": PHOTO_GROUNDS,
                "sample": CONTRAST_SAMPLE})
            for item in items:
                fg = tuple(item["fg"])
                ground = tuple(item["bg"]) if item["bg"] else pixel_ground(page, item["id"], fg)
                if ground is None:
                    continue
                ratio = contrast_ratio(fg, ground)
                need = 3.0 if item["large"] else 4.5
                if ratio < need:
                    low.append(f"{item['kind']} '{item['text']}' {ratio:.2f}:1 < {need:g}"
                               f" ({'photo' if not item['bg'] else 'on ' + str(ground)})")
            rep.check(scope, f"contrast of {len(items)} named elements", items and not low,
                      "; ".join(low[:4]) if low else "nothing measured")
            page.close()
        context.close()


# For each (kind, selector) in targets: up to `sample` visible matches with
# text, each with its text colour, whether it is large, and either its
# ground (the composite of the translucent backgrounds above the first
# opaque one) or, when a photograph lies beneath, an id to judge by pixels.
CONTRAST_COLLECT = """({targets, photo, sample}) => {
    const rgba = s => { const m = (s || '').match(/rgba?\\(([^)]+)\\)/); if (!m) return null;
        const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
        return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; };
    const over = (top, under) => top.slice(0, 3).map((c, i) => c * top[3] + under[i] * (1 - top[3]));
    const image = (el, pseudo) => { const cs = getComputedStyle(el, pseudo);
        return (!pseudo || (cs.content !== 'none' && cs.content !== 'normal')) && cs.backgroundImage !== 'none'; };
    const shown = el => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
        return r.width > 2 && r.height > 2 && cs.visibility !== 'hidden'
            && !el.closest('[inert], [aria-hidden=true], .kr-offstage:not(.is-visible)')
            && el.checkVisibility({opacityProperty: true}) && (el.innerText || '').trim(); };
    const out = [];
    let n = 0;
    for (const [kind, selector] of targets) {
        let taken = 0;
        for (const el of document.querySelectorAll(selector)) {
            if (taken >= sample) break;
            if (!shown(el)) continue;
            taken++;
            const cs = getComputedStyle(el);
            const layers = [];
            let photographic = false;
            // An image paints above its own element's colour, so it is
            // tested first; an opaque colour nearer the text still wins.
            for (let a = el; a; a = a.parentElement) {
                if (a.matches(photo) || image(a) || image(a, '::before') || image(a, '::after')) {
                    photographic = true; break; }
                const c = rgba(getComputedStyle(a).backgroundColor);
                if (c && c[3] > 0) layers.push(c);
                if (c && c[3] >= 0.999) break;
            }
            let bg = null;
            if (!photographic) {
                bg = [255, 255, 255];
                for (let i = layers.length - 1; i >= 0; i--) bg = over(layers[i], bg);
            }
            const id = el.dataset.krContrast || String(++n);
            if (photographic) el.dataset.krContrast = id;
            const size = parseFloat(cs.fontSize), weight = parseInt(cs.fontWeight, 10) || 400;
            out.push({kind, id, text: el.innerText.trim().replace(/\\s+/g, ' ').slice(0, 32),
                      fg: rgba(cs.color).slice(0, 3), bg: bg && bg.map(Math.round),
                      large: size >= 24 || (size >= 18.66 && weight >= 700)});
        }
    }
    return out;
}"""

VISIBLE_BOX = """id => {
    const r = document.querySelector(`[data-kr-contrast="${id}"]`).getBoundingClientRect();
    const x = Math.max(0, r.left), y = Math.max(0, r.top);
    return {x, y, width: Math.min(innerWidth, r.right) - x, height: Math.min(innerHeight, r.bottom) - y};
}"""


def pixel_ground(page, item_id, fg):
    """The ground under an element's letters, read from pixels (see
    check_contrast), as a relative luminance (contrast_ratio takes one in
    place of a colour). None when the element cannot be brought on screen
    (a carousel slide, say)."""
    from PIL import Image, ImageChops  # the smoke job installs Pillow

    page.evaluate(f"document.querySelector('[data-kr-contrast=\"{item_id}\"]')"
                  ".scrollIntoView({block: 'center', behavior: 'instant'})")
    next_frames(page)
    box = page.evaluate(VISIBLE_BOX, item_id)
    if box["width"] < 2 or box["height"] < 2:
        return None
    shown = Image.open(io.BytesIO(page.screenshot(clip=box))).convert("RGB")
    page.evaluate("""id => { const s = document.createElement('style'); s.id = 'kr-contrast-hide';
        const sel = `[data-kr-contrast="${id}"], [data-kr-contrast="${id}"] *`;
        s.textContent = sel + '{color:transparent!important;-webkit-text-fill-color:transparent!important;'
            + 'text-shadow:none!important;text-decoration-color:transparent!important;transition:none!important}';
        document.head.appendChild(s); }""", item_id)
    next_frames(page)
    bare = Image.open(io.BytesIO(page.screenshot(clip=box))).convert("RGB")
    page.evaluate("document.getElementById('kr-contrast-hide').remove()")
    diff = ImageChops.difference(shown, bare).convert("L")
    letters = [i for i, d in enumerate(_pixels(diff)) if d > 24]
    pixels = _pixels(bare)
    under = [relative_luminance(pixels[i]) for i in letters] or [relative_luminance(p) for p in pixels]
    under.sort()
    light_text = relative_luminance(fg) > 0.18
    at = GROUND_PERCENTILE if light_text else 1 - GROUND_PERCENTILE
    return under[min(len(under) - 1, int(len(under) * at))]


def _pixels(image):
    """An image's pixel values in reading order (Pillow 12 renamed the call)."""
    flat = getattr(image, "get_flattened_data", None)
    return list(flat() if flat else image.getdata())


# Controls whose fill the check judges, and the states it forces on all
# of them at once (CDP's CSS.forcePseudoState; no pointer, no Tab).
FILL_CONTROLS = "a, button, summary, [role=button], label, .btn"
FILL_STATES = ((), ("hover",), ("focus", "focus-visible"))


def check_fill_contrast(browser, base, rep):
    """Text on a fill of its own (a button, a pill, a count chip, a badge)
    clears AA against that fill on every tracked page and post, in both
    themes, at rest, hovered and focused. The fill is the first background
    colour or gradient above the text, counted only when the text's own
    element or its control paints it; a gradient is judged at its worst
    stop. Pins the debt simulator's call to action: a one-off button class
    set white on a red gradient at (0,1,0), and the post's link colour
    (.blog-post a, 0,1,1) and the dark theme's (0,1,1) outranked it, so
    the label was red on red in both themes. The skip link was red on its
    blue in the dark theme the same way. A link that looks like a button
    is a .kr-btn (DESIGN-SYSTEM.md, "Buttons").

    At rest the same pass judges every other text against the surface
    beneath it (SURFACE_COLLECT). Pins coloured type on cards and panels:
    a demo's series colours used for words on its white panel (amber at
    2.2:1, the constraint table's green at 2.8:1), the infographic's stat
    numbers on cards washed in their own accent, the review stars at 2:1,
    the map's attribution links on Leaflet's pale strip over dark tiles,
    and captions and attributions faded with opacity below 4.5:1. A text
    colour taken from a demo palette is that colour mixed toward
    --viz-ink; fade type with colour, never opacity."""
    pages = sweep_pages() + [p.relative_to(ROOT).as_posix() for p in sitelib.tracked_posts()]
    for theme in THEMES:
        context = site_context(browser, base, theme, DESKTOP, reduced_motion="reduce")
        for path, page, sink in open_ahead(context, base, pages, SWEEP_AHEAD):
            scope = f"{path} {theme}"
            wait_until(page, "document.readyState === 'complete'", PAGE_BUDGET_MS)
            let_network_settle(page)
            low = {}
            cdp = context.new_cdp_session(page)
            cdp.send("DOM.enable")
            cdp.send("CSS.enable")
            # Transitions off, so a forced state paints its end colours at once.
            page.add_style_tag(content="*, *::before, *::after { transition: none !important; }")
            page.evaluate(FILL_MARK, FILL_CONTROLS)
            root = cdp.send("DOM.getDocument", {"depth": -1, "pierce": False})["root"]["nodeId"]
            nodes = cdp.send("DOM.querySelectorAll", {"nodeId": root, "selector": "[data-kr-fill]"})["nodeIds"]
            for state in FILL_STATES:
                for node in nodes:
                    cdp.send("CSS.forcePseudoState", {"nodeId": node, "forcedPseudoClasses": list(state)})
                next_frames(page)
                for item in page.evaluate(FILL_COLLECT, {"controls": FILL_CONTROLS, "onlyControls": bool(state)}):
                    key = (item["el"], item["text"])
                    if key not in low:
                        low[key] = (f"{item['el']} '{item['text']}' {':'.join(state[-1:]) or 'rest'}"
                                    f" {item['ratio']:.2f}:1 < {item['need']:g} ({item['fg']} on {item['ground']})")
            for node in nodes:
                cdp.send("CSS.forcePseudoState", {"nodeId": node, "forcedPseudoClasses": []})
            cdp.detach()
            rep.check(scope, f"text on fills, at rest; {len(nodes)} kinds of control hovered and focused",
                      not low, "; ".join(list(low.values())[:4]))
            next_frames(page)
            under = {}
            for item in page.evaluate(SURFACE_COLLECT, {"controls": FILL_CONTROLS, "photo": PHOTO_GROUNDS}):
                under.setdefault((item["el"], item["text"]), f"{item['el']} '{item['text']}' {item['ratio']:.2f}:1"
                                 f" < {item['need']:g} ({item['fg']} on {item['ground']})")
            rep.check(scope, "text on surfaces, at rest", not under,
                      "; ".join(list(under.values())[:4])
                      + (f" (+{len(under) - 4} more)" if len(under) > 4 else ""))
            page.close()
        context.close()


# One control of each kind (its tag and classes, its parent's and its
# grandparent's) is forced into each state, so the book wall's hundreds of
# identical cover links cost one CDP call per state, not hundreds.
FILL_MARK = """controls => { const kinds = new Set();
    const kind = n => n ? n.tagName + '.' + [...n.classList].sort().join('.') : '';
    for (const el of document.querySelectorAll(controls)) {
        const k = [el, el.parentElement, el.parentElement && el.parentElement.parentElement].map(kind).join('>');
        if (!kinds.has(k)) { kinds.add(k); el.setAttribute('data-kr-fill', ''); } } }"""

# Each visible element with text of its own whose first fill (a background
# colour that is not transparent, or a gradient) is painted by the element
# or by something inside its control, and whose text fails against it. A
# url() image above the fill hands the element to check_contrast. The fill
# is composed over what lies beneath it, up to the first opaque colour; a
# gradient's worst stop is the ground. Text drawn outside its fill's box
# (a bar chart's value printed above its bar) is not on it.
FILL_COLLECT = """({controls, onlyControls}) => {
    // rgb() and rgba(), and color(srgb ...), which is what color-mix() computes to.
    const COLOUR = /rgba?\\([^)]+\\)|color\\(srgb [^)]+\\)/g;
    const rgba = s => { const m = (s || '').match(/(rgba?|color)\\(([^)]+)\\)/); if (!m) return null;
        const p = m[2].replace('srgb', '').split(/[ ,/]+/).filter(Boolean).map(Number);
        const k = m[1] === 'color' ? 255 : 1;
        return [p[0] * k, p[1] * k, p[2] * k, p.length > 3 ? p[3] : 1]; };
    const over = (top, under) => top.slice(0, 3).map((c, i) => c * top[3] + under[i] * (1 - top[3]));
    const lin = v => (v /= 255) <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    const lum = c => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    const clipText = s => s.backgroundClip === 'text' || s.webkitBackgroundClip === 'text';
    const describe = n => n.tagName.toLowerCase() + [...n.classList].map(c => '.' + c).join('');
    const out = [];
    for (const el of document.querySelectorAll('body *')) {
        if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
        const control = el.closest(controls);
        if (onlyControls && !(control && control.hasAttribute('data-kr-fill'))) continue;
        const cs = getComputedStyle(el);
        if (clipText(cs) || el.closest('svg, canvas, [aria-hidden=true]')) continue;
        const box = el.getBoundingClientRect();
        if (box.width < 2 || box.height < 2 || !el.checkVisibility({opacityProperty: true, visibilityProperty: true})) continue;
        const fg = rgba(cs.webkitTextFillColor) || rgba(cs.color);
        if (!fg || fg[3] === 0) continue;
        let fill = null, layers = [], stops = null, photo = false;
        for (let a = el; a; a = a.parentElement) {
            const s = getComputedStyle(a), image = s.backgroundImage;
            if (image !== 'none' && !clipText(s)) {
                if (/url\\(/.test(image)) { photo = true; break; }
                // An underline drawn as a gradient a pixel or two tall is not a fill.
                if (/gradient/.test(image) && !/(^|\\s)[0-3]px/.test(s.backgroundSize)) {
                    stops = (image.match(COLOUR) || []).map(rgba).filter(c => c[3] > 0.5);
                    if (stops.length) { fill = fill || a; break; }
                    stops = null;
                }
            }
            const c = rgba(s.backgroundColor);
            if (c && c[3] > 0) { layers.push(c); fill = fill || a; }
            if (c && c[3] >= 0.999) break;
        }
        if (photo || !fill || !(fill === el || (control && control.contains(fill)))) continue;
        const r = fill.getBoundingClientRect(), x = box.left + box.width / 2, y = box.top + box.height / 2;
        if (x < r.left || x > r.right || y < r.top || y > r.bottom) continue;
        let worst = Infinity, ground = null;
        for (const under of stops || [[255, 255, 255, 1]]) {
            let g = under.slice(0, 3);
            for (let i = layers.length - 1; i >= 0; i--) g = over(layers[i], g);
            const q = ratio(fg[3] < 1 ? over(fg, g) : fg.slice(0, 3), g);
            if (q < worst) { worst = q; ground = g; }
        }
        const size = parseFloat(cs.fontSize), weight = parseInt(cs.fontWeight, 10) || 400;
        const need = size >= 24 || (size >= 18.66 && weight >= 700) ? 3 : 4.5;
        if (worst < need) out.push({el: describe(el), text: el.textContent.trim().replace(/\\s+/g, ' ').slice(0, 32),
            fg: cs.color, ground: 'rgb(' + ground.map(Math.round).join(', ') + ')', ratio: worst, need});
    }
    return out;
}"""


# Each visible element with text of its own that check_fill_contrast does
# not judge (no fill of its own or its control's), against the surface
# beneath it: the composite of every background under the text, read up
# the ancestors to the first opaque one. Counted on the way: a tint a
# pseudo-element paints under its element's content (z-index below 0,
# covering the box: a card washed in its accent), and the opacity of every
# ancestor, which fades the text into what lies under it. A box the text
# is drawn outside of paints nothing under it (a bar's value above the
# bar, a long line in a code block scrolled past its frame); the point
# tested is near the start of the text, which is on screen in a scroller.
# Skipped, as having no ground this can read: text over a photograph (a
# url() image, PHOTO_GROUNDS: check_contrast reads those from pixels), in
# a fixed or sticky bar the page scrolls under (the header over the
# opener), and disabled controls (WCAG exempts them). Text of symbols
# alone (rating stars, arrows) is a mark and needs 3:1.
SURFACE_COLLECT = """({controls, photo}) => {
    const COLOUR = /rgba?\\([^)]+\\)|color\\(srgb [^)]+\\)/g;
    const rgba = s => { const m = (s || '').match(/(rgba?|color)\\(([^)]+)\\)/); if (!m) return null;
        const p = m[2].replace('srgb', '').split(/[ ,/]+/).filter(Boolean).map(Number);
        const k = m[1] === 'color' ? 255 : 1;
        return [p[0] * k, p[1] * k, p[2] * k, p.length > 3 ? p[3] : 1]; };
    const over = (top, under) => top.slice(0, 3).map((c, i) => c * top[3] + under[i] * (1 - top[3]));
    const lin = v => (v /= 255) <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    const lum = c => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    const clipText = s => s.backgroundClip === 'text' || s.webkitBackgroundClip === 'text';
    const describe = n => n.tagName.toLowerCase() + [...n.classList].map(c => '.' + c).join('');
    const tint = (a, r) => { const found = [];
        for (const p of ['::before', '::after']) { const s = getComputedStyle(a, p);
            if (s.content === 'none' || s.content === 'normal' || !/absolute|fixed/.test(s.position)) continue;
            if (!(parseInt(s.zIndex, 10) < 0)) continue;
            if (parseFloat(s.width) < r.width * 0.9 || parseFloat(s.height) < r.height * 0.9) continue;
            const c = rgba(s.backgroundColor);
            if (c && c[3] > 0) found.push([c[0], c[1], c[2], c[3] * parseFloat(s.opacity)]); }
        return found; };
    const out = [];
    for (const el of document.querySelectorAll('body *')) {
        if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
        if (el.closest('svg, canvas, [aria-hidden=true], [inert],'
                       + ' .kr-offstage:not(.is-visible), :disabled, [aria-disabled=true], .disabled, .leaflet-disabled')
            || el.closest(photo)) continue;
        const cs = getComputedStyle(el);
        if (clipText(cs)) continue;
        const box = el.getBoundingClientRect();
        if (box.width < 2 || box.height < 2 || !el.checkVisibility({opacityProperty: true, visibilityProperty: true})) continue;
        const fg = rgba(cs.webkitTextFillColor) || rgba(cs.color);
        if (!fg || fg[3] === 0) continue;
        const control = el.closest(controls);
        const x = box.left + Math.min(8, box.width / 2), y = box.top + box.height / 2;
        let fill = null, layers = [], stops = null, unreadable = false, fade = 1;
        for (let a = el; a; a = a.parentElement) {
            const s = getComputedStyle(a), image = s.backgroundImage, r = a.getBoundingClientRect();
            const page = a === document.body || a === document.documentElement;
            if (!page && (x < r.left || x > r.right || y < r.top || y > r.bottom)) {
                if (/fixed|sticky/.test(s.position)) { unreadable = true; break; }
                fade *= parseFloat(s.opacity);
                continue;
            }
            for (const t of tint(a, r)) { layers.push(t); fill = fill || a; }
            if (image !== 'none' && !clipText(s)) {
                if (/url\\(/.test(image)) { unreadable = true; break; }
                if (/gradient/.test(image) && !/(^|\\s)[0-3]px/.test(s.backgroundSize)) {
                    stops = (image.match(COLOUR) || []).map(rgba).filter(c => c[3] > 0.5);
                    if (stops.length) { fill = fill || a; break; }
                    stops = null;
                }
            }
            const c = rgba(s.backgroundColor);
            if (c && c[3] > 0) { layers.push(c); fill = fill || a; }
            if (c && c[3] >= 0.999) break;
            if (/fixed|sticky/.test(s.position)) { unreadable = true; break; }
            fade *= parseFloat(s.opacity);
        }
        if (unreadable || (fill && (fill === el || (control && control.contains(fill))))) continue;
        const ink = [fg[0], fg[1], fg[2], fg[3] * fade];
        let worst = Infinity, ground = null;
        for (const under of stops || [[255, 255, 255, 1]]) {
            let g = under.slice(0, 3);
            for (let i = layers.length - 1; i >= 0; i--) g = over(layers[i], g);
            const q = ratio(ink[3] < 1 ? over(ink, g) : ink.slice(0, 3), g);
            if (q < worst) { worst = q; ground = g; }
        }
        const text = el.textContent.trim().replace(/\\s+/g, ' ');
        const size = parseFloat(cs.fontSize), weight = parseInt(cs.fontWeight, 10) || 400;
        const mark = !/[\\p{L}\\p{N}]/u.test(text);
        const need = mark || size >= 24 || (size >= 18.66 && weight >= 700) ? 3 : 4.5;
        if (worst < need) out.push({el: describe(el), text: text.slice(0, 32), fg: cs.color,
            ground: 'rgb(' + ground.map(Math.round).join(', ') + ')', ratio: worst, need});
    }
    return out;
}"""


class LiveTokens:
    """Every class and id seen in a live DOM during the run, with the first
    page each class was seen on, for check_live_classes; the posts' own
    again in `posts`, since they load a cut of the stylesheet."""

    JS = """() => { const c = new Set(), i = new Set();
        for (const el of document.querySelectorAll('*')) {
            for (const k of el.classList) c.add(k);
            if (el.id) i.add(el.id);
        }
        return [[...c], [...i]]; }"""

    def __init__(self, posts=True):
        self.classes, self.ids = {}, set()
        self.posts = LiveTokens(posts=False) if posts else None

    def add(self, page, scope):
        try:
            classes, ids = page.evaluate(self.JS)
            on_post = page.evaluate("!!document.querySelector('link[href*=\"style.post.min.css\"]')")
        except Exception:  # noqa: BLE001 - a closed or crashed page adds nothing
            return
        for seen in [self, self.posts] if on_post else [self]:
            for c in classes:
                seen.classes.setdefault(c, scope)
            seen.ids.update(ids)


def _selectors(css):
    """Every selector in a minified stylesheet, through grouping at-rules.
    Uses the pruner's own tokenizer, so this side splits a rule exactly as
    the build did."""
    found = set()
    for prelude, body, _text in css_prune._rules(css):
        head = prelude.strip()
        if body is None or not head:
            continue
        if head.startswith(css_prune.GROUPING_AT_RULES):
            found |= _selectors(body)
        elif not head.startswith("@"):
            found.update(css_prune.split_selectors(head))
    return found


def pruned_selectors(sheet):
    """Selectors the stylesheet sources define and `sheet`, a built one, lacks:
    style.css and every sheet it imports (those the build prunes), each
    minified as the build minifies it, less what the served file holds."""
    source = minify_css.SOURCE.read_text(encoding="utf-8")
    parts = [minify_css.IMPORT_RE.sub("", source)]
    parts += [(ROOT / imp).read_text(encoding="utf-8")
              for imp in minify_css.IMPORT_RE.findall(source)]
    defined = set()
    for part in parts:
        defined |= _selectors(minify_css.minify(minify_css.CHARSET_RE.sub("", part)))
    served = _selectors(sheet.read_text(encoding="utf-8"))
    return defined - served


def check_live_classes(tokens, rep):
    """A rule the pruner dropped although every class and id it names was
    on a page this run looked at. That is a class the scripts assemble
    where the pruner cannot read it (css_prune.py's module docstring), so
    the element renders unstyled; it happened to the hero's bounceInDown,
    which lost its animation for months. The fix is almost always to
    write the class out whole in the script, or to add it to
    RUNTIME_TOKENS in css_prune.py. The posts' cut is held to the classes
    seen on posts: one it lacks is in a script post_corpus() in
    minify_css.py takes for another page's."""
    if tokens.posts and tokens.posts.classes:
        check_live_classes(tokens.posts, rep)
    sheet = minify_css.TARGET if tokens.posts else minify_css.POST_TARGET
    live = css_prune.Usage(frozenset(tokens.classes), frozenset(tokens.ids), (), frozenset())
    corpus = css_prune.collect_usage(None if tokens.posts else minify_css.post_corpus())
    lost = sorted(s for s in pruned_selectors(sheet) if css_prune.selector_can_match(s, live))
    names = sorted({name for s in lost for kind, name in css_prune.SEL_TOKEN.findall(s)
                    if kind == "." and not corpus.has_class(name)})
    detail = ""
    if lost:
        # Named classes the corpus lacks are the runtime-only ones; if the
        # corpus has them all, the served file is simply an old build.
        why = ("assembled at runtime: " + ", ".join(f".{n} (on {tokens.classes.get(n, '?')})" for n in names[:5])
               if names else "every class is in the corpus, so the sheet is stale: run minify_css.py")
        detail = f"{len(lost)} selectors, e.g. {', '.join(lost[:3])}; {why}"
    rep.check(sheet.name, f"no rule lost for a class the {len(tokens.classes)} live classes use",
              not lost, detail)


# What every page shows in season: its decorations, all of them
# decoration (aria-hidden, no pointer events), and the colour switch.
SEASON_STATE = """() => {
    const decor = [...document.querySelectorAll('.kr-season-corner, .kr-season-leaves, .kr-season-patch, .kr-season-flyer, '
        + '.kr-season-track, .kr-season-fog, .kr-season-badge')];
    const fog = document.querySelector('.kr-season-fog');
    return {
        season: document.documentElement.dataset.season || null,
        webs: document.querySelectorAll('.kr-season-corner').length,
        leaves: document.querySelectorAll('.kr-season-leaves').length,
        patch: !!document.querySelector('.kr-footer .kr-season-patch'),
        fog: fog ? getComputedStyle(fog).display : 'none',
        loud: decor.filter(el => el.getAttribute('aria-hidden') !== 'true'
            || getComputedStyle(el).pointerEvents !== 'none').map(el => el.className),
    };
}"""


# What each season under test must show where it differs: its 404 title,
# its gallery subject (?tag=, and the pill's label; None for a season that
# picks its frames by place or not at all), whether its fog shows in the
# light theme ("none" too for a season without fog), its patch's burst
# class, its post track's mode (burn, fill or bits), and "ribbon": False
# for the four seasons, which have no holiday ribbon.
SEASONS_UNDER_TEST = {
    "halloween": {"lost": "This Page Has Passed Over", "tag": "spooky", "pill": "Spooky",
                  "light_fog": "none", "burst": "kr-season-puff", "track": "burn"},
    "fall": {"lost": "This Page Has Fallen", "tag": "autumn", "pill": "Autumn",
             "light_fog": "block", "burst": "kr-season-puff kr-season-puff--scatter kr-season-puff--leaves", "track": "bits", "ribbon": False},
    "winter": {"lost": "This Page Is Snowed In", "tag": "winter", "pill": "Winter",
               "light_fog": "block", "burst": "kr-season-puff kr-season-puff--scatter kr-season-puff--snow", "track": "bits", "ribbon": False},
    "spring": {"lost": "This Page Hasn't Sprouted", "tag": "spring", "pill": "Spring",
               "light_fog": "block", "dark_fog": "none", "burst": "kr-season-puff kr-season-puff--scatter kr-season-puff--petals",
               "track": "bits", "ribbon": False},
    "summer": {"lost": "This Page Has Gone on Holiday", "tag": "summer", "pill": "Summer",
               "light_fog": "block", "dark_fog": "none", "burst": "kr-season-puff kr-season-puff--scatter kr-season-puff--pollen",
               "track": "fill", "ribbon": False},
    "burns-night": {"lost": "This Page Has Gone Agley", "tag": None, "pill": None,
                    "light_fog": "none", "burst": "kr-season-puff kr-season-puff--steam", "track": "fill"},
    "st-andrews": {"lost": "This Page Is Lost in the Haar", "tag": None, "pill": None,
                   "light_fog": "block", "burst": "kr-season-puff kr-season-puff--scatter kr-season-puff--saltire", "track": "bits"},
    "hogmanay": {"lost": "This Page Missed the Bells", "tag": None, "pill": None,
                 "light_fog": "none", "dark_fog": "none", "burst": "kr-season-puff kr-season-puff--scatter kr-season-puff--streamers",
                 "track": "bits"},
    "bonfire-night": {"lost": "This Page Went Up in Smoke", "tag": None, "pill": None,
                      "light_fog": "block", "burst": "kr-season-puff kr-season-puff--scatter kr-season-puff--cinders", "track": "burn"},
    "may-the-fourth": {"lost": "This Isn't the Page You're Looking For", "tag": None, "pill": None,
                       "light_fog": "none", "burst": "kr-season-puff kr-season-puff--bolts", "track": "fill",
                       "map": False},
    "revenge-of-the-fifth": {"lost": "This Page Went Over to the Dark Side", "tag": None, "pill": None,
                             "light_fog": "none", "burst": "kr-season-puff kr-season-puff--bolts",
                             "track": "fill", "map": False},
    "diwali": {"lost": "No Lamp at This Door", "tag": None, "pill": None,
               "light_fog": "none", "burst": "kr-season-puff kr-season-puff--scatter kr-season-puff--sparks", "track": "bits",
               "map": False},
    "holi": {"lost": "This Page Has Gone Out to Play Holi", "tag": None, "pill": None,
             "light_fog": "block", "burst": "kr-season-puff kr-season-puff--gulal", "track": "fill", "map": False},
    "darwin-day": {"lost": "This Page Went Extinct", "tag": "animals", "pill": "Animals",
                   "light_fog": "block", "burst": "kr-season-puff kr-season-puff--scatter kr-season-puff--seeds", "track": "bits"},
    "pi-day": {"lost": "This Page Is Irrational", "tag": None, "pill": None,
               "light_fog": "none", "dark_fog": "none", "burst": "kr-season-puff kr-season-puff--digits",
               "track": "fill", "map": False},
    "world-book-day": {"lost": "This Page Has Been Torn Out", "tag": None, "pill": None,
                       "light_fog": "none", "dark_fog": "none", "burst": "kr-season-puff kr-season-puff--scatter kr-season-puff--pages",
                       "track": "bits", "map": False},
    "cat-day": {"lost": "The Cat Knocked This Page Off the Table", "tag": None, "pill": None,
                "light_fog": "none", "dark_fog": "none", "burst": "kr-season-puff kr-season-puff--hearts",
                "track": "bits", "map": False},
    "star-trek-day": {"lost": "This Page Has Boldly Gone", "tag": None, "pill": None,
                      "light_fog": "none", "dark_fog": "none", "burst": "kr-season-puff kr-season-puff--energize",
                      "track": "bits", "map": False},
    "womens-day": {"lost": "This Page Was Left Out of the History Books", "tag": None, "pill": None,
                   "light_fog": "none", "dark_fog": "none",
                   "burst": "kr-season-puff kr-season-puff--scatter kr-season-puff--sash", "track": "fill", "map": False},
    "firefly-day": {"lost": "This Page Is Lost in the Black", "tag": None, "pill": None,
                    "light_fog": "block", "burst": "kr-season-puff kr-season-puff--dust", "track": "fill", "map": False},
    "n7-day": {"lost": "This Page Went Through the Relay", "tag": None, "pill": None,
               "light_fog": "none", "burst": "kr-season-puff kr-season-puff--scatter kr-season-puff--holo",
               "track": "fill", "map": False},
    "hobbit-day": {"lost": "This Page Has Gone on an Adventure", "tag": "landscape", "pill": "Landscape",
                   "light_fog": "block", "dark_fog": "none", "burst": "kr-season-puff kr-season-puff--rings",
                   "track": "fill", "map": False},
}

TRACK_STATE = """async () => {
    // Scroll halfway through the post and let the page's own scroll job
    // set the bar (setting the bar by hand races that job); then the
    // track must agree with whatever the bar says.
    const bar = document.querySelector('.kr-progress-bar');
    const track = document.querySelector('.kr-season-track');
    const post = document.querySelector('.blog-post');
    if (!bar || !track || !post) return { missing: true };
    const top = post.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + post.offsetHeight / 2 - innerHeight / 2, behavior: 'instant' });
    for (let i = 0; i < 3; i++) await new Promise(r => requestAnimationFrame(r));
    await new Promise(r => setTimeout(r, 50));
    const m = /scaleX\\(([\\d.e-]+)\\)/.exec(bar.style.transform || '');
    const done = m ? parseFloat(m[1]) : null;
    const bits = [...track.querySelectorAll('.kr-season-track__bit')];
    const rest = /scaleX\\(([\\d.e-]+)\\)/.exec(track.querySelector('.kr-season-track__rest').style.transform || '');
    return { bar: getComputedStyle(bar).visibility, done,
             rest: rest ? parseFloat(rest[1]) : null,
             bits: bits.length,
             passed: bits.filter(b => b.classList.contains('kr-season-track__bit--passed')).length,
             expected: bits.filter((b, i) => done >= (i + 0.5) / bits.length).length };
}"""


MEMORIAL_BODY = re.compile(r"<body\b[^>]*\bdata-memorial\b")
# A post that dresses its own reading bar wears no season track.
DRESSED_BAR = re.compile(r"<div\b[^>]*\bclass=\"blog-post\"[^>]*\bdata-progress=")


def check_season(browser, base, rep):
    """Each season in SEASONS_UNDER_TEST, shown on purpose (see the module
    docstring), on the newest post that can wear one; and a memorial post
    (<body data-memorial>) wearing none while one is shown."""
    posts = json.loads((ROOT / "data" / "posts.json").read_text(encoding="utf-8"))
    urls = [p["url"] for p in posts if p.get("url", "").startswith("blog/")]
    memorial = [u for u in urls if MEMORIAL_BODY.search((ROOT / u).read_text(encoding="utf-8"))]
    dressed = [u for u in urls if DRESSED_BAR.search((ROOT / u).read_text(encoding="utf-8"))]
    post = next(u for u in urls if u not in memorial and u not in dressed)
    for key, want in SEASONS_UNDER_TEST.items():
        for theme in THEMES:
            context = site_context(browser, base, theme=theme)
            set_season(context, key)
            for path in ("about.html", post, "404.html", "index.html"):
                scope = f"{key} {path} {theme}"
                page, sink = open_page(context, base, path, rep, scope,
                                       "!!document.querySelector('.kr-season-patch')")
                if not page:
                    continue
                state = page.evaluate(SEASON_STATE)
                rep.check(scope, "html carries data-season", state["season"] == key, state)
                rep.check(scope, "a corner piece, leaves and the pumpkin patch",
                          state["webs"] >= 1 and state["leaves"] >= 1 and state["patch"], state)
                rep.check(scope, "every decoration is aria-hidden and takes no clicks",
                          not state["loud"], state["loud"])
                if path == post:
                    over = page.evaluate("""() => {
                        const text = document.querySelector('.blog-post');
                        if (!text) return ['no .blog-post'];
                        const t = text.getBoundingClientRect();
                        return [...document.querySelectorAll('.kr-season-corner, .kr-season-leaves, .kr-season-patch')]
                            .filter(el => getComputedStyle(el).display !== 'none')
                            .filter(el => { const r = el.getBoundingClientRect();
                                return r.width && r.left < t.right && r.right > t.left
                                    && r.top < t.bottom && r.bottom > t.top; })
                            .map(el => el.className);
                    }""")
                    rep.check(scope, "no decoration over the post's text", not over, over)
                    back = page.evaluate("""() => {
                        const layer = document.querySelector('.kr-season-backdrop');
                        const box = document.querySelector('#main-content-body .container');
                        if (!layer || !box) return null;
                        const b = box.getBoundingClientRect();
                        const items = [...layer.querySelectorAll('.kr-season-backdrop__item')];
                        return { items: items.length, hidden: layer.getAttribute('aria-hidden') === 'true',
                                 inert: getComputedStyle(layer).pointerEvents === 'none',
                                 over: items.filter(el => { const r = el.getBoundingClientRect();
                                     return r.right > b.left + 2 && r.left < b.right - 2; }).length };
                    }""")
                    rep.check(scope, "the backdrop's shapes sit in the margins, hidden and taking no clicks",
                              bool(back) and back["items"] > 0 and back["hidden"] and back["inert"]
                              and not back["over"], back)
                    track = page.evaluate(TRACK_STATE)
                    if want["track"] in ("burn", "fill"):
                        done = track.get("done") or 0
                        left = 1 - done if want["track"] == "burn" else done
                        rep.check(scope, f"the track stands in for the reading bar and {want['track']}s with it",
                                  track.get("bar") == "hidden" and track.get("done") is not None
                                  and 0 < track["done"] < 1 and abs(track["rest"] - left) < 0.01, track)
                    else:
                        rep.check(scope, "the track stands in for the reading bar and "
                                  "changes what the reader has passed",
                                  track.get("bar") == "hidden" and track.get("bits", 0) >= 6
                                  and 0 < track.get("passed", 0) < track["bits"]
                                  and track["passed"] == track["expected"], track)
                if path == "index.html":
                    fog = want.get("dark_fog", "block") if theme == "dark" else want["light_fog"]
                    rep.check(scope, f"fog under the hero ({fog} in the {theme})", state["fog"] == fog, state["fog"])
                if path == "about.html":
                    toys = page.evaluate("""() => {
                        const pumpkin = document.querySelector('.kr-season-patch > span');
                        const dangler = document.querySelector('.kr-season-dangler');
                        pumpkin.click();
                        dangler.click();
                        const burst = pumpkin.querySelector('.kr-season-puff');
                        return { burst: burst ? burst.className : null,
                                 drop: dangler.classList.contains('kr-season-dangler--drop'),
                                 sounds: performance.getEntriesByType('resource')
                                     .filter(e => e.name.includes('/sounds/')).length };
                    }""")
                    rep.check(scope, "a pumpkin bursts and the dangler drops when clicked, in silence",
                              toys["burst"] == want["burst"] and toys["drop"] and not toys["sounds"], toys)
                if path == "about.html":
                    back = page.evaluate("""() => {
                        const layer = document.querySelector('main > .kr-season-backdrop');
                        if (!layer) return null;
                        const boxes = [...document.querySelectorAll('main .container')]
                            .map(c => c.getBoundingClientRect()).filter(r => r.width);
                        const items = [...layer.querySelectorAll('.kr-season-backdrop__item')];
                        return { items: items.length, hidden: layer.getAttribute('aria-hidden') === 'true',
                                 over: items.filter(el => { const r = el.getBoundingClientRect();
                                     return boxes.some(b => r.right > b.left + 2 && r.left < b.right - 2
                                         && r.bottom > b.top && r.top < b.bottom); }).length };
                    }""")
                    rep.check(scope, "the page's backdrop keeps to the margins, clear of every container",
                              bool(back) and back["items"] > 0 and back["hidden"] and not back["over"], back)
                if path == "about.html" and want.get("ribbon", True):
                    ribbon = page.evaluate("""() => {
                        const sash = document.querySelector('.kr-season-ribbon__sash');
                        const card = document.querySelector('.kr-season-about');
                        if (!sash || !card) return null;
                        const shut = getComputedStyle(card).visibility;
                        sash.focus({ focusVisible: true });
                        sash.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
                        const r = sash.getBoundingClientRect();
                        const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
                        const sound = card.querySelector('button.kr-season-about__sound');
                        const off = card.querySelector('button.kr-season-about__off');
                        return { name: sash.getAttribute('aria-label'), shut,
                                 onTop: !!(top && sash.contains(top)), link: !!card.querySelector('a[href]'),
                                 sound: sound ? sound.textContent : null,
                                 off: off ? off.textContent : null };
                    }""")
                    rep.check(scope, "the holiday's ribbon is a named button on top, its card hidden until asked for, "
                              "with the sounds switch and the way to turn the decorations off",
                              bool(ribbon) and ribbon["name"].startswith("About ") and ribbon["shut"] == "hidden"
                              and ribbon["onTop"] and ribbon["link"] and ribbon["sound"] == "Turn the sounds on"
                              and ribbon["off"] == "Turn off the decorations", ribbon)
                if path == "404.html":
                    title = page.evaluate("document.querySelector('.page-title').textContent")
                    rep.check(scope, "the 404 page is dressed", title == want["lost"], title)
                rep.console_errors(scope, sink)
                page.close()
            context.close()

        context = site_context(browser, base)
        set_season(context, key)
        scope = f"{key} gallery.html"
        page, sink = (open_page(context, base, f"gallery.html?tag={want['tag']}", rep, scope,
                                "document.querySelectorAll('#gallery-filters .gallery-filter-btn').length >= 3")
                      if want["tag"] else (None, None))
        if page:
            pills = page.evaluate("[...document.querySelectorAll('#gallery-filters .gallery-filter-btn')]"
                                  ".map(b => [b.textContent.trim(), b.getAttribute('aria-pressed')])")
            rep.check(scope, f"{want['pill']} leads the subject row, pressed",
                      len(pills) > 1 and pills[1][0].startswith(want["pill"]) and pills[1][1] == "true", pills[:3])
            page.close()
        scope = f"{key} map.html"
        page, sink = (open_page(context, base, "map.html", rep, scope,
                                "!!document.querySelector('#photo-map .kr-season-badge')")
                      if want.get("map", True) else (None, None))
        if page:
            marks = page.evaluate("""() => ({
                pins: document.querySelectorAll('#photo-map .kr-map-pin').length,
                badges: document.querySelectorAll('#photo-map .kr-season-badge').length,
                dusk: getComputedStyle(document.querySelector('#photo-map .leaflet-layer')).filter })""")
            rep.check(scope, "the map is dusked and some of its markers (a marker may stand for several "
                      "places) carry the season's badge",
                      0 < marks["badges"] < marks["pins"] and marks["dusk"] != "none", marks)
            rep.console_errors(scope, sink)
            page.close()
        context.close()

        context = site_context(browser, base, reduced_motion="reduce")
        set_season(context, key)
        scope = f"{key} reduced motion"
        page, sink = open_page(context, base, "about.html", rep, scope,
                               "!!document.querySelector('.kr-season-patch')")
        if page:
            page.evaluate("window.scrollTo({top: document.documentElement.scrollHeight, behavior: 'instant'})")
            page.wait_for_timeout(600)
            rep.check(scope, "no flyer crosses", not page.evaluate("!!document.querySelector('.kr-season-flyer')"))
            still = page.evaluate("""() => {
                const pumpkin = document.querySelector('.kr-season-patch > span');
                pumpkin.click();
                return !pumpkin.querySelector('.kr-season-puff');
            }""")
            rep.check(scope, "a clicked pumpkin bursts nothing", still)
            page.close()
        context.close()

    # A post in memory of someone stays plain whatever the date, so a
    # season shown on purpose must not reach it either.
    for path in memorial[:1]:
        context = site_context(browser, base)
        set_season(context, next(iter(SEASONS_UNDER_TEST)))
        scope = f"memorial {path}"
        page, sink = open_page(context, base, path, rep, scope, "document.readyState === 'complete'")
        if page:
            let_network_settle(page)
            plain = page.evaluate("""() => ({
                season: document.documentElement.getAttribute('data-season'),
                pieces: document.querySelectorAll('[class*="kr-season"]').length,
                files: [...document.querySelectorAll('link[href*="season"], script[src*="season"]')].length })""")
            rep.check(scope, "no season, decoration or season file on a memorial post",
                      plain["season"] is None and not plain["pieces"] and not plain["files"], plain)
            rep.console_errors(scope, sink)
            page.close()
        context.close()

    context = site_context(browser, base)
    set_season(context, "fall")
    scope = "season sounds"
    page, sink = open_page(context, base, "about.html?season-sounds=on", rep, scope,
                           "!!document.querySelector('.kr-season-patch')")
    if page:
        with page.expect_request(lambda r: "/sounds/" in r.url, timeout=5000) as asked:
            page.evaluate("document.querySelector('.kr-season-patch > span').click()")
        rep.check(scope, "with sounds on, a pumpkin plays a recording", asked.value.url.endswith(".mp3"),
                  asked.value.url)
        rep.check(scope, "the switch leaves the address", "season-sounds" not in page.url, page.url)
        page.close()
    # The switch's first name still works. season.js reads it, and arrives after
    # the page is ready: it has run once the switch is out of the address.
    page, sink = open_page(context, base, "about.html?spooky-sounds=off", rep, scope,
                           "!location.search.includes('spooky-sounds')")
    if page:
        rep.check(scope, "?spooky-sounds=off clears it",
                  page.evaluate("localStorage.getItem('kr-season-sound')") is None)
        page.close()
    page, sink = open_page(context, base, "about.html?season=off", rep, "season off", "true")
    if page:
        state = page.evaluate(SEASON_STATE)
        rep.check("season off", "?season=off takes the season away",
                  state["season"] is None and not state["webs"], state)
        page.close()
    # With them off, a grey tab in the corner offers them back (every day
    # has a season, so it is always there in this state). The context's
    # preview would show its season over "off", so it goes first.
    context.add_init_script("try { sessionStorage.removeItem('kr-season-preview'); } catch (e) {}")
    page, sink = open_page(context, base, "about.html", rep, "season off",
                           "!!document.querySelector('.kr-season-off__tab')")
    if page:
        tab = page.evaluate("""async () => {
            const tab = document.querySelector('.kr-season-off__tab');
            const r = tab.getBoundingClientRect();
            const top = document.elementFromPoint(8, innerHeight - 8);
            tab.click();
            await new Promise(res => setTimeout(res, 400));
            const card = document.querySelector('.kr-season-off__card');
            const on = card.querySelector('button');
            return { name: tab.getAttribute('aria-label'), size: Math.round(Math.min(r.width, r.height)),
                     onTop: !!top && tab.contains(top), expanded: tab.getAttribute('aria-expanded'),
                     shown: getComputedStyle(card).visibility, button: on ? on.textContent : null };
        }""")
        rep.check("season off", "a 44px tab in the corner opens a card with the button that turns them back on",
                  tab["name"].endswith("decorations are off") and tab["size"] >= 44 and tab["onTop"]
                  and tab["expanded"] == "true" and tab["shown"] == "visible"
                  and tab["button"] == "Turn them back on", tab)
        page.close()
    context.close()


def check_birthday(browser, base, rep):
    """Party hats on Ken's photographs (js/birthday.js; see the module
    docstring)."""
    # The hero's portrait; the author photo's hat pokes out of its circle
    # by design.
    pages = (("index.html", ".welcome-area .slide-bg--portrait"), ("about.html", ".about-portrait"),
             ("blog/from-scotland-to-michigan.html", "img[src*='kilts']"),
             ("blog/from-scotland-to-michigan.html", ".kr-author__photo"))
    for size in ((1440, 900), (390, 844)):
        context = site_context(browser, base, size=size)
        for path, photo in pages:
            scope = f"birthday {path} {photo} @{size[0]}"
            # The author's portrait is in the sign-off, drawn when the end of
            # the post is near; the hat follows it in (js/birthday.js watches).
            late = photo == ".kr-author__photo"
            page, sink = open_page(context, base, path + "?birthday=on", rep, scope,
                                   "!!document.querySelector('.kr-bday-note')" +
                                   ("" if late else f" && !!document.querySelector({json.dumps(photo)})"))
            if not page:
                continue
            if late:
                page.evaluate(NEAR_END)
                wait_until(page, f"!!document.querySelector({json.dumps(photo)})", PAGE_BUDGET_MS)
            page.locator(photo).first.scroll_into_view_if_needed()
            page.evaluate("scrollBy(0, -160)")
            page.wait_for_timeout(300)
            hat = page.evaluate("""(sel) => {
                const el = document.querySelector(sel);
                const svg = [...document.querySelectorAll('.kr-bday-hat')]
                    .find(s => s.previousElementSibling === el || s.parentElement === el);
                if (!svg) return null;
                const hat = svg.querySelector('.kr-bday-hat__wiggle').getBoundingClientRect();
                const pic = el.getBoundingClientRect(), spot = svg.querySelector('.kr-bday-hat__spot').getBoundingClientRect();
                return { shown: getComputedStyle(svg).visibility, hidden: svg.getAttribute('aria-hidden'),
                         clicks: getComputedStyle(svg).pointerEvents,
                         inside: el.matches('.kr-author__photo') ? hat.width > 4
                             : hat.left >= pic.left - 2 && hat.right <= pic.right + 2 && hat.width > 4,
                         spot: [spot.left + spot.width / 2, spot.top + spot.height / 2] };
            }""", photo)
            rep.check(scope, "a hat over Ken, aria-hidden, taking no clicks, inside the picture",
                      bool(hat) and hat["hidden"] == "true" and hat["clicks"] == "none"
                      and hat["shown"] == "visible" and hat["inside"], hat)
            if hat and size[0] >= 768:
                page.mouse.move(*hat["spot"])
                rep.check(scope, "the note says it is his birthday while the pointer is over him",
                          wait_until(page, "document.querySelector('.kr-bday-note.is-visible')"
                                           "?.textContent === \"It's my birthday!\"", PAGE_BUDGET_MS))
                page.mouse.move(2, size[1] - 2)
                rep.check(scope, "and goes when it leaves",
                          wait_until(page, "!document.querySelector('.kr-bday-note.is-visible')", PAGE_BUDGET_MS))
            rep.console_errors(scope, sink)
            page.close()
        context.close()
    context = site_context(browser, base)
    page, sink = open_page(context, base, "about.html?birthday=none", rep, "birthday off", "true")
    if page:
        page.wait_for_timeout(300)
        rep.check("birthday off", "?birthday=none (or any other day) fetches no hats",
                  page.evaluate("!document.querySelector('script[src*=\"birthday.js\"], .kr-bday-hat')"))
        page.close()
    context.close()


def check_best_of(browser, base, rep):
    """The gallery's Best of button shows the frames in photo-picks.json and
    no others, names itself in the address, and Reset turns it off."""
    picks = json.loads((ROOT / "data" / "photo-picks.json").read_text(encoding="utf-8"))["frames"]
    scope = "gallery.html best of"
    context = browser.new_context(viewport={"width": 1280, "height": 900}, service_workers="block")
    page, sink = open_page(context, base, "gallery.html", rep, scope,
                           ready="document.querySelector('#gallery-grid a') && !document.getElementById('gallery-best').hidden")
    if page:
        count = "parseInt(document.querySelector('.kr-gallery-status').textContent.replace(/\\D/g, ''), 10)"
        every = page.evaluate(count)
        page.click("#gallery-best")
        page.wait_for_function(f"{count} !== {every}", timeout=5000)
        now = page.evaluate(f"[{count}, document.getElementById('gallery-best').getAttribute('aria-pressed'), location.search]")
        rep.check(scope, "it shows the picks, pressed, at ?view=best",
                  now == [len(picks), "true", "?view=best"], now)
        page.click("#gallery-reset-filters")
        page.wait_for_function(f"{count} === {every}", timeout=5000)
        now = page.evaluate("[document.getElementById('gallery-best').getAttribute('aria-pressed'), location.search]")
        rep.check(scope, "Reset turns it off", now == ["false", ""], now)
        rep.console_errors(scope, sink)
    context.close()


def check_show_more(browser, base, rep):
    """A [data-kr-more] row: on a phone its first few children and a button
    that shows the rest and moves focus there; every child on a wide screen."""
    shown = """() => [...document.querySelectorAll('[data-kr-more]')].map(row =>
        [...row.children].filter(c => c.offsetHeight).length - row.dataset.krMore)"""
    for width in (390, 1280):
        for path in ("about.html", "data_science.html"):
            scope = f"{path} @{width} show more"
            context = browser.new_context(viewport={"width": width, "height": 844}, service_workers="block")
            page, sink = open_page(context, base, path, rep, scope, ready="document.querySelector('.kr-more')")
            if page:
                over = page.evaluate(shown)
                if width == 390:
                    rep.check(scope, "each row stops at its first few", over and not any(over), over)
                    page.locator(".kr-more button").first.click()
                    after = page.evaluate(shown)
                    held = page.evaluate("""() => { const row = document.querySelector('[data-kr-more]');
                        return row.children[+row.dataset.krMore].contains(document.activeElement); }""")
                    rep.check(scope, "the button shows the rest and moves focus to it",
                              after[0] > 0 and held, [after, held])
                else:
                    rep.check(scope, "every card is there", over and all(n > 0 for n in over), over)
                rep.console_errors(scope, sink)
            context.close()


def check_frost(browser, base, rep):
    """Winter's corner frost (still, under reduced motion) reaches no text,
    link or button of the homepage hero, and is not lost altogether."""
    reach = """() => {
        const host = document.querySelector('.welcome-area'), hit = [];
        const corners = [...host.querySelectorAll('.kr-season-rime__corner')].filter(c => c.offsetWidth);
        const seen = e => e.checkVisibility({ opacityProperty: true, visibilityProperty: true });
        const words = [...host.querySelectorAll('a, button')].filter(seen).map(e => [e.className, e.getBoundingClientRect()]);
        const walk = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
        while (walk.nextNode()) {
            if (!walk.currentNode.data.trim() || !seen(walk.currentNode.parentElement)) continue;
            const range = document.createRange(); range.selectNodeContents(walk.currentNode);
            [...range.getClientRects()].filter(r => r.width > 3 && r.height > 3)
                .forEach(r => words.push([walk.currentNode.data.trim().slice(0, 20), r])); }
        corners.forEach(c => { const b = c.getBoundingClientRect();
            const x = b.left > innerWidth / 2 ? b.right : b.left, y = /--b/.test(c.className) ? b.bottom : b.top;
            words.forEach(([say, r]) => {
                if (y === b.top && r.bottom <= y) return;
                const dx = Math.max(0, r.left - x, x - r.right), dy = Math.max(0, r.top - y, y - r.bottom);
                if (Math.hypot(dx, dy) < b.width) hit.push([c.className.slice(-2), say]); }); });
        return [corners.length, hit]; }"""
    for width in (390, 1440):
        scope = f"winter index.html @{width} frost"
        context = browser.new_context(viewport={"width": width, "height": 844}, reduced_motion="reduce",
                                      color_scheme="dark", service_workers="block")
        set_season(context, "winter")
        page, sink = open_page(context, base, "index.html", rep, scope,
                               "document.readyState === 'complete' && !!document.querySelector('.kr-season-rime__corner')"
                               " && !document.querySelector('.kr-hero-latest--pending')")
        if page:
            corners, hit = page.evaluate(reach)
            rep.check(scope, "frost lies in the corners, clear of every word", corners >= 2 and not hit, [corners, hit])
            rep.console_errors(scope, sink)
        context.close()


def run_pins(browser, base, rep):
    """Every regression pin, in the order the module docstring lists them."""
    check_opener_colours(browser, base, rep)
    check_focus_rings(browser, base, rep)
    check_gallery_keyboard_and_rows(browser, base, rep)
    check_photo_lightboxes(browser, base, rep)
    check_photo_swipes(browser, base, rep)
    check_gallery_edits(browser, base, rep)
    check_best_of(browser, base, rep)
    check_show_more(browser, base, rep)
    check_filter_rows(browser, base, rep)
    check_palette_paths(browser, base, rep)
    check_not_found_page(browser, base, rep)
    check_nav_dropdowns(browser, base, rep)
    check_skip_link(browser, base, rep)
    check_chrome_without_scripts(browser, base, rep)
    check_chrome_with_scripts(browser, base, rep)
    check_chrome_adoption(browser, base, rep)
    check_lightbox_strip_stop(browser, base, rep)
    check_share_surfaces(browser, base, rep)
    check_copy_buttons(browser, base, rep)
    check_comments_lazy(browser, base, rep)
    check_lazy_parts(browser, base, rep)
    check_strip_shows_others(browser, base, rep)
    check_baked_figures(browser, base, rep)
    check_back_to_top(browser, base, rep)
    check_data_fetched_once(browser, base, rep)
    check_strip_holds(browser, base, rep)
    check_no_jquery(browser, base, rep)
    check_theme_toggle(browser, base, rep)
    check_theme_default(browser, base, rep)
    check_phone_menu(browser, base, rep)
    check_blog_url_state(browser, base, rep)
    check_listing_arrivals(browser, base, rep)
    check_listing_load_failure(browser, base, rep)
    check_card_cover_fallback(browser, base, rep)
    check_series_crumbs(browser, base, rep)
    check_series_without_scripts(browser, base, rep)
    check_reading_walls(browser, base, rep)
    check_print(browser, base, rep)
    check_post_reach(browser, base, rep)
    check_code_blocks(browser, base, rep)
    check_desktop_geometry(browser, base, rep)
    check_contrast(browser, base, rep)
    check_fill_contrast(browser, base, rep)
    check_season(browser, base, rep)
    check_frost(browser, base, rep)
    check_birthday(browser, base, rep)


# The suite's parts, in running order, for --only. "classes" judges what
# the others saw, so on its own it has nothing to judge.
PARTS = ("pages", "sweep", "canvas", "sketches", "pins", "classes")


def main(argv=()):
    """Run the suite (or the PARTS named with --only). `argv` defaults to
    none rather than sys.argv so the suite can be imported and run by a
    wrapper that has arguments of its own."""
    parser = sitelib.arg_parser(__doc__)
    parser.add_argument("--only", metavar="PART[,PART]", default=",".join(PARTS),
                        help="run only these parts: " + ", ".join(PARTS))
    args = parser.parse_args(list(argv))
    parts = {p.strip() for p in args.only.split(",") if p.strip()}
    unknown = parts - set(PARTS)
    if unknown:
        parser.error(f"unknown part(s): {', '.join(sorted(unknown))}; choose from {', '.join(PARTS)}")

    rep = Reporter()
    tokens = LiveTokens()
    started = time.monotonic()
    with serve(PORT) as base, sync_playwright() as pw:
        rep.note(f"serving {base}")
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width": 1280, "height": 900})
        console_errors = []
        watch_console(page, console_errors, base)

        for path, assertions in CHECKS if "pages" in parts else ():
            console_errors.clear()
            try:
                page.goto(f"{base}/{path}", wait_until="domcontentloaded", timeout=30000)
            except Exception as e:  # noqa: BLE001
                rep.check(path, "navigation", False, e)
                continue
            # The old sleeps here were 3.5s, then the scroll, then 0.9s. A
            # truly broken reveal stays hidden however long this waits.
            settle(page, path, rep,
                   f"{READER_SCROLL} && {all_of(e for _n, e in assertions)}",
                   PAGE_BUDGET_MS + 900, "page ready")
            let_network_settle(page)
            run_assertions(page, path, assertions, rep)
            rep.console_errors(path, console_errors)
            tokens.add(page, path)

        # Every top-level page, both widths, both themes.
        if "sweep" in parts:
            check_sweep(browser, base, rep, tokens)

        # Phone-width pass over every interactive (canvas) post.
        if "canvas" in parts:
            for path in interactive_posts():
                check_mobile(page, base, path, console_errors, rep, tokens)
                check_converges(page, base, path, rep)
                check_a11y(page, base, path, rep)
            # One reduced-motion pass is enough: the behaviour lives in the
            # engine, not in any one post.
            check_reduced_motion(browser, base, "blog/particle-swarm-live.html", rep)
        # Every hover sketch, in one pass: they are registered by slug and
        # the engine exposes the factory it uses.
        if "sketches" in parts:
            check_sketches(page, base, rep)
        # One function per bug that has been fixed; see "Regression pins".
        if "pins" in parts:
            run_pins(browser, base, rep)
        # Last: it judges the classes every part above saw in a live DOM.
        if "classes" in parts and tokens.classes:
            check_live_classes(tokens, rep)
        browser.close()
    rep.note(f"\nran in {time.monotonic() - started:.0f}s")
    return rep.summary("smoke")


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
