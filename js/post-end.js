/**
 * post-end.js: everything a post draws after its last word, loaded when the page is idle.
 *
 * Purpose
 *   The end band (the end mark, the sign-off, Up next, the related cards
 *   and the comments, with the Bluesky replies and the From my shelf strip
 *   it starts), the newsletter pop-up, the share rail beside the text and
 *   the share sheet a phone gets at the end, and the same pieces on a short
 *   story (More stories, the thanks card, the comments). None of it is on
 *   the first screen of a post and all of it sits below the text, so
 *   js/shared-components.js leaves it out of the script every page runs
 *   first. It builds the band's frame at parse (krPostEndFrame: the end
 *   mark and the baked related cards, which the reading progress bar, the
 *   read mark and the contents rail measure against) and asks for this file
 *   when the end of the text comes within a few screens of the window
 *   (krPostEndLater), so a reader who leaves halfway never fetches it. The
 *   band is completed here exactly as it was built at parse: the sign-off
 *   goes in after the mark, Up next after it, the comments last, and a
 *   draft's related cards are rendered. It does not hold the share tab on
 *   a phone (renderShareButton), which is on screen from the first frame,
 *   or the footer's Share this page: those stay in the core with
 *   krSharePage.
 *
 * Loaded by
 *   krPostEndLater in js/shared-components.js, once per page, on a post or
 *   a story only (also at once for a link into the band, and with the page
 *   idle between 992 and 1359px, where the share rail floats from the first
 *   screen); the stubs of the render* functions below load it too when
 *   something calls one first (krLazyCall). Needs shared-components.js
 *   (siteRootPrefix, krFetchJson, loadBlogPosts, postByFile, krOnScroll,
 *   krShareTargets, krSharePage, krPostEndFrame, postMainEndPassed,
 *   KR_SHARE_ICONS) and starts itself (krPostEndStart, last line).
 *
 * Exposes
 *   renderPostEnd(), renderNewsletterPopup(), renderFloatingBlogShare(),
 *   renderRelatedPosts(id), renderGiscusComments(), renderBlogThanksCta(),
 *   renderMoreStories(), buildSignOff(), buildGiscusSection(),
 *   thanksActionsHtml(), krShareRow(parent), fillUpNext(slot, posts, cur),
 *   postNeighbours(posts, cur), postRoutes(post), postCategory(post),
 *   KR_ROUTES, KR_INVITES, giscusTheme(). A plain global script, not an
 *   IIFE, so the core's stubs of the render* names are replaced by these.
 *
 * Design notes
 *   - The order of the pieces in the DOM and of the scroll jobs is the one
 *     they had when they were built at parse: the end band, the pop-up
 *     (whose job runs first, so the share sheet can wait on krInviteUp),
 *     then the rail and sheet.
 *   - A link to a place inside the band (#giscus-comments) or the return
 *     from signing in to comment (?giscus=) asks for this file at once, and
 *     the page is scrolled to the place once it exists (krPostEndHeadedFor).
 *   - The pieces go in after the first layout, so each is inserted once,
 *     whole, and the scroll jobs that follow measure the page together.
 */


/* ---- Sharing ----
   The buttons the core's share tab and footer do not need: the rail beside
   the article (992-1359px), the sheet that slides up at the end of a post
   on a phone and the row in the end band's sign-off. The icons take their
   colour from --kr-share-ink (style.css), so they follow the theme. The
   core's KR_SHARE_ICONS holds the copy icon and its tick; the networks' are added here. */
KR_SHARE_ICONS.bluesky = BLUESKY_SVG;
KR_SHARE_ICONS.facebook = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 21v-7.5h2.55l.38-2.97H13.5V8.66c0-.86.24-1.45 1.48-1.45h1.58V4.55c-.27-.04-1.21-.12-2.31-.12-2.29 0-3.86 1.4-3.86 3.96v2.21H7.84v2.97h2.55V21h3.11z"/></svg>';
KR_SHARE_ICONS.linkedin = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.13 1.45-2.13 2.95v5.66H9.37V9h3.41v1.56h.05c.47-.9 1.64-1.85 3.37-1.85 3.6 0 4.26 2.37 4.26 5.45v6.29zM5.34 7.44a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45z"/></svg>';
KR_SHARE_ICONS.x = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.244 2H21l-6.52 7.45L22 22h-6.77l-4.74-6.2L4.86 22H2l7.02-8.01L2 2h6.91l4.27 5.66L18.244 2zm-1.18 18h1.85L7.04 4H5.07l11.99 16z"/></svg>';
KR_SHARE_ICONS.threads = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.18 22h-.05C8.43 21.98 5.58 20.77 3.66 18.4 1.95 16.29 1.07 13.34 1.05 9.62v-.04c.02-3.72.9-6.67 2.61-8.78C5.58.23 8.43-.98 12.13-1h.05c2.83.02 5.21.76 7.06 2.2 1.75 1.36 2.98 3.3 3.66 5.78l-2.27.6c-1.16-4.31-4.21-6.5-9.07-6.55C8.42 1.06 6.5 2 5.21 3.58 4 5.07 3.36 7.23 3.34 10c.02 2.78.66 4.94 1.87 6.43 1.29 1.58 3.21 2.52 6.35 2.55 2.83-.02 4.7-.69 6.26-2.24.92-.91 1.49-2.02 1.71-3.31-.18-.99-.73-1.79-1.66-2.41-.74-.49-1.7-.88-2.85-1.15-.08 1.32-.42 2.39-1.02 3.18-.69.9-1.7 1.34-3 1.34h-.05c-1.07-.01-2.05-.32-2.77-.86-.83-.63-1.27-1.51-1.27-2.55 0-2.05 1.65-3.47 4.11-3.55.94-.03 1.84.07 2.66.3-.18-1.16-.55-2.07-1.11-2.71-.79-.91-2.02-1.39-3.66-1.39-1.55 0-2.83.62-3.81 1.84l-1.66-1.32c1.41-1.78 3.25-2.69 5.47-2.69 2.32 0 4.18.81 5.37 2.34.79 1.02 1.25 2.37 1.36 4.04 1.95.55 3.36 1.32 4.27 2.35.91 1.04 1.36 2.34 1.36 3.91 0 .14 0 .29-.02.43-.32 1.99-1.21 3.7-2.66 5.07-1.93 1.84-4.39 2.73-7.51 2.75zm.49-9.27c-.27 0-.55.01-.83.03-1.92.06-2.6.79-2.6 1.49 0 .55.45 1.43 2.04 1.45h.03c.96 0 1.55-.27 1.92-.86.34-.55.51-1.31.49-2.04-.34-.04-.69-.07-1.05-.07z"/></svg>';

/**
 * Appends one .kr-share-btn per share target to `parent` and returns it.
 * Network buttons are plain links to the network's own share page; Copy
 * link goes through krCopyText and shows a tick for a moment.
 */
function krShareRow(parent) {
    var targets = krShareTargets();
    targets.networks.forEach(function(network) {
        var el = document.createElement('a');
        el.className = 'kr-share-btn';
        el.setAttribute('data-net', network.id);
        el.setAttribute('aria-label', network.label);
        el.setAttribute('title', network.label);
        el.innerHTML = KR_SHARE_ICONS[network.id];
        if (network.id === 'copy') {
            el.href = '#';
            el.addEventListener('click', function(evt) {
                evt.preventDefault();
                krCopyText(targets.url, function(ok) {
                    if (!ok) return;
                    el.classList.add('is-copied');
                    el.innerHTML = KR_SHARE_ICONS.copyDone;
                    setTimeout(function() {
                        el.classList.remove('is-copied');
                        el.innerHTML = KR_SHARE_ICONS.copy;
                    }, 1800);
                });
            });
        } else {
            el.href = network.href;
            el.target = '_blank';
            el.rel = 'noopener noreferrer';
        }
        parent.appendChild(el);
    });
    return parent;
}

/* The sessionStorage key that holds the phone share sheet down once it is
   dismissed. One key for the site, not one per page: kept per page, the
   sheet came back at the end of every part of a series. */
var KR_SHARE_DISMISSED = 'kr-share-dismissed';

/**
 * The floating share UI, which depends on the width:
 *   below 992px   a sheet slides up from the bottom once the reader
 *                 reaches the end band, over the sign-off, and goes back
 *                 down when "Up next" (or whatever follows the sign-off)
 *                 comes on screen, so it never sits over the pager or the
 *                 footer's links; dismissed, it stays down on every page
 *                 for the rest of the session (the close button or Escape)
 *   992-1359px    a rail beside the article while it is being read,
 *                 retiring when the end band arrives
 *   1360px and up nothing floats: the right gutter holds the sidenotes,
 *                 and the end band's sign-off carries the same buttons
 * Both pieces are .kr-offstage (style.css), so while they are hidden their
 * buttons are out of the Tab order, not merely transparent. The sheet is
 * a labelled region rather than a dialog: it does not take focus or trap
 * it, it only offers the buttons.
 *
 * The rail sits in the document just before the end band, where the text
 * ends, so Tab reaches it after the last link in the post; it is fixed, so
 * that changes nothing on screen. It was appended after the footer, and by
 * the time Tab got there it had retired and was skipped. While keyboard
 * focus is in the post's text or in the rail itself, the rail stays out
 * whatever the scroll position, so it is there when Tab arrives.
 */
function renderFloatingBlogShare() {
    var blogPost = document.querySelector('.blog-post, .story-post');
    if (!blogPost || document.querySelector('.kr-share-rail')) return;

    var rail = document.createElement('div');
    rail.className = 'kr-share-rail kr-offstage';
    rail.setAttribute('role', 'complementary');
    rail.setAttribute('aria-label', 'Share this post');
    rail.innerHTML = '<div class="kr-share-label" aria-hidden="true">Share</div>';
    krShareRow(rail);
    var endBand = blogPost.querySelector(':scope > .kr-post-end');
    if (endBand) {
        blogPost.insertBefore(rail, endBand);
    } else {
        blogPost.appendChild(rail);
    }

    var phone = window.matchMedia('(max-width: 991px)');
    var wide = krWidePost();
    var keyboardInText = false;
    blogPost.addEventListener('focusin', function(evt) {
        var t = evt.target;
        var byKeyboard = false;
        try { byKeyboard = t.matches(':focus-visible'); } catch (e) {}
        keyboardInText = byKeyboard && !t.closest('.kr-post-end, .blog-thanks-cta');
        // Out at once, not on the next frame: a Tab pressed before that
        // frame would find the rail still hidden and pass over it.
        if (keyboardInText && !phone.matches && !wide.matches) rail.classList.add('is-visible');
        krQueueScrollJobs();
    });
    blogPost.addEventListener('focusout', function(evt) {
        if (!evt.relatedTarget || !blogPost.contains(evt.relatedTarget)) {
            keyboardInText = false;
            krQueueScrollJobs();
        }
    });

    var modal = document.createElement('div');
    modal.className = 'kr-share-modal kr-offstage';
    modal.setAttribute('role', 'region');
    modal.setAttribute('aria-label', 'Share this post');
    modal.innerHTML =
        '<div class="kr-share-modal-header">' +
            '<div class="kr-share-modal-title">Enjoyed this? Share it.</div>' +
            '<button type="button" class="kr-share-modal-close" aria-label="Dismiss share prompt">&times;</button>' +
        '</div>' +
        '<div class="kr-share-modal-row"></div>';
    krShareRow(modal.querySelector('.kr-share-modal-row'));
    document.body.appendChild(modal);

    var dismissed = false;
    try {
        dismissed = sessionStorage.getItem(KR_SHARE_DISMISSED) === '1';
    } catch (e) {}

    function setModalVisible(visible) {
        modal.classList.toggle('is-visible', !!visible);
        document.body.classList.toggle('kr-share-modal-open', !!visible);
    }

    function dismissModal() {
        setModalVisible(false);
        dismissed = true;
        try {
            sessionStorage.setItem(KR_SHARE_DISMISSED, '1');
        } catch (e) {}
    }

    modal.querySelector('.kr-share-modal-close').addEventListener('click', dismissModal);
    // Escape answers only while the sheet is up: pressed anywhere else
    // (closing the palette, say) it must not dismiss a sheet the reader
    // has not seen yet.
    document.addEventListener('keydown', function(evt) {
        if ((evt.key === 'Escape' || evt.key === 'Esc') && modal.classList.contains('is-visible')) {
            dismissModal();
        }
    });

    // Blocks that break out of the column (a side-by-side figure pair, a
    // wide chart) reach under the rail between 992 and 1359px; the rail
    // steps aside while one is level with it. Listed again on resize,
    // since the breakouts are set in media queries.
    var breakouts = null;
    function listBreakouts() {
        var width = blogPost.getBoundingClientRect().width;
        breakouts = Array.prototype.filter.call(blogPost.querySelectorAll(':scope > *'), function(el) {
            return el !== rail && el.getBoundingClientRect().width > width + 1;
        });
    }
    window.addEventListener('resize', function() { breakouts = null; }, { passive: true });

    krOnScroll(function() {
        var rect = blogPost.getBoundingClientRect();
        var viewportHeight = window.innerHeight || document.documentElement.clientHeight;
        var viewportWidth = document.documentElement.clientWidth || window.innerWidth;
        var railWidth = rail.offsetWidth || 40;
        if (!breakouts) listBreakouts();
        var railBox = rail.getBoundingClientRect();
        var underRail = breakouts.some(function(el) {
            var r = el.getBoundingClientRect();
            return r.right > railBox.left && r.left < railBox.right
                && r.bottom > railBox.top && r.top < railBox.bottom;
        });
        var passed = postMainEndPassed(blogPost);
        // What follows the sign-off, looked up each time because the pager
        // and the related cards arrive late (or remove themselves); the
        // footer is the last resort, so the sheet never covers its links.
        var after = document.querySelector('.kr-upnext, .kr-post-end__related, .more-stories, .giscus-comments, #footer-section');
        var afterOnScreen = !!after && after.getBoundingClientRect().top < viewportHeight;
        var inviteUp = krInviteUp;
        return function() {
            if (phone.matches) {
                rail.classList.remove('is-visible');
                setModalVisible(!dismissed && !inviteUp && passed && !afterOnScreen);
                return;
            }
            setModalVisible(false);
            if (wide.matches) {
                rail.classList.remove('is-visible');
                return;
            }
            // Beside the article's right edge, wherever the column sits.
            var gap = 24;
            var left = rect.right + gap;
            if (left + railWidth > viewportWidth - 8) {
                left = Math.max(8, rect.left - gap - railWidth);
            }
            rail.style.left = left + 'px';
            rail.classList.toggle('is-visible', keyboardInText || (rect.top < viewportHeight * 0.7 && !passed && !underRail));
        };
    });
}

/**
 * KR_ROUTES: the three onward links in a post's sign-off, keyed by the
 * post's `category` in data/posts.json (the category its opener kicker
 * names). A reader who finished a post about books is offered the
 * reading pages, one who finished an algorithm demo the other demos, and
 * so on: the site's own sections, not more cards (the related posts
 * below already do that).
 *
 * Every category in posts.json needs an entry; one that has none, and a
 * draft whose kicker names none, get KR_ROUTES_DEFAULT. hrefs are
 * site-relative and get siteRootPrefix() when drawn. A new category
 * means a new key here, and in KR_INVITES.
 *
 * @type {Object<string, Array<{label: string, href: string}>>}
 */
var KR_ROUTES = {
    'Books & Media': [
        { label: 'Literature', href: 'literature.html' },
        { label: 'Every Book', href: 'books.html' },
        { label: 'Quote Wall', href: 'quotes.html' }
    ],
    'Data & AI': [
        { label: 'Data Science', href: 'data_science.html' },
        { label: 'Algorithms, Live', href: 'series-algorithms-live.html' },
        { label: 'Research, Live', href: 'series-research-live.html' }
    ],
    'Photography': [
        { label: 'Photography', href: 'gallery.html' },
        { label: 'Photo Map', href: 'map.html' },
        { label: 'Photography posts', href: 'blog.html?tag=photography' }
    ],
    'Technology': [
        { label: 'Colophon', href: 'colophon.html' },
        { label: 'How This Site Is Built', href: 'series-how-this-site-is-built.html' },
        { label: 'Technology posts', href: 'blog.html?tag=technology' }
    ],
    'Ideas': [
        { label: 'Everyday Ethics', href: 'series-everyday-ethics.html' },
        { label: 'Cognitive Biases', href: 'series-cognitive-biases.html' },
        { label: 'Quote Wall', href: 'quotes.html' }
    ],
    'Personal': [
        { label: 'About', href: 'about.html' },
        { label: 'Photography', href: 'gallery.html' },
        { label: 'Music', href: 'music.html' }
    ],
    'Money': [
        { label: 'Optimizing Your Schedule', href: 'series-optimizing-your-schedule.html' },
        { label: 'Advice posts', href: 'blog.html?tag=advice' },
        { label: 'Every series', href: 'series.html' }
    ]
};
// Two names for one subject: the demos file under both.
KR_ROUTES['Data Science'] = KR_ROUTES['Data & AI'];

var KR_ROUTES_DEFAULT = [
    { label: 'About', href: 'about.html' },
    { label: 'Every series', href: 'series.html' },
    { label: 'All posts', href: 'blog.html' }
];

/**
 * The sign-off's three routes for a posts.json record: its category's
 * (KR_ROUTES), led by the page of the first series it is in, which is
 * the nearest way on for a reader who finished one part. A route that
 * is already that page is not repeated.
 */
function postRoutes(post) {
    var routes = KR_ROUTES[postCategory(post)] || KR_ROUTES_DEFAULT;
    var entry = postSeriesList(post)[0];
    if (!entry || !entry.name) return routes;
    var href = seriesPageHref(entry.name).replace(/^\//, '');
    return [{ label: entry.name, href: href }].concat(routes.filter(function(r) {
        return r.href !== href;
    })).slice(0, 3);
}

/**
 * A post's category: from its posts.json record when it has one, else
 * from the first part of its opener kicker ("Books & Media · 1 June
 * 2026 · 14 min read"), which is how a draft names it.
 */
function postCategory(post) {
    if (post && post.category) return post.category;
    var kicker = document.querySelector('.kr-opener__kicker');
    if (!kicker) return '';
    return (kicker.textContent || '').split('·')[0].trim();
}

/**
 * The sign-off at the end of a post: who wrote it (portrait, name, the
 * site's one-line description of Ken, three routes onward), then the
 * Subscribe and Coffee buttons, the share row (shown from 1360px, where
 * no rail floats beside the text), and the disclaimer as fine print.
 * Routes start from the opener's kicker and are confirmed from posts.json
 * once it answers (el.setRoutes).
 *
 * It is built from divs and spans, not <p>s: the post's prose rules
 * (.blog-post p, and the underline sweep on .blog-post p a) would
 * otherwise restyle it.
 */
function buildSignOff() {
    var root = siteRootPrefix();
    var el = document.createElement('div');
    el.className = 'kr-post-end__slot kr-signoff';
    el.innerHTML =
        '<div class="kr-author">' +
            // The name beside it says who this is, so the portrait is decorative.
            '<img class="kr-author__photo" src="' + root + 'img/core-img/ken-avatar.webp" alt="" width="64" height="64" loading="lazy" decoding="async">' +
            '<div class="kr-author__text">' +
                '<span class="kr-author__eyebrow">Written by</span>' +
                '<a class="kr-author__name" href="' + root + 'about.html">Ken Reid</a>' +
                '<span class="kr-author__line">' + krEscapeHtml(KR_TAGLINE) + '</span>' +
                '<div class="kr-author__routes"><span class="kr-author__routes-label">Explore</span></div>' +
            '</div>' +
        '</div>' +
        '<div class="kr-signoff__row">' +
            '<div class="blog-thanks-cta kr-signoff__cta">' + thanksActionsHtml() + '</div>' +
            '<div class="kr-signoff__share" role="group" aria-label="Share this post">' +
                '<span class="kr-signoff__share-label" aria-hidden="true">Share</span>' +
            '</div>' +
        '</div>' +
        '<div class="post-disclaimer">The views expressed in this post are my own and do not represent any organisation, employer, or institution.</div>';
    krShareRow(el.querySelector('.kr-signoff__share'));

    var routes = el.querySelector('.kr-author__routes');
    el.setRoutes = function(list) {
        Array.prototype.forEach.call(routes.querySelectorAll('a'), function(a) { routes.removeChild(a); });
        (list || KR_ROUTES_DEFAULT).forEach(function(route) {
            var a = document.createElement('a');
            a.href = root + route.href;
            a.textContent = route.label;
            routes.appendChild(a);
        });
    };
    el.setRoutes(KR_ROUTES[postCategory(null)]);
    return el;
}

/**
 * The Subscribe and Coffee buttons, as markup: the sign-off at the end
 * of a post and the thanks card at the end of a story both draw them.
 * The coffee button is a native replica of the Buy Me a Coffee widget
 * (their colours and cup, the site's font, no third-party script): the
 * official script renders via document.write, which browsers ignore
 * outside initial page parse, so it cannot work in injected markup.
 * A season may word it its own way (KR_SEASONS `coffee`), and the
 * birthday its own over the season's (KR_BIRTHDAY_COFFEE); the words
 * are the link's whole name, so a screen reader hears the same.
 */
function thanksActionsHtml() {
    var season = typeof krSeason === 'function' ? krSeason() : null;
    var coffee = krBirthday() ? KR_BIRTHDAY_COFFEE : (season && season.coffee) || 'Buy me a coffee';
    return '' +
        '<div class="blog-thanks-cta__actions">' +
        '<a class="kr-btn kr-btn--ghost kr-cta-btn" href="https://drkenreid.substack.com/subscribe" target="_blank" rel="noopener noreferrer">' + SUBSTACK_SVG + '<span>Subscribe by email</span></a>' +
        // A long label ("Buy me a coffee, naturally selected") is set a size
        // smaller on a phone, so it keeps to one line at 390px (css/season.css).
        '<a class="kr-btn kr-btn--ghost kr-cta-btn' + (coffee.length >= 30 ? ' kr-cta-btn--long' : '') +
        '" href="https://buymeacoffee.com/drkenreid" target="_blank" rel="noopener noreferrer">' +
        '<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" focusable="false">' +
        '<path d="M6.1 7.9h11.8l-1.45 11.6a2.2 2.2 0 0 1-2.18 1.9H9.73a2.2 2.2 0 0 1-2.18-1.9Z" fill="#ffffff" stroke="#0D0C22" stroke-width="1.3" stroke-linejoin="round"/>' +
        '<path d="M6.55 11.5h10.9l-.42 3.4c-1.55.85-2.6-.55-4.13-.1-1.4.4-2.3 1.15-3.55.7-.7-.25-1.55-.75-2.4-.6Z" fill="#FFDD00"/>' +
        '<rect x="4.9" y="4.4" width="14.2" height="2.7" rx="1.35" fill="#FFDD00" stroke="#0D0C22" stroke-width="1.3"/>' +
        '</svg>' +
        '<span>' + krEscapeHtml(coffee) + '</span></a>' +
        '</div>';
}

/**
 * The newsletter pop-up (renderNewsletterPopup), worded for what the
 * reader just finished. Most readers arrive on one post from a search or
 * a share and never come back, and the end of that post is where they
 * decide, so the ask names what else they would get rather than saying
 * "Subscribe" the same way on every page.
 *
 * Every published post has its own words in data/invites.json, keyed by
 * slug ({ title, line }; tests/test_invites.py holds every post to one).
 * KR_INVITES, keyed by the posts.json `category` like KR_ROUTES, is the
 * fallback: a draft, or a post whose entry has not loaded. A part of a
 * KR_INVITE_RSS_SERIES series gets the RSS feed first and that series'
 * small print, because the series is not sent out by email; its words
 * there are the fallback for that series.
 */
var KR_INVITES = {
    'Books & Media': {
        title: 'More books, by email',
        line: "I write about the books and shows I can't stop thinking about, from LitRPG to the Culture, alongside data science and photography."
    },
    'Data & AI': {
        title: 'Get the next one by email',
        line: 'I write about data science and AI from inside the job, with live demos you can break, alongside books and photography.'
    },
    'Technology': {
        title: 'Get the next one by email',
        line: 'I write about the tech I build and use, alongside books, data science and photography.'
    },
    'Ideas': {
        title: 'Get the next one by email',
        line: 'I write about ideas like this one, from everyday ethics to the Fermi paradox, alongside books and data science.'
    },
    'Personal': {
        title: 'Get the next one by email',
        line: 'I write about life as a Scot in Michigan, alongside books, data science and photography.'
    },
    'Photography': {
        title: 'Get the next one by email',
        line: 'I write about photography and the stories behind the pictures, alongside books and data science.'
    },
    'Money': {
        title: 'Get the next one by email',
        line: 'I write about money, time and everyday decisions, alongside books and data science.'
    }
};
KR_INVITES['Data Science'] = KR_INVITES['Data & AI'];

var KR_INVITE_DEFAULT = {
    title: 'Get the next post by email',
    line: "I write about data science, books, photography and whatever else I'm thinking through."
};

var KR_INVITE_RSS_SERIES = {
    'How This Site Is Built': {
        title: 'Follow the build',
        line: "This series doesn't go out in the newsletter, so the RSS feed is the way to keep up with it.",
        note: "This series isn't sent by email. The newsletter carries everything else, and the feed has every post."
    }
};

var KR_INVITE_NOTE = 'New posts go out in full, free. Unsubscribe whenever you like.';

/* localStorage keys, each holding a YYYY-MM-DD: the day the reader
   followed the pop-up (it never comes back) and the day they closed it
   (it rests for KR_INVITE_REST_DAYS, then asks again). */
var KR_INVITE_FOLLOWED = 'kr-invite-followed';
var KR_INVITE_CLOSED = 'kr-invite-closed';
var KR_INVITE_REST_DAYS = 30;

/* True while the pop-up is up or about to be, set in the measuring half
   of its scroll job. The phone share sheet, which rises at the same
   moment, reads it in its own measuring half and waits its turn; the
   pop-up's job is registered first, so the flag is current by then. */
var krInviteUp = false;

/** True when the pop-up should not be offered on this visit. */
function krInviteResting() {
    try {
        if (localStorage.getItem(KR_INVITE_FOLLOWED)) return true;
        var closed = Date.parse(localStorage.getItem(KR_INVITE_CLOSED) || '');
        return !isNaN(closed) && Date.now() - closed < KR_INVITE_REST_DAYS * 864e5;
    } catch (e) {
        return false;
    }
}

function krInviteRemember(key) {
    try { localStorage.setItem(key, new Date().toISOString().slice(0, 10)); } catch (e) {}
}

/**
 * The newsletter pop-up: a card that slides up when the reader reaches
 * the end of a post, the moment the end mark (the ⁂) is wholly on screen
 * and the progress bar reads 100% (a jargon box or FAQ above it has been
 * read too), centred at the foot of the window from 768px and as a
 * sheet along the foot of a phone. It stays while the end mark and the
 * sign-off are passing and steps down when "Up next" (the first thing
 * after the sign-off) reaches it, so it never covers the next post, the
 * related cards, the comments or the footer's links; it also steps down
 * when the reader scrolls back up into the text.
 *
 * It is a labelled region, not a dialog, like the share sheet: it never
 * takes focus or traps it, and the post can be read and scrolled around
 * it. It sits in the document just before the end band, so Tab reaches
 * it straight after the last link in the text, and it is .kr-offstage,
 * so while it is down its buttons are out of the Tab order. The close
 * button or Escape puts it away for KR_INVITE_REST_DAYS; following
 * either link puts it away for good. If focus was inside it, focus moves
 * on to the sign-off, where Tab would have gone next. The sign-off's own
 * Subscribe button stays, so the newsletter is never reachable only
 * through something that moves.
 *
 * Its words start from the opener's kicker's category and are settled
 * once posts.json and data/invites.json answer (the post's own words).
 * Only a post page fetches the invites file. Built from divs, not <p>s or a heading:
 * inside .blog-post the prose rules would restyle them, and a heading
 * would join the contents. The Substack link carries utm_ parameters
 * naming the post, so the newsletter's subscriber sources show which
 * posts bring readers in; analytics gets `newsletter_invite_shown` the
 * first time it rises on a page and `newsletter_invite` on a follow.
 */
function renderNewsletterPopup() {
    var blogPost = document.querySelector('.blog-post');
    if (!blogPost || document.querySelector('.kr-invite') || krInviteResting()) return;
    var root = siteRootPrefix();
    var slug = resolveCurrentPostFileName().replace(/\.html$/, '');

    var el = document.createElement('div');
    el.className = 'kr-invite kr-offstage';
    el.setAttribute('role', 'region');
    el.setAttribute('aria-labelledby', 'kr-invite-title');
    el.innerHTML = '<div class="kr-invite__body"></div>' +
        '<button type="button" class="kr-invite__close" aria-label="Close the newsletter invitation">' +
        '<span aria-hidden="true">&times;</span></button>';
    var body = el.querySelector('.kr-invite__body');
    var endBand = blogPost.querySelector(':scope > .kr-post-end');
    blogPost.insertBefore(el, endBand || null);

    function track(name, params) {
        if (typeof window.gtag === 'function') window.gtag('event', name, params);
    }

    function draw(copy, rss) {
        var email = '<a class="kr-btn' + (rss ? ' kr-btn--ghost' : '') + ' kr-invite__email" href="' +
            'https://drkenreid.substack.com/subscribe?utm_source=kenreid.co.uk&amp;utm_medium=post-popup&amp;utm_campaign=' +
            encodeURIComponent(slug) + '" target="_blank" rel="noopener noreferrer">' + SUBSTACK_SVG +
            '<span>Subscribe by email</span></a>';
        var feed = '<a class="kr-btn' + (rss ? '' : ' kr-btn--ghost') + ' kr-invite__rss" href="' + root + 'feed.xml">' +
            '<i class="ti-rss" aria-hidden="true"></i><span>Follow by RSS</span></a>';
        body.innerHTML =
            '<div class="kr-invite__title" id="kr-invite-title">' + krEscapeHtml(copy.title) + '</div>' +
            '<div class="kr-invite__line">' + krEscapeHtml(copy.line) + '</div>' +
            '<div class="kr-invite__actions">' + (rss ? feed + email : email + feed) + '</div>' +
            '<div class="kr-invite__note">' + krEscapeHtml(copy.note || KR_INVITE_NOTE) + '</div>';
    }

    function setPost(post, own) {
        var rssSeries = postSeriesList(post).map(function(s) { return s.name; })
            .filter(function(name) { return KR_INVITE_RSS_SERIES[name]; })[0];
        var series = rssSeries ? KR_INVITE_RSS_SERIES[rssSeries] : null;
        var copy = own || series || KR_INVITES[postCategory(post)] || KR_INVITE_DEFAULT;
        draw({ title: copy.title, line: copy.line, note: series ? series.note : null }, !!series);
    }
    setPost(null, null);
    var record = loadBlogPosts().then(function(posts) {
        return postByFile(posts, resolveCurrentPostFileName());
    }).catch(function() { return null; });
    var words = krFetchJson('data/invites.json').then(function(data) {
        var own = data && data.invites && data.invites[slug];
        return own && own.title && own.line ? own : null;
    }).catch(function() { return null; });
    Promise.all([record, words]).then(function(got) { setPost(got[0], got[1]); });

    var done = false;
    var shown = false;

    function setVisible(visible) {
        el.classList.toggle('is-visible', visible);
        document.body.classList.toggle('kr-invite-open', visible);
        if (visible && !shown) {
            shown = true;
            track('newsletter_invite_shown', { post: slug });
        }
    }

    function putAway(key) {
        var hadFocus = el.contains(document.activeElement);
        done = true;
        krInviteUp = false;
        setVisible(false);
        krInviteRemember(key);
        if (hadFocus) {
            var next = document.querySelector('.kr-signoff a');
            if (next) next.focus();
        }
        // The share sheet may rise now that the pop-up has gone.
        krQueueScrollJobs();
    }

    el.querySelector('.kr-invite__close').addEventListener('click', function() {
        putAway(KR_INVITE_CLOSED);
    });
    // Escape answers only while the pop-up is up, as the share sheet's does.
    document.addEventListener('keydown', function(evt) {
        if ((evt.key === 'Escape' || evt.key === 'Esc') && el.classList.contains('is-visible')) {
            putAway(KR_INVITE_CLOSED);
        }
    });
    el.addEventListener('click', function(evt) {
        var a = evt.target.closest && evt.target.closest('.kr-invite__email, .kr-invite__rss');
        if (!a) return;
        track('newsletter_invite', { post: slug, via: a.classList.contains('kr-invite__rss') ? 'rss' : 'email' });
        putAway(KR_INVITE_FOLLOWED);
    });

    krOnScroll(function() {
        if (done) return;
        var viewportHeight = window.innerHeight || document.documentElement.clientHeight;
        var fin = blogPost.querySelector('.kr-post-end .kr-fin');
        var read = fin ? fin.getBoundingClientRect().bottom <= viewportHeight : postMainEndPassed(blogPost);
        var footer = document.getElementById('footer-section');
        var footerOnScreen = !!footer && footer.getBoundingClientRect().top < viewportHeight;
        // The card never sits on what the reader came down here for.
        // "Up next" (or, on a post with none, the related cards or the
        // comments) is the first thing after the sign-off: once its top
        // edge comes up to the card's place, the card steps down and
        // stays down for everything below. Measured against the card's
        // box, whose left and right are the same up or down, so the
        // answer does not depend on where its slide has got to.
        var after = blogPost.querySelector('.kr-post-end .kr-post-shelf, .kr-post-end .kr-upnext, .kr-post-end .kr-post-end__related, .kr-post-end .giscus-comments');
        var covering = false;
        if (after) {
            var box = el.getBoundingClientRect();
            var next = after.getBoundingClientRect();
            var foot = parseFloat(getComputedStyle(el).bottom) || 0;
            covering = next.top < viewportHeight - foot && next.right > box.left && next.left < box.right;
        }
        var up = read && !footerOnScreen && !covering;
        krInviteUp = up;
        return function() {
            setVisible(up);
        };
    });
}

/**
 * The thanks card at the end of a short story, above its More Stories
 * cards. Blog posts carry the same buttons in their sign-off instead
 * (renderPostEnd).
 */
function renderBlogThanksCta() {
    var storyPost = document.querySelector('.story-post');
    if (!storyPost || storyPost.querySelector('.blog-thanks-cta')) return;

    var cta = document.createElement('section');
    cta.className = 'blog-thanks-cta';
    cta.setAttribute('aria-label', 'Stay connected with Ken Reid');
    cta.innerHTML = thanksActionsHtml();

    var moreStories = storyPost.querySelector('.more-stories');
    if (moreStories) {
        storyPost.insertBefore(cta, moreStories);
    } else {
        storyPost.appendChild(cta);
    }
}

/* Categories that are one subject under two names, for Up next. */
var KR_SAME_CATEGORY = { 'Data Science': 'Data & AI' };

function categoryKey(post) {
    var c = post && post.category;
    return c ? (KR_SAME_CATEGORY[c] || c) : '';
}

/** The nearest post to posts[idx] in `step`'s direction (1 older, -1
    newer, posts.json being newest first) in the same category, or null. */
function nearestInCategory(posts, current, idx, step) {
    var key = categoryKey(current);
    if (!key || idx < 0) return null;
    for (var i = idx + step; i >= 0 && i < posts.length; i += step) {
        if (categoryKey(posts[i]) === key) return posts[i];
    }
    return null;
}

/**
 * The two "Up next" links for `current`, a posts.json record:
 * { prev: {post, label} | null, next: {post, label} | null }.
 *
 * A series part points at its neighbouring parts, which is where a
 * reader of part 3 wants to go, rather than at whatever happened to be
 * published the week before. The first series the post belongs to that
 * has a neighbour decides. A side the series cannot fill (part 1 has no
 * previous part, the latest part no next), and both sides of a post in
 * no series, fall back to the nearest older or newer post in the same
 * category (KR_SAME_CATEGORY joins the two names for data science), so a
 * reader who came for a book post is offered another book post rather
 * than whatever was published that week; with none that way, to the
 * chronological neighbour in posts.json (newest first). Either way not
 * the post already on the other side. A fallback that leaves the post's
 * series says so ("Newer, outside the series"): after the latest part a
 * bare "Newer" read as if the series went on. It does not say the series
 * has ended, which the data cannot know: most series are still running.
 *
 * up_next in .github/scripts/generate_related_posts.py applies the same
 * rules, so the baked related cards can leave these two posts out rather
 * than repeat the pager directly above them. Change one, change the other.
 */
function postNeighbours(posts, current) {
    var idx = posts.indexOf(current);
    var older = nearestInCategory(posts, current, idx, 1) ||
        (idx >= 0 && idx < posts.length - 1 ? posts[idx + 1] : null);
    var newer = nearestInCategory(posts, current, idx, -1) || (idx > 0 ? posts[idx - 1] : null);
    var prev = null, next = null;

    postSeriesList(current).some(function(entry) {
        if (!entry || !entry.name) return false;
        var parts = seriesParts(posts, entry.name);
        var at = parts.indexOf(current);
        var before = at > 0 ? parts[at - 1] : null;
        var after = at >= 0 && at < parts.length - 1 ? parts[at + 1] : null;
        if (!before && !after) return false;
        if (before) prev = { post: before, label: 'Part ' + postSeriesEntry(before, entry.name).part };
        if (after) next = { post: after, label: 'Part ' + postSeriesEntry(after, entry.name).part };
        return true;
    });

    var names = postSeriesList(current).map(function(e) { return e && e.name; }).filter(Boolean);
    function fallback(post, label) {
        var leaves = names.length && !names.some(function(name) { return postSeriesEntry(post, name); });
        return { post: post, label: leaves ? label + ', outside the series' : label };
    }
    if (!prev && older && !(next && next.post === older)) prev = fallback(older, 'Older');
    if (!next && newer && !(prev && prev.post === newer)) next = fallback(newer, 'Newer');
    return { prev: prev, next: next };
}

/**
 * Fills the end band's "Up next" slot from postNeighbours, or removes the
 * slot when the post has no neighbours to offer (a draft, or a failed
 * posts.json). Each link is a data-live-under host: js/live-covers.js
 * runs the linked post's own sketch beneath its text on hover, finding
 * the post from data-live-href, so keep both attributes. The arrow sits
 * on the side it points to: before "Older", after "Newer".
 */
function fillUpNext(slot, posts, current) {
    var pair = current ? postNeighbours(posts, current) : { prev: null, next: null };
    if (!pair.prev && !pair.next) {
        slot.parentNode.removeChild(slot);
        return;
    }
    var root = siteRootPrefix();
    function link(side, cls) {
        if (!side) return '<span class="post-pagination-spacer"></span>';
        var arrow = '<span class="post-pagination-arrow" aria-hidden="true">' + (cls === 'prev' ? '&larr;' : '&rarr;') + '</span>';
        return '<a href="' + krEscapeHtml(root + (side.post.url || '')) + '" class="post-pagination-link post-pagination-' + cls + '"' +
            ' data-live="" data-live-under data-live-href="' + krEscapeHtml(side.post.url || '') + '">' +
            '<span class="post-pagination-label">' +
                (cls === 'prev' ? arrow + ' ' + side.label : side.label + ' ' + arrow) +
            '</span>' +
            '<span class="post-pagination-title">' + krEscapeHtml(side.post.title) + '</span>' +
            '</a>';
    }
    slot.querySelector('.post-pagination').innerHTML = link(pair.prev, 'prev') + link(pair.next, 'next');
}

/* Custom giscus themes matching the site palette (css/giscus-*.css).
   giscus only accepts absolute https URLs here, so the production
   domain is hardcoded; local previews get the stock themes. */
function giscusTheme() {
    var mode = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    if (krIsLocalhost()) return mode;
    return 'https://www.kenreid.co.uk/css/giscus-' + mode + '.css';
}

/**
 * The comments section (giscus, backed by GitHub Discussions), built and
 * returned for the caller to place: the last slot of a post's end band,
 * or after a story's More Stories cards (renderGiscusComments). The
 * widget script runs once the section is in the document.
 *
 * Requires the giscus app on the repo (https://github.com/apps/giscus);
 * without it the widget shows an error banner inside this section and
 * nothing else on the page is affected.
 *
 * The theme follows the site's: a MutationObserver on <html data-theme>
 * tells the widget whenever the theme changes, however it changed (the
 * toggle, another tab, a script). The old sync listened for clicks on the
 * toggle and waited 50ms for the attribute to flip, which missed every
 * other route and raced the toggle's own view transition.
 */
function buildGiscusSection() {
    var section = document.createElement('section');
    section.id = 'giscus-comments';
    section.className = 'giscus-comments';
    section.setAttribute('aria-label', 'Comments');
    section.innerHTML =
        '<div class="kr-comments-head">' +
            '<h2>Comments</h2>' +
            '<button type="button" class="kr-comments-refresh" title="Reload to show new comments and reactions">' +
                '<span class="kr-refresh-icon" aria-hidden="true">&#x21bb;</span>Refresh' +
            '</button>' +
        '</div>' +
        '<div class="kr-comments-body"></div>';

    // giscus is a static embed of GitHub Discussions — nothing pushes
    // new comments/reactions to an open page. mountGiscus() is reused
    // by the Refresh button to re-fetch the whole widget on demand.
    var mounted = false;
    function mountGiscus() {
        mounted = true;
        var body = section.querySelector('.kr-comments-body');
        body.innerHTML = '';
        var script = document.createElement('script');
        script.src = 'https://giscus.app/client.js';
        script.async = true;
        script.crossOrigin = 'anonymous';
        var config = {
            'data-repo': 'DrKenReid/DrKenReid.github.io',
            'data-repo-id': 'MDEwOlJlcG9zaXRvcnkyMjg0MTkzNDU=',
            'data-category': 'Announcements',
            'data-category-id': 'DIC_kwDODZ1nEc4DAtHj',
            'data-mapping': 'pathname',
            'data-strict': '0',
            'data-reactions-enabled': '1',
            'data-emit-metadata': '0',
            'data-input-position': 'bottom',
            'data-theme': giscusTheme(),
            'data-lang': 'en',
            'data-loading': 'lazy'
        };
        for (var key in config) {
            script.setAttribute(key, config[key]);
        }
        body.appendChild(script);
    }

    // The widget's script is asked for once the comments are within
    // 800px of the window, not at load: most readers of a post never
    // scroll that far, and each was sent to giscus.app for nothing. At
    // once when the address says the reader is headed there (a link to
    // #giscus-comments, or the return from signing in to comment, which
    // giscus marks with ?giscus=), or when nothing can watch for it.
    var wanted = window.location.hash === '#' + section.id ||
        /[?&]giscus=/.test(window.location.search);
    if (wanted || !('IntersectionObserver' in window)) {
        mountGiscus();
    } else {
        var watch = new IntersectionObserver(function(entries) {
            if (!entries.some(function(e) { return e.isIntersecting; })) return;
            watch.disconnect();
            if (!mounted) mountGiscus();
        }, { rootMargin: '800px 0px' });
        watch.observe(section);
    }

    section.querySelector('.kr-comments-refresh').addEventListener('click', function() {
        var btn = this;
        btn.classList.add('is-spinning');
        setTimeout(function() { btn.classList.remove('is-spinning'); }, 850);
        mountGiscus();
    });

    if ('MutationObserver' in window) {
        new MutationObserver(function() {
            var frame = section.querySelector('iframe.giscus-frame');
            if (!frame || !frame.contentWindow) return;
            frame.contentWindow.postMessage(
                { giscus: { setConfig: { theme: giscusTheme() } } },
                'https://giscus.app'
            );
        }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    }
    return section;
}

/** Comments at the end of a short story, after its More Stories cards. */
function renderGiscusComments() {
    var storyPost = document.querySelector('.story-post');
    if (!storyPost || document.getElementById('giscus-comments')) return;
    storyPost.appendChild(buildGiscusSection());
}

/**
 * "Related posts" cards into #targetId at runtime: the posts sharing the
 * most tags with this one, newest first, topped up with the newest posts.
 *
 * Only drafts get here. Every published post has its block baked in by
 * .github/scripts/generate_related_posts.py (ranked by the text of the
 * posts, not just their tags) and ensureRelatedPostsSection finds that
 * block first. The cards are the same stacked card either way.
 *
 * The tags compared are the post's own in posts.json, the ones the
 * listing filters on; only a post posts.json does not list (a draft)
 * falls back to the tags written in its meta line.
 */
function renderRelatedPosts(targetId) {
    var el = document.getElementById(targetId);
    if (!el) return Promise.resolve();

    var currentFileName = resolveCurrentPostFileName();
    var tagNodes = document.querySelectorAll('.blog-post .blog-meta .blog-tag');
    var currentTags = Array.prototype.map.call(tagNodes, function(node) {
        return (node.textContent || '').trim().toLowerCase();
    }).filter(Boolean);

    function newestFirst(a, b) {
        return krParsePostDate(b.date) - krParsePostDate(a.date);
    }
    function sharedTags(post) {
        return (post.tags || []).filter(function(tag) {
            return currentTags.indexOf(String(tag).toLowerCase()) !== -1;
        }).length;
    }

    return loadBlogPosts()
        .then(function(posts) {
            var self = postByFile(posts, currentFileName);
            if (self && self.tags && self.tags.length) {
                currentTags = self.tags.map(function(tag) { return String(tag).toLowerCase(); });
            }
            var others = posts.filter(function(post) {
                return (post.url || '').split('/').pop() !== currentFileName;
            });
            var related = others
                .filter(function(post) { return sharedTags(post) > 0; })
                .sort(function(a, b) { return (sharedTags(b) - sharedTags(a)) || newestFirst(a, b); })
                .slice(0, 3);
            if (related.length < 3) {
                others
                    .filter(function(post) { return related.indexOf(post) === -1; })
                    .sort(newestFirst)
                    .slice(0, 3 - related.length)
                    .forEach(function(post) { related.push(post); });
            }

            if (!related.length) {
                el.innerHTML = '';
                return;
            }
            el.innerHTML = '<div class="related-posts"><h2>Related posts</h2>' +
                '<div class="row related-posts-grid"></div></div>';
            var grid = el.querySelector('.related-posts-grid');
            related.forEach(function(post) {
                grid.appendChild(createBlogCardElement(post));
            });
        })
        .catch(function(error) {
            console.error('Failed to load related posts:', error);
            el.innerHTML = '';
            return null;
        });
}

/**
 * Puts the post's related-posts block into `slot` and resolves to it: the
 * baked block when the post has one (every published post; the generator
 * writes it inside .blog-post and CI fails when it is stale or missing),
 * moved here from where the generator left it; otherwise cards rendered
 * at runtime into a #related-posts-section mount (drafts), reusing a
 * mount the draft already carries.
 */
function ensureRelatedPostsSection(slot) {
    var blogPost = document.querySelector('.blog-post');
    if (!blogPost || !slot) return Promise.resolve(null);

    // Looked for page-wide, not only in .blog-post: a block baked just
    // outside the article once got a second one rendered beside it.
    var existingRelated = blogPost.querySelector('.related-posts') ||
        document.querySelector('main .related-posts:not(.more-stories)');
    if (existingRelated) {
        if (existingRelated.parentNode !== slot) slot.appendChild(existingRelated);
        return Promise.resolve(existingRelated);
    }

    var mount = blogPost.querySelector('#related-posts-section');
    if (!mount) {
        mount = document.createElement('div');
        mount.id = 'related-posts-section';
        mount.setAttribute('data-auto-generated', 'related-posts');
    }
    slot.appendChild(mount);

    return renderRelatedPosts('related-posts-section').then(function() {
        return slot.querySelector('.related-posts') || mount;
    });
}

/**
 * Series chips on related-post cards (both baked and runtime-rendered),
 * worded by relatedSeriesChipText.
 */
function renderRelatedSeriesChips() {
    var cards = document.querySelectorAll('.related-posts .blog-card');
    if (!cards.length) return;
    loadBlogPosts().then(function(posts) {
        var byFile = {};
        posts.forEach(function(p) {
            byFile[(p.url || '').split('/').pop()] = p;
        });
        var current = postByFile(posts, resolveCurrentPostFileName());
        Array.prototype.forEach.call(cards, function(card) {
            var imgWrap = card.querySelector('.blog-card-img');
            if (!imgWrap || imgWrap.querySelector('.kr-series-chip')) return;
            var file = (card.getAttribute('href') || '').split('/').pop().split('#')[0];
            var text = relatedSeriesChipText(byFile[file], current);
            if (!text) return;
            var chip = document.createElement('span');
            chip.className = 'kr-series-chip';
            chip.textContent = text;
            imgWrap.appendChild(chip);
        });
    }).catch(function() {});
}

/**
 * "More stories" cards at the end of a short story, drawn from
 * data/stories.json (never from blog posts.json — fiction stays with
 * fiction). Resolves once the section is in the DOM (or skipped).
 */
function renderMoreStories() {
    var storyPost = document.querySelector('.story-post');
    if (!storyPost || storyPost.querySelector('.more-stories')) return Promise.resolve();

    var currentFileName = resolveCurrentPostFileName();
    return krFetchJson('data/stories.json')
        .then(function(stories) {
            var others = (Array.isArray(stories) ? stories : []).filter(function(s) {
                return (s.url || '').split('/').pop() !== currentFileName;
            }).slice(0, 3);
            if (!others.length) return;

            var section = document.createElement('div');
            section.className = 'related-posts more-stories';
            section.innerHTML = '<h2>More stories</h2><div class="row related-posts-grid"></div>';
            var grid = section.querySelector('.related-posts-grid');
            others.forEach(function(s) { grid.appendChild(createBlogCardElement(s)); });
            storyPost.appendChild(section);
        })
        .catch(function() {});
}

/**
 * The end band: everything after a post's last word, in one
 * <footer class="kr-post-end"> at the end of .blog-post, in this order:
 *
 *   a. end mark     .kr-post-end__mark > .kr-fin (the ⁂). The reading
 *                   progress bar measures to it, so reaching it reads 100%.
 *   b. sign-off     .kr-signoff (buildSignOff): who wrote it and three
 *                   routes onward (KR_ROUTES), Subscribe and Coffee, the
 *                   share row (from 1360px), the disclaimer as fine print.
 *   b+. my shelf    section.kr-post-shelf, only on a post with `shelf` in
 *                   posts.json: my ratings and saved passages for the
 *                   authors it names, filled by js/post-shelf.js.
 *   c. up next      nav.kr-upnext: the pager, series-aware (postNeighbours,
 *                   fillUpNext). Each link is a data-live-under sketch host.
 *   d. related      .kr-post-end__related: the post's related-posts block,
 *                   moved in from where the generator bakes it (a draft's
 *                   is rendered here at runtime).
 *   e. comments     #giscus-comments (buildGiscusSection).
 *
 * Why this order: it runs from this post outward. The mark closes the
 * piece; the sign-off belongs to the piece (who wrote it, how to follow,
 * how to pass it on); then the one obvious next read, then a wider choice,
 * and last the conversation, which is open-ended and can be long, so
 * nothing useful sits below it. The disclaimer is fine print inside the
 * sign-off rather than a line of its own between sections.
 *
 * Why one band built here: these pieces used to be inserted one at a time
 * by five functions, each placing itself relative to whichever of the
 * others happened to exist yet, so their order depended on which promise
 * settled first. Now the slots are created together, in order, before any
 * data arrives, and each is filled in place: the pager and the sign-off's
 * routes when posts.json answers, the related cards when they are ready.
 * A slot with nothing to show (no neighbours) removes itself.
 *
 * Returns a promise that settles once the data-driven slots are filled,
 * for tests; nothing on the page waits for it.
 */
function renderPostEnd() {
    var blogPost = document.querySelector('.blog-post');
    if (!blogPost) return Promise.resolve();
    var end = krPostEndFrame();
    if (end.querySelector('.kr-signoff')) return Promise.resolve();
    // The frame holds the end mark and, on a published post, the baked
    // related block; the rest goes in around them, in the band's order.
    var related = end.querySelector('.kr-post-end__related');

    // b. Sign-off
    var signOff = buildSignOff();
    end.insertBefore(signOff, related);

    // c. Up next
    var upNext = document.createElement('nav');
    upNext.className = 'kr-post-end__slot kr-upnext';
    upNext.setAttribute('aria-labelledby', 'kr-upnext-title');
    upNext.innerHTML = '<h2 class="kr-post-end__title" id="kr-upnext-title">Up next</h2>' +
        '<div class="post-pagination"></div>';
    end.insertBefore(upNext, related);

    // d. Related posts: a draft has no baked block, so its slot is made
    // here and its cards rendered into it.
    if (!related) {
        related = document.createElement('div');
        related.className = 'kr-post-end__slot kr-post-end__related';
        end.appendChild(related);
    }

    // e. Comments
    var comments = buildGiscusSection();
    comments.classList.add('kr-post-end__slot');
    end.appendChild(comments);

    // The comments' second door: replies to my Bluesky post about this
    // post (js/bluesky-replies.js), in the comments section over giscus.
    // data/bluesky.json says which Bluesky post that is, and it is read
    // only once the comments are within 1250px of the window, the
    // distance at which Chrome starts giscus's lazy frame. The script,
    // and its one request to Bluesky, follow only when this post has an
    // entry, so a post that was never shared asks Bluesky nothing.
    var bskyNear = function() {
        var slug = resolveCurrentPostFileName().replace(/\.html$/, '');
        krFetchJson('data/bluesky.json').then(function(data) {
            var share = ((data && data.posts) || []).filter(function(p) { return p.slug === slug; })[0];
            if (!share || comments.querySelector('.kr-bsky-replies')) return;
            var slot = document.createElement('div');
            slot.className = 'kr-bsky-replies';
            slot.setAttribute('data-bsky-uri', share.uri);
            slot.setAttribute('data-bsky-url', share.url);
            comments.insertBefore(slot, comments.querySelector('.kr-comments-body'));
            krLoadLazy('bluesky-replies');
        }).catch(function() {});
    };
    if ('IntersectionObserver' in window) {
        var bskyWatch = new IntersectionObserver(function(entries) {
            if (!entries.some(function(e) { return e.isIntersecting; })) return;
            bskyWatch.disconnect();
            bskyNear();
        }, { rootMargin: '1250px 0px' });
        bskyWatch.observe(comments);
    } else {
        bskyNear();
    }

    var neighbours = loadBlogPosts().then(function(posts) {
        var current = postByFile(posts, resolveCurrentPostFileName());
        signOff.setRoutes(postRoutes(current));
        fillUpNext(upNext, posts, current);
        // From my shelf, between the sign-off and Up next: only a post
        // whose posts.json record names authors in `shelf` gets the slot
        // and the script that fills it (js/post-shelf.js, which shows the
        // slot once it has something in it and removes it otherwise). The
        // newsletter pop-up steps down for the slot by its class.
        if (current && current.shelf && current.shelf.length) {
            var shelf = document.createElement('section');
            shelf.className = 'kr-post-end__slot kr-post-shelf';
            shelf.hidden = true;
            end.insertBefore(shelf, signOff.nextSibling);
            krLoadLazy('post-shelf').then(function(ok) {
                if (!ok && shelf.parentNode) shelf.parentNode.removeChild(shelf);
            });
        }
    }).catch(function() {
        if (upNext.parentNode) upNext.parentNode.removeChild(upNext);
    });

    function dropEmptyRelated() {
        if (related.parentNode && !related.querySelector('.related-posts')) related.parentNode.removeChild(related);
    }
    var cards = ensureRelatedPostsSection(related).then(function() {
        dropEmptyRelated();
        renderRelatedSeriesChips();
    }).catch(dropEmptyRelated);

    return Promise.all([neighbours, cards]);
}

/**
 * The end of a short story: its More stories cards, then the thanks card
 * and the comments under them (blog posts get theirs in the end band).
 */
function renderStoryEnd() {
    return renderMoreStories().then(function() {
        renderBlogThanksCta();
        renderGiscusComments();
    }).catch(function() {
        renderBlogThanksCta();
        renderGiscusComments();
    });
}

/**
 * Draws what this file holds on the page that asked for it, in the order
 * the pieces had at parse: on a post the end band, the pop-up, the share
 * rail and sheet; on a story the rail, then its end. Every piece guards
 * against a second run, so a stub's replay after this does nothing more.
 */
function krPostEndStart() {
    if (document.querySelector('.blog-post')) {
        renderPostEnd();
        renderNewsletterPopup();
        renderFloatingBlogShare();
    } else if (document.querySelector('.story-post')) {
        renderFloatingBlogShare();
        renderStoryEnd();
    }
    // The portrait and the related cards fade in as they load, as the
    // page's other lazy images do (initLazyImageFade ran before they were here).
    initLazyImageFade();
    // Arrived by a link into the band: it did not exist when the browser
    // first looked for the place, so go there now.
    if (krPostEndHeadedFor) {
        var place = document.getElementById(krPostEndHeadedFor);
        if (place && place.scrollIntoView) place.scrollIntoView();
    }
}

krPostEndStart();
