/* js/theme.js without its comments (.github/scripts/minify_js.py). Read that one. */
(function () {
var STORAGE_KEY = 'kr-theme';
var LIGHT_QUERY = '(prefers-color-scheme: light)';
function stored() {
try { return localStorage.getItem(STORAGE_KEY); } catch (e) { return null; }
}
function systemTheme() {
return window.matchMedia && window.matchMedia(LIGHT_QUERY).matches ? 'light' : 'dark';
}
function chosen() {
return stored() || systemTheme();
}
function save(t) {
try { localStorage.setItem(STORAGE_KEY, t); } catch (e) {}
}
function apply(theme) {
document.documentElement.setAttribute('data-theme', theme);
var dark = theme === 'dark';
var meta = document.querySelector('meta[name="theme-color"]');
if (meta) meta.setAttribute('content', dark ? '#1a1a1a' : '#faf7f2');
var btn = document.getElementById('theme-toggle');
if (!btn) return;
var action = dark ? 'Switch to light mode' : 'Switch to dark mode';
btn.removeAttribute('aria-pressed');
btn.setAttribute('aria-label', action);
btn.setAttribute('title', action);
}
function reducedMotion() {
return window.matchMedia &&
window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
function follow() {
var t = chosen();
if (document.documentElement.getAttribute('data-theme') !== t) apply(t);
}
if (window.matchMedia) {
var query = window.matchMedia(LIGHT_QUERY);
var onSystemChange = function () { if (!stored()) follow(); };
if (query.addEventListener) query.addEventListener('change', onSystemChange);
else if (query.addListener) query.addListener(onSystemChange);
}
window.addEventListener('storage', function (e) {
if (e.key === STORAGE_KEY || e.key === null) follow();
});
window.addEventListener('pageshow', function (e) {
if (e.persisted) follow();
});
function revealRadius(x, y) {
var w = window.innerWidth, h = window.innerHeight;
return Math.hypot(Math.max(x, w - x), Math.max(y, h - y));
}
document.addEventListener('DOMContentLoaded', function () {
apply(chosen());
var switchTimer = null;
document.addEventListener('click', function (e) {
var btn = e.target.closest ? e.target.closest('#theme-toggle') : null;
if (!btn) return;
var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
save(next);
var canReveal = typeof document.startViewTransition === 'function' && !reducedMotion();
if (!canReveal) {
document.documentElement.classList.add('theme-switching');
if (switchTimer) clearTimeout(switchTimer);
switchTimer = setTimeout(function () {
document.documentElement.classList.remove('theme-switching');
}, 1100);
apply(next);
return;
}
var r = btn.getBoundingClientRect();
var x = r.left + r.width / 2;
var y = r.top + r.height / 2;
var root = document.documentElement;
root.style.setProperty('--kr-reveal-x', x + 'px');
root.style.setProperty('--kr-reveal-y', y + 'px');
root.style.setProperty('--kr-reveal-r', revealRadius(x, y) + 'px');
root.classList.add('kr-theme-reveal');
var vt = document.startViewTransition(function () { apply(next); });
vt.finished.catch(function () {}).then(function () {
root.classList.remove('kr-theme-reveal');
});
});
});
}());
