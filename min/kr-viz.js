/* js/kr-viz.js without its comments (.github/scripts/minify_js.py). Read that one. */
(function (global) {
'use strict';
var TOKENS = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8',
'ink', 'muted', 'grid', 'surface', 'border', 'cell'];
var STACK_BELOW = 480;
var MAX_DPR = 2;
var SHORT_SHARE = 0.65;
var SHORT_MIN = 160;
var START_SHARE = 0.5;
var uid = 0;
var RUN_LINK = /^#run:([^:&]+)(?::(\d{1,10}))?(?:&(.*))?$/;
var ICON_LINK = 'M6.5 4.5h-2a3.5 3.5 0 0 0 0 7h2M9.5 4.5h2a3.5 3.5 0 0 1 0 7h-2M5.5 8h5';
var ICON_FULL = 'M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10';
var ICON_BACK = 'M6 2.5V6H2.5M13.5 6H10V2.5M10 13.5V10h3.5M2.5 10H6v3.5';
function mulberry32(seed) {
var a = seed >>> 0;
return function () {
a |= 0; a = (a + 0x6D2B79F5) | 0;
var t = Math.imul(a ^ (a >>> 15), 1 | a);
t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
}
function readColors(el) {
var cs = getComputedStyle(el), out = {};
for (var i = 0; i < TOKENS.length; i++) {
out[TOKENS[i]] = cs.getPropertyValue('--viz-' + TOKENS[i]).trim();
}
return out;
}
function el(tag, cls, text) {
var n = document.createElement(tag);
if (cls) n.className = cls;
if (text != null) n.textContent = text;
return n;
}
function mount(target, cfg) {
var root = typeof target === 'string' ? document.querySelector(target) : target;
if (!root) return null;
var colors = readColors(root);
var canvases = {};
var controls = {};
var sets = {};
var statEls = {};
var samples = [];
var maxSamples = cfg.maxSamples || 300;
var seed = cfg.seed || 1;
var rng = mulberry32(seed);
var iteration = 0, running = false, finished = false;
var raf = null, lastT = 0, acc = 0, visible = true, userPaused = false;
var reduce = global.matchMedia &&
global.matchMedia('(prefers-reduced-motion: reduce)').matches;
var booting = true;
var reduceNotice = '';
var slot = {
toolbar: root.querySelector('[data-kr-toolbar]'),
sliders: root.querySelector('[data-kr-sliders]'),
stats: root.querySelector('[data-kr-stats]')
};
var statusEl = slot.toolbar ? el('span', 'kr-status') : null;
var liveEl = el('div', 'kr-sr-only');
liveEl.setAttribute('aria-live', 'polite');
liveEl.setAttribute('aria-atomic', 'true');
root.appendChild(liveEl);
var ANNOUNCE_MS = 1200;
var lastAnnounce = 0, announceTimer = null, pendingText = '';
function speak(text) {
if (!text || text === liveEl.textContent) return;
liveEl.textContent = text;
lastAnnounce = Date.now();
}
function announce(text, immediate) {
pendingText = text || '';
if (announceTimer) { clearTimeout(announceTimer); announceTimer = null; }
if (!pendingText) return;
var wait = immediate ? 0 : Math.max(0, ANNOUNCE_MS - (Date.now() - lastAnnounce));
if (wait === 0) { speak(pendingText); return; }
announceTimer = setTimeout(function () {
announceTimer = null;
speak(pendingText);
}, wait);
}
function summarise() {
var parts = [];
Object.keys(statEls).forEach(function (k) {
var s = statEls[k];
if (s.label) parts.push(s.label + ' ' + s.el.textContent);
});
return parts.join(', ');
}
var runBtn = null;
function syncRunButton() {
if (runBtn) runBtn.textContent = running ? 'Pause' : finished ? 'Run again' : 'Play';
}
function addButton(spec) {
var s = typeof spec === 'string' ? {id: spec} : spec;
var label = s.label || (s.id === 'run' ? 'Pause' :
s.id.charAt(0).toUpperCase() + s.id.slice(1));
var b = el('button', 'kr-btn' + (s.id === 'run' ? ' kr-run' : ' secondary'), label);
b.type = 'button';
b.addEventListener('click', function () {
if (s.onClick) { s.onClick(api); }
else if (s.id === 'run') {
if (finished) { userPaused = false; reset(); run(); }
else { userPaused = running; running ? pause() : run(); }
}
else if (s.id === 'restart') { restart(); }
else if (s.id === 'step') { stepOnce(); }
});
slot.toolbar.appendChild(b);
if (s.id === 'run') runBtn = b;
return b;
}
function addControl(spec) {
var s = typeof spec === 'string' ? {id: spec} : spec;
if (s.id === 'speed') {
s = {id: 'speed', label: s.label || 'Speed', min: s.min || 1,
max: s.max || 40, value: s.value || 6, unit: '/s'};
}
if (s.type === 'select') {
var slab = el('label'), vals = [];
slab.appendChild(document.createTextNode(s.label + ' '));
var sel = document.createElement('select');
(s.options || []).forEach(function (o) {
var opt = document.createElement('option');
opt.value = o.value != null ? o.value : o;
opt.textContent = o.label != null ? o.label : o;
sel.appendChild(opt);
vals.push(String(opt.value));
});
sets[s.id] = function (raw) {
if (vals.indexOf(raw) >= 0) { sel.value = raw; controls[s.id] = raw; }
};
sel.value = s.value != null ? s.value : sel.value;
slab.appendChild(sel);
slot.toolbar.appendChild(slab);
controls[s.id] = sel.value;
sel.addEventListener('change', function () {
controls[s.id] = sel.value;
if (s.restart === false) redraw(); else restart();
});
return;
}
if (s.type === 'check') {
var lab = el('label');
var box = document.createElement('input');
box.type = 'checkbox'; box.checked = !!s.value;
lab.appendChild(box);
lab.appendChild(document.createTextNode(' ' + s.label));
slot.toolbar.appendChild(lab);
controls[s.id] = !!s.value;
sets[s.id] = function (raw) {
if (raw === '1' || raw === '0') controls[s.id] = box.checked = raw === '1';
};
box.addEventListener('change', function () {
controls[s.id] = box.checked;
if (s.restart) restart(); else redraw();
});
return;
}
var label = el('label');
label.appendChild(document.createTextNode(s.label + ' '));
var input = document.createElement('input');
input.type = 'range';
input.min = s.min; input.max = s.max; input.step = s.step || 1;
input.value = s.value;
var val = el('span', 'val');
label.appendChild(input);
label.appendChild(document.createTextNode(' '));
label.appendChild(val);
slot.sliders.appendChild(label);
controls[s.id] = Number(s.value);
function sync() {
controls[s.id] = Number(input.value);
val.textContent = s.fmt ? s.fmt(controls[s.id])
: input.value + (s.unit || '');
input.setAttribute('aria-valuetext', val.textContent);
if (booting) return;
if (s.restart) restart(); else redraw();
}
input.addEventListener('input', sync);
sync();
sets[s.id] = function (raw) {
if (!/^-?\d+(\.\d+)?$/.test(raw)) return;
var lo = +input.min, hi = +input.max, st = +input.step;
var v = lo + Math.round((Math.max(lo, Math.min(hi, +raw)) - lo) / st) * st;
input.value = +(v > hi ? v - st : v).toFixed(6);
sync();
};
}
function addStat(s) {
var tile = el('div', 'kr-stat');
var lbl = el('span', 'kr-stat-lbl');
if (s.tone) {
var sw = el('span', 'kr-swatch');
sw.style.background = 'var(--viz-' + s.tone + ')';
lbl.appendChild(sw);
}
lbl.appendChild(document.createTextNode(s.label));
var v = el('span', 'kr-stat-val', '0');
tile.appendChild(lbl); tile.appendChild(v);
slot.stats.appendChild(tile);
statEls[s.id] = {el: v, fmt: s.fmt, label: s.label};
}
(cfg.buttons || []).forEach(addButton);
(cfg.controls || []).forEach(addControl);
if (statusEl) slot.toolbar.appendChild(statusEl);
(cfg.stats || []).forEach(addStat);
var tools = el('span', 'kr-tools'), note = el('span', 'kr-tools__note');
var noteTimer = null;
var shares = !!(cfg.share !== false && root.id && slot.toolbar &&
(cfg.seed != null || Object.keys(sets).length));
note.hidden = true;
tools.appendChild(note);
function face(b, label, d) {
b.title = label;
b.setAttribute('aria-label', label);
b.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="' + d + '"/></svg>';
}
function tool(label, d, onClick) {
var b = el('button', 'kr-btn secondary kr-tool');
b.type = 'button';
face(b, label, d);
b.addEventListener('click', onClick);
return tools.appendChild(b);
}
function link() {
if (!shares) return '';
var out = '#run:' + encodeURIComponent(root.id) +
(cfg.seed != null || seed !== 1 ? ':' + (seed >>> 0) : '');
Object.keys(sets).forEach(function (id) {
var v = controls[id];
out += '&' + encodeURIComponent(id) + '=' + encodeURIComponent(v === !!v ? +v : v);
});
return out;
}
function openLink() {
var m = RUN_LINK.exec(global.location.hash);
if (!shares || !m || m[1] !== encodeURIComponent(root.id) ||
!global.URLSearchParams) return false;
var q = new global.URLSearchParams(m[3] || '');
booting = true;
Object.keys(sets).forEach(function (id) { if (q.has(id)) sets[id](q.get(id)); });
booting = false;
if (m[2]) { seed = m[2] >>> 0; rng = mulberry32(seed); ctx.rng = rng; }
return true;
}
function show() { root.scrollIntoView({behavior: 'instant'}); }
function say(text) {
note.textContent = text;
note.hidden = false;
clearTimeout(noteTimer);
noteTimer = setTimeout(function () { note.hidden = true; }, 2500);
liveEl.textContent = '';
announce(text, true);
}
if (shares) {
tool('Copy link to this run', ICON_LINK, function () {
var url = global.location.href.split('#')[0] + link();
var clip = global.navigator.clipboard;
function bar() {
global.history.replaceState(global.history.state, '', url);
say('Link is in the address bar');
}
if (clip && clip.writeText) clip.writeText(url).then(function () { say('Link copied'); }, bar);
else bar();
});
}
if (cfg.fullscreen !== false && root.requestFullscreen && document.fullscreenEnabled) {
var fsBtn = tool('Enter fullscreen', ICON_FULL, function () {
fsBtn.focus();
(document.fullscreenElement === root ? document.exitFullscreen()
: root.requestFullscreen()).catch(function () {});
});
document.addEventListener('fullscreenchange', function () {
var on = document.fullscreenElement === root;
face(fsBtn, on ? 'Exit fullscreen' : 'Enter fullscreen', on ? ICON_BACK : ICON_FULL);
onResize();
});
}
if (tools.children.length > 1) (slot.toolbar || root).appendChild(tools);
var chartNames = (cfg.charts || []).map(function (ch) { return ch.canvas; });
Object.keys(cfg.canvases || {}).forEach(function (name) {
var spec = cfg.canvases[name];
var node = typeof spec.el === 'string'
? (root.querySelector(spec.el) || document.querySelector(spec.el))
: spec.el;
var chart = chartNames.indexOf(name) >= 0 ||
!!(node && (' ' + node.className + ' ').indexOf(' kr-chart ') >= 0);
canvases[name] = {node: node, spec: spec, chart: chart, g: null, w: 0, h: 0, dpr: 0};
});
var lead = null, main = null;
Object.keys(canvases).some(function (n) { lead = canvases[n].node; return !!lead; });
if (lead && lead.parentNode === root) { main = lead; main.className += ' kr-lead'; }
function actAt(c) {
var r = c.node.getBoundingClientRect();
var opts = {
clientX: r.left + c.cur.x * r.width,
clientY: r.top + c.cur.y * r.height,
bubbles: true, cancelable: true, button: 0,
pointerId: 1, pointerType: 'mouse', isPrimary: true
};
var Ctor = global.PointerEvent || global.MouseEvent;
c.node.dispatchEvent(new Ctor('pointerdown', opts));
c.node.dispatchEvent(new Ctor('pointerup', opts));
c.node.dispatchEvent(new global.MouseEvent('click', opts));
}
function keyboardOperable(c) {
var node = c.node;
if (!node || (' ' + node.className + ' ').indexOf(' kr-interactive ') < 0) return;
node.tabIndex = 0;
c.cur = {x: 0.5, y: 0.5, on: false};
var hint = el('p', 'kr-sr-only', 'Interactive figure. Arrow keys move a '
+ 'cursor across it, Enter or Space acts at the cursor, Escape hides '
+ 'it. Hold Shift for finer steps.');
hint.id = 'kr-hint-' + (++uid);
root.appendChild(hint);
var prior = node.getAttribute('aria-describedby');
node.setAttribute('aria-describedby', prior ? prior + ' ' + hint.id : hint.id);
node.addEventListener('keydown', function (e) {
var cur = c.cur, d = e.shiftKey ? 0.01 : 0.04, k = e.key;
if (k === 'ArrowLeft') { cur.x -= d; }
else if (k === 'ArrowRight') { cur.x += d; }
else if (k === 'ArrowUp') { cur.y -= d; }
else if (k === 'ArrowDown') { cur.y += d; }
else if (k === 'Enter' || k === ' ' || k === 'Spacebar') { actAt(c); }
else if (k === 'Escape') { cur.on = false; redraw(); return; }
else return;
e.preventDefault();
cur.on = true;
cur.x = Math.max(0, Math.min(1, cur.x));
cur.y = Math.max(0, Math.min(1, cur.y));
redraw();
});
node.addEventListener('focus', function () { c.cur.on = true; redraw(); });
node.addEventListener('blur', function () { c.cur.on = false; redraw(); });
}
function drawCursors() {
Object.keys(canvases).forEach(function (n) {
var c = canvases[n];
if (!c.cur || !c.cur.on || !c.g) return;
var g = c.g, x = c.cur.x * c.w, y = c.cur.y * c.h;
g.save();
g.strokeStyle = colors.surface || '#fff'; g.lineWidth = 4;
g.beginPath(); g.arc(x, y, 8, 0, Math.PI * 2); g.stroke();
g.strokeStyle = colors.ink || '#000'; g.lineWidth = 2;
g.beginPath(); g.arc(x, y, 8, 0, Math.PI * 2); g.stroke();
g.beginPath();
g.moveTo(x - 14, y); g.lineTo(x - 5, y);
g.moveTo(x + 5, y); g.lineTo(x + 14, y);
g.moveTo(x, y - 14); g.lineTo(x, y - 5);
g.moveTo(x, y + 5); g.lineTo(x, y + 14);
g.stroke();
g.restore();
});
}
function shortCap() {
var de = document.documentElement;
var vh = de.clientHeight || global.innerHeight || 0;
var vw = de.clientWidth || global.innerWidth || 0;
if (!vh || vw <= vh) return Infinity;
var bar = parseFloat(getComputedStyle(de).getPropertyValue('--kr-bar-h')) || 0;
return Math.max(SHORT_MIN, SHORT_SHARE * (vh - bar));
}
function fit() {
var dpr = Math.min(global.devicePixelRatio || 1, MAX_DPR);
var cap = shortCap();
var full = document.fullscreenElement === root;
var changed = false;
var names = Object.keys(canvases);
if (full) names.reverse();
names.forEach(function (name) {
var c = canvases[name];
if (!c.node) return;
var w = c.node.clientWidth || 600;
var spec = (w < STACK_BELOW && c.spec.mobile) ? c.spec.mobile : c.spec;
var h = typeof spec.height === 'function' ? spec.height(w) : spec.height;
if (!c.chart) h = Math.min(h, cap);
h = Math.round(h);
c.node.style.height = h + 'px';
if (full && c.node === main) {
var over = root.scrollHeight - root.clientHeight;
if (over > 0 && h - over >= SHORT_MIN) c.node.style.height = h - over + 'px';
h = c.node.clientHeight || h;
}
if (c.g && w === c.w && h === c.h && dpr === c.dpr) return;
c.node.width = Math.round(w * dpr);
c.node.height = Math.round(h * dpr);
var g = c.node.getContext('2d');
g.setTransform(dpr, 0, 0, dpr, 0, 0);
c.g = g; c.w = w; c.h = h; c.dpr = dpr;
changed = true;
});
return changed;
}
function drawCharts() {
(cfg.charts || []).forEach(function (chart) {
var c = canvases[chart.canvas];
if (!c || !c.g) return;
var g = c.g;
g.clearRect(0, 0, c.w, c.h);
g.font = '600 9px Poppins, sans-serif';
var panes = chart.panes || [];
if (panes.length === 1) { drawPane(g, panes[0], 0, 0, c.w, c.h); return; }
if (c.w < STACK_BELOW) {
var gap = 14, ph = (c.h - gap * (panes.length - 1)) / panes.length;
panes.forEach(function (p, i) { drawPane(g, p, 0, i * (ph + gap), c.w, ph); });
} else {
var gx = 20, pw = (c.w - gx * (panes.length - 1)) / panes.length;
panes.forEach(function (p, i) { drawPane(g, p, i * (pw + gx), 0, pw, c.h); });
}
});
}
function drawPane(g, pane, x, y, w, h) {
if (pane.draw) { pane.draw(g, x, y, w, h, colors, samples); return; }
var series = pane.series || [];
var padL = pane.yTicks ? 34 : 30, padT = 22, padB = 12;
var x0 = x + padL, x1 = x + w, yTop = y + padT, yBot = y + h - padB;
var vals = [];
samples.forEach(function (s) {
series.forEach(function (se) {
var v = s[se.key];
if (typeof v === 'number' && isFinite(v)) vals.push(v);
});
});
var lo = pane.yMin != null ? pane.yMin : (vals.length ? Math.min.apply(null, vals) : 0);
var hi = pane.yMax != null ? pane.yMax : (vals.length ? Math.max.apply(null, vals) : 1);
if (pane.log) { lo = Math.max(lo, 1e-12); hi = Math.max(hi, lo * 10); }
if (hi === lo) hi = lo + 1;
function ypos(v) {
if (pane.log) {
var l = Math.log10(Math.max(v, 1e-12)), a = Math.log10(lo), b = Math.log10(hi);
return yBot - (l - a) / (b - a) * (yBot - yTop);
}
return yBot - (v - lo) / (hi - lo) * (yBot - yTop);
}
g.fillStyle = colors.muted;
g.textAlign = 'left'; g.textBaseline = 'alphabetic';
if (pane.label) g.fillText(pane.label, x, y + 9);
var ticks;
if (pane.yTicks) {
ticks = pane.yTicks.map(function (t, i) { return {v: i + 1, text: t}; });
} else if (pane.log) {
var p0 = Math.floor(Math.log10(lo)), p1 = Math.ceil(Math.log10(hi));
var stepP = Math.max(1, Math.ceil((p1 - p0) / 3));
ticks = [];
for (var pw = p0; pw <= p1; pw += stepP) {
ticks.push({v: Math.pow(10, pw), text: pw === 0 ? '1' : '1e' + pw});
}
} else if (Number.isInteger(lo) && Number.isInteger(hi) && hi - lo <= 4) {
ticks = [];
for (var t = lo; t <= hi; t++) ticks.push({v: t, text: String(t)});
} else {
ticks = [{v: lo, text: fmtTick(lo)},
{v: (lo + hi) / 2, text: fmtTick((lo + hi) / 2)},
{v: hi, text: fmtTick(hi)}];
}
ticks.forEach(function (t) {
var gy = ypos(t.v);
g.strokeStyle = colors.grid; g.lineWidth = 1;
g.beginPath(); g.moveTo(x0, gy); g.lineTo(x1, gy); g.stroke();
g.fillStyle = colors.muted; g.textAlign = 'right';
g.fillText(t.text, x0 - 5, gy + 3);
g.textAlign = 'left';
});
if (samples.length > 1) {
var stepX = (x1 - x0) / (samples.length - 1);
series.forEach(function (se) {
g.beginPath();
var started = false;
for (var i = 0; i < samples.length; i++) {
var v = samples[i][se.key];
if (typeof v !== 'number' || !isFinite(v)) continue;
var px = x0 + i * stepX, py = ypos(v);
if (!started) { g.moveTo(px, py); started = true; }
else if (se.step) { g.lineTo(px, ypos(samples[i - 1][se.key])); g.lineTo(px, py); }
else { g.lineTo(px, py); }
}
g.strokeStyle = colors[se.tone || 's1'];
g.lineWidth = se.width || 1.6;
g.stroke();
if (se.fill) {
g.lineTo(x0 + (samples.length - 1) * stepX, yBot);
g.lineTo(x0, yBot);
g.closePath();
g.globalAlpha = 0.12; g.fillStyle = colors[se.tone || 's1']; g.fill();
g.globalAlpha = 1;
}
});
}
var legend = series.filter(function (s) { return s.label; });
if (legend.length) {
var lx = x1;
for (var i = legend.length - 1; i >= 0; i--) {
var s2 = legend[i];
g.textAlign = 'right';
g.fillStyle = colors.muted;
g.fillText(s2.label, lx, y + 9);
var tw = g.measureText(s2.label).width;
g.fillStyle = colors[s2.tone || 's1'];
g.fillRect(lx - tw - 12, y + 4, 8, 3);
lx -= tw + 22;
}
g.textAlign = 'left';
}
}
function fmtTick(v) {
if (Math.abs(v) >= 10000) return v.toExponential(0);
if (Number.isInteger(v)) return String(v);
return v.toFixed(Math.abs(v) < 1 ? 2 : 1);
}
var ctx = {
canvas: canvases,
colors: colors,
controls: controls,
rng: rng,
state: null,
iteration: 0,
dt: 0.016,
phase: 1,
set: function (id, v) {
var s = statEls[id];
if (s) s.el.textContent = s.fmt ? s.fmt(v) : String(v);
},
record: function (obj) {
samples.push(obj);
if (samples.length > maxSamples) samples.shift();
},
status: function (text) {
if (statusEl) statusEl.textContent = text || '';
announce(text);
},
finish: function (text) {
finished = true;
pause();
if (text) ctx.status(text);
var sum = summarise();
announce([text || 'Finished.', sum].filter(Boolean).join(' '), true);
},
samples: function () { return samples; }
};
function redraw() {
if (!ctx.state) return;
Object.keys(canvases).forEach(function (n) {
var c = canvases[n];
if (c.g) c.g.clearRect(0, 0, c.w, c.h);
});
cfg.draw(ctx);
drawCharts();
drawCursors();
if (reduceNotice && !running && statusEl) statusEl.textContent = reduceNotice;
}
function doStep() {
if (finished) return;
cfg.step(ctx);
iteration++;
ctx.iteration = iteration;
}
function frame(ts) {
if (!running) return;
if (!lastT) lastT = ts;
var dt = ts - lastT; lastT = ts;
ctx.dt = Math.min(0.1, dt / 1000);
acc += dt;
var rate = typeof cfg.speed === 'function' ? cfg.speed(controls)
: (controls.speed || cfg.speed || 6);
var interval = 1000 / Math.max(0.1, rate), guard = 0;
var cap = cfg.maxStepsPerFrame || Math.max(8, Math.ceil(rate / 20));
while (acc >= interval && guard++ < cap) { acc -= interval; doStep(); }
ctx.phase = Math.max(0, Math.min(1, acc / interval));
if (acc > interval * 4) acc = 0;
redraw();
raf = global.requestAnimationFrame(frame);
}
function run() {
if (running || finished) return;
reduceNotice = '';
running = true; lastT = 0;
syncRunButton();
ctx.status('');
raf = global.requestAnimationFrame(frame);
}
function pause() {
running = false;
if (raf) global.cancelAnimationFrame(raf);
syncRunButton();
}
function reset() {
samples.length = 0;
iteration = 0; ctx.iteration = 0; finished = false;
rng = mulberry32(seed); ctx.rng = rng;
ctx.status('');
ctx.state = cfg.init(ctx);
redraw();
syncRunButton();
}
function restart() {
reset();
if (!userPaused && visible) run();
}
function stepOnce() {
userPaused = true;
pause();
if (finished) reset();
doStep();
ctx.phase = 1;
redraw();
if (!finished) announce(summarise() || 'Step ' + iteration + '.');
}
var resizeQueued = false;
function onResize() {
if (resizeQueued) return;
resizeQueued = true;
global.requestAnimationFrame(function () {
resizeQueued = false;
if (fit()) redraw();
});
}
global.addEventListener('resize', onResize);
new MutationObserver(function () {
colors = readColors(root);
ctx.colors = colors;
redraw();
}).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
var ioOk = !!global.IntersectionObserver;
if (ioOk) {
new global.IntersectionObserver(function (entries) {
visible = entries[0].isIntersecting;
if (!visible && running) pause();
}, {threshold: 0}).observe(root);
new global.IntersectionObserver(function (entries) {
var e = entries[0];
if (e.isIntersecting && e.intersectionRatio >= START_SHARE - 0.01 &&
!userPaused && !finished) run();
}, {threshold: START_SHARE}).observe(lead || root);
}
var api = {
run: function () { userPaused = false; run(); },
pause: function () { userPaused = true; pause(); },
restart: restart,
draw: redraw,
seed: function (n) { seed = n; restart(); },
link: link,
stepTo: function (n) {
pause();
if (n < iteration) reset();
while (iteration < n && !finished) doStep();
redraw();
return iteration;
},
read: function () {
var stats = {};
Object.keys(statEls).forEach(function (k) { stats[k] = statEls[k].el.textContent; });
return {iteration: iteration, finished: finished, stats: stats,
controls: JSON.parse(JSON.stringify(controls)),
status: statusEl ? statusEl.textContent : ''};
},
ctx: ctx
};
root.krViz = api;
fit();
Object.keys(canvases).forEach(function (n) { keyboardOperable(canvases[n]); });
if (openLink()) { show(); global.addEventListener('load', show); }
global.addEventListener('hashchange', function () {
if (openLink()) { restart(); show(); }
});
booting = false;
ctx.state = cfg.init(ctx);
redraw();
if (reduce) {
userPaused = true;
reduceNotice = 'Paused for reduced motion.';
ctx.status(reduceNotice);
} else if (cfg.autostart !== false) {
if (!ioOk) run();
} else {
userPaused = true;
}
syncRunButton();
return api;
}
global.KRViz = {mount: mount, rng: mulberry32, colors: readColors};
})(window);
