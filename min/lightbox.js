/* js/lightbox.js without its comments (.github/scripts/minify_js.py). Read that one. */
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
var PHOTO_SET = '.blog-post a.img-lightbox.portfolio-img';
var MIN_WIDTH = 80;
var STATUS_CLASS = 'kr-lightbox-status';
var PREVIEW_CLASS = 'kr-lightbox-preview';
var LOADING_CLASS = 'kr-lightbox-loading';
var ZOOM_CLASS = 'kr-zoomed';
var SWIPE_MIN = 50;
var SIZE_POLL_MS = 50;
var FIGURE_GAP = 10;
var FIT_ROUNDS = 6;
var supported = typeof HTMLDialogElement === 'function' &&
typeof document.createElement('dialog').showModal === 'function';
var openBox = null;
function reducedMotion() {
return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}
function plainText(html) {
var t = document.createElement('template');
t.innerHTML = html || '';
return (t.content.textContent || '').replace(/\s+/g, ' ').trim();
}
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
d.addEventListener('cancel', function (e) { e.preventDefault(); self.close(); });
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
void this.dialog.offsetWidth;
this.dialog.classList.add('is-ready');
this.emit('open');
this.announceNow();
return this;
};
Lightbox.prototype.item = function () { return this.items[this.index]; };
Lightbox.prototype.fit = function () {
var bar = this.bar;
if (!this.isOpen || !bar || !bar.offsetHeight) return;
var want = Math.ceil(bar.offsetHeight) + FIGURE_GAP;
var now = parseFloat(this.dialog.style.getPropertyValue('--kr-lightbox-room')) || 0;
if (Math.abs(want - now) <= 1 || this.fitRounds++ >= FIT_ROUNDS) return;
this.dialog.style.setProperty('--kr-lightbox-room', want + 'px');
};
Lightbox.prototype.captionHtml = function (item) {
if (this.opts.caption) return this.opts.caption(item, this.index);
if (typeof item.caption === 'string') return item.caption;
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
Lightbox.prototype.refresh = function () {
if (!this.isOpen) return;
this.render();
this.emit('change');
this.updateChrome();
this.announce(this.where());
};
Lightbox.prototype.where = function () {
var count = this.count();
var caption = captionOf(this.item());
var where = count > 1 ? this.noun + ' ' + (this.index + 1) + ' of ' + count : this.noun;
return where + (caption ? ': ' + caption : '');
};
Lightbox.prototype.announce = function (text) {
var self = this;
clearTimeout(this.announceTimer);
this.announceTimer = setTimeout(function () {
if (self.status) self.status.textContent = text;
}, 120);
};
Lightbox.prototype.announceNow = function () { this.announce(this.where()); };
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
function preview(lb, item, img) {
if (img.complete && img.naturalWidth) return;
var thumb = previewSrc(item);
if (!thumb) return;
img.style.setProperty('--kr-lightbox-thumb', 'url("' + thumb.replace(/"/g, '%22') + '")');
img.classList.add(PREVIEW_CLASS);
lb.dialog.classList.add(LOADING_CLASS);
}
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
function onDialogClick(lb, e) {
var t = e.target;
if (t === lb.dialog || t === lb.stage) { lb.close(); return; }
if (t === lb.img) {
var p = pictureRect(lb.img);
var inside = e.clientX >= p.left && e.clientX <= p.left + p.width &&
e.clientY >= p.top && e.clientY <= p.top + p.height;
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
function bindSwipe(lb, d) {
var from = null;
d.addEventListener('touchstart', function (e) {
from = null;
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
function krLightboxCaption(o) {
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
var frame = /\/img\/photography\/(?:thumb|hero)\/(\d+)(?:@2x)?\.webp(?:\?.*)?$/.exec(src);
if (frame && typeof KR_RELEASE === 'string') src = KR_RELEASE + frame[1] + '.png';
var link = document.createElement('a');
link.className = 'img-lightbox';
link.setAttribute('href', src);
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
if (document.readyState === 'loading') {
document.addEventListener('DOMContentLoaded', init);
} else {
init();
}
}());
