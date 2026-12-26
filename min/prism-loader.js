/* js/prism-loader.js without its comments (.github/scripts/minify_js.py). Read that one. */
(function (global) {
var state = 0;
var CDN = 'https://cdn.jsdelivr.net/npm/prismjs@1.29.0/';
var INTEGRITY = {
'themes/prism-tomorrow.css': 'sha384-RCpAEDK2BSI4uVvV9kefzLdwlNUNZkCZJdOE2LkEa3jtLRcv2YrEVSbM4vwbCCW2',
'prism.min.js': 'sha384-BGaNxfftg+9+TtC098wxawPFVEUpKYvaiCgbB0iqAMjK/4jDdmUY+oGxrPNvnXEf',
'components/prism-bash.min.js': 'sha384-9WmlN8ABpoFSSHvBGGjhvB3E/D8UkNB9HpLJjBQFC2VSQsM1odiQDv4NbEo+7l15',
'components/prism-c.min.js': 'sha384-gaD4ncierlmWk42Z3BmTp37/z+Dqt8V4Wf74UjTvFeo+M+SgnEI6Ysd98pWhksQv',
'components/prism-java.min.js': 'sha384-DioAMZB4yk91W6LuFit5wJDh8c5Ov09f/MBvja94y0PodMqTpTZeBeejqpRUru7D',
'components/prism-json.min.js': 'sha384-RhrmFFMb0ZCHImjFMpR/UE3VEtIVTCtNrtKQqXCzqXZNJala02N3UbVhi+qzw3CY',
'components/prism-latex.min.js': 'sha384-0nsIVNQ4g9RGWsgDQrcaGu8y08audiWEfgtByjEnR6SqWp9MnaG28GHu7IB3xNQO',
'components/prism-python.min.js': 'sha384-WJdEkJKrbsqw0evQ4GB6mlsKe5cGTxBOw4KAEIa52ZLB7DDpliGkwdme/HMa5n1m',
'components/prism-r.min.js': 'sha384-a0dW6ZXBBtsBzzpPHKLx+AdpKmRJXfTGeCGNpzDA83/BoZoTUknyIAwMDuOTBfkS',
'components/prism-sql.min.js': 'sha384-/MKWdycCDliku23mP5sYXbZNuXrzgmQO/jsVxwPFn99dVOaXRyKsqDjarqpueGAp',
'components/prism-typescript.min.js': 'sha384-PeOqKNW/piETaCg8rqKFy+Pm6KEk7e36/5YZE5XO/OaFdO+/Aw3O8qZ9qDPKVUgx',
'components/prism-yaml.min.js': 'sha384-AKAiycghK0jDCjD+aavMHzDkLzRR7Yzcwh3+xL/295cvyVMe+cxQfyQC8xxGGcI8'
};
function point(el, file) {
el.integrity = INTEGRITY[file];
el.crossOrigin = 'anonymous';
el[el.tagName === 'LINK' ? 'href' : 'src'] = CDN + file;
}
(function () {
var s = document.createElement('style');
s.textContent = '.code-example pre[class*="language-"]{margin:0!important;border-radius:0!important;}';
document.head.appendChild(s);
}());
global.loadPrism = function (languages) {
if (state === 2) {
window.Prism && Prism.highlightAll();
return;
}
if (state === 1) return;
state = 1;
var css = document.createElement('link');
css.rel = 'stylesheet';
point(css, 'themes/prism-tomorrow.css');
document.head.appendChild(css);
var core = document.createElement('script');
core.setAttribute('data-manual', '');
point(core, 'prism.min.js');
core.onload = function () {
var queue = (languages || []).slice();
function next() {
if (!queue.length) {
state = 2;
Prism.highlightAll();
return;
}
var file = 'components/prism-' + queue.shift() + '.min.js';
if (!INTEGRITY[file]) { next(); return; }
var s = document.createElement('script');
point(s, file);
s.onload = next;
s.onerror = next;
document.head.appendChild(s);
}
next();
};
document.head.appendChild(core);
};
}(window));
