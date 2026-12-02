/**
 * photo-strip.js: the photography strip's frames and the carousel that moves them.
 *
 * Purpose
 *   Fills the "Photo Highlights" strip that renderPhotoStrip
 *   (js/shared-components.js) leaves under a page's content: ten frames
 *   drawn at random from krPhotoPool, each a link that opens that
 *   photograph in the gallery, and the pause button and autoplay that
 *   addCarouselPauseControl gives the row. The heading and the empty row
 *   are written by the core at once, so the page has its shape from the
 *   first frame; the pictures are below the fold on every page that shows
 *   them, and this file is fetched once the page is idle or the strip comes
 *   within a screen of the window, whichever is first: the row is empty (no
 *   height) until the frames arrive, so they are asked for before a reader
 *   scrolls down to it, as the page asked for them at load before.
 *
 * Loaded by
 *   renderPhotoStrip, once per page (krLoadLazy). Needs
 *   shared-components.js (krPhotoPool, krEscapeHtml, siteRootPrefix).
 *   A plain global script, not an IIFE.
 *
 * Exposes
 *   krFillPhotoStrip(el)  draws the frames into the strip in `el` (the
 *                         host renderPhotoStrip filled with the shell)
 *   addCarouselPauseControl(track, container, label, interval)
 *                         autoplay, pause button and holds for any row of
 *                         frames that scrolls sideways
 *
 * Design notes
 *   - A failed fetch of the frame list removes the empty row, so the
 *     heading and its Instagram line remain, as they always did. A failed
 *     load of this file does the same (renderPhotoStrip).
 *   - The carousel's contract (WCAG 2.2.2) is in the comment on
 *     addCarouselPauseControl; every row that moves by itself goes through
 *     it.
 */

/**
 * Autoplay for a row of frames that scrolls sideways (the photo strip,
 * style.css §07): the row scrolls and snaps by itself, so a swipe, the
 * wheel and the keyboard work with no script, and this only advances it.
 * Every row that moves by itself goes through here, which gives it:
 *
 *   - A pause/play button (WCAG 2.2.2) labelled with the action it will
 *     take: "Pause photo carousel", then "Play photo carousel". No
 *     aria-pressed: on a button whose label also flips, a pressed state
 *     reads backwards ("Play, pressed" while it is paused).
 *   - A still start under prefers-reduced-motion, held as a pause is, and
 *     the same if the reader turns reduced motion on mid-visit.
 *   - A hold while the pointer is over the row or keyboard focus is inside
 *     it, so a frame never moves from under a focused link, released when
 *     they leave. Focusing a frame off screen scrolls it into view by
 *     itself, so every frame stays in the Tab order.
 *   - A pause that stays: nothing but the button starts the row again.
 *   - No movement while the row is off screen or the tab is hidden.
 *
 * track is the scrolling row, container the element the button goes into
 * (positioned by the stylesheet), label a noun for the button's name and
 * interval the milliseconds between steps. At the end the row returns to
 * the start. A row with nothing to scroll (every frame fits) stays put.
 */
function addCarouselPauseControl(track, container, label, interval) {
    if (!track || !container) return;
    var userPaused = false;
    var focusHeld = false;
    var hoverHeld = false;
    var touchHeld = false;
    var inView = !('IntersectionObserver' in window);
    var timer = null;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'carousel-pause-btn';

    function running() {
        return !userPaused && !focusHeld && !hoverHeld && !touchHeld && inView && !document.hidden;
    }

    function step() {
        var first = track.firstElementChild;
        if (!first || track.scrollWidth <= track.clientWidth + 1) return;
        var width = first.getBoundingClientRect().width;
        var atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
        var target = atEnd ? 0 : (Math.round(track.scrollLeft / width) + 1) * width;
        track.scrollTo({ left: target, behavior: 'smooth' });
    }

    // Restart the countdown from now, or stop it when something holds.
    function sync() {
        clearTimeout(timer);
        timer = null;
        if (!running()) return;
        timer = setTimeout(function () {
            step();
            sync();
        }, interval);
    }

    function render() {
        var action = (userPaused ? 'Play ' : 'Pause ') + label;
        btn.setAttribute('aria-label', action);
        btn.setAttribute('title', action);
        btn.innerHTML = userPaused
            ? '<i class="ti-control-play" aria-hidden="true"></i>'
            : '<i class="ti-control-pause" aria-hidden="true"></i>';
    }

    function setPaused(paused) {
        userPaused = paused;
        sync();
        render();
    }

    btn.addEventListener('click', function () { setPaused(!userPaused); });

    track.addEventListener('focusin', function () { focusHeld = true; sync(); });
    track.addEventListener('focusout', function (e) {
        if (e.relatedTarget && track.contains(e.relatedTarget)) return;
        focusHeld = false;
        sync();
    });
    // A mouse over the row holds it; a finger holds it while it is down.
    // Touch browsers fake mouse events after a tap, which would hold the
    // row for good, so only a real mouse counts as hover.
    track.addEventListener('pointerenter', function (e) {
        if (e.pointerType === 'mouse') { hoverHeld = true; sync(); }
    });
    track.addEventListener('pointerleave', function (e) {
        if (e.pointerType === 'mouse') { hoverHeld = false; sync(); }
    });
    track.addEventListener('pointerdown', function (e) {
        if (e.pointerType !== 'mouse') { touchHeld = true; sync(); }
    });
    ['pointerup', 'pointercancel'].forEach(function (name) {
        track.addEventListener(name, function () { touchHeld = false; sync(); });
    });
    // The reader is moving it themselves: a full wait before the next step.
    track.addEventListener('wheel', sync, { passive: true });
    track.addEventListener('keydown', sync);

    if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
            inView = entries[entries.length - 1].isIntersecting;
            sync();
        }).observe(track);
    }
    document.addEventListener('visibilitychange', sync);

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduce && reduce.matches) {
        setPaused(true);
    } else {
        render();
        sync();
    }
    // A reader who turns reduced motion on mid-visit gets the same.
    if (reduce && reduce.addEventListener) {
        reduce.addEventListener('change', function (e) {
            if (e.matches && !userPaused) setPaused(true);
        });
    }

    container.appendChild(btn);
}

/**
 * The frames into the strip in `el`: ten random photographs the page does
 * not already show, each a link that opens that photograph in the gallery
 * (gallery.html?photo=<stem>).
 * Instagram stays as the secondary line under the heading rather than
 * the destination of every frame: the gallery is where the photographs
 * live, with their places and the rest of their set.
 */
function krFillPhotoStrip(el) {
    var root = siteRootPrefix();

    function shuffleCopy(items) {
        var copy = items.slice();
        for (var i = copy.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var temp = copy[i];
            copy[i] = copy[j];
            copy[j] = temp;
        }
        return copy;
    }

    // The photographs the page already shows (a card's picture, the
    // homepage's newest frames), by number. The strip is for the others:
    // no photograph is on the page twice, and no thumbnail is asked for
    // twice (the homepage's strip could draw one of the Latest frames
    // above it).
    function shownAlready() {
        var shown = {};
        Array.prototype.forEach.call(document.images, function(img) {
            var found = /(?:^|\/)img\/photography\/thumb\/(\d+)(?:@2x)?\.webp/.exec(img.getAttribute('src') || '');
            if (found) shown[found[1]] = true;
        });
        return shown;
    }

    krPhotoPool().then(function(files) {
        var all = Array.isArray(files) ? files : [];
        var shown = shownAlready();
        var others = all.filter(function(filename) {
            return !shown[String(filename).replace(/\.[^.]+$/, '')];
        });
        // A pool the page has all but used up (a season with few frames)
        // repeats a photograph rather than show a short strip.
        var sample = shuffleCopy(others.length >= 10 ? others : all).slice(0, 10);
        var feed = el.querySelector('.kr-photo-strip');
        if (!feed) return;

        // The link carries the name, so the image is decorative (alt=""):
        // the frames have numbers, not captions, and "Photograph 212" read
        // twice, once for the image and once for the link, says nothing.
        feed.innerHTML = sample.map(function(filename) {
            var stem = krEscapeHtml(String(filename).replace(/\.[^.]+$/, ''));
            return '<a class="single-instagram-item" href="' + root + 'gallery.html?photo=' + stem + '"' +
                ' aria-label="Photograph ' + stem + ', open it in the gallery">' +
                '<img src="' + root + 'img/photography/thumb/' + stem + '.webp" alt="" loading="lazy">' +
                '<span class="instagram-hover-content d-flex flex-column align-items-center justify-content-center" aria-hidden="true">' +
                '<i class="ti-camera"></i><span>View in the gallery</span></span></a>';
        }).join('');

        addCarouselPauseControl(feed, el.querySelector('.follow-area'), 'photo carousel', 3000);
    }).catch(function() {
        // No frames, no strip: the heading and its Instagram line remain.
        var feed = el.querySelector('.kr-photo-strip');
        if (feed) feed.remove();
    });
}
