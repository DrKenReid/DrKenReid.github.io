/* js/live-covers.js without its comments (.github/scripts/minify_js.py). Read that one. */
(function () {
'use strict';
var C = { a: '#ff9696', b: '#ffe89e', ink: 'rgba(255,255,255,0.85)', dim: 'rgba(255,255,255,0.32)',
red: '#fc6060', green: '#7dd3a5', blue: '#8fb4e6', veil: 'rgba(14,14,14,0.66)' };
var TAU = 6.2832;
function hash(str) {
var h = 2166136261;
for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
return h >>> 0;
}
function rng(seed) {
var a = seed >>> 0;
return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a);
t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function dot(ctx, x, y, r, fill) { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
function text(ctx, str, x, y, size, fill, weight, align, family) {
ctx.fillStyle = fill || C.ink;
ctx.font = (weight || 500) + ' ' + size + 'px ' + (family || 'Poppins, sans-serif');
ctx.textAlign = align || 'left';
ctx.textBaseline = 'middle';
ctx.fillText(str, x, y);
}
function line(ctx, x1, y1, x2, y2, stroke, width) {
ctx.strokeStyle = stroke || C.dim; ctx.lineWidth = width || 1;
ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}
function rect(ctx, x, y, w, h, fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); }
function clamp01(t) { return t < 0 ? 0 : t > 1 ? 1 : t; }
function ease(t) { t = clamp01(t); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
function phase(t, cycle) { return (t % cycle) / cycle; }
function alpha(colour, a) {
var m = /^#([0-9a-f]{6})$/i.exec(colour);
if (m) { var n = parseInt(m[1], 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
var p = String(colour).match(/[\d.]+/g);
return p && p.length >= 3 ? 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + a + ')' : colour;
}
function makeLandscape(rnd) {
var bumps = [];
for (var i = 0; i < 5; i++) bumps.push([rnd(), rnd(), 0.08 + rnd() * 0.16, 0.4 + rnd() * 0.8]);
var opt = [0.25 + rnd() * 0.5, 0.25 + rnd() * 0.5];
function f(x, y) {
var v = 2.2 * Math.hypot(x - opt[0], y - opt[1]);
for (var i = 0; i < bumps.length; i++) {
var b = bumps[i], d = Math.hypot(x - b[0], y - b[1]);
v -= b[3] * Math.exp(-(d * d) / (2 * b[2] * b[2]));
}
return v;
}
function shade(w, h) {
var c = document.createElement('canvas'); c.width = w; c.height = h;
var g = c.getContext('2d'), cell = Math.max(4, Math.round(w / 56));
var vals = [], mn = Infinity, mx = -Infinity;
for (var y = 0; y < h; y += cell) for (var x = 0; x < w; x += cell) {
var v = f(x / w, y / h); vals.push(v); if (v < mn) mn = v; if (v > mx) mx = v;
}
var k = 0;
for (var yy = 0; yy < h; yy += cell) for (var xx = 0; xx < w; xx += cell) {
var t = (vals[k++] - mn) / (mx - mn || 1);
g.fillStyle = 'rgba(255,' + Math.round(150 + 80 * t) + ',' + Math.round(150 - 60 * t) + ',' + (0.06 + 0.14 * (1 - t)).toFixed(3) + ')';
g.fillRect(xx, yy, cell, cell);
}
return c;
}
return { f: f, opt: opt, shade: shade };
}
var KINDS = {};
var rescan = null;
function define(slug, factory) {
KINDS[slug] = factory;
if (!rescan) rescan = requestAnimationFrame(function () { rescan = null; scan(document.body); });
}
function kindFor(href) {
var slug = (href || '').split('/').pop().replace(/\.html$/, '');
return KINDS[slug] ? slug : null;
}
function make(kind, w, h, seed, arg) {
if (!KINDS[kind]) return null;
return KINDS[kind](w, h, rng(seed >>> 0), arg === undefined ? null : arg);
}
var STEP = 1000 / 60, MAX_STEPS = 4;
var SELECTOR = 'a.blog-card, .single-post-area[data-href], [data-live]';
var runs = new WeakMap();
var bound = new WeakSet();
function still() {
return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
function canRun() {
if (still()) return false;
if (window.matchMedia && window.matchMedia('(hover: none)').matches) return false;
return true;
}
function hostOf(card) {
return card.querySelector('[data-live-host]') || card.querySelector('.blog-card-img, .post-thumbnail') ||
(card.hasAttribute('data-live') ? card : null);
}
function hrefOf(card) {
return card.getAttribute('data-live-href') || card.getAttribute('href') || card.getAttribute('data-href') || '';
}
function kindOf(card) {
var key = card.getAttribute('data-live');
if (key && KINDS[key]) return key;
return kindFor(hrefOf(card));
}
function mount(card) {
if (runs.has(card)) return runs.get(card);
var host = hostOf(card);
if (!host) return null;
var box = host.getBoundingClientRect();
if (!box.width || !box.height) return null;
var kind = kindOf(card);
if (!kind) return null;
var arg = null;
try { arg = JSON.parse(card.getAttribute('data-live-arg') || 'null'); } catch (e) { arg = null; }
var dpr = Math.min(window.devicePixelRatio || 1, 2);
var c = document.createElement('canvas');
c.className = 'kr-live-cover' + (card.hasAttribute('data-live-under') ? ' kr-live-cover--under' : '');
c.width = Math.round(box.width * dpr);
c.height = Math.round(box.height * dpr);
c.setAttribute('aria-hidden', 'true');
c.setAttribute('data-kind', kind);
host.appendChild(c);
var ctx = c.getContext('2d');
ctx.scale(dpr, dpr);
var href = hrefOf(card);
var algo = KINDS[kind](box.width, box.height, rng(hash(href || kind)), arg);
var veil = algo.veil !== false || card.hasAttribute('data-live-under');
var run = { raf: 0, on: false, view: false, shown: false, last: 0, acc: STEP, canvas: c,
w: box.width, h: box.height };
runs.set(card, run);
card.classList.add('kr-live-on');
function paint() {
ctx.clearRect(0, 0, box.width, box.height);
if (veil) { ctx.fillStyle = C.veil; ctx.fillRect(0, 0, box.width, box.height); }
algo.draw(ctx);
run.shown = true;
}
run.paint = paint;
run.step = function () { algo.step(); };
run.frame = function (ts) {
if (!run.on) return;
if (run.view && pace(ts)) { balance(); if (!run.on) return; }
if (run.last) run.acc += Math.min(100, ts - run.last);
run.last = ts;
var steps = 0;
while (run.acc >= STEP && steps < MAX_STEPS) { algo.step(); run.acc -= STEP; steps++; }
if (run.acc > STEP * MAX_STEPS) run.acc = 0;
if (steps) paint();
run.raf = requestAnimationFrame(run.frame);
};
requestAnimationFrame(function () { c.classList.add('is-on'); });
return run;
}
function play(run) {
if (run.on) return;
run.on = true;
run.last = 0;
run.raf = requestAnimationFrame(run.frame);
}
function pause(run) {
run.on = false;
cancelAnimationFrame(run.raf);
}
function unmount(card) {
var run = runs.get(card);
if (!run) return;
pause(run);
runs.delete(card);
card.classList.remove('kr-live-on');
run.canvas.remove();
}
function start(card) {
if (still()) return;
var run = mount(card);
if (run) play(run);
}
var VIEW = '[data-live-play="view"]';
var VIEW_MAX = 9, VIEW_MIN = 3;
var STILL_AT = 120, ROLL_MS = 6;
var LATE_MS = 40, LATE_RUN = 45;
var viewMax = VIEW_MAX;
var seen = [];
var owners = new WeakMap();
var watcher = null, sizer = null;
var paceAt = 0, late = 0;
function playsInView(card) {
return 'IntersectionObserver' in window && !!(card.closest && card.closest(VIEW));
}
function balance() {
var moving = !still();
for (var i = 0; i < seen.length; i++) {
var run = runs.get(seen[i]);
if (!run) continue;
if (moving && i < viewMax) { play(run); continue; }
pause(run);
if (!run.shown && !run.rolling) roll(run);
}
}
function roll(run) {
var left = STILL_AT;
run.rolling = true;
(function slice() {
var until = Date.now() + ROLL_MS;
while (left > 0 && Date.now() < until) { run.step(); left--; }
if (run.on || !run.canvas.isConnected) { run.rolling = false; return; }
if (left > 0) { setTimeout(slice, 0); return; }
run.rolling = false;
run.paint();
}());
}
function pace(ts) {
if (ts === paceAt) return false;
var gap = ts - paceAt;
paceAt = ts;
late = gap > LATE_MS && gap < 250 ? late + 1 : 0;
if (late < LATE_RUN || viewMax <= VIEW_MIN) return false;
late = 0;
viewMax--;
return true;
}
function arrive(card) {
var host = hostOf(card), run = runs.get(card);
var box = host && host.getBoundingClientRect();
if (run && box && (Math.abs(run.w - box.width) > 1 || Math.abs(run.h - box.height) > 1)) {
unmount(card);
run = null;
}
if (!run) {
run = mount(card);
if (!run) return;
run.view = true;
}
if (seen.indexOf(card) < 0) seen.push(card);
}
function depart(card) {
var i = seen.indexOf(card);
if (i >= 0) seen.splice(i, 1);
var run = runs.get(card);
if (run) pause(run);
}
function observe(card) {
var host = hostOf(card);
if (!host) return;
if (!watcher) {
watcher = new IntersectionObserver(function (entries) {
for (var i = 0; i < entries.length; i++) {
var owner = owners.get(entries[i].target);
if (!owner) continue;
if (entries[i].isIntersecting) arrive(owner); else depart(owner);
}
balance();
});
if ('ResizeObserver' in window) {
sizer = new ResizeObserver(function (entries) {
for (var i = 0; i < entries.length; i++) {
var owner = owners.get(entries[i].target);
if (owner && seen.indexOf(owner) >= 0) arrive(owner);
}
balance();
});
}
var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
if (calm && calm.addEventListener) calm.addEventListener('change', balance);
}
owners.set(host, card);
watcher.observe(host);
if (sizer) sizer.observe(host);
}
function bind(card, hover) {
if (bound.has(card) || !kindOf(card)) return;
var inView = playsInView(card);
if (!inView && !hover) return;
bound.add(card);
card.classList.add('kr-live-card');
if (card.hasAttribute('data-live')) card.classList.add('kr-live-host');
if (inView) { observe(card); return; }
card.addEventListener('mouseenter', function () { start(card); });
card.addEventListener('mouseleave', function () { unmount(card); });
card.addEventListener('focusin', function () { start(card); });
card.addEventListener('focusout', function () { unmount(card); });
if ((card.matches && card.matches(':hover')) || card === document.activeElement) start(card);
}
function scan(root) {
if (!root || !root.querySelectorAll) return;
var hover = canRun();
if (root.matches && root.matches(SELECTOR)) bind(root, hover);
var found = root.querySelectorAll(SELECTOR);
for (var i = 0; i < found.length; i++) bind(found[i], hover);
}
function watch() {
if (!('MutationObserver' in window)) return;
var queue = [], flush = null;
new MutationObserver(function (records) {
for (var r = 0; r < records.length; r++) {
var added = records[r].addedNodes;
for (var i = 0; i < added.length; i++) if (added[i].nodeType === 1) queue.push(added[i]);
}
if (queue.length && !flush) {
flush = requestAnimationFrame(function () {
flush = null;
var batch = queue; queue = [];
for (var i = 0; i < batch.length; i++) if (batch[i].isConnected) scan(batch[i]);
});
}
}).observe(document.body, { childList: true, subtree: true });
}
function boot() { scan(document.body); watch(); }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
window.krLiveCovers = {
define: define, kindFor: kindFor, make: make,
attach: function (root) { scan(root || document.body); },
get kinds() { return Object.keys(KINDS); },
helpers: { C: C, TAU: TAU, dot: dot, text: text, line: line, rect: rect, ease: ease, clamp01: clamp01,
phase: phase, alpha: alpha, hash: hash, rng: rng, makeLandscape: makeLandscape }
};
}());
