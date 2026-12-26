/* js/literature.js without its comments (.github/scripts/minify_js.py). Read that one. */
(function () {
'use strict';
var REVIEWS_SHOWN = 3;
var REVIEW_CUT = 300;
function shuffle(arr) {
var a = arr.slice();
for (var i = a.length - 1; i > 0; i--) {
var j = Math.floor(Math.random() * (i + 1));
var t = a[i]; a[i] = a[j]; a[j] = t;
}
return a;
}
function initQuotes() {
var section = document.getElementById('quotes');
if (section) {
krFetchJson('data/quotes.json').then(function (data) {
if (!Array.isArray(data) || !data.length) throw new Error('data/quotes.json has no quotations');
krQuoteRotator(section, shuffle(data));
}).catch(function () {
section.hidden = true;
});
}
var counts = document.querySelectorAll('[data-lit="quotes"]');
if (counts.length) {
krFetchJson('data/colophon.json').then(function (site) {
if (!site || !(site.quotes > 0)) return;
counts.forEach(function (el) { el.textContent = String(site.quotes); });
}).catch(function () {});
}
}
function initReviews() {
Promise.all([
krFetchJson('data/reviews.json'),
krFetchJson('data/books.json').catch(function () { return []; }),
krFetchJson('data/now.json').catch(function () { return {}; })
]).then(function (all) {
var books = Array.isArray(all[1]) ? all[1].slice() : [];
((all[2] && all[2].reading) || []).forEach(function (b) {
var m = /\/review\/show\/(\d+)/.exec(b.link || '');
if (m) books.push({ t: b.title, w: m[1] });
});
renderReviews(all[0], books);
}).catch(function () {});
}
function reviewedBook(r, books) {
var key = function (s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); };
var hit = null;
for (var i = 0; i < books.length && !hit; i++) {
var b = books[i];
if ((r.isbn13 && b.i === r.isbn13) || (r.isbn && b.i === r.isbn) || key(b.t) === key(r.title)) hit = b;
}
if (!hit) {
var short = key(r.title.replace(/\s*\(.*?\)\s*$/, '').split(':')[0]);
for (var j = 0; j < books.length && !hit; j++) {
if (key(books[j].t.replace(/\s*\(.*?\)\s*$/, '').split(':')[0]) === short) hit = books[j];
}
}
return hit;
}
function renderReviews(reviews, books) {
var container = document.getElementById('reviews-grid');
if (!container) return;
reviews.forEach(function (r) {
var col = document.createElement('div');
col.className = 'col-12 col-md-6 col-lg-4 mb-30';
var stars = '';
for (var i = 0; i < 5; i++) stars += i < r.rating ? '★' : '☆';
var text = String(r.review || '');
var cut = text.length > REVIEW_CUT;
if (cut) text = text.substring(0, REVIEW_CUT).replace(/\s+\S*$/, '') + '...';
text = krEscapeHtml(text).replace(/\n/g, '<br>');
var shown = krBookTitle(r.title);
var title = krEscapeHtml(shown.title);
var author = krEscapeHtml(r.author);
var isbn = r.isbn13 || r.isbn || '';
var shelf = window.krBookshelf;
var hit = reviewedBook(r, books || []);
var coverAttrs = shelf ? shelf.coverAttrs({ g: hit && hit.g, k: hit && hit.k, s: hit && hit.s, i: isbn }, 'L') : '';
var url = hit && shelf ? krEscapeHtml(shelf.goodreadsUrl(hit)) : '';
var open = url ? '<a href="' + url + '" target="_blank" rel="noopener noreferrer" class="review-link-wrap">' : '';
var close = url ? '</a>' : '';
var coverData = window.krTypeCover ? window.krTypeCover.dataAttrs({ t: r.title, a: r.author, r: r.rating }) : '';
var card = document.createElement('div');
card.className = 'review-card';
card.innerHTML = (coverAttrs ? '<div class="review-cover">' + open + '<img' + coverAttrs + ' alt="Book cover: ' + title + ' by ' + author + '" loading="lazy"' + coverData + '>' + close + '</div>' : '') +
'<div class="review-body">' +
'<div class="review-stars">' + stars + '</div>' +
'<h3 class="review-title">' + open + title + close + '</h3>' +
(shown.series ? '<p class="review-series">' + krEscapeHtml(shown.series) + '</p>' : '') +
'<p class="review-author">' + author + '</p>' +
'<p class="review-text">' + text + '</p>' +
(url ? '<a href="' + url + '" target="_blank" rel="noopener noreferrer" class="review-link">' + (cut ? 'Read the full review on Goodreads' : 'This review on Goodreads') + ' &rarr;</a>' : '') +
'</div>';
col.appendChild(card);
container.appendChild(col);
});
var more = document.getElementById('reviews-more');
if (!more) return;
var hidden = Math.max(0, reviews.length - REVIEWS_SHOWN);
if (!hidden) { more.hidden = true; return; }
var label = 'Show ' + hidden + ' more review' + (hidden === 1 ? '' : 's');
more.textContent = label;
more.addEventListener('click', function () {
var open = container.classList.toggle('kr-reviews--collapsed') === false;
more.setAttribute('aria-expanded', open ? 'true' : 'false');
more.textContent = open ? 'Show fewer reviews' : label;
if (!open) container.scrollIntoView({ block: 'start', behavior: 'smooth' });
});
}
function init() {
initQuotes();
initReviews();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
}());
