/* js/post-extras.js without its comments (.github/scripts/minify_js.py). Read that one. */
function initCitePreviews() {
var refs = document.querySelectorAll('.blog-post a.cite-ref');
if (!refs.length) return;
var tip = document.createElement('div');
tip.className = 'cite-preview';
tip.setAttribute('role', 'tooltip');
document.body.appendChild(tip);
var hideTimer = null, anchored = null;
var wide = krWidePost();
var touch = window.matchMedia ? window.matchMedia('(hover: none)') : { matches: false };
var tapped = null;
function show(anchor, withLink) {
var href = anchor.getAttribute('href') || '';
if (href.charAt(0) !== '#') return false;
if (wide.matches && anchor.getAttribute('data-kr-note') === 'beside') return false;
var target = document.getElementById(href.slice(1));
if (!target) return false;
tip.innerHTML = target.innerHTML;
Array.prototype.forEach.call(tip.querySelectorAll('abbr'), function(abbr) {
abbr.replaceWith(document.createTextNode(abbr.textContent));
});
Array.prototype.forEach.call(tip.querySelectorAll('.kr-ref-back'), function(back) {
back.parentNode.removeChild(back);
});
if (withLink) {
var go = document.createElement('a');
go.className = 'cite-preview__go';
go.href = href;
go.textContent = 'Go to reference';
go.addEventListener('click', hide);
tip.appendChild(go);
}
var rect = anchor.getBoundingClientRect();
tip.classList.add('is-visible');
tip.classList.toggle('cite-preview--docked', !!withLink);
document.body.classList.toggle('kr-cite-docked', !!withLink);
if (withLink) {
if (anchored) anchored.style.anchorName = '';
anchored = null;
tip.style.left = tip.style.top = tip.style.maxWidth = '';
return true;
}
if (window.CSS && CSS.supports && CSS.supports('position-area', 'top')) {
if (anchored && anchored !== anchor) anchored.style.anchorName = '';
anchor.style.anchorName = '--kr-cite';
anchored = anchor;
tip.style.left = tip.style.top = '';
return true;
}
var width = Math.min(420, (window.innerWidth || 1000) - 24);
tip.style.maxWidth = width + 'px';
var tipRect = tip.getBoundingClientRect();
var left = Math.max(12, Math.min(rect.left - tipRect.width / 2, (window.innerWidth || 1000) - tipRect.width - 12));
var top = rect.top - tipRect.height - 10;
if (top < 12) top = rect.bottom + 10;
tip.style.left = left + 'px';
tip.style.top = top + 'px';
return true;
}
function hide() {
clearTimeout(hideTimer);
tapped = null;
tip.classList.remove('is-visible');
document.body.classList.remove('kr-cite-docked');
}
function scheduleHide() {
if (tapped) return;
hideTimer = setTimeout(hide, 150);
}
function byKeyboard(a) {
try { return a.matches(':focus-visible'); } catch (e) { return true; }
}
Array.prototype.forEach.call(refs, function(a) {
a.addEventListener('mouseenter', function() {
if (touch.matches) return;
clearTimeout(hideTimer);
show(a);
});
a.addEventListener('mouseleave', scheduleHide);
a.addEventListener('focus', function() {
if (touch.matches && !byKeyboard(a)) return;
clearTimeout(hideTimer);
show(a);
});
a.addEventListener('blur', scheduleHide);
a.addEventListener('click', function(e) {
if (!touch.matches) return;
if (tapped === a) { hide(); return; }
clearTimeout(hideTimer);
if (show(a, true)) {
e.preventDefault();
tapped = a;
}
});
});
tip.addEventListener('mouseenter', function() { clearTimeout(hideTimer); });
tip.addEventListener('mouseleave', scheduleHide);
document.addEventListener('click', function(e) {
if (!tapped) return;
var t = e.target;
if (tip.contains(t) || (t.closest && t.closest('a.cite-ref'))) return;
hide();
});
window.addEventListener('scroll', hide, { passive: true });
document.addEventListener('keydown', function(e) {
if ((e.key === 'Escape' || e.key === 'Esc') && tip.classList.contains('is-visible')) hide();
});
}
function krOrdinal(n) {
var s = ['th', 'st', 'nd', 'rd'], v = n % 100;
return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
function krDotplotGap(me, crowd) {
var gap = Math.round((me - crowd) * 100) / 100;
if (gap === 0) return { text: 'Level with Goodreads', cls: 'kr-delta--zero' };
return {
text: Math.abs(gap).toFixed(2) + (gap > 0 ? ' above' : ' below') + ' Goodreads',
cls: gap > 0 ? 'kr-delta--up' : 'kr-delta--down'
};
}
function initDotplots() {
var plots = document.querySelectorAll('.blog-post .kr-dotplot');
if (!plots.length) return;
var touch = window.matchMedia ? window.matchMedia('(hover: none)') : { matches: false };
var headings = document.querySelectorAll('.blog-post h2[id], .blog-post h3[id]');
function reviewHref(li) {
if (li.getAttribute('data-href')) return li.getAttribute('data-href');
var rank = li.getAttribute('data-rank');
if (!rank) return '';
for (var i = 0; i < headings.length; i++) {
if (headings[i].textContent.trim().indexOf(rank + '.') === 0) return '#' + headings[i].id;
}
return '';
}
function value(li, name) {
return parseFloat(getComputedStyle(li).getPropertyValue(name)) || 0;
}
Array.prototype.forEach.call(plots, function(plot) {
var list = plot.querySelector('.kr-dotplot__rows');
if (!list || plot.querySelector('.kr-dotplot__card')) return;
var rows = list.querySelectorAll('li');
var card = document.createElement('div');
card.className = 'kr-dotplot__card kr-offstage';
card.setAttribute('aria-hidden', 'true');
plot.appendChild(card);
var active = null, tapped = null, hideTimer = null;
function show(li, withLink) {
clearTimeout(hideTimer);
if (active && active !== li) active.classList.remove('is-active');
active = li;
li.classList.add('is-active');
list.classList.add('has-active');
var label = li.querySelector('.kr-dotplot__label em');
var me = value(li, '--kr-dot-me'), crowd = value(li, '--kr-dot-crowd');
var gap = krDotplotGap(me, crowd);
var rank = parseInt(li.getAttribute('data-rank'), 10);
var year = li.getAttribute('data-year');
var href = reviewHref(li);
card.innerHTML =
'<p class="kr-dotplot__card-title"><em>' + krEscapeHtml(label ? label.textContent : '') + '</em>' +
(year ? ' <span>(' + krEscapeHtml(year) + ')</span>' : '') + '</p>' +
(rank ? '<p class="kr-dotplot__card-rank">Ranked ' + krOrdinal(rank) + ' of ' + rows.length + '</p>' : '') +
'<p class="kr-dotplot__card-vals"><span class="kr-dotplot__card-me">Me ' + krEscapeHtml(String(me)) + '</span>' +
'<span class="kr-dotplot__card-crowd">Goodreads ' + krEscapeHtml(crowd.toFixed(2)) + '</span></p>' +
'<p class="kr-dotplot__card-gap ' + gap.cls + '">' + gap.text + '</p>' +
(withLink && href ? '<a class="kr-dotplot__card-go" href="' + krEscapeHtml(href) + '">Read the review</a>' : '');
var go = card.querySelector('.kr-dotplot__card-go');
if (go) {
card.removeAttribute('aria-hidden');
go.addEventListener('click', hide);
} else {
card.setAttribute('aria-hidden', 'true');
}
card.classList.add('is-visible');
var box = plot.getBoundingClientRect(), r = li.getBoundingClientRect();
var dots = li.querySelectorAll('.kr-dotplot__dot');
var a = dots[0].getBoundingClientRect(), b = dots[dots.length - 1].getBoundingClientRect();
var mid = (a.left + a.right + b.left + b.right) / 4 - box.left;
var w = card.offsetWidth, h = card.offsetHeight;
var left = Math.max(0, Math.min(mid - w / 2, box.width - w));
var top = r.top - box.top - h - 6;
if (top < 0) top = r.bottom - box.top + 6;
card.style.left = left + 'px';
card.style.top = top + 'px';
}
function hide() {
clearTimeout(hideTimer);
tapped = null;
card.classList.remove('is-visible');
list.classList.remove('has-active');
if (active) active.classList.remove('is-active');
active = null;
}
function scheduleHide() {
if (tapped) return;
clearTimeout(hideTimer);
hideTimer = setTimeout(hide, 150);
}
Array.prototype.forEach.call(rows, function(li) {
var label = li.querySelector('.kr-dotplot__label');
var href = reviewHref(li);
if (label && href && label.tagName !== 'A') {
var link = document.createElement('a');
link.className = label.className;
link.href = href;
while (label.firstChild) link.appendChild(label.firstChild);
label.parentNode.replaceChild(link, label);
label = link;
}
li.addEventListener('mouseenter', function() { if (!touch.matches) show(li); });
li.addEventListener('mouseleave', scheduleHide);
if (label && label.tagName === 'A') {
label.addEventListener('focus', function() {
var kb = true;
try { kb = label.matches(':focus-visible'); } catch (e) {}
if (!touch.matches || kb) show(li);
});
label.addEventListener('blur', scheduleHide);
}
li.addEventListener('click', function(e) {
var link = li.querySelector('a.kr-dotplot__label');
if (!link) return;
var onLink = !!(e.target.closest && e.target.closest('a.kr-dotplot__label'));
if (touch.matches && tapped !== li) {
e.preventDefault();
show(li, true);
tapped = li;
return;
}
hide();
if (!onLink) window.location.href = link.href;
});
});
card.addEventListener('mouseenter', function() { clearTimeout(hideTimer); });
card.addEventListener('mouseleave', scheduleHide);
document.addEventListener('click', function(e) {
if (tapped && !plot.contains(e.target)) hide();
});
document.addEventListener('keydown', function(e) {
if ((e.key === 'Escape' || e.key === 'Esc') && card.classList.contains('is-visible')) hide();
});
});
}
initCitePreviews();
initDotplots();
