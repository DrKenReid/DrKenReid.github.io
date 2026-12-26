/* js/kr-export.js without its comments (.github/scripts/minify_js.py). Read that one. */
(function() {
'use strict';
var SVG_NS = 'http://www.w3.org/2000/svg';
var XHTML_NS = 'http://www.w3.org/1999/xhtml';
var SCALE = 2;
var PAD = 24;
var MARK_SIZE = 11;
var MARK_GAP = 10;
var SKIP = /^(transition|animation|cursor|will-change|pointer-events|user-select|-webkit-user-select|caret-color|scroll-|overscroll-|touch-action)/;
var LEAVE_OUT = '.kr-export-btn, .kr-offstage:not(.is-visible), [hidden]';
function watermark(href) {
var s = String(href || '').trim()
.replace(/^[a-z]+:\/\//i, '')
.replace(/^www\./i, '')
.replace(/[?#].*$/, '')
.replace(/\/index\.html$/i, '/')
.replace(/\.html$/i, '');
return s.replace(/\/$/, '') || 'kenreid.co.uk';
}
function slug(s) {
var out = String(s || '').toLowerCase()
.replace(/&[a-z]+;/g, ' ')
.replace(/[^a-z0-9]+/g, '-')
.replace(/^-+|-+$/g, '');
if (out.length > 48) {
out = out.slice(0, 49);
out = out.slice(0, out.lastIndexOf('-') > 0 ? out.lastIndexOf('-') : 48);
}
return out.replace(/-+$/, '');
}
function fileName(href, label) {
var page = watermark(href).split('/').pop();
if (!page || page === 'kenreid.co.uk') page = 'home';
return ['kenreid', slug(page), slug(label) || 'diagram'].join('-') + '.png';
}
function pageHref() {
var c = document.querySelector('link[rel="canonical"]');
return (c && c.getAttribute('href')) || (location.origin + location.pathname);
}
function backgroundOf(el) {
for (var n = el; n && n.nodeType === 1; n = n.parentElement) {
var bg = getComputedStyle(n).backgroundColor;
if (bg && !/rgba\(.*,\s*0\)$|transparent/.test(bg)) return bg;
}
return getComputedStyle(document.body).backgroundColor || '#ffffff';
}
function cssText(cs) {
var out = [];
for (var i = 0; i < cs.length; i++) {
var p = cs[i];
if (SKIP.test(p)) continue;
out.push(p + ':' + cs.getPropertyValue(p));
}
return out.join(';');
}
function toDataUrl(blob) {
return new Promise(function(ok, fail) {
var r = new FileReader();
r.onload = function() { ok(r.result); };
r.onerror = fail;
r.readAsDataURL(blob);
});
}
function fetchData(url) {
return fetch(url).then(function(r) {
if (!r.ok) throw new Error(r.status + ' ' + url);
return r.blob();
}).then(toDataUrl);
}
function fontFaces(used) {
var jobs = [];
Array.prototype.forEach.call(document.styleSheets, function(sheet) {
var rules;
try { rules = sheet.cssRules; } catch (e) { return; }
Array.prototype.forEach.call(rules || [], function(rule) {
if (rule.type !== 5) return;
var st = rule.style;
var fam = st.getPropertyValue('font-family').replace(/["']/g, '').trim().toLowerCase();
var w = (st.getPropertyValue('font-weight') || '400').trim().split(/\s+/).map(Number);
var style = (st.getPropertyValue('font-style') || 'normal').trim();
var hit = used.some(function(u) {
var lo = w[0], hi = w.length > 1 ? w[1] : w[0];
return u.family === fam && u.style === style
&& (isNaN(lo) || (u.weight >= lo && u.weight <= hi));
});
if (!hit) return;
var m = /url\(["']?([^"')]+\.woff2[^"')]*)["']?\)/.exec(st.getPropertyValue('src'))
|| /url\(["']?([^"')]+)["']?\)/.exec(st.getPropertyValue('src'));
if (!m) return;
var url = new URL(m[1], sheet.href || location.href);
if (url.origin !== location.origin) return;
jobs.push(fetchData(url.href).then(function(data) {
return '@font-face{font-family:"' + st.getPropertyValue('font-family').replace(/["']/g, '').trim()
+ '";font-style:' + style + ';font-weight:' + w.join(' ')
+ ';src:url(' + data + ')}';
}, function() { return ''; }));
});
});
return Promise.all(jobs).then(function(r) { return r.join(''); });
}
function copy(el) {
var clone = el.cloneNode(true);
var pseudo = [];
var used = {};
var images = [];
var n = 0;
(function walk(src, dst) {
if (src.nodeType !== 1) return;
var cs = getComputedStyle(src);
dst.removeAttribute('id');
dst.removeAttribute('class');
dst.setAttribute('style', cssText(cs));
var fam = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim().toLowerCase();
used[fam + '|' + cs.fontWeight + '|' + cs.fontStyle] = {
family: fam, weight: Number(cs.fontWeight) || 400, style: cs.fontStyle
};
['::before', '::after'].forEach(function(which) {
var ps = getComputedStyle(src, which);
if (!ps || ps.content === 'none' || ps.content === 'normal') return;
var cls = 'kx' + (n++);
dst.classList.add(cls);
pseudo.push('.' + cls + which + '{' + cssText(ps) + '}');
});
if (src.tagName === 'CANVAS') {
var img = document.createElement('img');
try { img.src = src.toDataURL('image/png'); } catch (e) {   }
img.setAttribute('style', cssText(cs));
dst.parentNode.replaceChild(img, dst);
return;
}
if (src.tagName === 'IMG') images.push(dst);
var s = src.firstChild, d = dst.firstChild;
while (s && d) {
var sNext = s.nextSibling, dNext = d.nextSibling;
if (s.nodeType === 1 && s.matches(LEAVE_OUT)) {
dst.removeChild(d);
} else {
walk(s, d);
}
s = sNext; d = dNext;
}
})(el, clone);
var box = el.getBoundingClientRect();
var host = getComputedStyle(el);
var strip = parseFloat(host.getPropertyValue('--kr-export-strip')) || 0;
clone.style.margin = '0';
clone.style.width = box.width + 'px';
clone.style.boxSizing = 'border-box';
if (strip) clone.style.paddingTop = Math.max(0, parseFloat(host.paddingTop) - strip) + 'px';
var jobs = images.map(function(img) {
var src = img.currentSrc || img.getAttribute('src');
img.removeAttribute('srcset');
img.removeAttribute('loading');
if (!src || /^data:/.test(src)) return null;
return fetchData(new URL(src, location.href).href)
.then(function(d) { img.setAttribute('src', d); }, function() {});
});
return Promise.all(jobs).then(function() {
return fontFaces(Object.keys(used).map(function(k) { return used[k]; }));
}).then(function(fonts) {
return { node: clone, css: fonts + pseudo.join(''), width: box.width, height: box.height - strip };
});
}
function loadImage(src) {
return new Promise(function(ok, fail) {
var img = new Image();
img.onload = function() { ok(img); };
img.onerror = function() { fail(new Error('The diagram could not be drawn.')); };
img.src = src;
});
}
function save(blob, name) {
var url = URL.createObjectURL(blob);
var a = document.createElement('a');
a.href = url;
a.download = name;
document.body.appendChild(a);
a.click();
a.remove();
setTimeout(function() { URL.revokeObjectURL(url); }, 4000);
}
function png(el, label) {
var href = pageHref();
var mark = watermark(href);
var bg = backgroundOf(el);
var ink = getComputedStyle(document.body).color;
return copy(el).then(function(c) {
var w = Math.ceil(c.width), h = Math.ceil(c.height);
var svg = document.createElementNS(SVG_NS, 'svg');
svg.setAttribute('xmlns', SVG_NS);
svg.setAttribute('width', w);
svg.setAttribute('height', h);
var fo = document.createElementNS(SVG_NS, 'foreignObject');
fo.setAttribute('width', '100%');
fo.setAttribute('height', '100%');
var root = document.createElementNS(XHTML_NS, 'div');
var style = document.createElementNS(XHTML_NS, 'style');
style.textContent = c.css;
root.appendChild(style);
root.appendChild(c.node);
fo.appendChild(root);
svg.appendChild(fo);
var text = new XMLSerializer().serializeToString(svg);
return loadImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(text))
.then(function(img) { return { img: img, w: w, h: h }; });
}).then(function(d) {
var markH = MARK_SIZE + MARK_GAP;
var cw = d.w + PAD * 2, ch = d.h + PAD * 2 + markH;
var canvas = document.createElement('canvas');
canvas.width = cw * SCALE;
canvas.height = ch * SCALE;
var g = canvas.getContext('2d');
g.scale(SCALE, SCALE);
g.fillStyle = bg;
g.fillRect(0, 0, cw, ch);
g.drawImage(d.img, PAD, PAD, d.w, d.h);
g.font = '500 ' + MARK_SIZE + 'px Poppins, system-ui, sans-serif';
g.fillStyle = ink;
g.globalAlpha = 0.6;
g.textAlign = 'right';
g.textBaseline = 'alphabetic';
g.fillText(mark, cw - PAD, ch - PAD + 2);
return new Promise(function(ok, fail) {
try {
canvas.toBlob(function(blob) {
if (!blob) { fail(new Error('This browser would not save the picture.')); return; }
var name = fileName(href, label);
save(blob, name);
ok(name);
}, 'image/png');
} catch (e) {
fail(new Error('This browser would not save the picture.'));
}
});
});
}
window.krExport = { png: png, watermark: watermark, fileName: fileName };
})();
