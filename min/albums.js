/* js/albums.js without its comments (.github/scripts/minify_js.py). Read that one. */
(function () {
var OUT_SCALE = 1.06;
var REVEAL_MARGIN = 8;
function reveal(crate, sleeve) {
if (getComputedStyle(crate).overflowX === 'visible' || crate.scrollWidth <= crate.clientWidth + 1) return;
var label = sleeve.querySelector('.kr-crate__label');
var n = +getComputedStyle(crate).getPropertyValue('--kr-n') || 1;
var at = n > 1 ? +sleeve.style.getPropertyValue('--i') / (n - 1) : 0;
var left = sleeve.offsetLeft, width = sleeve.offsetWidth * OUT_SCALE;
var from = left, to = left + width;
if (label) {
var lw = label.offsetWidth;
var ll = left + OUT_SCALE * at * (sleeve.offsetWidth - lw);
from = Math.min(from, ll);
to = Math.max(to, ll + OUT_SCALE * lw);
}
var target = crate.scrollLeft;
if (to - from + 2 * REVEAL_MARGIN > crate.clientWidth) target = (from + to - crate.clientWidth) / 2;
else if (from - REVEAL_MARGIN < target) target = from - REVEAL_MARGIN;
else if (to + REVEAL_MARGIN > target + crate.clientWidth) target = to + REVEAL_MARGIN - crate.clientWidth;
if (target === crate.scrollLeft) return;
var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
crate.scrollTo({ left: Math.max(0, target), behavior: still ? 'auto' : 'smooth' });
}
function initTouch(crate) {
var touched = false;
var hovered = null;
var canHover = window.matchMedia ? window.matchMedia('(hover: hover)') : null;
function putBack() {
var out = crate.querySelector('.kr-crate__sleeve.is-out');
if (out) out.classList.remove('is-out');
}
crate.addEventListener('pointerdown', function (e) {
touched = e.pointerType === 'touch' || e.pointerType === 'pen';
var sleeve = e.target.closest ? e.target.closest('.kr-crate__sleeve') : null;
hovered = sleeve && canHover && canHover.matches && sleeve.matches(':hover') ? sleeve : null;
}, { passive: true });
crate.addEventListener('pointercancel', function () { touched = false; }, { passive: true });
crate.addEventListener('click', function (e) {
var sleeve = e.target.closest ? e.target.closest('.kr-crate__sleeve') : null;
var tap = touched, wasOut = sleeve !== null && sleeve === hovered;
touched = false;
hovered = null;
if (!sleeve || !tap || e.detail === 0) return;
if (wasOut || sleeve.classList.contains('is-out') || sleeve.matches(':focus-visible')) return;
e.preventDefault();
putBack();
sleeve.classList.add('is-out');
reveal(crate, sleeve);
});
document.addEventListener('pointerdown', function (e) {
if (!e.target.closest || !e.target.closest('.kr-crate__sleeve')) putBack();
}, { passive: true });
}
function initKeys(crate) {
crate.addEventListener('focusin', function (e) {
var sleeve = e.target.closest ? e.target.closest('.kr-crate__sleeve') : null;
if (!sleeve) return;
var keyed = false;
try { keyed = sleeve.matches(':focus-visible'); } catch (err) {}
if (!keyed) return;
requestAnimationFrame(function () {
if (document.activeElement === sleeve) reveal(crate, sleeve);
});
});
}
document.addEventListener('DOMContentLoaded', function () {
var crate = document.getElementById('kr-crate');
if (!crate) return;
krFetchJson('data/topalbums.json').then(function (data) {
var albums = (data && data.albums) || [];
if (!albums.length) { crate.hidden = true; return; }
var filed = albums.slice().reverse();
crate.style.setProperty('--kr-n', filed.length);
crate.innerHTML = filed.map(function (a, i) {
var name = krEscapeHtml(a.name), artist = krEscapeHtml(a.artist);
var plays = krEscapeHtml(a.plays);
return '<span class="kr-crate__slot" role="listitem">' +
'<a class="kr-crate__sleeve" href="' + krEscapeHtml(a.url) + '" target="_blank" rel="noopener noreferrer" style="--i:' + i + '" aria-label="' + name + ' by ' + artist + ', ' + plays + ' plays on Last.fm">' +
'<img src="' + krEscapeHtml(a.img) + '" alt="" loading="lazy" width="300" height="300"' +
' onerror="this.closest(\'.kr-crate__slot\').remove()">' +
'<span class="kr-crate__label" aria-hidden="true"><span class="kr-crate__name">' + name + '</span>' +
'<span class="kr-crate__artist">' + artist + ' · ' + plays + ' plays</span></span>' +
'</a></span>';
}).join('') + '<span class="kr-crate__board" aria-hidden="true"></span>';
crate.scrollLeft = crate.scrollWidth;
initTouch(crate);
initKeys(crate);
var count = document.getElementById('kr-crate-count');
if (count) count.textContent = filed.length;
var asOf = document.getElementById('kr-crate-asof');
if (asOf && data.updated && typeof formatPostDate === 'function') {
asOf.textContent = ' as of ' + formatPostDate(data.updated);
}
}).catch(function () { crate.hidden = true; });
});
}());
