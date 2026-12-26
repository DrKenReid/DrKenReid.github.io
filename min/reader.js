/* js/reader.js without its comments (.github/scripts/minify_js.py). Read that one. */
(function () {
'use strict';
if (window.krReader) return;
var K_VISIT = 'kr-last-visit';
var K_REF = 'kr-visit-ref';
var K_NEW_OFF = 'kr-new-off';
var K_POS = 'kr-pos';
var K_PROSE = 'kr-prose';
var K_READ = 'kr-read';
var NEW_CAP_DAYS = 60;
var POS_KEEP = 30;
var POS_LOW = 0.05;
var POS_HIGH = 0.95;
var POS_MIN_AGE = 10000;
var WRITE_EVERY = 1000;
var DAY = 864e5;
var MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july',
'august', 'september', 'october', 'november', 'december'];
var CARD_SEL = 'a.blog-card, .single-post-area, .kr-archive__row';
function parseDay(text) {
var s = String(text || '');
var m = /(\d{4})-(\d{2})-(\d{2})/.exec(s);
if (m) return new Date(+m[1], +m[2] - 1, +m[3]).getTime();
m = /(\d{1,2})\s+([A-Za-z]{3,})\.?,?\s+(\d{4})/.exec(s);
if (!m) return NaN;
var name = m[2].toLowerCase();
for (var i = 0; i < 12; i++) {
if (MONTHS[i] === name || MONTHS[i].slice(0, 3) === name.slice(0, 3)) {
return new Date(+m[3], i, +m[1]).getTime();
}
}
return NaN;
}
function referenceMs(stored, now) {
if (!stored || stored === '-') return NaN;
var t = Date.parse(stored);
if (isNaN(t)) return NaN;
return Math.min(Math.max(t, now - NEW_CAP_DAYS * DAY), now);
}
function isNewSince(dayMs, refMs) {
if (isNaN(dayMs) || isNaN(refMs)) return false;
var r = new Date(refMs);
return dayMs >= new Date(r.getFullYear(), r.getMonth(), r.getDate() + 1).getTime();
}
function shouldBadge(dayMs, refMs, hasRead, hasBadge) {
return !hasRead && !hasBadge && isNewSince(dayMs, refMs);
}
function countNew(posts, refMs, readMap) {
var n = 0;
for (var i = 0; i < (posts || []).length; i++) {
var slug = slugOf(posts[i] && posts[i].url);
if (slug && readMap && readMap[slug]) continue;
if (isNewSince(parseDay(posts[i] && posts[i].date), refMs)) n++;
}
return n;
}
function newLine(n) {
return n + ' new since your last visit';
}
function slugOf(path) {
var m = /(?:^|\/)blog\/([A-Za-z0-9_-]+)\.html(?:[?#].*)?$/.exec(String(path || ''));
return m ? m[1] : '';
}
function fractionAt(scrollY, top, height, vh) {
var span = height - vh;
if (!(span > 0)) return 0;
var f = (scrollY - top) / span;
return Math.round(Math.min(1, Math.max(0, f)) * 1000) / 1000;
}
function scrollTarget(f, top, height, vh) {
return Math.round(top + f * Math.max(0, height - vh));
}
function validEntry(e) {
return !!e && typeof e.f === 'number' && e.f >= 0 && e.f <= 1 && typeof e.t === 'number' && e.t > 0;
}
function updatePos(map, slug, f, now, isRead) {
var out = {};
var key;
for (key in (map || {})) {
if (Object.prototype.hasOwnProperty.call(map, key) && validEntry(map[key])) out[key] = map[key];
}
if (isRead || f > POS_HIGH) delete out[slug];
else out[slug] = { f: f, t: now };
var keys = Object.keys(out).sort(function (a, b) { return out[b].t - out[a].t; });
var kept = {};
for (var i = 0; i < keys.length && i < POS_KEEP; i++) kept[keys[i]] = out[keys[i]];
return kept;
}
function resumeFor(entry, now) {
if (!validEntry(entry)) return -1;
if (entry.f <= POS_LOW || entry.f >= POS_HIGH) return -1;
return now - entry.t >= POS_MIN_AGE ? entry.f : -1;
}
function noteText(entry, hasRead) {
if (hasRead || !validEntry(entry) || entry.f <= POS_LOW || entry.f >= POS_HIGH) return '';
return Math.round(entry.f * 100) + '% read';
}
window.krReader = {
parseDay: parseDay, referenceMs: referenceMs, isNewSince: isNewSince,
shouldBadge: shouldBadge, countNew: countNew, newLine: newLine, slugOf: slugOf,
fractionAt: fractionAt, scrollTarget: scrollTarget, updatePos: updatePos,
resumeFor: resumeFor, noteText: noteText
};
function lsGet(key) { try { return window.localStorage.getItem(key); } catch (e) { return null; } }
function lsSet(key, v) { try { window.localStorage.setItem(key, v); return true; } catch (e) { return false; } }
function lsDel(key) { try { window.localStorage.removeItem(key); } catch (e) {} }
function ssGet(key) { try { return window.sessionStorage.getItem(key); } catch (e) { return null; } }
function ssSet(key, v) { try { window.sessionStorage.setItem(key, v); return true; } catch (e) { return false; } }
function jsonObject(key) {
try {
var o = JSON.parse(lsGet(key) || '{}');
return o && typeof o === 'object' && !Array.isArray(o) ? o : {};
} catch (e) { return {}; }
}
function pathSlug(href) {
var path = String(href || '');
try { path = new URL(path, window.location.href).pathname; } catch (e) {}
return slugOf(path);
}
function setPressed(btn, on) {
if (typeof window.krSetPressed === 'function') { window.krSetPressed(btn, on); return; }
btn.classList.toggle('active', !!on);
btn.setAttribute('aria-pressed', on ? 'true' : 'false');
}
function reducedMotion() {
try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
}
function applyProse(v) {
var root = document.documentElement;
if (v === 's' || v === 'l') root.setAttribute('data-prose', v);
else root.removeAttribute('data-prose');
}
var prose = lsGet(K_PROSE);
if (prose !== 's' && prose !== 'l') prose = '';
if (prose) applyProse(prose);
var now = Date.now();
var ref = ssGet(K_REF);
if (ref === null) {
var stored = lsGet(K_VISIT);
if (ssSet(K_REF, stored || '-')) lsSet(K_VISIT, new Date(now).toISOString());
ref = stored || '-';
}
var refMs = referenceMs(ref, now);
var posMap = jsonObject(K_POS);
var thisSlug = '';
function cardSlug(card) {
var link = card.matches('a') ? card : card.querySelector('.post-title a, a.kr-archive__title');
return link ? pathSlug(link.getAttribute('href')) : '';
}
function cardDay(card) {
var t = card.querySelector('time[datetime]');
if (t) return parseDay(t.getAttribute('datetime'));
var line = card.querySelector('.blog-card-date, .post-meta span');
return parseDay(line ? line.textContent : '');
}
function decorate(card, readMap) {
if (card.__krReader) return;
card.__krReader = 1;
var slug = cardSlug(card);
if (!slug) return;
var hasRead = !!readMap[slug];
var hasBadge = !!card.querySelector('.kr-new-badge');
if (shouldBadge(cardDay(card), refMs, hasRead, hasBadge)) {
var cover = card.querySelector('.blog-card-img, .post-thumbnail');
if (cover) {
cover.insertAdjacentHTML('afterbegin', '<span class="kr-new-badge">New</span>');
} else if (card.classList.contains('kr-archive__row')) {
var meta = card.querySelector('.kr-archive__meta');
if (!meta) {
meta = document.createElement('span');
meta.className = 'kr-archive__meta';
card.appendChild(meta);
}
meta.insertAdjacentHTML('afterbegin', '<span class="kr-new-badge">New</span>');
}
}
var note = noteText(posMap[slug], hasRead || !!card.querySelector('.kr-read-mark'));
var line = card.querySelector('.blog-card-date, .post-meta, .kr-archive__meta');
if (note && line && !card.querySelector('.kr-pos-note')) {
line.insertAdjacentHTML('beforeend', '<span class="kr-pos-note">' + note + '</span>');
}
}
function decorateAll(root) {
var readMap = jsonObject(K_READ);
var nodes = (root || document).querySelectorAll(CARD_SEL);
for (var i = 0; i < nodes.length; i++) decorate(nodes[i], readMap);
}
function watchCards() {
decorateAll(document);
if (typeof MutationObserver !== 'function') return;
var pending = 0;
new MutationObserver(function (records) {
var hit = false;
for (var i = 0; i < records.length && !hit; i++) {
var added = records[i].addedNodes;
for (var j = 0; j < added.length; j++) {
var n = added[j];
if (n.nodeType === 1 && ((n.matches && n.matches(CARD_SEL)) || n.querySelector(CARD_SEL))) { hit = true; break; }
}
}
if (!hit || pending) return;
pending = window.setTimeout(function () { pending = 0; decorateAll(document); }, 60);
}).observe(document.body, { childList: true, subtree: true });
}
function newLineOnListing() {
var counter = document.getElementById('blog-counter');
if (!counter || !document.getElementById('blog-grid') || isNaN(refMs) || ssGet(K_NEW_OFF)) return;
var load = typeof window.loadBlogPosts === 'function'
? window.loadBlogPosts()
: window.fetch('data/posts.json').then(function (r) { return r.json(); });
load.then(function (posts) {
var n = countNew(posts, refMs, jsonObject(K_READ));
if (!n || document.querySelector('.kr-newsince')) return;
var box = document.createElement('div');
box.className = 'kr-newsince';
box.innerHTML = '<p class="kr-list-counter kr-newsince__text" role="status" aria-live="polite" aria-atomic="true"></p>' +
'<button type="button" class="kr-newsince__x" aria-label="Dismiss the new posts line">&times;</button>';
counter.parentNode.insertBefore(box, counter);
window.setTimeout(function () { box.firstChild.textContent = newLine(n); }, 150);
box.lastChild.addEventListener('click', function () {
ssSet(K_NEW_OFF, '1');
var hadFocus = box.contains(document.activeElement);
box.parentNode.removeChild(box);
var search = document.getElementById('blog-search') || document.getElementById('blog-search-static');
if (hadFocus && search) search.focus();
});
}).catch(function () {});
}
function initPost() {
var blog = document.querySelector('.blog-post');
thisSlug = pathSlug(window.location.pathname);
if (!blog || !thisSlug) return;
if (jsonObject(K_READ)[thisSlug]) {
if (posMap[thisSlug]) lsSet(K_POS, JSON.stringify(updatePos(posMap, thisSlug, 0, now, true)));
return;
}
var hold = false;
var chip = null;
var chipY = 0;
var timer = 0;
function box() {
var r = blog.getBoundingClientRect();
return { top: r.top + (window.pageYOffset || 0), height: r.height, vh: window.innerHeight || 0 };
}
function write() {
window.clearTimeout(timer);
timer = 0;
if (hold) return;
var b = box();
var f = fractionAt(window.pageYOffset || 0, b.top, b.height, b.vh);
var map = updatePos(jsonObject(K_POS), thisSlug, f, Date.now(), !!jsonObject(K_READ)[thisSlug]);
lsSet(K_POS, JSON.stringify(map));
}
function hideChip() {
if (!chip) return;
var el = chip;
chip = null;
hold = false;
el.classList.remove('is-visible');
window.setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 600);
}
function showChip(f) {
var b = box();
var target = scrollTarget(f, b.top, b.height, b.vh);
if (Math.abs(target - (window.pageYOffset || 0)) < b.vh) return;
var el = document.createElement('div');
el.className = 'kr-resume kr-offstage';
el.innerHTML = '<button type="button" class="kr-resume__go">Continue where you left off</button>' +
'<button type="button" class="kr-resume__x" aria-label="Hide this prompt">&times;</button>';
var opener = document.querySelector('.kr-opener');
if (opener && opener.parentNode) opener.parentNode.insertBefore(el, opener.nextSibling);
else blog.parentNode.insertBefore(el, blog);
el.firstChild.addEventListener('click', function () {
var nb = box();
hideChip();
window.scrollTo({
top: scrollTarget(f, nb.top, nb.height, nb.vh),
behavior: reducedMotion() ? 'auto' : 'smooth'
});
});
el.lastChild.addEventListener('click', hideChip);
chip = el;
hold = true;
chipY = window.pageYOffset || 0;
window.requestAnimationFrame(function () { window.requestAnimationFrame(function () { el.classList.add('is-visible'); }); });
}
window.addEventListener('scroll', function () {
if (chip && Math.abs((window.pageYOffset || 0) - chipY) > (window.innerHeight || 0) * 0.9) hideChip();
if (!hold && !timer) timer = window.setTimeout(write, WRITE_EVERY);
}, { passive: true });
document.addEventListener('visibilitychange', function () {
if (document.visibilityState === 'hidden' && timer) write();
});
var f = resumeFor(posMap[thisSlug], now);
if (f >= 0) showChip(f);
}
function initTextSize() {
var host = document.querySelector('.blog-post') &&
(document.querySelector('.kr-opener__kicker') || document.querySelector('.blog-post .blog-meta'));
if (!host || host.querySelector('.kr-prose-ctl')) return;
var native = typeof window.HTMLElement === 'function' && typeof window.HTMLElement.prototype.showPopover === 'function';
var wrap = document.createElement('span');
wrap.className = 'kr-prose-ctl';
wrap.innerHTML =
'<button type="button" class="kr-prose-btn" aria-label="Text size" aria-expanded="false" aria-controls="kr-prose-panel"' +
(native ? ' popovertarget="kr-prose-panel"' : '') + '><span aria-hidden="true">Aa</span></button>' +
'<div id="kr-prose-panel" class="kr-prose-panel' + (native ? '' : ' kr-prose-panel--plain') + '"' +
(native ? ' popover="auto"' : '') + ' role="group" aria-label="Text size">' +
'<button type="button" class="kr-prose-opt" data-prose="s">Smaller</button>' +
'<button type="button" class="kr-prose-opt" data-prose="">Default</button>' +
'<button type="button" class="kr-prose-opt" data-prose="l">Larger</button></div>';
host.appendChild(document.createTextNode(' '));
host.appendChild(wrap);
var btn = wrap.firstChild;
var panel = wrap.lastChild;
var opts = panel.querySelectorAll('.kr-prose-opt');
function sync() {
for (var i = 0; i < opts.length; i++) setPressed(opts[i], opts[i].getAttribute('data-prose') === prose);
}
function place() {
var r = btn.getBoundingClientRect();
panel.style.setProperty('--kr-prose-x', Math.max(8, r.left) + 'px');
panel.style.setProperty('--kr-prose-y', (r.bottom + 6) + 'px');
}
function isOpen() {
return native ? panel.matches(':popover-open') : panel.classList.contains('is-open');
}
function close(refocus) {
if (!isOpen()) return;
if (native) panel.hidePopover();
else { panel.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); }
if (refocus) btn.focus();
}
function focusCurrent() {
for (var i = 0; i < opts.length; i++) {
if (opts[i].getAttribute('aria-pressed') === 'true') { opts[i].focus(); return; }
}
}
for (var i = 0; i < opts.length; i++) {
opts[i].addEventListener('click', function () {
prose = this.getAttribute('data-prose');
if (prose) lsSet(K_PROSE, prose); else lsDel(K_PROSE);
applyProse(prose);
sync();
});
}
panel.addEventListener('keydown', function (e) {
if (e.key === 'Escape') { e.preventDefault(); close(true); }
});
if (native) {
panel.addEventListener('beforetoggle', function (e) { if (e.newState === 'open') place(); });
panel.addEventListener('toggle', function (e) {
var open = e.newState === 'open';
btn.setAttribute('aria-expanded', open ? 'true' : 'false');
if (open) focusCurrent();
});
} else {
btn.addEventListener('click', function () {
if (isOpen()) { close(false); return; }
place();
panel.classList.add('is-open');
btn.setAttribute('aria-expanded', 'true');
focusCurrent();
});
document.addEventListener('click', function (e) {
if (isOpen() && !wrap.contains(e.target)) close(false);
});
}
var openedAt = 0;
window.addEventListener('scroll', function () {
if (!isOpen()) { openedAt = window.pageYOffset || 0; return; }
if (Math.abs((window.pageYOffset || 0) - openedAt) > 40) close(false);
}, { passive: true });
sync();
}
function start() {
try {
var hasPos = Object.keys(posMap).length > 0;
if (!isNaN(refMs) || hasPos) watchCards();
if (document.getElementById('blog-grid')) newLineOnListing();
initPost();
initTextSize();
} catch (e) {}
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
else start();
})();
