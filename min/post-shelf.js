/* js/post-shelf.js without its comments (.github/scripts/minify_js.py). Read that one. */
(function () {
'use strict';
var BOOKS_MAX = 6;
var PASSAGE_MIN = 30;
var PASSAGE_MAX = 220;
var PASSAGES = 2;
function authorKey(name) {
var s = String(name || '');
if (s.normalize) s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
return s.toLowerCase().replace(/[^a-z0-9]+/g, '') || s.toLowerCase().replace(/\s+/g, ' ').trim();
}
function tidy(s) {
return String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
}
function plural(n, word) {
return n + ' ' + word + (n === 1 ? '' : 's');
}
function datesRead(b) {
return (b.e ? [] : [b.d]).concat(b.p || []).map(String)
.filter(function (d) { return /^\d{4}\D/.test(d); })
.sort();
}
function readLine(b) {
var years = datesRead(b).map(function (d) { return d.slice(0, 4); });
if (years.length < 2) return years[0] || '';
var later = years.slice(1).filter(function (y, i, all) { return all.indexOf(y) === i; });
if (later.length === 1 && later[0] === years[0]) {
return years[0] + ', ' + (years.length === 2 ? 'twice' : years.length + ' times');
}
return years[0] + ', re-read ' + later.join(' and ');
}
function readsWhole(text) {
var depth = 0, marks = { '"': [], "'": [] };
for (var i = 0; i < text.length; i++) {
var ch = text.charAt(i), before = text.charAt(i - 1), after = text.charAt(i + 1);
if (ch === '\u201c') depth++;
else if (ch === '\u201d') { if (--depth < 0) return false; }
else if (ch === '"') marks['"'].push(before);
else if ((ch === "'" || ch === '\u2018' || ch === '\u2019') &&
!(/[A-Za-z]/.test(before) && /[A-Za-z]/.test(after))) marks["'"].push(before);
}
if (depth) return false;
return ['"', "'"].every(function (kind) {
var found = marks[kind];
return found.length % 2 === 0 && (!found.length || !found[0] || /[\s(\[]/.test(found[0]));
});
}
function pickPassages(saved, howMany) {
var fit = saved.map(function (q, i) {
return { text: tidy(q.q), book: krBookTitle(q.b).title, id: q.g || tidy(q.b), at: i };
}).filter(function (p) {
return p.text.length >= PASSAGE_MIN && p.text.length <= PASSAGE_MAX && readsWhole(p.text);
}).sort(function (x, y) {
return x.text.length - y.text.length || x.at - y.at;
});
var out = fit.slice(0, 1);
if (howMany > 1 && fit.length > 1) {
var other = fit.filter(function (p) { return p.id !== fit[0].id; })[0];
out.push(other || fit[1]);
}
return out;
}
function shelfFor(name, books, quotes, howMany) {
var key = authorKey(name);
var mine = books.filter(function (b) { return b && b.r && authorKey(b.a) === key; });
var saved = quotes.filter(function (q) { return q && q.q && authorKey(q.a) === key; });
if (!mine.length && !saved.length) return null;
var first = function (b) { return datesRead(b)[0] || '9999'; };
var place = function (b) { var n = krBookTitle(b.t); return n.series || n.title; };
var ranked = mine.slice().sort(function (x, y) {
return y.r - x.r || (first(x) < first(y) ? -1 : first(x) > first(y) ? 1 : 0) ||
place(x).localeCompare(place(y), undefined, { numeric: true }) ||
String(x.t).localeCompare(String(y.t));
});
return {
name: mine.length ? tidy(mine[0].a) : tidy(name),
books: ranked.slice(0, BOOKS_MAX),
total: mine.length,
quotes: saved.length,
passages: pickPassages(saved, howMany)
};
}
function bookRow(b) {
var name = krBookTitle(b.t);
var read = readLine(b);
var rating = Math.max(0, Math.min(5, +b.r || 0));
return '<div class="kr-post-shelf__book" role="listitem">' +
'<span class="kr-post-shelf__what">' +
'<span class="kr-post-shelf__title">' + krEscapeHtml(name.title) + '</span>' +
(name.series ? ' <span class="kr-post-shelf__series">' + krEscapeHtml(name.series) + '</span>' : '') +
'</span>' +
'<span class="kr-post-shelf__facts">' +
'<span class="kr-rating__stars" style="--kr-stars: ' + rating + '" aria-hidden="true"></span>' +
'<span class="kr-post-shelf__score"><span class="sr-only">, rated </span>' + rating +
'<span class="sr-only"> out of 5</span></span>' +
(read ? '<span class="kr-post-shelf__read"><span class="sr-only">, read in </span>' +
krEscapeHtml(read) + '</span>' : '') +
'</span>' +
'</div>';
}
function passageHtml(p) {
return '<div class="kr-post-shelf__passage">' +
'<span class="kr-post-shelf__quote">' + krEscapeHtml(p.text) + '</span>' +
(p.book ? '<cite class="kr-post-shelf__source">' + krEscapeHtml(p.book) + '</cite>' : '') +
'</div>';
}
function onward(page, n, noun, where, author) {
var href = siteRootPrefix() + page + '?' + new URLSearchParams({ author: author }).toString();
return '<a class="kr-post-shelf__link" href="' + krEscapeHtml(href) + '">' +
(n === 1 ? 'The one ' + noun : 'All ' + plural(n, noun)) +
'<span class="sr-only"> by ' + krEscapeHtml(author) + '</span> on ' + where + '</a>';
}
function authorHtml(a) {
return '<div class="kr-post-shelf__author">' +
'<h3 class="kr-post-shelf__name">' + krEscapeHtml(a.name) + '</h3>' +
(a.books.length ? '<div class="kr-post-shelf__books" role="list">' +
a.books.map(bookRow).join('') + '</div>' : '') +
(a.passages.length ? '<div class="kr-post-shelf__passages">' +
a.passages.map(passageHtml).join('') + '</div>' : '') +
'<div class="kr-post-shelf__links">' +
(a.quotes ? onward('quotes.html', a.quotes, 'passage', 'the Quote Wall', a.name) : '') +
(a.total ? onward('books.html', a.total, 'book', 'Every Book', a.name) : '') +
'</div>' +
'</div>';
}
function render(slot, names, books, quotes) {
var seen = {};
var authors = names.map(function (name) {
var key = authorKey(name);
if (seen[key]) return null;
seen[key] = true;
return shelfFor(name, books, quotes, names.length === 1 ? PASSAGES : 1);
}).filter(Boolean);
if (!authors.length) return false;
slot.setAttribute('aria-labelledby', 'kr-post-shelf-title');
slot.innerHTML = '<h2 class="kr-post-end__title" id="kr-post-shelf-title">From my shelf</h2>' +
authors.map(authorHtml).join('');
slot.hidden = false;
return true;
}
function start() {
var slot = document.querySelector('.kr-post-end .kr-post-shelf');
if (!slot) return;
var drop = function () { if (slot.parentNode) slot.parentNode.removeChild(slot); };
var read = function (path) {
return krFetchJson(path).then(function (data) {
return Array.isArray(data) ? data : [];
}).catch(function () { return []; });
};
loadBlogPosts().then(function (posts) {
var post = postByFile(posts, resolveCurrentPostFileName());
var names = ((post && post.shelf) || []).map(tidy).filter(Boolean);
if (!names.length) return drop();
return Promise.all([read('data/books.json'), read('data/quotes-all.json')]).then(function (got) {
if (!render(slot, names, got[0], got[1])) drop();
});
}).catch(drop);
}
start();
}());
