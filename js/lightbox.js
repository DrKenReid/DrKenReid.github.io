/**
 * lightbox.js: the site's lightbox, on the native <dialog> element, and
 * click-to-enlarge for the images in page content.
 *
 * Every enlarged picture on the site opens here: a post's images and
 * photographs, the gallery (gallery.js), and the photo map
 * (openKrLightbox in shared-components.js). No library: showModal() gives
 * a named modal dialog, an inert page behind it, a focus trap and Escape,
 * and this file adds the picture, the caption, paging, and the rest.
 *
 * krLightbox.open(items, index, options)
 *   items: [{ src, el, caption, text, alt, thumb }]. src is the picture's
 *   address. el is the link it came from (its image's alt and its
 *   data-caption give the words, and the image inside it is the thumbnail
 *   shown while the full frame loads). caption is the caption's markup
 *   (krLightboxCaption builds it for a photograph); text is the same in
 *   plain words, for the announcement, when it cannot be taken from the
 *   markup. index: the item to start on. Returns the instance:
 *     .items, .index, .dialog, .img, .total   (total: the size of the set
 *                                              when items holds only part)
 *     .next(), .prev(), .goTo(i), .refresh(), .close(), .announce(text)
 *     .on('open' | 'change' | 'size' | 'load' | 'error' | 'beforeclose' |
 *         'close', fn)      fn(instance); 'size' is the frame's size being
 *                           known, 'load' its pixels having arrived
 *   options: noun ('Image' by default, 'Photograph'), total, className (on
 *   the dialog), caption(item, i) (markup, replacing item.caption),
 *   counter(instance) (replacing "n of N"), preload [before, after],
 *   gallery (false: one picture, no arrows even with several items),
 *   removalDelay (ms the dialog stays while it fades out), returnFocus
 *   (the element focus goes back to; default the one focused at the open;
 *   an instance's .returnFocus can change it up to the close), on ({event:
 *   fn}). krLightbox.current is the open instance, krLightbox.supported
 *   whether this browser has <dialog>.showModal (without it a link just
 *   goes to its picture).
 *
 * Which images (content images)
 *   When the DOM is ready, every <img> inside one of CONTAINERS (the
 *   content blocks of the page templates: intro and about bands, the
 *   contact page, blog listings and posts, grey bands, and the 80px
 *   section wrappers) is wrapped in <a class="img-lightbox" href="<its
 *   src>">, and those links open a single image captioned with its alt
 *   text. Links a page already marks img-lightbox are opened the same way,
 *   with one exception, below. A click on a link is handled once, on the
 *   document, so links built later work too; a click with a modifier key
 *   is left to the browser, which opens the picture in a new tab.
 *
 * A post's photographs are one set
 *   The photographs in a post (PHOTO_SET: the links initLightboxFix in
 *   shared-components.js wraps around its gallery thumbnails, and the ones
 *   a post writes itself, all a.img-lightbox.portfolio-img) open as one
 *   set: arrows, keys, swiping, a counter, "Photograph n of N", the next
 *   frame preloaded. Each is captioned with its image's alt text, never
 *   the figcaption, which also holds the copyright line and the full
 *   resolution switch. Everything else stays a single image: a post's
 *   charts and diagrams are wrapped the same way as its pictures, and
 *   paging from a chart into the next diagram would be a set nobody chose.
 *
 * Which images are skipped
 *   - One already inside a link. It has somewhere to go, and links cannot
 *     nest.
 *   - One with alt="". The page has declared it decoration; an enlarge
 *     link around it would be a tab stop with nothing to announce.
 *   - One rendered narrower than MIN_WIDTH: icons, avatars and badges.
 *   - One with no src.
 *   Images built after the DOM is ready (the gallery grid, the photo strip,
 *   anything rendered from JSON) are never wrapped here; whatever builds
 *   them owns their links.
 *
 * Why the link wraps the image
 *   The picture itself becomes the control: one tab stop and one tap, a
 *   focus ring around the thing that will be enlarged, and an accessible
 *   name that comes from the alt text the page already wrote. A separate
 *   "enlarge" button beside each image would need a name of its own and
 *   would double the tab stops. The links deliberately do not get the
 *   portfolio-img class that marks a photograph.
 *
 * The dialog (style.css §13)
 *   <dialog class="kr-lightbox"> holds the stage (the figure: picture and
 *   caption bar), the 44px close button, the arrows, and a polite status
 *   region. It is named "Image viewer" or "Photograph viewer". Escape,
 *   the close button and a click on the dark ground close it; focus moves
 *   into it and goes back to the link that opened it (or to
 *   .returnFocus). The page behind is inert, and the page does not scroll:
 *   html takes kr-lightbox-open, which holds it still without the
 *   scrollbar's width moving the layout. The dialog is in the top layer,
 *   so the fixed page furniture (theme toggle, scroll-to-top, a post's
 *   reading bar) lies under it with no help. The fade is the dialog's
 *   opacity, skipped under prefers-reduced-motion.
 *
 * krLightboxA11y(instance, opts)
 *   A screen reader meets the picture as a modal dialog that says where
 *   it is in a set: a polite live region says "Image n of N: caption"
 *   ("Image: caption" for one) as a set is browsed, speaking once when
 *   the reader stops, not for every frame an arrow key passes. The
 *   lightbox does this itself on every open and change; the function says
 *   it again with a new noun or total. opts.noun replaces "Image" where
 *   every frame is one kind of thing (the gallery, the photo map and the
 *   posts' photograph sets use 'Photograph'); opts.total is the size of
 *   the set when the instance holds only part of it so far (the gallery
 *   adds its later batches as the viewer pages on).
 *   krLightboxA11y.announce(instance, text) speaks a one-off message
 *   through the same region, for actions inside it such as copying a link.
 *
 * The thumbnail while the full frame loads
 *   A full frame is a PNG of a few megabytes from the photos release.
 *   Once its size is known the picture's box is laid out, and the 400px
 *   thumbnail the reader just clicked (already in the cache) fills it
 *   (PREVIEW_CLASS, the thumbnail as --kr-lightbox-thumb) while the pixels
 *   arrive. The dialog carries LOADING_CLASS, which draws a small spinner
 *   in the frame's corner, until the full frame has loaded and decoded.
 *   Before the size is known the stage shows a larger spinner, and a
 *   frame that fails shows a message and is announced. The thumbnail is
 *   the item's own (thumb), the link's own image, or for a frame opened
 *   from data (the photo map) the repository's thumbnail of the same
 *   number (krLightbox.previewSource(item), which tests/js reads).
 *
 * krLightboxCaption(o)
 *   The caption of a photograph from the release, as markup: its words,
 *   its number, a link to its place on the photo map or to the frame in
 *   the gallery, and a Copy link button. The gallery and the photo map
 *   both build their captions with it. Copy link copies the button's
 *   data-url (by default gallery.html?photo=<n>), handled once here for
 *   every dialog, because the caption is rewritten for every frame.
 *   Given a frame's entry from data/photo-exif.json (o.exif), it also says
 *   how the frame was taken, in one small grey line; without one, nothing.
 *
 * Paging
 *   Left and Right, the arrows, and on a touch screen a sideways swipe
 *   across a set of two or more: at least SWIPE_MIN pixels (the quotation
 *   carousel's threshold), and more across than down. Not while a
 *   photograph is zoomed, where a drag pans it, and not on the gallery's
 *   filmstrip, which scrolls sideways itself. Past the last frame is the
 *   first.
 *
 * Zoom
 *   A click on the picture toggles about 2.4x, anchored at the pointer;
 *   moving the pointer (or dragging, on touch) pans, and a click again or
 *   paging resets. A click on the dark space beside the picture inside
 *   its box is a click on the ground and closes the dialog. The pan
 *   listeners exist only while a photograph is zoomed.
 */
(function () {
    'use strict';

    var CONTAINERS = [
        '.about-us-area',
        '.contact-area',
        '.alime--blog-area',
        '.blog-post',
        '.bg-gray',
        'section.section-padding-80'
    ].join(', ');

    // The photographs in a post, which open as one set (see the top).
    var PHOTO_SET = '.blog-post a.img-lightbox.portfolio-img';

    // Below this rendered width an image is an icon, not a picture worth
    // enlarging.
    var MIN_WIDTH = 80;

    var STATUS_CLASS = 'kr-lightbox-status';
    var PREVIEW_CLASS = 'kr-lightbox-preview';
    var LOADING_CLASS = 'kr-lightbox-loading';
    var ZOOM_CLASS = 'kr-zoomed';

    var SWIPE_MIN = 50;
    // How often an image that is still arriving is asked for its size.
    var SIZE_POLL_MS = 50;
    // The space between the picture and its caption (style.css section
    // 13), and how many times the room for the caption is re-measured.
    var FIGURE_GAP = 10;
    var FIT_ROUNDS = 6;

    var supported = typeof HTMLDialogElement === 'function' &&
        typeof document.createElement('dialog').showModal === 'function';

    var openBox = null;

    function reducedMotion() {
        return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    // ------------------------------------------------------------------
    // Words: what an item says, for the announcement
    // ------------------------------------------------------------------

    // Captions are HTML. Parse them in a <template>, which never loads an
    // image or runs a handler, then keep the words.
    function plainText(html) {
        var t = document.createElement('template');
        t.innerHTML = html || '';
        return (t.content.textContent || '').replace(/\s+/g, ' ').trim();
    }

    // The words that describe the frame on screen. An item can say it
    // outright (text), or its link can (data-caption, as gallery tiles
    // do); otherwise the image's alt; otherwise the words of an item
    // opened from data rather than from a link (the photo map): its
    // data-caption span, or failing that its whole caption.
    function captionOf(item) {
        if (!item) return '';
        if (item.text) return String(item.text).trim();
        var el = item.el && item.el.getAttribute ? item.el : null;
        var text = '';
        if (el) {
            var img = el.querySelector ? el.querySelector('img') : null;
            text = el.getAttribute('data-caption') || (img && img.getAttribute('alt')) || '';
        }
        if (!text && typeof item.caption === 'string') {
            var words = /data-caption="([^"]*)"/.exec(item.caption);
            text = plainText(words ? words[1] : item.caption);
        }
        return String(text).trim();
    }

    // ------------------------------------------------------------------
    // The instance
    // ------------------------------------------------------------------

    function Lightbox(items, index, options) {
        this.items = items;
        this.opts = options || {};
        this.noun = this.opts.noun || 'Image';
        this.total = this.opts.total || 0;
        this.index = Math.max(0, Math.min(items.length - 1, index || 0));
        this.handlers = {};
        this.isOpen = false;
        this.closing = false;
        this.img = null;
        this.returnFocus = null;
        this.sizeTimer = null;
        this.announceTimer = null;
        this.fitRounds = 0;
        var on = this.opts.on || {};
        for (var name in on) {
            if (Object.prototype.hasOwnProperty.call(on, name)) this.on(name, on[name]);
        }
    }

    Lightbox.prototype.on = function (name, fn) {
        (this.handlers[name] = this.handlers[name] || []).push(fn);
        return this;
    };

    Lightbox.prototype.emit = function (name) {
        var list = this.handlers[name] || [];
        for (var i = 0; i < list.length; i++) list[i].call(this, this);
    };

    // How many frames the set has, counting those not yet loaded into it.
    Lightbox.prototype.count = function () {
        return this.opts.gallery === false ? 1 : Math.max(this.items.length, this.total || 0);
    };

    Lightbox.prototype.build = function () {
        var self = this;
        var d = document.createElement('dialog');
        d.className = 'kr-lightbox' + (this.opts.className ? ' ' + this.opts.className : '');
        d.setAttribute('aria-label', this.noun + ' viewer');
        d.tabIndex = -1;

        function button(cls, label, text) {
            var b = document.createElement('button');
            b.type = 'button';
            b.className = cls;
            b.setAttribute('aria-label', label);
            if (text) {
                var s = document.createElement('span');
                s.setAttribute('aria-hidden', 'true');
                s.textContent = text;
                b.appendChild(s);
            }
            return b;
        }
        this.closeBtn = button('kr-lightbox__close', 'Close', '×');
        this.prevBtn = button('kr-lightbox__arrow kr-lightbox__arrow--prev', 'Previous');
        this.nextBtn = button('kr-lightbox__arrow kr-lightbox__arrow--next', 'Next');

        this.stage = document.createElement('div');
        this.stage.className = 'kr-lightbox__stage';
        this.figure = document.createElement('figure');
        this.figure.className = 'kr-lightbox__figure';
        this.bar = document.createElement('figcaption');
        this.bar.className = 'kr-lightbox__bar';
        this.title = document.createElement('div');
        this.title.className = 'kr-lightbox__title';
        this.counter = document.createElement('div');
        this.counter.className = 'kr-lightbox__counter';
        this.bar.appendChild(this.title);
        this.bar.appendChild(this.counter);
        this.figure.appendChild(this.bar);
        this.stage.appendChild(this.figure);

        this.spinner = document.createElement('div');
        this.spinner.className = 'kr-lightbox__preloader';
        this.spinner.setAttribute('aria-hidden', 'true');
        this.error = document.createElement('p');
        this.error.className = 'kr-lightbox__error';
        this.error.hidden = true;
        this.status = document.createElement('div');
        this.status.className = 'kr-sr-only ' + STATUS_CLASS;
        this.status.setAttribute('aria-live', 'polite');
        this.status.setAttribute('aria-atomic', 'true');

        d.appendChild(this.closeBtn);
        d.appendChild(this.prevBtn);
        d.appendChild(this.nextBtn);
        d.appendChild(this.stage);
        d.appendChild(this.spinner);
        d.appendChild(this.error);
        d.appendChild(this.status);

        this.closeBtn.addEventListener('click', function () { self.close(); });
        this.prevBtn.addEventListener('click', function () { self.prev(); });
        this.nextBtn.addEventListener('click', function () { self.next(); });
        d.addEventListener('click', function (e) { onDialogClick(self, e); });
        d.addEventListener('keydown', function (e) { onKeyDown(self, e); });
        // Escape: close through close(), so the fade-out (if any) plays.
        d.addEventListener('cancel', function (e) { e.preventDefault(); self.close(); });
        // Closed from outside (a form method, a script): tidy up the same.
        d.addEventListener('close', function () { if (!self.closing) self.finish(); });
        bindSwipe(self, d);
        this.dialog = d;
        if ('ResizeObserver' in window) {
            new ResizeObserver(function () { self.fit(); }).observe(this.bar);
        }
        this.onResize = function () { self.fitRounds = 0; self.fit(); };
        window.addEventListener('resize', this.onResize);
    };

    Lightbox.prototype.open = function () {
        if (openBox) openBox.finish();
        openBox = this;
        this.returnFocus = this.opts.returnFocus || document.activeElement;
        this.build();
        var root = document.documentElement;
        var bar = window.innerWidth - root.clientWidth;
        root.style.setProperty('--kr-scrollbar', Math.max(0, bar) + 'px');
        root.classList.add('kr-lightbox-open');
        document.body.appendChild(this.dialog);
        this.dialog.showModal();
        this.dialog.focus({ preventScroll: true });
        this.isOpen = true;
        this.render();
        // The first frame is drawn at opacity 0; the next one transitions.
        void this.dialog.offsetWidth;
        this.dialog.classList.add('is-ready');
        this.emit('open');
        this.announceNow();
        return this;
    };

    Lightbox.prototype.item = function () { return this.items[this.index]; };

    /* The caption sits under the picture, and how many rows it takes
       depends on the picture's width: a tall one leaves a narrow caption
       that wraps, and a photograph's Edit buttons can take a row of their
       own. The picture's height limit leaves room for the caption
       (--kr-lightbox-room, style.css section 13), measured from the
       caption each time a picture shows and when the caption or the window
       changes size. A narrower picture can wrap the caption again, hence
       a few rounds, then it stands. */
    Lightbox.prototype.fit = function () {
        var bar = this.bar;
        if (!this.isOpen || !bar || !bar.offsetHeight) return;
        var want = Math.ceil(bar.offsetHeight) + FIGURE_GAP;
        var now = parseFloat(this.dialog.style.getPropertyValue('--kr-lightbox-room')) || 0;
        if (Math.abs(want - now) <= 1 || this.fitRounds++ >= FIT_ROUNDS) return;
        this.dialog.style.setProperty('--kr-lightbox-room', want + 'px');
    };

    // ------------------------------------------------------------------
    // Showing a frame
    // ------------------------------------------------------------------

    Lightbox.prototype.captionHtml = function (item) {
        if (this.opts.caption) return this.opts.caption(item, this.index);
        if (typeof item.caption === 'string') return item.caption;
        // krEscapeHtml is shared-components.js's, loaded before anything
        // can open a dialog.
        return krEscapeHtml(item.alt || captionOf(item));
    };

    Lightbox.prototype.updateChrome = function () {
        var count = this.count();
        var browse = count > 1;
        this.prevBtn.hidden = !browse;
        this.nextBtn.hidden = !browse;
        this.counter.hidden = !browse;
        this.counter.textContent = browse
            ? (this.opts.counter ? this.opts.counter(this) : (this.index + 1) + ' of ' + count)
            : '';
    };

    Lightbox.prototype.render = function () {
        var self = this;
        var item = this.item();
        if (!item) return;
        clearInterval(this.sizeTimer);
        this.dialog.classList.remove(LOADING_CLASS);
        this.dialog.classList.add('is-loading');
        this.error.hidden = true;
        this.figure.classList.remove('is-sized');
        this.title.innerHTML = this.captionHtml(item);
        this.updateChrome();
        resetZoom();
        this.fitRounds = 0;

        var img = document.createElement('img');
        img.className = 'kr-lightbox__img';
        img.alt = '';
        this.img = img;
        if (this.figure.firstChild && this.figure.firstChild.tagName === 'IMG') {
            this.figure.replaceChild(img, this.figure.firstChild);
        } else {
            this.figure.insertBefore(img, this.bar);
        }

        var sized = false, loaded = false;
        function onSize() {
            if (sized || self.img !== img) return;
            sized = true;
            clearInterval(self.sizeTimer);
            self.dialog.classList.remove('is-loading');
            self.figure.classList.add('is-sized');
            preview(self, item, img);
            self.fit();
            self.emit('size');
        }
        function onLoad() {
            if (self.img !== img) return;
            onSize();
            if (loaded) return;
            loaded = true;
            function done() {
                if (self.img !== img) return;
                img.classList.remove(PREVIEW_CLASS);
                img.style.removeProperty('--kr-lightbox-thumb');
                self.dialog.classList.remove(LOADING_CLASS);
                self.emit('load');
            }
            // Loaded is not yet painted: a large PNG can take a moment
            // more to decode, and the thumbnail covers that too.
            if (img.decode) img.decode().then(done, done); else done();
        }
        function onError() {
            if (self.img !== img) return;
            clearInterval(self.sizeTimer);
            self.dialog.classList.remove('is-loading', LOADING_CLASS);
            self.error.textContent = 'This picture could not be loaded.';
            self.error.hidden = false;
            self.announce('This picture could not be loaded');
            self.emit('error');
        }
        img.addEventListener('load', onLoad);
        img.addEventListener('error', onError);
        img.src = item.src;
        // A cached frame is complete at once; its events still come after
        // the open's own, as a frame that has to arrive does.
        if (img.complete && img.naturalWidth) setTimeout(onLoad, 0);
        else this.sizeTimer = setInterval(function () { if (img.naturalWidth) onSize(); }, SIZE_POLL_MS);

        this.preloadNeighbours();
    };

    Lightbox.prototype.preloadNeighbours = function () {
        var n = this.items.length;
        if (n < 2 || this.opts.gallery === false) return;
        var span = this.opts.preload || [0, 1];
        var warm = this.warm = this.warm || [];
        function fetch(src) {
            var im = new Image();
            im.src = src;
            warm.push(im);
            if (warm.length > 8) warm.shift();
        }
        for (var a = 1; a <= span[1]; a++) fetch(this.items[(this.index + a) % n].src);
        for (var b = 1; b <= span[0]; b++) fetch(this.items[(this.index - b + n) % n].src);
    };

    // ------------------------------------------------------------------
    // Moving
    // ------------------------------------------------------------------

    Lightbox.prototype.goTo = function (i) {
        var n = this.items.length;
        if (!this.isOpen || n < 1) return;
        this.index = ((i % n) + n) % n;
        this.render();
        this.emit('change');
        this.updateChrome();
        this.announce(this.where());
    };

    Lightbox.prototype.next = function () { if (this.count() > 1) this.goTo(this.index + 1); };
    Lightbox.prototype.prev = function () { if (this.count() > 1) this.goTo(this.index - 1); };

    // Draw the current item again, its source or caption having changed
    // (the gallery's Edit buttons do this).
    Lightbox.prototype.refresh = function () {
        if (!this.isOpen) return;
        this.render();
        this.emit('change');
        this.updateChrome();
        this.announce(this.where());
    };

    // ------------------------------------------------------------------
    // Saying where we are
    // ------------------------------------------------------------------

    Lightbox.prototype.where = function () {
        var count = this.count();
        var caption = captionOf(this.item());
        var where = count > 1 ? this.noun + ' ' + (this.index + 1) + ' of ' + count : this.noun;
        return where + (caption ? ': ' + caption : '');
    };

    // A short delay, restarted on every call: holding an arrow key through
    // a set should announce where it stops, not every frame on the way.
    Lightbox.prototype.announce = function (text) {
        var self = this;
        clearTimeout(this.announceTimer);
        this.announceTimer = setTimeout(function () {
            if (self.status) self.status.textContent = text;
        }, 120);
    };

    Lightbox.prototype.announceNow = function () { this.announce(this.where()); };

    // ------------------------------------------------------------------
    // Closing
    // ------------------------------------------------------------------

    Lightbox.prototype.close = function () {
        var self = this;
        if (!this.isOpen || this.closing) return;
        this.closing = true;
        this.emit('beforeclose');
        var delay = reducedMotion() ? 0 : (this.opts.removalDelay || 0);
        this.dialog.classList.remove('is-ready');
        this.dialog.classList.add('is-closing');
        if (delay > 0) setTimeout(function () { self.finish(); }, delay);
        else this.finish();
    };

    Lightbox.prototype.finish = function () {
        if (!this.isOpen) return;
        this.isOpen = false;
        this.closing = true;
        clearInterval(this.sizeTimer);
        clearTimeout(this.announceTimer);
        window.removeEventListener('resize', this.onResize);
        var d = this.dialog;
        if (d.open && d.close) d.close();
        if (d.parentNode) d.parentNode.removeChild(d);
        var root = document.documentElement;
        root.classList.remove('kr-lightbox-open');
        root.style.removeProperty('--kr-scrollbar');
        stopPanning();
        if (openBox === this) openBox = null;
        var back = this.returnFocus;
        if (back && back.isConnected && back.focus) back.focus({ preventScroll: true });
        this.emit('close');
    };

    // ------------------------------------------------------------------
    // The thumbnail while the full frame loads
    // ------------------------------------------------------------------

    // The stand-in for an item: the image inside its link when that is a
    // smaller file than the one being opened, otherwise the repository's
    // thumbnail of a release frame. Anything else has none.
    function previewSrc(item) {
        if (item.thumb) return item.thumb;
        var src = item.src || '';
        var el = item.el;
        var small = el && el.querySelector ? el.querySelector('img') : null;
        var shown = small ? (small.currentSrc || small.src || '') : '';
        if (shown && shown !== new URL(src, document.baseURI).href) return shown;
        var release = typeof KR_RELEASE === 'string' ? KR_RELEASE : '';
        if (release && src.indexOf(release) === 0) {
            var stem = src.slice(release.length).replace(/\.\w+$/, '');
            if (/^[\w-]+$/.test(stem)) return '/img/photography/thumb/' + stem + '.webp';
        }
        return '';
    }

    // Called once the picture's box is laid out: lay the thumbnail under
    // the frame while it is still arriving.
    function preview(lb, item, img) {
        if (img.complete && img.naturalWidth) return;
        var thumb = previewSrc(item);
        if (!thumb) return;
        img.style.setProperty('--kr-lightbox-thumb', 'url("' + thumb.replace(/"/g, '%22') + '")');
        img.classList.add(PREVIEW_CLASS);
        lb.dialog.classList.add(LOADING_CLASS);
    }

    // ------------------------------------------------------------------
    // Where the picture is: the image's box holds it contained, so the
    // picture itself can be narrower than the box.
    // ------------------------------------------------------------------

    function pictureRect(img) {
        var r = img.getBoundingClientRect();
        var nw = img.naturalWidth, nh = img.naturalHeight;
        if (!nw || !nh || !r.width || !r.height) {
            return { left: r.left, top: r.top, width: r.width, height: r.height };
        }
        var k = Math.min(r.width / nw, r.height / nh);
        var w = nw * k, h = nh * k;
        return { left: r.left + (r.width - w) / 2, top: r.top + (r.height - h) / 2, width: w, height: h };
    }

    // ------------------------------------------------------------------
    // Clicks and keys
    // ------------------------------------------------------------------

    function onDialogClick(lb, e) {
        var t = e.target;
        // The dark ground: the dialog itself or the stage around the figure.
        if (t === lb.dialog || t === lb.stage) { lb.close(); return; }
        if (t === lb.img) {
            var p = pictureRect(lb.img);
            var inside = e.clientX >= p.left && e.clientX <= p.left + p.width &&
                e.clientY >= p.top && e.clientY <= p.top + p.height;
            // Beside the picture, inside its box, is the ground too.
            if (!inside) { lb.close(); return; }
            e.preventDefault();
            toggleZoom(lb, e.clientX, e.clientY);
        }
    }

    function onKeyDown(lb, e) {
        if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
        if (e.key === 'ArrowLeft' || e.key === 'Left') { e.preventDefault(); lb.prev(); }
        else if (e.key === 'ArrowRight' || e.key === 'Right') { e.preventDefault(); lb.next(); }
    }

    // ------------------------------------------------------------------
    // Zoom
    // ------------------------------------------------------------------

    var zoomed = null;

    function setOrigin(img, clientX, clientY) {
        var rect = img.getBoundingClientRect();
        var x = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
        var y = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));
        img.style.transformOrigin = x + '% ' + y + '%';
    }
    function stillZoomed() {
        return !!zoomed && zoomed.isConnected && zoomed.classList.contains(ZOOM_CLASS);
    }
    function onMouseMove(e) {
        if (!stillZoomed()) { stopPanning(); return; }
        setOrigin(zoomed, e.clientX, e.clientY);
    }
    function onTouchMove(e) {
        if (!stillZoomed()) { stopPanning(); return; }
        if (e.touches && e.touches.length) setOrigin(zoomed, e.touches[0].clientX, e.touches[0].clientY);
    }
    function stopPanning() {
        zoomed = null;
        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('touchmove', onTouchMove);
    }
    function resetZoom() {
        stopPanning();
    }
    function toggleZoom(lb, x, y) {
        var img = lb.img;
        if (img.classList.contains(ZOOM_CLASS)) {
            img.classList.remove(ZOOM_CLASS);
            stopPanning();
        } else {
            setOrigin(img, x, y);
            img.classList.add(ZOOM_CLASS);
            zoomed = img;
            document.addEventListener('mousemove', onMouseMove, { passive: true });
            document.addEventListener('touchmove', onTouchMove, { passive: true });
        }
    }

    // ------------------------------------------------------------------
    // Swiping
    // ------------------------------------------------------------------

    function bindSwipe(lb, d) {
        var from = null;
        d.addEventListener('touchstart', function (e) {
            from = null;
            // A second finger makes it a pinch; a zoomed frame is panned.
            if (lb.count() < 2 || e.touches.length !== 1) return;
            if (lb.img && lb.img.classList.contains(ZOOM_CLASS)) return;
            var t = e.target;
            if (t.closest && t.closest('.kr-lightbox-strip')) return;
            from = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }, { passive: true });
        d.addEventListener('touchend', function (e) {
            var start = from;
            from = null;
            if (!start || !e.changedTouches.length) return;
            if (lb.img && lb.img.classList.contains(ZOOM_CLASS)) return;
            var dx = e.changedTouches[0].clientX - start.x;
            var dy = e.changedTouches[0].clientY - start.y;
            if (Math.abs(dx) < SWIPE_MIN || Math.abs(dx) <= Math.abs(dy)) return;
            if (dx < 0) lb.next(); else lb.prev();
        }, { passive: true });
        d.addEventListener('touchcancel', function () { from = null; }, { passive: true });
    }

    // ------------------------------------------------------------------
    // The public API
    // ------------------------------------------------------------------

    var krLightbox = {
        supported: supported,
        get current() { return openBox; },
        open: function (items, index, options) {
            if (!supported || !items || !items.length) return null;
            return new Lightbox(items, index, options).open();
        },
        close: function () { if (openBox) openBox.close(); },
        pictureRect: pictureRect,
        captionOf: captionOf,
        previewSource: previewSrc
    };
    window.krLightbox = krLightbox;

    // The older name, kept: says where the viewer is again, with a new
    // noun or total if given.
    function krLightboxA11y(lb, opts) {
        if (!lb || !lb.dialog) return;
        if (opts && opts.noun) {
            lb.noun = opts.noun;
            lb.dialog.setAttribute('aria-label', lb.noun + ' viewer');
        }
        if (opts && opts.total) lb.total = opts.total;
        lb.announceNow();
    }
    krLightboxA11y.announce = function (lb, text) {
        if (lb && lb.announce) lb.announce(text);
    };
    window.krLightboxA11y = krLightboxA11y;

    // ------------------------------------------------------------------
    // Captions: words, number, a link, Copy link
    // ------------------------------------------------------------------

    /**
     * o: { text (plain words), stem (the frame's number), place (links to
     * the photo map), gallery (true: links to the frame in the gallery),
     * url (what Copy link copies; default gallery.html?photo=<stem>),
     * exif (the frame's entry in data/photo-exif.json, if it has one) }.
     * data-caption carries the words for the announcement. The words and
     * the number are one run of text (kr-lightbox-what), so on a phone the
     * number follows the words' last line instead of taking a row of its
     * own (style.css §13).
     */
    function krLightboxCaption(o) {
        // krEscapeHtml is shared-components.js's, loaded before anything
        // can open a dialog.
        var esc = krEscapeHtml;
        var stem = String(o.stem);
        var galleryUrl = '/gallery.html?photo=' + encodeURIComponent(stem);
        var what = '<span class="kr-lightbox-num">#' + esc(stem) + '</span>';
        if (o.text) what = '<span class="kr-lightbox-words" data-caption="' + esc(o.text) + '">' + esc(o.text) + '</span> ' + what;
        var parts = ['<span class="kr-lightbox-what">' + what + '</span>'];
        var shot = exposure(o.exif);
        if (shot) parts.push('<span class="kr-lightbox-exif"><span class="kr-sr-only">Taken with </span>' + esc(shot) + '</span>');
        if (o.place) {
            parts.push('<a class="kr-lightbox-link" href="/map.html?region=' + encodeURIComponent(o.place) +
                '">See this place on the map &rarr;</a>');
        }
        if (o.gallery) parts.push('<a class="kr-lightbox-link" href="' + galleryUrl + '">Open in the gallery &rarr;</a>');
        parts.push('<button type="button" class="kr-lightbox-copy" data-url="' + esc(o.url || galleryUrl) + '">Copy link</button>');
        return parts.join(' ');
    }

    // "EOS 60D · 250mm · f/6.3 · 1/400s · ISO 500" from a frame's entry in
    // data/photo-exif.json, whichever of its values it has; '' for none.
    // The lens is left to the gallery's figures, to keep this one line.
    function exposure(e) {
        if (!e) return '';
        return [
            e.camera && String(e.camera).replace(/^Canon /, ''),
            e.focal && e.focal + 'mm',
            e.aperture && 'f/' + e.aperture,
            e.shutter && e.shutter + 's',
            e.iso && 'ISO ' + e.iso
        ].filter(Boolean).join(' · ');
    }

    krLightboxCaption.exposure = exposure;
    window.krLightboxCaption = krLightboxCaption;

    document.addEventListener('click', function (e) {
        var btn = e.target && e.target.closest ? e.target.closest('.kr-lightbox-copy') : null;
        if (!btn || typeof krCopyText !== 'function') return;
        var url = new URL(btn.getAttribute('data-url') || '', window.location.href).href;
        krCopyText(url, function (ok) {
            var msg = ok ? 'Link copied' : 'Could not copy the link';
            btn.textContent = msg;
            krLightboxA11y.announce(openBox, msg);
            setTimeout(function () { if (btn.isConnected) btn.textContent = 'Copy link'; }, 2000);
        });
    });

    // ------------------------------------------------------------------
    // Content images
    // ------------------------------------------------------------------

    function wrapContentImages() {
        var imgs = document.querySelectorAll(CONTAINERS);
        Array.prototype.forEach.call(imgs, function (box) {
            Array.prototype.forEach.call(box.querySelectorAll('img'), function (img) {
                var src = img.getAttribute('src');
                var alt = img.getAttribute('alt');
                if (!src) return;
                if (img.closest('a')) return;
                if (alt === '') return;
                if (img.getBoundingClientRect().width < MIN_WIDTH) return;
                // A gallery thumbnail or hero crop opens its full frame on
                // the photos-v1 release, not the small file on the page
                // (which shows as the preview while the frame loads).
                var frame = /\/img\/photography\/(?:thumb|hero)\/(\d+)(?:@2x)?\.webp(?:\?.*)?$/.exec(src);
                if (frame && typeof KR_RELEASE === 'string') src = KR_RELEASE + frame[1] + '.png';
                var link = document.createElement('a');
                link.className = 'img-lightbox';
                link.setAttribute('href', src);
                // An image with no alt at all is an authoring slip, but its
                // link still needs a name.
                if (alt === null) link.setAttribute('aria-label', 'View image full size');
                img.parentNode.insertBefore(link, img);
                link.appendChild(img);
            });
        });
    }

    function itemOf(link) {
        var img = link.querySelector('img');
        return { src: link.getAttribute('href'), el: link, alt: img ? img.getAttribute('alt') || '' : '' };
    }

    // Only links that hold a picture. A figure opened inside a link makes
    // the HTML parser split the link in two, and the empty copy it leaves
    // beside the real one would be the same photograph again in the set,
    // with no caption.
    function photoLinks() {
        return Array.prototype.filter.call(document.querySelectorAll(PHOTO_SET), function (a) {
            return !!a.querySelector('img');
        });
    }

    function onContentClick(e) {
        if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        var link = e.target && e.target.closest ? e.target.closest('a.img-lightbox') : null;
        if (!link || !supported) return;
        var photos = photoLinks();
        var at = photos.indexOf(link);
        e.preventDefault();
        if (at !== -1) {
            krLightbox.open(photos.map(itemOf), at, {
                noun: 'Photograph',
                preload: [0, 1],
                returnFocus: link
            });
        } else {
            krLightbox.open([itemOf(link)], 0, { gallery: false, returnFocus: link });
        }
    }

    function init() {
        wrapContentImages();
        document.addEventListener('click', onContentClick);
    }

    // Plain DOMContentLoaded: this still runs after shared-components.js
    // has wrapped a post's photographs (it does that as it loads) and
    // before anything registered later.
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
}());
