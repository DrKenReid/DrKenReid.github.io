/* js/katex-loader.js without its comments (.github/scripts/minify_js.py). Read that one. */
(function (global) {
'use strict';
var CDN = 'https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/';
var INTEGRITY = {
'katex.min.css': 'sha384-n8MVd4RsNIU0tAv4ct0nTaAbDJwPJzDEaqSD1odI+WdtXRGWt2kTvGFasHpSy3SV',
'katex.min.js': 'sha384-XjKyOOlGwcjNTAIQHIpgOno0Hl1YQqzUOEleOLALmuqehneUG+vnGctmUb0ZY0l8',
'contrib/auto-render.min.js': 'sha384-+VBxd3r6XgURycqtZ117nYw44OOcIax56Z4dCRWbxyPt0Koah1uHoK0o4+/RRE05'
};
var DELIMITERS = [
{ left: '\\[', right: '\\]', display: true },
{ left: '\\(', right: '\\)', display: false }
];
var state = 0;
var waiting = [];
var rendered = [];
function fetchFile(file, then) {
var css = /\.css$/.test(file);
var el = document.createElement(css ? 'link' : 'script');
if (css) el.rel = 'stylesheet';
el.integrity = INTEGRITY[file];
el.crossOrigin = 'anonymous';
if (then) el.onload = then;
el[css ? 'href' : 'src'] = CDN + file;
document.head.appendChild(el);
}
global.krKatex = function (fn) {
if (state === 2) { fn(); return; }
waiting.push(fn);
if (state === 1) return;
state = 1;
fetchFile('katex.min.css');
fetchFile('katex.min.js', function () {
fetchFile('contrib/auto-render.min.js', function () {
state = 2;
waiting.splice(0).forEach(function (f) { f(); });
});
});
};
global.krRenderMath = function (el) {
if (!el || rendered.indexOf(el) !== -1 || !/\\[([]/.test(el.textContent)) return;
rendered.push(el);
global.krKatex(function () {
global.renderMathInElement(el, { delimiters: DELIMITERS, throwOnError: false });
if (typeof global.applyJargonTooltips === 'function') global.applyJargonTooltips();
});
};
}(window));
