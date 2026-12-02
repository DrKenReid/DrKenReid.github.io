/**
 * post-extras.js: the hover and tap cards of a post, loaded once the reader is about.
 *
 * Purpose
 *   Two pieces of a post that only answer a pointer, a tap or the keyboard:
 *   the citation previews (hovering or focusing a [n] shows the reference
 *   in a card; on a touch screen the first tap shows it and the second
 *   jumps) and the ratings dot plots (each row a link to its review, with
 *   a card of the book's year, rank and gap to Goodreads). Neither changes
 *   how the page looks until someone uses it, so js/shared-components.js
 *   does not carry them: krPostExtrasLater asks for this file once the
 *   page is idle or the reader first scrolls, moves a pointer, touches or
 *   presses a key, and only on a post that has a citation or a plot.
 *
 * Loaded by
 *   krPostExtrasLater in js/shared-components.js (krLoadLazy), once per
 *   page. Needs shared-components.js (krWidePost, krEscapeHtml). A plain
 *   global script, not an IIFE; it runs both starts when it arrives.
 *
 * Exposes
 *   initCitePreviews(), initDotplots(), krOrdinal(n), krDotplotGap(me,
 *   crowd). The core keeps stubs of the two init functions.
 *
 * Design notes
 *   - A citation tapped in the second or two before this arrives follows
 *     its link, as it would on a page without script; the file is asked
 *     for at the first touch or scroll, which comes before the tap that
 *     matters in practice.
 *   - A citation whose sidenote is beside it (initPostSidenotes marks it
 *     data-kr-note) lights the note instead of showing a card, on wide
 *     screens.
 */

/**
 * Citation previews: hovering or focusing a [n] reference shows the full
 * citation in a floating card instead of forcing a jump. Escape hides it.
 *
 * On a touch screen (hover: none) there is no hover, and a tap on [n]
 * used to drop the reader thousands of pixels down into the reference
 * list. There the first tap shows the card instead, with a "Go to
 * reference" link; a second tap on the same citation, or the link,
 * makes the jump, and a tap anywhere else, a scroll or Escape closes
 * it. The card copies the reference's own markup, minus its jargon
 * <abbr>s and its back link (initReferenceBackLinks).
 */
function initCitePreviews() {
    var refs = document.querySelectorAll('.blog-post a.cite-ref');
    if (!refs.length) return;

    var tip = document.createElement('div');
    tip.className = 'cite-preview';
    tip.setAttribute('role', 'tooltip');
    document.body.appendChild(tip);
    var hideTimer = null, anchored = null;
    var wide = krWidePost();
    var touch = window.matchMedia ? window.matchMedia('(hover: none)') : { matches: false };
    var tapped = null;     // the citation whose card a tap opened

    function show(anchor, withLink) {
        var href = anchor.getAttribute('href') || '';
        if (href.charAt(0) !== '#') return false;
        // A citation whose sidenote is showing beside it lights the note
        // up instead (initPostSidenotes marks it data-kr-note="beside"); a
        // second copy would float over the text. Every other citation, a
        // repeat of a reference or one whose note was too far down to
        // show, gets the card.
        if (wide.matches && anchor.getAttribute('data-kr-note') === 'beside') return false;
        var target = document.getElementById(href.slice(1));
        if (!target) return false;
        tip.innerHTML = target.innerHTML;
        // A jargon tooltip copied in with the reference would be a
        // tooltip inside a tooltip; keep its words, drop the <abbr>.
        Array.prototype.forEach.call(tip.querySelectorAll('abbr'), function(abbr) {
            abbr.replaceWith(document.createTextNode(abbr.textContent));
        });
        Array.prototype.forEach.call(tip.querySelectorAll('.kr-ref-back'), function(back) {
            back.parentNode.removeChild(back);
        });
        if (withLink) {
            var go = document.createElement('a');
            go.className = 'cite-preview__go';
            go.href = href;
            go.textContent = 'Go to reference';
            go.addEventListener('click', hide);
            tip.appendChild(go);
        }
        var rect = anchor.getBoundingClientRect();
        tip.classList.add('is-visible');
        // A tapped card docks at the foot of the screen (style.css), as a
        // jargon card does on a phone: hung off a citation near the edge
        // of a narrow screen it ran into that edge.
        tip.classList.toggle('cite-preview--docked', !!withLink);
        document.body.classList.toggle('kr-cite-docked', !!withLink);
        if (withLink) {
            if (anchored) anchored.style.anchorName = '';
            anchored = null;
            tip.style.left = tip.style.top = tip.style.maxWidth = '';
            return true;
        }
        // Where the browser can anchor one element to another, the card
        // hangs off the citation itself and flips below it when there is
        // no room above; the arithmetic that follows is the fallback.
        if (window.CSS && CSS.supports && CSS.supports('position-area', 'top')) {
            if (anchored && anchored !== anchor) anchored.style.anchorName = '';
            anchor.style.anchorName = '--kr-cite';
            anchored = anchor;
            tip.style.left = tip.style.top = '';
            return true;
        }
        var width = Math.min(420, (window.innerWidth || 1000) - 24);
        tip.style.maxWidth = width + 'px';
        var tipRect = tip.getBoundingClientRect();
        var left = Math.max(12, Math.min(rect.left - tipRect.width / 2, (window.innerWidth || 1000) - tipRect.width - 12));
        var top = rect.top - tipRect.height - 10;
        if (top < 12) top = rect.bottom + 10;
        tip.style.left = left + 'px';
        tip.style.top = top + 'px';
        return true;
    }

    function hide() {
        clearTimeout(hideTimer);
        tapped = null;
        tip.classList.remove('is-visible');
        document.body.classList.remove('kr-cite-docked');
    }

    function scheduleHide() {
        if (tapped) return;
        hideTimer = setTimeout(hide, 150);
    }

    function byKeyboard(a) {
        try { return a.matches(':focus-visible'); } catch (e) { return true; }
    }

    Array.prototype.forEach.call(refs, function(a) {
        // A tap fires mouseenter and focus before its click; on a touch
        // screen only the click decides, or the card would already be
        // open when the click came and the first tap would jump.
        a.addEventListener('mouseenter', function() {
            if (touch.matches) return;
            clearTimeout(hideTimer);
            show(a);
        });
        a.addEventListener('mouseleave', scheduleHide);
        a.addEventListener('focus', function() {
            if (touch.matches && !byKeyboard(a)) return;
            clearTimeout(hideTimer);
            show(a);
        });
        a.addEventListener('blur', scheduleHide);
        a.addEventListener('click', function(e) {
            if (!touch.matches) return;
            if (tapped === a) { hide(); return; }       // second tap: jump
            clearTimeout(hideTimer);
            if (show(a, true)) {
                e.preventDefault();
                tapped = a;
            }
        });
    });
    tip.addEventListener('mouseenter', function() { clearTimeout(hideTimer); });
    tip.addEventListener('mouseleave', scheduleHide);
    document.addEventListener('click', function(e) {
        if (!tapped) return;
        var t = e.target;
        if (tip.contains(t) || (t.closest && t.closest('a.cite-ref'))) return;
        hide();
    });
    window.addEventListener('scroll', hide, { passive: true });
    document.addEventListener('keydown', function(e) {
        if ((e.key === 'Escape' || e.key === 'Esc') && tip.classList.contains('is-visible')) hide();
    });
}

/**
 * Ratings dot plots (.kr-dotplot, style.css "Ratings dot plot"): each row
 * becomes a link to its review, and hovering or focusing a row lights it
 * up and shows a card above it with the book's year, its place in the
 * ranking, both ratings and the gap between them. The row's own text
 * (with its .sr-only sentence) already says all of that to a screen
 * reader, so the card is aria-hidden. A row finds its review by
 * data-href, or by data-rank: the post heading that starts "<rank>.".
 *
 * As with citation previews: Escape or leaving the row puts the card
 * away, the pointer can move onto the card without losing it, and on a
 * touch screen the first tap shows the card with a "Read the review"
 * link and a second tap on the same row makes the jump.
 */
/** 1st, 2nd, 3rd, 4th ... 11th, 12th, 13th ... 21st. */
function krOrdinal(n) {
    var s = ['th', 'st', 'nd', 'rd'], v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

/** A dot plot row's gap in words, and the kr-delta class that colours it:
 * the sign is in the words too, so the colour is never the only cue. */
function krDotplotGap(me, crowd) {
    var gap = Math.round((me - crowd) * 100) / 100;
    if (gap === 0) return { text: 'Level with Goodreads', cls: 'kr-delta--zero' };
    return {
        text: Math.abs(gap).toFixed(2) + (gap > 0 ? ' above' : ' below') + ' Goodreads',
        cls: gap > 0 ? 'kr-delta--up' : 'kr-delta--down'
    };
}

function initDotplots() {
    var plots = document.querySelectorAll('.blog-post .kr-dotplot');
    if (!plots.length) return;
    var touch = window.matchMedia ? window.matchMedia('(hover: none)') : { matches: false };
    var headings = document.querySelectorAll('.blog-post h2[id], .blog-post h3[id]');

    function reviewHref(li) {
        if (li.getAttribute('data-href')) return li.getAttribute('data-href');
        var rank = li.getAttribute('data-rank');
        if (!rank) return '';
        for (var i = 0; i < headings.length; i++) {
            if (headings[i].textContent.trim().indexOf(rank + '.') === 0) return '#' + headings[i].id;
        }
        return '';
    }
    function value(li, name) {
        return parseFloat(getComputedStyle(li).getPropertyValue(name)) || 0;
    }

    Array.prototype.forEach.call(plots, function(plot) {
        var list = plot.querySelector('.kr-dotplot__rows');
        if (!list || plot.querySelector('.kr-dotplot__card')) return;
        var rows = list.querySelectorAll('li');
        var card = document.createElement('div');
        card.className = 'kr-dotplot__card kr-offstage';
        card.setAttribute('aria-hidden', 'true');
        plot.appendChild(card);
        var active = null, tapped = null, hideTimer = null;

        function show(li, withLink) {
            clearTimeout(hideTimer);
            if (active && active !== li) active.classList.remove('is-active');
            active = li;
            li.classList.add('is-active');
            list.classList.add('has-active');
            var label = li.querySelector('.kr-dotplot__label em');
            var me = value(li, '--kr-dot-me'), crowd = value(li, '--kr-dot-crowd');
            var gap = krDotplotGap(me, crowd);
            var rank = parseInt(li.getAttribute('data-rank'), 10);
            var year = li.getAttribute('data-year');
            var href = reviewHref(li);
            card.innerHTML =
                '<p class="kr-dotplot__card-title"><em>' + krEscapeHtml(label ? label.textContent : '') + '</em>' +
                (year ? ' <span>(' + krEscapeHtml(year) + ')</span>' : '') + '</p>' +
                (rank ? '<p class="kr-dotplot__card-rank">Ranked ' + krOrdinal(rank) + ' of ' + rows.length + '</p>' : '') +
                '<p class="kr-dotplot__card-vals"><span class="kr-dotplot__card-me">Me ' + krEscapeHtml(String(me)) + '</span>' +
                '<span class="kr-dotplot__card-crowd">Goodreads ' + krEscapeHtml(crowd.toFixed(2)) + '</span></p>' +
                '<p class="kr-dotplot__card-gap ' + gap.cls + '">' + gap.text + '</p>' +
                (withLink && href ? '<a class="kr-dotplot__card-go" href="' + krEscapeHtml(href) + '">Read the review</a>' : '');
            var go = card.querySelector('.kr-dotplot__card-go');
            if (go) {
                card.removeAttribute('aria-hidden');
                go.addEventListener('click', hide);
            } else {
                card.setAttribute('aria-hidden', 'true');
            }
            card.classList.add('is-visible');
            // Above the row, centred on the middle of its two dots, kept
            // inside the figure; below the row when there is no room above.
            var box = plot.getBoundingClientRect(), r = li.getBoundingClientRect();
            var dots = li.querySelectorAll('.kr-dotplot__dot');
            var a = dots[0].getBoundingClientRect(), b = dots[dots.length - 1].getBoundingClientRect();
            var mid = (a.left + a.right + b.left + b.right) / 4 - box.left;
            var w = card.offsetWidth, h = card.offsetHeight;
            var left = Math.max(0, Math.min(mid - w / 2, box.width - w));
            var top = r.top - box.top - h - 6;
            if (top < 0) top = r.bottom - box.top + 6;
            card.style.left = left + 'px';
            card.style.top = top + 'px';
        }
        function hide() {
            clearTimeout(hideTimer);
            tapped = null;
            card.classList.remove('is-visible');
            list.classList.remove('has-active');
            if (active) active.classList.remove('is-active');
            active = null;
        }
        function scheduleHide() {
            if (tapped) return;
            clearTimeout(hideTimer);
            hideTimer = setTimeout(hide, 150);
        }

        Array.prototype.forEach.call(rows, function(li) {
            var label = li.querySelector('.kr-dotplot__label');
            var href = reviewHref(li);
            if (label && href && label.tagName !== 'A') {
                var link = document.createElement('a');
                link.className = label.className;
                link.href = href;
                while (label.firstChild) link.appendChild(label.firstChild);
                label.parentNode.replaceChild(link, label);
                label = link;
            }
            li.addEventListener('mouseenter', function() { if (!touch.matches) show(li); });
            li.addEventListener('mouseleave', scheduleHide);
            if (label && label.tagName === 'A') {
                label.addEventListener('focus', function() {
                    var kb = true;
                    try { kb = label.matches(':focus-visible'); } catch (e) {}
                    if (!touch.matches || kb) show(li);
                });
                label.addEventListener('blur', scheduleHide);
            }
            // The whole row is the target; a click on the track follows the
            // row's link as one on the title does.
            li.addEventListener('click', function(e) {
                var link = li.querySelector('a.kr-dotplot__label');
                if (!link) return;
                var onLink = !!(e.target.closest && e.target.closest('a.kr-dotplot__label'));
                if (touch.matches && tapped !== li) {
                    e.preventDefault();
                    show(li, true);
                    tapped = li;
                    return;
                }
                hide();
                if (!onLink) window.location.href = link.href;
            });
        });
        card.addEventListener('mouseenter', function() { clearTimeout(hideTimer); });
        card.addEventListener('mouseleave', scheduleHide);
        document.addEventListener('click', function(e) {
            if (tapped && !plot.contains(e.target)) hide();
        });
        document.addEventListener('keydown', function(e) {
            if ((e.key === 'Escape' || e.key === 'Esc') && card.classList.contains('is-visible')) hide();
        });
    });
}

initCitePreviews();
initDotplots();
