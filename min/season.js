/* js/season.js without its comments (.github/scripts/minify_js.py). Read that one. */
(function () {
'use strict';
var season = typeof krSeason === 'function' ? krSeason() : null;
if (!season) return;
var reduced = window.matchMedia &&
window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var LEAF_COLOURS = ['#c4512a', '#e07a2e', '#e8a33d', '#b7782a', '#8c3b1f', '#d9b44a'];
var MAPLE = 'M12 1.5l1.7 4.4 3.3-1.7-.9 4.3 4.3-.6-2.5 3.3 3.6 1.7-4.5 1.1 1 3-3.7-1.4-1.6 1.9' +
'-.2-2.2-.5 0-.2 2.2-1.6-1.9-3.7 1.4 1-3-4.5-1.1 3.6-1.7-2.5-3.3 4.3.6-.9-4.3 3.3 1.7z';
var OVAL = 'M12 2c4.5 3 6 7.5 5 12-.6 2.8-2.6 5.3-5 6.5-2.4-1.2-4.4-3.7-5-6.5C6 9.5 7.5 5 12 2z';
var DOT = 'M8.5 12a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0z';
function bar(x0, y0, len, deg, wide) {
var a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
var nx = -s * wide / 2, ny = c * wide / 2;
var x1 = x0 + c * len, y1 = y0 + s * len;
return 'M' + [x0 + nx, y0 + ny].map(fix).join(' ') + 'L' +
[x1 + nx, y1 + ny, x1 - nx, y1 - ny, x0 - nx, y0 - ny].map(fix).join(' ') + 'z';
}
function fix(v) { return v.toFixed(2); }
var TWIG = 'M64 2C52 6 41 10 31 17S13 31 6 41M45 9c-2 6-2 11 1 16M26 21c-6-1-11 1-15 4';
function flake(cx, cy, r) {
var d = '';
for (var i = 0; i < 6; i++) {
var deg = i * 60 - 90;
d += bar(cx, cy, r, deg, r * 0.16);
var a = deg * Math.PI / 180;
var bx = cx + Math.cos(a) * r * 0.55, by = cy + Math.sin(a) * r * 0.55;
d += bar(bx, by, r * 0.36, deg - 45, r * 0.12) + bar(bx, by, r * 0.36, deg + 45, r * 0.12);
}
return d;
}
function star(cx, cy, r, points, pinch) {
var d = '';
for (var i = 0; i < points * 2; i++) {
var a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
var rr = i % 2 ? r * (pinch || 0.45) : r;
d += (i ? 'L' : 'M') + fix(cx + Math.cos(a) * rr) + ' ' + fix(cy + Math.sin(a) * rr);
}
return d + 'z';
}
function ready(fn) {
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
else fn();
}
function svg(className, viewBox, body) {
return '<svg class="' + className + '" viewBox="' + viewBox + '" aria-hidden="true" focusable="false">' +
body + '</svg>';
}
var ORANGE = ['#c9581a', '#e5761f', '#b44f15'];
function pumpkin(face, colours) {
var c = colours || ORANGE;
var faces = [
'<path class="kr-season-glow" d="M17 28l5-8 5 8zM37 28l5-8 5 8zM30 33l2-4 2 4z' +
'M16 37c5 10 27 10 32 0l-4 1-2 4-3-3-3 3-3-3-3 3-3-3-3 3-2-4z"/>',
'<path class="kr-season-glow" d="M19 26a4 4 0 1 0 8 0a4 4 0 1 0-8 0zM37 26a4 4 0 1 0 8 0a4 4 0 1 0-8 0z' +
'M27 41a5 6 0 1 0 10 0a5 6 0 1 0-10 0z"/>',
'<path class="kr-season-glow" d="M17 22l10 4-8 4zM47 22l-10 4 8 4z' +
'M18 39c6 6 22 6 28-2l-5 1-2 3-3-2-4 3-3-3-4 2-2-3z"/>'
];
return svg('kr-season-pumpkin', '0 0 64 56',
'<path d="M31 11c-.5-4 1-8 5-10l2.5 2.5c-3 1.5-4 4-4 7.5z" fill="#5b6b2c"/>' +
'<ellipse cx="20" cy="33" rx="15" ry="19" fill="' + c[0] + '"/>' +
'<ellipse cx="44" cy="33" rx="15" ry="19" fill="' + c[0] + '"/>' +
'<ellipse cx="32" cy="32" rx="15" ry="21" fill="' + c[1] + '"/>' +
'<path d="M26 13c-4 6-4 33 0 39M38 13c4 6 4 33 0 39" fill="none" stroke="' + c[2] + '" stroke-width="1.4"/>' +
(face === null ? '' : faces[face % faces.length]));
}
function leaf(path, colour, size, turn) {
return bit(24, 24, size, turn, '<path d="' + path + '" fill="' + colour + '"/>' +
'<path d="M12 14v9" stroke="' + colour + '" stroke-width="1.2"/>');
}
function bit(vw, vh, w, turn, body) {
return '<svg class="kr-season-leaf" viewBox="0 0 ' + vw + ' ' + vh + '" width="' + w + '" height="' + fix(w * vh / vw) + '"' +
(turn ? ' style="transform: rotate(' + turn + 'deg)"' : '') + ' aria-hidden="true" focusable="false">' + body + '</svg>';
}
function leafAt(path, colour, x, y, turn, scale) {
return '<g transform="translate(' + x + ' ' + y + ') rotate(' + turn + ') scale(' + scale + ') translate(-12 -12)">' +
'<path d="' + path + '" fill="' + colour + '"/></g>';
}
function strewnLeaves(c) {
return [leaf(MAPLE, c[0], 18, -30), leaf(OVAL, c[2], 16, 70), leaf(MAPLE, c[4], 14, 20),
leaf(MAPLE, c[3], 17, -60), leaf(OVAL, c[1], 13, 110)];
}
var dress = null;
function corners() {
var header = document.querySelector('.header-area');
if (header && !header.querySelector('.kr-season-corner')) {
header.appendChild(corner('kr-season-corner kr-season-corner--bar'));
}
var opener = document.querySelector('.breadcrumb-area, .kr-opener, .welcome-area');
if (opener && !opener.querySelector('.kr-season-corner')) {
opener.appendChild(corner('kr-season-corner kr-season-corner--opener'));
}
}
function corner(className) {
var el = document.createElement('div');
el.className = className;
el.setAttribute('aria-hidden', 'true');
el.innerHTML = svg('kr-season-corner__art', '0 0 64 64', dress.corner()) +
'<span class="kr-season-dangler">' + dress.dangler + '</span>';
return el;
}
function airCfg() {
var l = dress.leaves;
if (!l.light) return l;
return document.documentElement.getAttribute('data-theme') === 'dark' ? l.dark : l.light;
}
var paths = null, pathsOf = null, pathsGen = 0;
function leafPaths() {
var cfg = airCfg();
if (pathsOf !== cfg && window.Path2D) {
paths = cfg.shapes.map(function (d) { return new Path2D(d); });
pathsOf = cfg;
pathsGen++;
}
return paths;
}
var SPRITE = 48, SPRITE_PAD = 12;
var sprites = {};
function sprite(shape, colour, blur) {
var key = (shape < 0 ? 'dot' : pathsGen + '.' + shape) + ' ' + colour + ' ' + blur;
if (sprites[key]) return sprites[key];
var c = document.createElement('canvas');
c.width = c.height = SPRITE + SPRITE_PAD * 2;
var g = c.getContext('2d');
g.translate(SPRITE_PAD, SPRITE_PAD);
g.shadowColor = colour;
g.shadowBlur = blur;
g.fillStyle = colour;
if (shape < 0) {
g.beginPath();
g.arc(SPRITE / 2, SPRITE / 2, SPRITE / 4, 0, Math.PI * 2);
g.fill();
} else {
g.scale(SPRITE / 24, SPRITE / 24);
g.fill(leafPaths()[shape]);
}
return (sprites[key] = c);
}
function makeLeaf(w, h, anywhere) {
var cfg = airCfg(), colours = cfg.colours, size = cfg.size || [16, 32];
var rise = cfg.kind === 'rise', twinkle = cfg.kind === 'twinkle';
var start = rise ? h + 30 + Math.random() * h * 0.5 : -30 - Math.random() * h * 0.5;
var n = leafPaths().length;
return {
x: Math.random() * w,
y: anywhere || twinkle ? Math.random() * h : start,
size: size[0] + Math.random() * (size[1] - size[0]),
fall: twinkle ? (Math.random() - 0.5) * 6 : (rise ? -1 : 1) * (18 + Math.random() * 26),
drift: twinkle ? (Math.random() - 0.5) * 8 : -6 + Math.random() * 18,
swayAmp: twinkle ? 4 + Math.random() * 8 : 14 + Math.random() * 22,
swaySpeed: 0.6 + Math.random() * 1.1,
phase: Math.random() * Math.PI * 2,
spin: cfg.tumble ? (Math.random() - 0.5) * 1.6 : 0,
turn: cfg.tumble ? Math.random() * Math.PI * 2 : 0,
flutter: 1.5 + Math.random() * 2.5,
pulse: 0.7 + Math.random() * 1.6,
colour: colours[(Math.random() * colours.length) | 0],
shape: Math.random() < 0.7 || n < 2 ? 0 : 1 + ((Math.random() * (n - 1)) | 0)
};
}
var AVOID_PAD = 10, AVOID_FADE = 28;
var FACE = [0.52, 0, 0.79, 0.82];
var portraits = {};
function clearance(avoid, x, y, r) {
var f = 1;
if (!avoid) return f;
for (var i = 0; i < avoid.length; i++) {
var a = avoid[i];
var dx = Math.max(a[0] - x, 0, x - a[2]), dy = Math.max(a[1] - y, 0, y - a[3]);
var d = Math.sqrt(dx * dx + dy * dy) - r;
if (d < AVOID_FADE) {
f = Math.min(f, Math.max(0, d / AVOID_FADE));
if (f === 0) break;
}
}
return f;
}
function portraitRatio(bg, then) {
var m = /url\(["']?([^"')]+)/.exec(getComputedStyle(bg).backgroundImage || '');
if (!m) return 0;
var got = portraits[m[1]];
if (got === undefined) {
portraits[m[1]] = 0;
var img = new Image();
img.onload = function () { portraits[m[1]] = img.naturalWidth / img.naturalHeight || 0; then(); };
img.src = m[1];
return 0;
}
return got;
}
function typeRects(host, pad) {
var hr = host.getBoundingClientRect(), out = [];
function add(r) {
if (r.width < 3 || r.height < 3) return;
out.push([r.left - hr.left - pad, r.top - hr.top - pad, r.right - hr.left + pad, r.bottom - hr.top + pad]);
}
function shown(el) {
for (var up = el; up && up !== host; up = up.parentElement) {
if (/(^| )kr-season-/.test(up.className && up.className.baseVal === undefined ? up.className : '')) return false;
}
return !el.checkVisibility || el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
}
var walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT), range = document.createRange(), node;
while ((node = walker.nextNode())) {
if (!/\S/.test(node.nodeValue) || !node.parentElement || !shown(node.parentElement)) continue;
range.selectNodeContents(node);
Array.prototype.forEach.call(range.getClientRects(), add);
}
Array.prototype.forEach.call(host.querySelectorAll('a, button, img, video, canvas:not(.kr-season-leaves)'), function (el) {
if (shown(el)) add(el.getBoundingClientRect());
});
return out;
}
function avoidRects(host, then) {
var hr = host.getBoundingClientRect(), out = typeRects(host, AVOID_PAD);
var bg = host.querySelector('.slide-bg--portrait');
var ratio = bg ? portraitRatio(bg, then) : 0;
if (ratio) {
var br = bg.getBoundingClientRect(), cs = getComputedStyle(bg);
var ih = Math.max(br.height, br.width / ratio), iw = ih * ratio;
var px = parseFloat(cs.backgroundPositionX) / 100, py = parseFloat(cs.backgroundPositionY) / 100;
var x0 = br.left + (br.width - iw) * (isNaN(px) ? 0.5 : px), y0 = br.top + (br.height - ih) * (isNaN(py) ? 0.5 : py);
var pad = AVOID_PAD + 14;
out.push([x0 + FACE[0] * iw - hr.left - pad, y0 + FACE[1] * ih - hr.top - pad,
x0 + FACE[2] * iw - hr.left + pad, y0 + FACE[3] * ih - hr.top + pad]);
}
return out;
}
function drawLeaf(ctx, l, t, avoid) {
var shapes = leafPaths(), cfg = airCfg();
if (!shapes) return;
var x = l.x + Math.sin(t * l.swaySpeed + l.phase) * l.swayAmp;
var clear = clearance(avoid, x, l.y, l.size * 0.5);
if (clear <= 0.02) return;
ctx.save();
ctx.translate(x, l.y);
ctx.rotate(l.turn + t * l.spin);
if (cfg.tumble) ctx.scale(Math.max(0.15, Math.abs(Math.cos(t * l.flutter + l.phase))), 1);
ctx.globalAlpha = clear * (cfg.kind === 'twinkle' ? 0.25 + 0.7 * (0.5 + 0.5 * Math.sin(t * l.pulse + l.phase)) : 0.92);
if (cfg.glow) {
var k = l.size / SPRITE;
ctx.drawImage(sprite(l.shape, l.colour, 24), -(SPRITE / 2 + SPRITE_PAD) * k, -(SPRITE / 2 + SPRITE_PAD) * k,
(SPRITE + SPRITE_PAD * 2) * k, (SPRITE + SPRITE_PAD * 2) * k);
} else {
ctx.scale(l.size / 24, l.size / 24);
ctx.translate(-12, -12);
ctx.fillStyle = l.colour;
ctx.fill(shapes[l.shape]);
}
ctx.restore();
}
var ROCKET_LIFE = 3;
function makeRocket(w, h) {
var colours = airCfg().colours;
return { x: w * (0.1 + Math.random() * 0.8), y: h + 10, vy: -(h * 0.9 + Math.random() * h * 0.5), age: 0,
top: h * (0.15 + Math.random() * 0.35), colour: colours[(Math.random() * colours.length) | 0] };
}
function burst(r, sparks) {
var n = 28 + ((Math.random() * 14) | 0), speed = 60 + Math.random() * 70;
for (var i = 0; i < n; i++) {
var a = i / n * Math.PI * 2 + Math.random() * 0.2;
var v = speed * (0.75 + Math.random() * 0.35);
sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0,
life: 1.1 + Math.random() * 0.7, colour: r.colour });
}
}
function drawSpark(ctx, x, y, size, colour, alpha, glow, avoid) {
alpha *= clearance(avoid, x, y, size * 2);
if (alpha <= 0.02) return;
ctx.globalAlpha = alpha;
if (glow) {
var s = size * 4 * (SPRITE + SPRITE_PAD * 2) / SPRITE;
ctx.drawImage(sprite(-1, colour, 16), x - s / 2, y - s / 2, s, s);
return;
}
ctx.fillStyle = colour;
ctx.beginPath();
ctx.arc(x, y, size, 0, Math.PI * 2);
ctx.fill();
}
var CALM = /\/(gallery|map)(\.html)?$/.test(location.pathname);
var skies = [];
function fallingLeaves(host, before) {
if (!host || host.querySelector('.kr-season-leaves') || !leafPaths()) return;
var canvas = document.createElement('canvas');
canvas.className = 'kr-season-leaves';
canvas.setAttribute('aria-hidden', 'true');
host.insertBefore(canvas, before || host.firstChild);
var ctx = canvas.getContext('2d');
var w = 0, h = 0, leaves = [], rockets = [], sparks = [], visible = false, frame = 0, last = 0, clock = 0, due = 0;
var avoid = [], measuring = 0;
function size() {
var rect = host.getBoundingClientRect();
var dpr = Math.min(window.devicePixelRatio || 1, 2);
w = rect.width; h = rect.height;
canvas.width = Math.round(w * dpr);
canvas.height = Math.round(h * dpr);
ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
var want = Math.max(CALM ? 4 : 6, Math.round(w / 1000 * airCfg().per1000 * (CALM ? 0.35 : 1)));
while (leaves.length < want) leaves.push(makeLeaf(w, h, true));
leaves.length = want;
measure();
}
function measure() {
avoid = avoidRects(host, later);
if (reduced) still();
}
function later() {
clearTimeout(measuring);
measuring = setTimeout(measure, 120);
}
skies.push(function () {
leaves = [];
rockets = [];
sparks = [];
size();
});
function still() {
var cfg = airCfg();
ctx.clearRect(0, 0, w, h);
if (cfg.kind === 'fireworks') {
[0.2, 0.5, 0.8].forEach(function (fx, k) {
var colour = cfg.colours[k % cfg.colours.length];
for (var i = 0; i < 24; i++) {
var a = i / 24 * Math.PI * 2, r = h * 0.12;
drawSpark(ctx, fx * w + Math.cos(a) * r, h * 0.35 + Math.sin(a) * r, 1.6, colour, 0.85, false, avoid);
}
});
ctx.globalAlpha = 1;
return;
}
var lands = !cfg.kind || cfg.kind === 'fall';
leaves.forEach(function (l, i) {
var rest = { x: lands ? (i + 0.5) / leaves.length * w + (l.x % 40) - 20 : l.x,
y: lands ? h - 6 - (l.size * 0.4) : l.y,
swayAmp: 0, swaySpeed: 0, phase: Math.PI / 2, spin: 0, turn: l.turn, flutter: 0, pulse: 0,
size: l.size, colour: l.colour, shape: l.shape };
drawLeaf(ctx, rest, 0, avoid);
});
}
function tick(now) {
frame = 0;
if (!visible || document.hidden) return;
var dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
var cfg = airCfg();
last = now;
clock += dt;
ctx.clearRect(0, 0, w, h);
if (cfg.kind === 'fireworks') fly(dt, cfg);
else {
leaves.forEach(function (l, i) {
l.y += l.fall * dt;
l.x += l.drift * dt;
if (cfg.kind === 'twinkle') {
l.x = (l.x + w) % w;
l.y = (l.y + h) % h;
} else if (l.y > h + 30 || l.y < -60 || l.x > w + 60 || l.x < -60) {
leaves[i] = l = makeLeaf(w, h, false);
}
drawLeaf(ctx, l, clock, avoid);
});
}
frame = requestAnimationFrame(tick);
}
function fly(dt, cfg) {
due -= dt;
if (due <= 0) {
rockets.push(makeRocket(w, h));
due = (0.6 + Math.random() * 0.8) / Math.max(0.3, (cfg.rate || 0.8) * w / 1000);
}
var slow = Math.pow(0.985, dt * 60), drag = Math.pow(0.97, dt * 60);
rockets = rockets.filter(function (r) {
r.age += dt;
r.y += r.vy * dt;
r.vy *= slow;
drawSpark(ctx, r.x, r.y, 1.8, r.colour, 0.9, false, avoid);
if (r.y > r.top && r.age < ROCKET_LIFE) return true;
burst(r, sparks);
return false;
});
sparks = sparks.filter(function (s) {
s.age += dt;
s.vx *= drag;
s.vy = s.vy * drag + 60 * dt;
s.x += s.vx * dt;
s.y += s.vy * dt;
var left = 1 - s.age / s.life;
if (left <= 0) return false;
drawSpark(ctx, s.x, s.y, 1.7, s.colour, left, cfg.glow, avoid);
return true;
});
ctx.globalAlpha = 1;
}
function start() {
if (reduced || frame || !visible || document.hidden) return;
last = 0;
frame = requestAnimationFrame(tick);
}
size();
if (window.ResizeObserver) new ResizeObserver(size).observe(host);
if (window.MutationObserver) {
new MutationObserver(later).observe(host, { childList: true, characterData: true, subtree: true,
attributes: true, attributeFilter: ['class', 'hidden'] });
}
window.addEventListener('load', later);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(later);
if (reduced) return;
if (window.IntersectionObserver) {
new IntersectionObserver(function (entries) {
visible = entries[entries.length - 1].isIntersecting;
start();
}).observe(host);
} else {
visible = true;
start();
}
document.addEventListener('visibilitychange', start);
}
function leavesEverywhere() {
Array.prototype.forEach.call(document.querySelectorAll('.breadcrumb-area'), function (el) {
fallingLeaves(el);
});
Array.prototype.forEach.call(document.querySelectorAll('.kr-opener'), function (el) {
fallingLeaves(el, el.querySelector('.kr-opener__inner'));
});
var hero = document.querySelector('.welcome-area');
if (hero) fallingLeaves(hero, null);
if (dress.leaves.light && window.MutationObserver) {
new MutationObserver(function () {
skies.forEach(function (refill) { refill(); });
}).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}
}
function pumpkinPatch() {
var footer = document.querySelector('.kr-footer');
if (!footer || footer.querySelector('.kr-season-patch')) return;
var c = dress.strew, p = dress.patch;
var patch = document.createElement('div');
patch.className = 'kr-season-patch';
patch.setAttribute('aria-hidden', 'true');
patch.innerHTML = c[0] +
'<span class="kr-season-patch__' + p[0].size + '">' + p[0].art + '</span>' + c[1] +
'<span class="kr-season-patch__' + p[1].size + '">' + p[1].art + '</span>' + c[2] +
'<span class="kr-season-patch__' + p[2].size + '">' + p[2].art + '</span>' + c[3] + c[4];
footer.insertBefore(patch, footer.firstChild);
Array.prototype.forEach.call(patch.querySelectorAll('.kr-season-patch > span'), function (el, i) {
el.addEventListener('click', function () { poke(el, p[i].sound); });
});
if (!reduced && dress.flyer) onFooter(flyer, 0.1);
}
function onFooter(fn, share) {
var footer = document.querySelector('.kr-footer');
if (!footer || !window.IntersectionObserver) return;
var watch = new IntersectionObserver(function (entries) {
if (!entries[0].isIntersecting) return;
watch.disconnect();
fn(footer);
}, { threshold: share || 0.2 });
watch.observe(footer);
}
function flyer() {
var el = document.createElement('div');
el.className = 'kr-season-flyer' + (dress.flight ? ' ' + dress.flight : '');
el.setAttribute('aria-hidden', 'true');
el.innerHTML = dress.flyer;
document.body.appendChild(el);
el.addEventListener('animationend', function (e) {
if (e.target === el) el.remove();
});
}
var SOUND_KEY = 'kr-season-sound';
var SOUND_PARAMS = ['season-sounds', 'spooky-sounds'];
var sounds = {};
function soundsOn() {
try { return localStorage.getItem(SOUND_KEY) === 'on'; } catch (e) { return false; }
}
function soundSwitch() {
var q = new URLSearchParams(location.search);
var flag = null;
SOUND_PARAMS.forEach(function (name) {
if (q.has(name)) { flag = flag || q.get(name); q.delete(name); }
});
if (flag !== 'on' && flag !== 'off') return;
try {
if (flag === 'on') localStorage.setItem(SOUND_KEY, 'on');
else localStorage.removeItem(SOUND_KEY);
} catch (e) {}
var rest = q.toString();
history.replaceState(history.state, '', location.pathname + (rest ? '?' + rest : '') + location.hash);
}
window.krSeasonSounds = { on: soundsOn };
function play(name) {
if (!name || !soundsOn() || !window.Audio) return;
var a = sounds[name] || (sounds[name] = new Audio(siteRootPrefix() + 'sounds/' + name + '.mp3'));
a.volume = 0.6;
a.currentTime = 0;
var p = a.play();
if (p && p.catch) p.catch(function () {});
}
function poke(el, sound) {
play(sound);
el.classList.remove('kr-season-lit');
void el.offsetWidth;
el.classList.add('kr-season-lit');
if (reduced) return;
var puff = document.createElement('span');
puff.className = 'kr-season-puff' + (dress.puff ? ' ' + dress.puff : '');
el.appendChild(puff);
puff.addEventListener('animationend', function (e) {
if (e.target === puff && !e.pseudoElement) puff.remove();
});
}
function danglers() {
if (reduced) return;
Array.prototype.forEach.call(document.querySelectorAll('.kr-season-dangler'), function (s) {
s.addEventListener('click', function () { s.classList.add('kr-season-dangler--drop'); });
s.addEventListener('animationend', function (e) {
if (e.animationName === 'kr-season-drop') s.classList.remove('kr-season-dangler--drop');
});
});
}
function track() {
if (!dress.track || !document.querySelector('.blog-post, .story-post')) return;
var bar = document.querySelector('.kr-progress-bar');
if (!bar) {
var wait = new MutationObserver(function () {
if (document.querySelector('.kr-progress-bar')) { wait.disconnect(); track(); }
});
wait.observe(document.body, { childList: true });
setTimeout(function () { wait.disconnect(); }, 8000);
return;
}
if (document.querySelector('.kr-season-track')) return;
if (bar.classList.contains('kr-progress-bar--dressed')) return;
var spec = dress.track, mode = spec.mode;
var el = document.createElement('div');
el.className = 'kr-season-track kr-season-track--' + mode + ' kr-season-track--' + spec.kind;
el.setAttribute('aria-hidden', 'true');
el.innerHTML = '<span class="kr-season-track__rest"></span>' +
(spec.tip ? '<span class="kr-season-track__tip">' + spec.tip + '</span>' : '');
document.body.appendChild(el);
bar.classList.add('kr-season-tracked');
var rest = el.querySelector('.kr-season-track__rest');
var tip = el.querySelector('.kr-season-track__tip');
var bits = [];
var width = el.clientWidth, passed = -1, lastAt = 0;
function hang() {
var want = Math.max(6, Math.round(width / spec.every));
if (bits.length === want) return;
bits.forEach(function (b) { b.remove(); });
bits = [];
for (var i = 0; i < want; i++) {
var b = document.createElement('span');
b.className = 'kr-season-track__bit';
b.style.left = ((i + 0.5) / want * 100).toFixed(2) + '%';
b.innerHTML = spec.bit(i);
el.appendChild(b);
bits.push(b);
}
passed = -1;
}
function draw() {
var m = /scaleX\(([\d.e-]+)\)/.exec(bar.style.transform || '');
var done = m ? Math.min(1, Math.max(0, parseFloat(m[1]))) : 0;
if (mode === 'bits') {
hang();
var now = 0;
while (now < bits.length && done >= (now + 0.5) / bits.length) now++;
var from = passed < 0 ? 0 : Math.min(passed, now);
var to = passed < 0 ? bits.length : Math.max(passed, now);
for (var i = from; i < to; i++) {
bits[i].classList.toggle('kr-season-track__bit--passed', i < now);
}
passed = now;
return;
}
rest.style.transform = 'scaleX(' + (mode === 'burn' ? 1 - done : done) + ')';
var at = spec.path ? spec.path(done) : done;
if (tip) tip.style.transform = 'translateX(' + Math.max(6, Math.min(width - 6, at * width)).toFixed(1) + 'px)';
if (spec.path && Math.abs(at - lastAt) > 0.002) {
el.classList.toggle('kr-season-track--back', at < lastAt);
lastAt = at;
}
el.classList.toggle('kr-season-track--out', done >= 0.999);
}
draw();
new MutationObserver(draw).observe(bar, { attributes: true, attributeFilter: ['style'] });
window.addEventListener('resize', function () {
width = el.clientWidth;
draw();
});
}
function fog() {
if (dress.fog === false) return;
var hosts = [document.querySelector('.welcome-area')];
if (/\/gallery(\.html)?$/.test(location.pathname)) hosts.push(document.querySelector('.breadcrumb-area'));
hosts.forEach(function (host) {
if (!host || host.querySelector('.kr-season-fog')) return;
var el = document.createElement('div');
el.className = 'kr-season-fog';
el.setAttribute('aria-hidden', 'true');
el.innerHTML = '<span class="kr-season-fog__layer kr-season-fog__layer--far"></span>' +
'<span class="kr-season-fog__layer"></span>';
host.insertBefore(el, host.querySelector(':scope > .container'));
});
}
function markMap() {
var mapEl = document.getElementById('photo-map');
var rule = dress.map;
if (!mapEl || !rule || !window.fetch) return;
mapEl.classList.add('kr-season-map');
var root = siteRootPrefix();
Promise.all([
fetch(root + 'data/photo-locations.json').then(function (r) { return r.json(); }),
rule.tag ? fetch(root + 'data/photo-tags.json').then(function (r) { return r.json(); }) : {}
]).then(function (got) {
var tags = got[1] || {};
var owned = {};
(got[0].regions || []).forEach(function (region) {
if (rule.places) {
if (rule.places.some(function (word) { return region.name.indexOf(word) !== -1; })) owned[region.name] = true;
return;
}
var photos = region.photos || [];
var n = photos.filter(function (stem) {
return (tags[stem] || []).indexOf(rule.tag) !== -1;
}).length;
if (n >= rule.min && n >= photos.length * rule.share) owned[region.name] = true;
});
function mark() {
Array.prototype.forEach.call(mapEl.querySelectorAll('.kr-map-pin'), function (pin) {
var marker = pin.querySelector('.kr-map-marker');
if (!marker) return;
var places = (pin.getAttribute('data-places') || pin.title).split('|');
var ours = places.some(function (name) { return owned[name]; });
var had = marker.querySelector('.kr-season-badge');
if (had && !ours) had.remove();
if (had || !ours) return;
var badge = document.createElement('span');
badge.className = 'kr-season-badge';
badge.setAttribute('aria-hidden', 'true');
badge.innerHTML = rule.badge;
marker.appendChild(badge);
});
}
mark();
new MutationObserver(mark).observe(mapEl.querySelector('.leaflet-marker-pane') || mapEl,
{ childList: true, subtree: true, attributes: true, attributeFilter: ['data-places'] });
}).catch(function () {});
}
function favicon() {
var link = document.querySelector('link[rel="icon"]');
if (!link || !dress.favicon) return;
link.setAttribute('type', 'image/svg+xml');
link.setAttribute('href', 'data:image/svg+xml,' + encodeURIComponent(dress.favicon));
}
function moon() {
var icon = document.querySelector('.theme-toggle__icon--moon');
if (!icon || !dress.moonmark) return;
icon.innerHTML = '<circle cx="12" cy="12" r="8.4"/>' +
'<path class="kr-season-moonmark" d="' + dress.moonmark + '"/>';
}
function lost() {
if (!document.getElementById('kr-lost-canvas')) return;
var title = document.querySelector('.page-title');
if (title) title.textContent = dress.lost.title;
var lede = document.querySelector('.kr-lost__lede');
if (lede) {
lede.innerHTML = dress.lost.lede + ' <a href="/contact.html">Tell me if something should be here.</a>';
}
var caption = document.getElementById('lost-photo-caption');
if (caption && caption.firstChild && caption.firstChild.nodeType === 3) {
caption.firstChild.nodeValue = dress.lost.caption;
}
}
function treats() {
if (typeof krPhotoPool !== 'function') return;
krPhotoPool().then(function (files) {
window.krSeasonTreats = (files || []).map(function (f) {
return String(f).replace(/\.[^.]+$/, '');
});
}).catch(function () {});
}
function styled() {
var probe = document.createElement('div');
probe.className = 'kr-season-corner';
probe.hidden = true;
document.body.appendChild(probe);
var ok = getComputedStyle(probe).position === 'absolute';
probe.remove();
return ok;
}
function pointerArt(art, x, y, turn) {
return {
svg: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">' +
'<defs><filter id="o" filterUnits="userSpaceOnUse" x="0" y="0" width="32" height="32">' +
'<feMorphology in="SourceAlpha" operator="dilate" radius="1.5" result="w"/>' +
'<feFlood flood-color="#ffffff" flood-opacity=".92"/><feComposite in2="w" operator="in" result="halo"/>' +
'<feMorphology in="SourceAlpha" operator="dilate" radius=".6" result="k"/>' +
'<feFlood flood-color="#1b1b1b"/><feComposite in2="k" operator="in" result="edge"/>' +
'<feMerge><feMergeNode in="halo"/><feMergeNode in="edge"/><feMergeNode in="SourceGraphic"/></feMerge>' +
'</filter></defs><g filter="url(#o)">' +
(turn ? '<g transform="rotate(' + turn + ' 16 16)">' + art + '</g>' : art) + '</g></svg>',
x: x, y: y
};
}
function pointer() {
var c = dress.cursor;
if (!c) return;
var root = document.documentElement;
root.style.setProperty('--kr-season-cursor',
'url("data:image/svg+xml,' + encodeURIComponent(c.svg) + '") ' + c.x + ' ' + c.y + ', auto');
root.classList.add('kr-season-cursor');
}
function walker(art, kind) {
if (reduced) return;
onFooter(function (footer) {
var el = document.createElement('span');
el.className = 'kr-season-walker kr-season-walker--' + kind;
el.setAttribute('aria-hidden', 'true');
el.innerHTML = art;
footer.appendChild(el);
el.addEventListener('click', function () {
el.style.setProperty('--kr-season-from', getComputedStyle(el).transform);
el.classList.add('kr-season-walker--gone');
});
el.addEventListener('animationend', function (e) {
if (e.target === el) el.remove();
});
});
}
var BACKDROP_EVERY = 230, BACKDROP_MIN = 48, BACKDROP_MOST = 60, DEPTHS = [0.12, 0.26, 0.42];
function backdropCfg() {
if (dress.backdrop) return dress.backdrop;
var air = airCfg();
var shapes = air.shapes.filter(function (d) { return d !== DOT; });
return shapes.length ? { shapes: shapes, colours: air.colours } : null;
}
function backdrop() {
if (dress.backdrop === false) return;
var post = document.querySelector('.blog-post, .story-post');
var host = post ? post.closest('#main-content-body') : document.querySelector('main');
if (!host || host.querySelector('.kr-season-backdrop') ||
(!post && host.querySelector('.container-fluid'))) return;
host.classList.add('kr-season-backdrop-host');
var layer = document.createElement('div');
layer.className = 'kr-season-backdrop';
layer.setAttribute('aria-hidden', 'true');
host.insertBefore(layer, host.firstChild);
var built = '';
function place() {
var cfg = backdropCfg();
var box = host.querySelector('.container') || host;
var w = host.clientWidth, h = host.scrollHeight;
var opener = post ? null : host.querySelector('.breadcrumb-area, .kr-opener, .welcome-area');
var from = opener ? opener.offsetTop + opener.offsetHeight : 0;
var gutter = (w - box.getBoundingClientRect().width) / 2;
var key = [w, h, cfg && cfg.shapes.length].join(' ');
if (key === built) return;
built = key;
if (!cfg || gutter < BACKDROP_MIN) { layer.innerHTML = ''; return; }
var size = Math.max(18, Math.min(56, gutter * 0.5));
var room = [gutter, gutter];
var wide = typeof krWidePost === 'function' && krWidePost().matches;
Array.prototype.forEach.call(document.querySelectorAll(wide ? '.kr-toc, .kr-sidenote' : '.kr-toc, .kr-share-rail'), function (rail) {
var r = rail.getBoundingClientRect();
if (!r.width || getComputedStyle(rail).display === 'none') return;
if (r.left < gutter) room[0] = Math.min(room[0], r.left - 8);
if (r.right > w - gutter) room[1] = Math.min(room[1], w - r.right - 8);
});
var html = '';
var every = Math.max(BACKDROP_EVERY, (h - from) / BACKDROP_MOST);
for (var y = from + every * 0.4, i = 0; y < h - size; y += every, i++) {
[0, 1].forEach(function (side) {
if (room[side] < size * 0.8) return;
var n = i * 2 + side, k = 0;
var rand = function () { var v = Math.sin(n * 91.7 + ++k * 12.9898) * 43758.5453; return v - Math.floor(v); };
var depth = DEPTHS[(i + side * 2 + (rand() * 2 | 0)) % DEPTHS.length];
var s = Math.min(size * (0.6 + depth), room[side] - 8);
var x = Math.min(room[side] * (0.12 + rand() * 0.6) - s / 2, room[side] - s - 4);
var top = y + (rand() - 0.5) * every * 0.6;
var shape = (rand() * cfg.shapes.length) | 0;
var colours = Array.isArray(cfg.colours[0]) ? cfg.colours[shape] : cfg.colours;
html += '<span class="kr-season-backdrop__item" style="' + (side ? 'right' : 'left') + ': ' + Math.max(4, x).toFixed(0) +
'px; top: ' + top.toFixed(0) + 'px; width: ' + s.toFixed(0) + 'px; opacity: ' + (0.35 + depth).toFixed(2) +
'; --kr-season-y: ' + (top + s / 2).toFixed(0) + '; --kr-season-depth: ' + depth + '">' +
'<svg class="kr-season-backdrop__art" viewBox="0 0 24 24" style="animation-delay: -' + (rand() * 9).toFixed(1) +
's; animation-duration: ' + (7 + rand() * 6).toFixed(1) + 's" aria-hidden="true" focusable="false">' +
'<path d="' + cfg.shapes[shape] + '" fill="' +
colours[(rand() * colours.length) | 0] + '"/></svg></span>';
});
}
layer.innerHTML = html;
scrolled();
}
var frame = 0;
function scrolled() {
frame = 0;
var top = host.getBoundingClientRect().top;
layer.style.setProperty('--kr-season-scroll', (innerHeight / 2 - top).toFixed(0));
}
place();
if (window.ResizeObserver) new ResizeObserver(function () { place(); }).observe(host);
window.addEventListener('load', function () { built = ''; place(); });
skies.push(function () { built = ''; place(); });
if (reduced) return;
window.addEventListener('scroll', function () {
if (!frame) frame = requestAnimationFrame(scrolled);
}, { passive: true });
}
function ribbon() {
var a = dress.about;
if (!a || document.querySelector('.kr-season-ribbon')) return;
var off = new URLSearchParams(location.search);
off.set('season', 'off');
var el = document.createElement('div');
el.className = 'kr-season-ribbon';
el.innerHTML = '<button type="button" class="kr-season-ribbon__sash" aria-expanded="false"' +
' aria-controls="kr-season-about" aria-label="About ' + season.label + '"><span>' + a.short + '</span></button>' +
'<div class="kr-season-about kr-offstage" id="kr-season-about" role="group" aria-label="' + season.label + '">' +
'<p class="kr-season-about__title">' + season.label + '</p>' +
'<p class="kr-season-about__when">' + a.when + '</p>' +
'<p class="kr-season-about__text">' + a.text + '</p>' +
(a.link ? '<a class="kr-season-about__more" href="' + a.link + '">Read more about ' + season.label + '</a>' : '') +
'<div class="kr-season-about__switches kr-btn-row kr-btn-row--start">' +
'<button type="button" class="kr-season-about__sound kr-btn kr-btn--ghost kr-btn--sm"></button>' +
'<button type="button" class="kr-season-about__off kr-btn kr-btn--ghost kr-btn--sm">Turn off the decorations</button></div>' +
'</div>';
document.body.appendChild(el);
var sash = el.firstChild, card = el.lastChild;
var pinned = false, hovered = false, leave = 0;
var sound = card.querySelector('.kr-season-about__sound');
function soundLabel() { sound.textContent = soundsOn() ? 'Turn the sounds off' : 'Turn the sounds on'; }
soundLabel();
sound.addEventListener('click', function () {
try {
if (soundsOn()) localStorage.removeItem(SOUND_KEY);
else localStorage.setItem(SOUND_KEY, 'on');
} catch (e) {}
soundLabel();
});
card.querySelector('.kr-season-about__off').addEventListener('click', function () {
location.href = location.pathname + '?' + off + location.hash;
});
function show(on) {
card.classList.toggle('is-visible', on);
sash.setAttribute('aria-expanded', on ? 'true' : 'false');
}
function update() { show(pinned || hovered || el.contains(document.activeElement) && sash.matches(':focus-visible') || card.contains(document.activeElement)); }
sash.addEventListener('click', function () {
pinned = !pinned;
hovered = false;
show(pinned);
});
el.addEventListener('pointerenter', function (e) {
if (e.pointerType !== 'mouse') return;
clearTimeout(leave);
hovered = true;
update();
});
el.addEventListener('pointerleave', function (e) {
if (e.pointerType !== 'mouse') return;
leave = setTimeout(function () { hovered = false; update(); }, 250);
});
el.addEventListener('focusin', update);
el.addEventListener('focusout', function () { setTimeout(update, 0); });
el.addEventListener('keydown', function (e) {
if (e.key !== 'Escape') return;
pinned = hovered = false;
if (card.contains(document.activeElement)) sash.focus();
show(false);
});
document.addEventListener('click', function (e) {
if (!pinned || el.contains(e.target)) return;
pinned = false;
update();
});
var tucked = false, queued = false;
function tuck() {
queued = false;
var on = window.scrollY > window.innerHeight / 2;
if (on !== tucked) el.classList.toggle('kr-season-ribbon--tucked', tucked = on);
}
window.addEventListener('scroll', function () {
if (!queued) { queued = true; requestAnimationFrame(tuck); }
}, { passive: true });
tuck();
}
var kit = window.krSeasonKit = {
season: season, reduced: reduced, ready: ready, svg: svg, play: play,
soundsOn: soundsOn, bar: bar, flake: flake, star: star, pumpkin: pumpkin,
leaf: leaf, leafAt: leafAt, bit: bit, strewnLeaves: strewnLeaves, pointer: pointerArt, walker: walker,
onFooter: onFooter, fix: fix, typeRects: typeRects,
MAPLE: MAPLE, OVAL: OVAL, DOT: DOT, TWIG: TWIG, LEAF_COLOURS: LEAF_COLOURS,
dress: function (d) {
if (dress) return;
dress = d;
whenSheet(function () { ready(dressPage); });
}
};
function whenSheet(fn) {
var waiting = ['kr-season-shared-css', 'kr-season-css'].map(function (id) {
return document.getElementById(id);
}).filter(function (link) { return link && !link.sheet; });
var left = waiting.length;
if (!left) { fn(); return; }
waiting.forEach(function (link) {
link.addEventListener('load', function () { if (!--left) fn(); });
});
}
function dressPage() {
soundSwitch();
if (!styled()) return;
corners();
danglers();
leavesEverywhere();
fog();
pumpkinPatch();
track();
backdrop();
markMap();
favicon();
moon();
lost();
treats();
pointer();
ribbon();
if (dress.extra) dress.extra(kit);
}
})();
