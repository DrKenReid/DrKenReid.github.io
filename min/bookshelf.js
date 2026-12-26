/* js/bookshelf.js without its comments (.github/scripts/minify_js.py). Read that one. */
(function () {
'use strict';
function goodreadsUrl(book) {
if (book.w) return 'https://www.goodreads.com/review/show/' + book.w;
return book.g ? 'https://www.goodreads.com/book/show/' + book.g
: 'https://www.goodreads.com/search?q=' + encodeURIComponent(book.t);
}
var SHELF_COVERS = '/img/covers/shelf/';
function shelfCover(b, small) {
if (!b || !b.g) return '';
var file = encodeURIComponent(b.g) + '.jpg';
var full = b.k ? SHELF_COVERS + file : '';
var tile = b.s ? SHELF_COVERS + 's/' + file : '';
return small ? tile || full : full || tile;
}
function siteCover(src) {
src = String(src || '');
return /^\/img\/[^?#]+$/.test(src) ? src : '';
}
function coverUrl(isbn, size) {
return 'https://covers.openlibrary.org/b/isbn/' + encodeURIComponent(isbn) + '-' + (size || 'M') + '.jpg?default=false';
}
function coverAttrs(b, size) {
var list = [shelfCover(b, size !== 'L'), b.i ? coverUrl(b.i, size) : ''].filter(Boolean);
if (!list.length) return '';
return ' src="' + krEscapeHtml(list[0]) + '"' +
(list[1] ? ' data-cover-next="' + krEscapeHtml(list[1]) + '"' : '');
}
function bookLabel(b) {
var name = krBookTitle(b.t);
return name.title + (name.series ? ' (' + name.series + ')' : '') +
(b.a ? ' by ' + b.a : '') + (b.r ? ', ' + b.r + '/5' : '');
}
function sessions(b) {
var out = b.e ? [] : [b.d];
return out.concat(b.p || []);
}
function firstRead(b) {
var s = sessions(b);
return s.length ? s.slice().sort()[0] : String(b.d || '');
}
function parseDate(s) {
var m = /^(\d{4})[\/-](\d{2})[\/-](\d{2})/.exec(String(s || ''));
return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
}
function isoThursday(date) {
var d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
return d;
}
function isoWeek(date) {
var d = isoThursday(date);
var yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
return { year: d.getUTCFullYear(), week: Math.ceil(((d - yearStart) / 86400000 + 1) / 7) };
}
function weeksIn(year) {
return isoWeek(new Date(year, 11, 28)).week;
}
var YEAR_GROUP_MIN = 30;
function yearGroups(years) {
var groups = [], open = null;
years.forEach(function (y, i) {
var newest = i === years.length - 1;
if (newest && open) { groups.push(open); open = null; }
if (!open) open = { from: y.year, to: y.year, first: y.first, count: 0 };
open.to = y.year;
open.count += y.count;
if (open.count >= YEAR_GROUP_MIN || newest) { groups.push(open); open = null; }
});
return groups.map(function (g) {
return { label: g.from === g.to ? g.from : g.from + '–' + g.to, year: g.from, first: g.first };
});
}
window.krBookshelf = {
goodreadsUrl: goodreadsUrl,
shelfCover: shelfCover,
siteCover: siteCover,
coverUrl: coverUrl,
coverAttrs: coverAttrs,
label: bookLabel,
sessions: sessions,
firstRead: firstRead,
isoWeek: isoWeek,
weeksIn: weeksIn,
parseDate: parseDate,
yearGroups: yearGroups
};
function krTypeCover(book, opts) {
var b = book || {};
var name = krBookTitle(b.t);
var r = Math.max(0, Math.min(5, Math.round(+b.r || 0)));
var el = document.createElement('span');
el.className = 'kr-typecover' + (name.series ? ' kr-typecover--series' : '');
if (opts && opts.decorative) el.setAttribute('aria-hidden', 'true');
function part(cls, text) {
var s = document.createElement('span');
s.className = cls;
if (text) s.textContent = text;
el.appendChild(s);
}
part('kr-typecover__band kr-spine--r' + r, '');
part('kr-typecover__title', name.title);
if (name.series) part('kr-typecover__series', name.series);
if (b.a) part('kr-typecover__author', b.a);
return el;
}
krTypeCover.dataAttrs = function (b) {
return ' data-title="' + krEscapeHtml(b.t || '') + '"' +
(b.a ? ' data-author="' + krEscapeHtml(b.a) + '"' : '') +
(b.r ? ' data-rating="' + (+b.r || 0) + '"' : '');
};
window.krTypeCover = krTypeCover;
if (typeof document === 'undefined' || !document.addEventListener) return;
document.addEventListener('error', function (e) {
var img = e.target;
if (!img || img.tagName !== 'IMG' || !img.hasAttribute('data-title')) return;
var next = img.getAttribute('data-cover-next');
if (next) {
img.removeAttribute('data-cover-next');
img.src = next;
return;
}
img.replaceWith(krTypeCover({
t: img.getAttribute('data-title'),
a: img.getAttribute('data-author'),
r: img.getAttribute('data-rating')
}, { decorative: !img.getAttribute('alt') }));
}, true);
function hash(str) {
var h = 2166136261;
for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
return h >>> 0;
}
var SPINE_SERIES_W = 12;
var shelfBooks = [], figureTips = [];
function render(books) {
var shelf = document.getElementById('kr-shelf');
if (!shelf) return;
var sorted = books.slice().sort(function (a, b) {
return firstRead(a).localeCompare(firstRead(b));
});
var years = {};
var yearList = [];
var html = sorted.map(function (b, i) {
var name = krBookTitle(b.t);
var w = Math.max(26, Math.min(74, 18 + name.title.length * 0.85)) + (name.series ? SPINE_SERIES_W : 0);
var h = 200 + (hash(b.a || '') % 56);
var year = firstRead(b).slice(0, 4);
var marker = '';
if (year && !years[year]) {
years[year] = { year: year, first: i, count: 0 };
yearList.push(years[year]);
marker = '<span class="kr-shelf__year" aria-hidden="true" data-year="' + krEscapeHtml(year) + '">' + krEscapeHtml(year) + '</span>';
}
if (years[year]) years[year].count++;
var label = krEscapeHtml(bookLabel(b));
return marker +
'<span class="kr-shelf__slot" role="listitem">' +
'<a class="kr-spine kr-spine--r' + (b.r || 0) + '" href="' + krEscapeHtml(goodreadsUrl(b)) + '"' +
' target="_blank" rel="noopener noreferrer" tabindex="-1" data-i="' + i + '"' +
' style="width:' + w.toFixed(0) + 'px;height:' + h + 'px"' +
' aria-label="' + label + '">' +
'<span class="kr-spine__title">' + krEscapeHtml(name.title) + '</span>' +
(name.series ? '<span class="kr-spine__series">' + krEscapeHtml(name.series) + '</span>' : '') +
'</a></span>';
}).join('');
shelf.innerHTML = html;
shelfBooks = sorted;
if (!shelf.hasAttribute('data-tip')) {
shelf.setAttribute('data-tip', '');
initCalendarTip(shelf, function (spine) {
var b = shelfBooks[+spine.getAttribute('data-i')];
var d = b ? parseDate(firstRead(b)) : null;
return {
heading: d ? 'Read ' + d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : 'On the shelf',
list: b ? [b] : [],
count: ''
};
}, '.kr-spine[data-i]');
}
var count = document.getElementById('kr-shelf-count');
if (count) count.textContent = sorted.length.toLocaleString();
var keys = initShelfKeys(shelf);
var scroller = shelf.parentNode;
if (scroller) scroller.scrollLeft = scroller.scrollWidth;
renderShelfYears(document.getElementById('kr-shelf-years'), shelf, scroller, yearGroups(yearList), keys);
}
function initShelfKeys(shelf) {
var spines = shelf.querySelectorAll('.kr-spine');
if (!spines.length) return { moveTo: function () {} };
var current = spines.length - 1;
spines[current].tabIndex = 0;
function moveTo(i, focus) {
i = Math.max(0, Math.min(spines.length - 1, i));
if (i !== current) {
spines[current].tabIndex = -1;
spines[i].tabIndex = 0;
current = i;
}
if (focus) spines[i].focus();
}
shelf.addEventListener('keydown', function (e) {
var spine = e.target.closest ? e.target.closest('.kr-spine') : null;
if (!spine || e.altKey || e.ctrlKey || e.metaKey) return;
var i = +spine.getAttribute('data-i');
var to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: spines.length - 1 }[e.key];
if (to === undefined) return;
e.preventDefault();
moveTo(to, true);
});
shelf.addEventListener('focusin', function (e) {
var spine = e.target.closest ? e.target.closest('.kr-spine') : null;
if (spine) moveTo(+spine.getAttribute('data-i'), false);
});
return { moveTo: moveTo };
}
function renderShelfYears(host, shelf, scroller, groups, keys) {
if (!host || !scroller || !groups.length) return;
var spines = shelf.querySelectorAll('.kr-spine');
function button(label, attrs) {
return '<button type="button" class="btn gallery-filter-btn"' + attrs + '>' + krEscapeHtml(label) + '</button>';
}
host.innerHTML = groups.map(function (g) {
return button(g.label, ' data-year="' + krEscapeHtml(g.year) + '" data-first="' + g.first + '"');
}).join('') + button('Newest', ' data-first="' + (spines.length - 1) + '"');
host.scrollLeft = host.scrollWidth;
host.addEventListener('click', function (e) {
var btn = e.target.closest ? e.target.closest('button[data-first]') : null;
if (!btn) return;
var year = btn.getAttribute('data-year');
var marker = year ? shelf.querySelector('.kr-shelf__year[data-year="' + year + '"]') : null;
var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var left = marker
? marker.getBoundingClientRect().left - scroller.getBoundingClientRect().left + scroller.scrollLeft - 12
: scroller.scrollWidth;
scroller.scrollTo({ left: Math.max(0, left), behavior: still ? 'auto' : 'smooth' });
keys.moveTo(+btn.getAttribute('data-first'), false);
});
}
var CAL_FROM = 2021;
var MONTH_VIEW = '(max-width: 575.98px)';
var TARGET_MIN = 24;
var WEEKS_PER_MONTH = 52.1775 / 12;
var TIP_LIMIT = 8;
var TIP_LIMIT_MONTH = 4;
var MONTH_NAMES = [];
for (var mi = 0; mi < 12; mi++) {
MONTH_NAMES.push(new Date(2026, mi, 1).toLocaleDateString('en-GB', { month: 'long' }));
}
function fmtWeek(year, week) {
var jan4 = new Date(year, 0, 4), day = jan4.getDay() || 7;
var mon = new Date(year, 0, 4 - day + 1 + (week - 1) * 7);
return mon.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}
var CAL_VIEWS = {
week: {
cells: 'weeks',
perWeek: 1,
units: function (y) { return weeksIn(y); },
future: function (y, u, now) { return y === now.year && u > now.week; },
heading: function (y, u) { return 'Week of ' + fmtWeek(y, u) + ' ' + y; }
},
month: {
cells: 'months',
perWeek: WEEKS_PER_MONTH,
units: function () { return 12; },
future: function (y, u, now) { return y === now.year && u > now.month; },
heading: function (y, u) { return MONTH_NAMES[u - 1] + ' ' + y; }
}
};
function calendarModel(books, today) {
var weeks = {}, months = {}, byYear = {};
function add(map, key, b) { (map[key] = map[key] || []).push(b); }
books.forEach(function (b) {
sessions(b).forEach(function (s) {
var d = parseDate(s);
if (!d) return;
var cy = +s.slice(0, 4);
if (cy >= CAL_FROM) byYear[cy] = (byYear[cy] || 0) + 1;
var iw = isoWeek(d);
if (iw.year < CAL_FROM) return;
add(weeks, iw.year + '-' + iw.week, b);
add(months, iw.year + '-' + (isoThursday(d).getUTCMonth() + 1), b);
});
});
var now = isoWeek(today);
now.month = isoThursday(today).getUTCMonth() + 1;
var years = [];
for (var y = CAL_FROM; y <= now.year; y++) years.push(y);
return { weeks: weeks, months: months, byYear: byYear, years: years, now: now };
}
function countLabel(n) { return n + (n === 1 ? ' book' : ' books'); }
function calendarHtml(model, mode, buttons) {
var view = CAL_VIEWS[mode], cells = model[view.cells];
var totals = model.years.map(function (y) { return model.byYear[y] || 0; });
var shown = function (i) { return model.loading ? '' : String(totals[i]); };
var maxYear = Math.max.apply(null, totals) || 1;
var name = 'Books finished per ' + mode + ' since ' + CAL_FROM;
var html = '<div class="kr-cal__grid kr-cal__grid--' + mode + '"' + (buttons
? ' role="group" aria-label="' + name + '">'
: ' role="img" aria-label="' + krEscapeHtml(model.loading ? name + ', loading' : name + ': ' + model.years.map(function (y, i) {
return totals[i] + ' in ' + y;
}).join(', ')) + '">');
if (mode === 'month') {
html += '<div class="kr-cal__monthnames" aria-hidden="true">' + MONTH_NAMES.map(function (m) {
return '<span>' + m.charAt(0) + '</span>';
}).join('') + '</div>';
}
model.years.forEach(function (y, i) {
html += '<div class="kr-cal__row"><span class="kr-cal__year">' + y + '</span>' +
'<span class="' + (mode === 'month' ? 'kr-cal__months' : 'kr-cal__weeks') + '">';
for (var u = 1, n = view.units(y); u <= n; u++) {
var key = y + '-' + u, list = cells[key] || [];
if (!list.length) {
html += '<span class="kr-cal__cell' + (view.future(y, u, model.now) ? ' kr-cal__cell--future' : '') + '" data-l="0"></span>';
continue;
}
var level = Math.min(3, Math.ceil(list.length / view.perWeek));
var attrs = ' class="kr-cal__cell" data-l="' + level + '" data-k="' + key + '"';
if (buttons) {
var label = view.heading(y, u) + ': ' + countLabel(list.length) + ': ' + list.map(function (b) {
return krBookTitle(b.t).title + (b.r ? ' (' + b.r + '/5)' : '');
}).join('; ');
html += '<button type="button"' + attrs + ' aria-label="' + krEscapeHtml(label) + '"></button>';
} else {
html += '<span' + attrs + '></span>';
}
}
html += '</span><span class="kr-cal__total"><span class="kr-cal__bar" style="width:' +
Math.round(100 * totals[i] / maxYear) + '%"></span><span class="kr-cal__n">' + shown(i) + '</span></span></div>';
});
html += '</div>' +
'<div class="kr-cal__legend" aria-hidden="true"><span>Fewer</span>' +
'<span class="kr-cal__cell" data-l="0"></span><span class="kr-cal__cell" data-l="1"></span>' +
'<span class="kr-cal__cell" data-l="2"></span><span class="kr-cal__cell" data-l="3"></span><span>More</span></div>' +
'<details class="kr-cal__table"><summary>The same numbers as a table</summary><table><thead><tr><th scope="col">Year</th><th scope="col">Books finished</th></tr></thead><tbody>' +
model.years.map(function (y, i) { return '<tr><th scope="row">' + y + '</th><td>' + shown(i) + '</td></tr>'; }).join('') +
'</tbody></table></details>';
return html;
}
function initCalendar(host) {
if (!host) return null;
var model = null;
var monthQuery = window.matchMedia ? window.matchMedia(MONTH_VIEW) : null;
var drawn = '';
var mode = 'week';
var tip = initCalendarTip(host, function (cell) {
var key = cell.getAttribute('data-k'), parts = key.split('-');
var list = model[CAL_VIEWS[mode].cells][key] || [];
return { heading: CAL_VIEWS[mode].heading(+parts[0], +parts[1]), list: list, month: mode === 'month' };
});
function draw(nextMode, buttons) {
var sig = nextMode + (buttons ? '+buttons' : '');
if (sig === drawn) return;
drawn = sig;
mode = nextMode;
tip.hide(true);
host.innerHTML = calendarHtml(model, mode, buttons);
host.classList.toggle('kr-cal--months', mode === 'month');
}
function fit() {
if (!model) return;
if (monthQuery && monthQuery.matches) { draw('month', true); return; }
if (mode !== 'week' || !drawn) draw('week', false);
var cell = host.querySelector('.kr-cal__weeks .kr-cal__cell');
draw('week', !!cell && cell.getBoundingClientRect().width >= TARGET_MIN);
}
function redraw(next, busy) {
model = next;
if (busy) host.setAttribute('aria-busy', 'true'); else host.removeAttribute('aria-busy');
drawn = '';
fit();
}
function frame() {
var empty = calendarModel([], new Date());
empty.loading = true;
redraw(empty, true);
}
frame();
var queued = false;
window.addEventListener('resize', function () {
if (queued) return;
queued = true;
requestAnimationFrame(function () { queued = false; fit(); });
});
return {
update: function (books) { redraw(calendarModel(books, new Date()), false); },
clear: function () {
model = null;
drawn = '';
tip.hide(true);
host.innerHTML = '';
host.removeAttribute('aria-busy');
},
frame: frame
};
}
var tipCount = 0;
function initCalendarTip(host, describe, selector) {
var tip = document.createElement('div');
tip.className = 'kr-cal__tip';
tip.id = 'kr-tip-' + (++tipCount);
tip.setAttribute('role', 'tooltip');
document.body.appendChild(tip);
var anchored = !!(window.CSS && CSS.supports && CSS.supports('position-area', 'top'));
var current = null, hideTimer = null;
var CELL = selector || '.kr-cal__cell[data-k]';
function stars(r) {
var n = Math.max(0, Math.min(5, +r || 0)), out = '';
for (var i = 1; i <= 5; i++) out += '<span class="' + (i <= n ? 'is-on' : '') + '">' + (i <= n ? '★' : '☆') + '</span>';
return '<span class="kr-cal__tip-stars" aria-hidden="true">' + out + '</span>';
}
function fill(info, compact, limit) {
var list = info.list || [], shown = list.slice(0, limit);
if (info.body) {
tip.innerHTML = '<div class="kr-cal__tip-head">' + krEscapeHtml(info.heading) + '</div>' + info.body;
return;
}
tip.innerHTML = '<div class="kr-cal__tip-head">' + krEscapeHtml(info.heading) +
'<span>' + (info.count != null ? info.count : countLabel(list.length)) + '</span></div>' +
'<ul class="kr-cal__tip-list">' + shown.map(function (b) {
var name = krBookTitle(b.t);
return '<li><span class="kr-cal__tip-title">' + krEscapeHtml(name.title) + '</span>' +
(!compact && name.series ? '<span class="kr-cal__tip-series">' + krEscapeHtml(name.series) + '</span>' : '') +
(!compact && b.a ? '<span class="kr-cal__tip-author">' + krEscapeHtml(b.a) + '</span>' : '') + stars(b.r) + '</li>';
}).join('') + '</ul>' +
(list.length > shown.length ? '<div class="kr-cal__tip-more">and ' + (list.length - shown.length) + ' more</div>' : '');
}
function show(cell) {
var info = describe(cell), list = info.list || [];
if (!list.length && !info.body) return;
var compact = !!info.month && list.length > TIP_LIMIT_MONTH;
var limit = !info.month ? TIP_LIMIT : compact ? list.length : TIP_LIMIT_MONTH;
tip.classList.toggle('kr-cal__tip--month', !!info.month);
tip.classList.toggle('kr-cal__tip--compact', compact);
fill(info, compact, limit);
while (compact && limit > TIP_LIMIT_MONTH && tip.scrollHeight > tip.clientHeight + 1) {
fill(info, compact, --limit);
}
clearTimeout(hideTimer);
if (current && current !== cell) { current.style.anchorName = ''; current.removeAttribute('aria-describedby'); }
current = cell;
cell.setAttribute('aria-describedby', tip.id);
tip.classList.add('is-visible');
if (anchored) { cell.style.anchorName = '--kr-cal'; tip.style.left = tip.style.top = ''; return; }
var r = cell.getBoundingClientRect(), tr = tip.getBoundingClientRect();
var left = Math.max(8, Math.min(r.left + r.width / 2 - tr.width / 2, window.innerWidth - tr.width - 8));
var above = r.top - 18, below = window.innerHeight - r.bottom - 18;
var up = tr.height <= above || (tr.height > below && above >= below);
var top = up ? r.top - tr.height - 10 : r.bottom + 10;
tip.style.left = left + 'px';
tip.style.top = top + 'px';
}
function hide(now) {
clearTimeout(hideTimer);
if (now) { tip.classList.remove('is-visible'); return; }
hideTimer = setTimeout(function () { tip.classList.remove('is-visible'); }, 120);
}
function cellOf(e) { return e.target && e.target.closest ? e.target.closest(CELL) : null; }
host.addEventListener('mouseover', function (e) { var c = cellOf(e); if (c) show(c); });
host.addEventListener('mouseout', function (e) { if (cellOf(e)) hide(); });
host.addEventListener('focusin', function (e) { var c = cellOf(e); if (c) show(c); });
host.addEventListener('focusout', function (e) { if (cellOf(e)) hide(); });
document.addEventListener('click', function (e) {
var c = cellOf(e);
if (c && host.contains(c)) show(c); else hide(true);
});
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(true); });
document.addEventListener('scroll', function () { hide(true); }, { passive: true, capture: true });
return { hide: hide };
}
function coverImg(src, b) {
return '<img src="' + krEscapeHtml(src) + '" alt="" loading="lazy"' + krTypeCover.dataAttrs(b) + '>';
}
function typeCoverHtml(b) {
return krTypeCover(b, { decorative: true }).outerHTML;
}
function bookCoverImg(b) {
var attrs = coverAttrs(b, 'M');
return attrs ? '<img' + attrs + ' alt="" loading="lazy"' + krTypeCover.dataAttrs(b) + '>' : typeCoverHtml(b);
}
function readingBook(href, rel, b, cover, meta) {
var name = krBookTitle(b.t);
return '<a class="kr-reading__book" href="' + krEscapeHtml(href) + '" target="_blank" rel="' + rel + '">' +
cover +
'<span><span class="kr-reading__title">' + krEscapeHtml(name.title) + '</span>' +
(name.series ? '<span class="kr-reading__series">' + krEscapeHtml(name.series) + '</span>' : '') +
'<span class="kr-reading__meta">' + meta + '</span></span></a>';
}
function fmtDay(d) {
return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
function renderCurrentlyReading() {
var grid = document.getElementById('currently-reading-grid');
if (!grid) return;
krFetchJson('data/now.json').then(function (now) {
var reading = now && Array.isArray(now.reading) ? now.reading : [];
var when = now && (now.readingUpdated || now.updated);
var asOf = when && typeof formatPostDate === 'function'
? '<p class="kr-reading__meta kr-reading__asof">Updated ' + krEscapeHtml(formatPostDate(when)) + '</p>' : '';
if (!reading.length) {
grid.innerHTML = '<p class="kr-reading__meta">Between books.</p>' + asOf;
return;
}
grid.innerHTML = reading.map(function (r) {
var b = { t: r.title, a: r.author };
var cover = siteCover(r.img);
return readingBook(r.link, 'nofollow noopener noreferrer', b,
cover ? coverImg(cover, b) : typeCoverHtml(b), krEscapeHtml(r.author || ''));
}).join('') + asOf;
}).catch(function () {
grid.innerHTML = '<p class="kr-reading__meta">Could not load this just now.</p>';
});
}
function renderNow(books) {
var last = document.getElementById('kr-last-finished');
var yc = document.getElementById('kr-year-count');
if (!last && !yc) return;
var dated = books.filter(function (b) { return !b.e && parseDate(b.d); });
dated.sort(function (a, b) { return String(b.d).localeCompare(String(a.d)); });
if (last) {
last.innerHTML = dated.slice(0, 2).map(function (b) {
return readingBook(goodreadsUrl(b), 'noopener noreferrer', b,
bookCoverImg(b),
krEscapeHtml(b.a || '') + (b.r ? ' &middot; ' + b.r + '/5' : '') + '<br>' + fmtDay(parseDate(b.d)));
}).join('');
}
if (yc) {
var y = new Date().getFullYear();
var inYear = function (year) {
var n = 0;
books.forEach(function (b) { sessions(b).forEach(function (s) { if (s.slice(0, 4) === String(year)) n++; }); });
return n;
};
var thisYear = inYear(y), lastYear = inYear(y - 1);
var again = 0;
books.forEach(function (b) { (b.p || []).forEach(function () { if (String(b.d).slice(0, 4) === String(y)) again++; }); });
yc.textContent = String(thisYear);
var sub = document.getElementById('kr-year-sub');
if (sub) sub.textContent = 'book' + (thisYear === 1 ? '' : 's') + ' finished in ' + y + (again ? ', ' + again + ' of them re-reads' : '') + '; ' + lastYear + ' in ' + (y - 1) + '.';
}
}
function vizBars(values, hi) {
var top = Math.max.apply(null, values) || 1;
return '<span class="kr-figure__viz" aria-hidden="true">' + values.map(function (v, i) {
return '<span class="kr-figure__bar' + (i === hi ? ' kr-figure__bar--hi' : '') +
'" style="height:' + Math.max(6, Math.round(100 * v / top)) + '%"></span>';
}).join('') + '</span>';
}
function vizScale(mine, crowd) {
var lo = Math.min(mine, crowd) - 0.3, hi = Math.max(mine, crowd) + 0.3;
var at = function (x) { return (100 * (x - lo) / (hi - lo)).toFixed(1) + '%'; };
return '<span class="kr-figure__viz kr-figure__viz--scale" aria-hidden="true">' +
'<span class="kr-figure__mark kr-figure__mark--crowd" style="left:' + at(crowd) + '"></span>' +
'<span class="kr-figure__mark" style="left:' + at(mine) + '"></span></span>' +
'<span class="kr-figure__key" aria-hidden="true"><span><span class="kr-figure__dot"></span>me ' + mine.toFixed(2) +
'</span><span><span class="kr-figure__dot kr-figure__dot--crowd"></span>Goodreads ' + crowd.toFixed(2) + '</span></span>';
}
function vizSpines(n) {
var out = '';
for (var i = 0; i < n; i++) out += '<span class="kr-figure__spine' + (i === n - 1 ? ' kr-figure__spine--hi' : '') + '"></span>';
return '<span class="kr-figure__viz kr-figure__viz--spines" aria-hidden="true">' + out + '</span>';
}
function vizRows(rows) {
var top = Math.max.apply(null, rows.map(function (r) { return r[1]; })) || 1;
return '<span class="kr-figure__viz kr-figure__viz--rows" aria-hidden="true">' + rows.map(function (r) {
return '<span class="kr-figure__row' + (r[2] ? ' kr-figure__row--hi' : '') + '"><span>' + krEscapeHtml(r[0]) +
'</span><span style="width:' + Math.max(4, Math.round(100 * r[1] / top)) + '%"></span></span>';
}).join('') + '</span>';
}
function analysisCards(a, ctx) {
var out = { genre: null, rest: [] };
if (!a) return out;
var when = 'As of my Goodreads export of ' +
parseDate(a.exported).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) + '.';
var stars = function (x) { return (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x).toFixed(2); };
var interval = function (lo, hi) { return lo == null ? '' : '95% interval ' + lo.toFixed(2) + ' to ' + hi.toFixed(2) + ', '; };
var rows = function (items, label) {
return '<ul class="kr-cal__tip-list">' + items.map(function (it) {
return '<li><span class="kr-cal__tip-title">' + krEscapeHtml(label(it)) + ': ' + it.mean.toFixed(2) + ' ★</span>' +
'<span class="kr-cal__tip-author">' + interval(it.low, it.high) + it.books + ' books</span></li>';
}).join('') + '</ul><p class="kr-cal__tip-more">' + when + '</p>';
};
if (a.topGenre) {
var topGenres = a.genres.slice().sort(function (x, y) { return y.books - x.books; }).slice(0, 3);
out.genre = {
f: ['Most read genre', a.topGenre.genre, a.topGenre.books + ' of my books' +
(a.topGenre.mean != null ? ', and I give it ' + a.topGenre.mean.toFixed(2) + ' stars on average' : ''),
topGenres.length > 1 ? vizRows(topGenres.map(function (g) { return [g.genre, g.books, g.genre === a.topGenre.genre]; })) : ''],
tip: { heading: 'My mean rating by genre', body: a.genres.length ? rows(a.genres, function (g) { return g.genre; }) :
'<p class="kr-cal__tip-more">' + when + '</p>' }
};
}
var c = a.community;
if (c) {
var d = c.difference, how = Math.abs(d) < 0.25 ? 'a little ' : '';
out.rest.push({
f: ['Against the crowd', stars(d) + ' stars',
(d < 0 ? 'I rate ' + how + 'harsher than Goodreads' : d > 0 ? 'I rate ' + how + 'kinder than Goodreads' : 'I rate just like Goodreads') +
', over ' + c.books + ' books', c.myMean != null ? vizScale(c.myMean, c.crowdMean) : ''],
tip: { heading: 'The Goodreads average, by my rating', body: rows(c.byStar, function (s) { return s.stars + ' ★'; }) }
});
}
var dnf = a.shelves.didNotFinish, every = dnf ? Math.round(ctx.finished / dnf) : 0;
out.rest.push({
f: ['Did not finish', String(dnf), every ? 'books I gave up on, about one for every ' + every + ' I finished' : 'books I gave up on',
every ? vizSpines(Math.min(every, 11) + 1) : ''],
tip: { heading: 'Did not finish', body: '<p class="kr-cal__tip-more">Shelved as did-not-finish on Goodreads. ' + when + '</p>' }
});
var tbr = a.shelves.toRead, years = ctx.pace ? Math.round(tbr / ctx.pace) : 0;
out.rest.push({
f: ['Still to read', String(tbr),
(tbr > ctx.finished ? 'more than I have read in all' + (years ? ', and ' : '') : '') +
(years ? 'about ' + years + ' years of reading at my usual pace' : (tbr > ctx.finished ? '' : 'on the to-read shelf')),
vizRows([['Read', ctx.finished, false], ['To read', tbr, true]])],
tip: { heading: 'Still to read', body: '<p class="kr-cal__tip-more">My usual pace is the average of my last five full years' +
(ctx.pace ? ', ' + ctx.pace + ' books a year' : '') + '. ' + when + '</p>' }
});
return out;
}
function tipBars(byKey, fmt) {
var ks = Object.keys(byKey).sort().reverse().slice(0, 9);
var top = Math.max.apply(null, ks.map(function (k) { return byKey[k]; })) || 1;
return '<ul class="kr-tip-bars">' + ks.map(function (k) {
return '<li><span class="kr-tip-bars__k">' + k + '</span>' +
'<span class="kr-tip-bars__bar"><span style="width:' + Math.round(100 * byKey[k] / top) + '%"></span></span>' +
'<span class="kr-tip-bars__n">' + fmt(byKey[k]) + '</span></li>';
}).join('') + '</ul>';
}
function renderFigures(books, analysis) {
var host = document.getElementById('kr-figures');
var rated = books.filter(function (b) { return b.r > 0; });
var reviews = books.filter(function (b) { return b.v; }).length;
Array.prototype.forEach.call(document.querySelectorAll('[data-lit]'), function (el) {
var k = el.getAttribute('data-lit');
if (k === 'books') el.textContent = String(books.length);
if (k === 'reviews') el.textContent = String(reviews);
});
if (!host) return;
var avg = rated.reduce(function (s, b) { return s + b.r; }, 0) / (rated.length || 1);
var five = rated.filter(function (b) { return b.r === 5; }).length;
var byYear = {}, finishes = [];
books.forEach(function (b) {
sessions(b).forEach(function (s) { if (parseDate(s)) finishes.push(s); });
});
finishes.sort();
finishes.forEach(function (s) { var y = s.slice(0, 4); byYear[y] = (byYear[y] || 0) + 1; });
var topYear = Object.keys(byYear).sort(function (a, b) { return byYear[b] - byYear[a] || b.localeCompare(a); })[0] || '';
var first = finishes.length ? parseDate(finishes[0]) : null;
var rereads = books.reduce(function (n, b) { return n + (b.p || []).length; }, 0);
var now = new Date(), thisYear = String(now.getFullYear());
var shownYears = Object.keys(byYear).sort().filter(function (y, i, all) {
return all.slice(0, i + 1).some(function (z) { return byYear[z] >= 10; });
});
var startYear = shownYears[0] || thisYear;
var start = new Date(+startYear, 0, 1);
var fullYears = shownYears.filter(function (y) { return y < thisYear; }).slice(-5);
var pace = fullYears.length ? Math.round(fullYears.reduce(function (s, y) { return s + byYear[y]; }, 0) / fullYears.length) : 0;
var monthsSince = (now.getFullYear() - start.getFullYear()) * 12 + now.getMonth() +
now.getDate() / new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
var daysSince = (now - start) / 86400000;
var startLabel = start.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
var tracked = finishes.filter(function (s) { return s.slice(0, 4) >= startYear; }).length;
var perYearMonth = {};
shownYears.forEach(function (y) {
perYearMonth[y] = byYear[y] / (y === thisYear ? Math.max(1, monthsSince - (+y - +startYear) * 12) : 12);
});
var paged = books.filter(function (b) { return b.n > 0; });
var pagesByYear = {}, pagesByMonth = {}, booksByMonth = {};
var pageTotal = 0, trackedPages = 0;
paged.forEach(function (b) {
sessions(b).forEach(function (sd) {
if (!parseDate(sd)) return;
var y = sd.slice(0, 4), m = y + '-' + sd.slice(5, 7);
pageTotal += b.n;
if (y >= startYear) trackedPages += b.n;
pagesByYear[y] = (pagesByYear[y] || 0) + b.n;
pagesByMonth[m] = (pagesByMonth[m] || 0) + b.n;
(booksByMonth[m] = booksByMonth[m] || []).push(b);
});
});
var longest = paged.slice().sort(function (a, b) { return b.n - a.n; });
var bestMonth = Object.keys(pagesByMonth).sort(function (a, b) { return pagesByMonth[b] - pagesByMonth[a] || b.localeCompare(a); })[0];
var perDay = daysSince > 0 ? trackedPages / daysSince : 0;
var perDayByYear = {};
shownYears.forEach(function (y) {
var days = y === thisYear ? (now - new Date(+y, 0, 1)) / 86400000 : (+y % 4 === 0 ? 366 : 365);
perDayByYear[y] = (pagesByYear[y] || 0) / Math.max(1, days);
});
var byFinish = books.filter(function (b) { return parseDate(firstRead(b)); })
.sort(function (a, b) { return firstRead(b).localeCompare(firstRead(a)); });
var starCounts = [1, 2, 3, 4, 5].map(function (n) { return rated.filter(function (b) { return b.r === n; }).length; });
var most = Math.max.apply(null, starCounts) || 1;
var extra = analysisCards(analysis, { finished: books.length, pace: pace });
var cards = [
{ f: ['Books read', String(books.length), (first ? 'on the shelf since ' + first.getFullYear() : '') + (rereads ? ', ' + rereads + ' read again' : '')],
tip: { heading: 'Most recently finished', list: byFinish, count: countLabel(books.length) } },
{ f: ['Five stars', String(five), Math.round(100 * five / (rated.length || 1)) + '% of the ' + rated.length + ' I rated. I am, statistically speaking, a pushover.',
vizBars(starCounts, 4)],
tip: { heading: 'Five stars, newest first', list: byFinish.filter(function (b) { return b.r === 5; }), count: countLabel(five) } },
{ f: ['Average rating', avg.toFixed(2), 'out of 5, across every rating'],
tip: { heading: 'How the stars fall', body: '<ul class="kr-tip-bars">' + [5, 4, 3, 2, 1].map(function (n) {
return '<li><span class="kr-tip-bars__k">' + n + ' ★</span>' +
'<span class="kr-tip-bars__bar"><span style="width:' + Math.round(100 * starCounts[n - 1] / most) + '%"></span></span>' +
'<span class="kr-tip-bars__n">' + starCounts[n - 1] + '</span></li>';
}).join('') + '</ul>' } }
];
if (extra.genre) cards.push(extra.genre);
cards.push({ f: ['Busiest year', topYear, byYear[topYear] + ' books finished, about one every ' + Math.round(365 / byYear[topYear]) + ' days',
vizBars(shownYears.map(function (y) { return byYear[y]; }), shownYears.indexOf(topYear))],
tip: { heading: 'Best of ' + topYear, list: byFinish.filter(function (b) { return firstRead(b).slice(0, 4) === topYear; })
.sort(function (a, b) { return (b.r || 0) - (a.r || 0); }) } });
cards.push({ f: ['Books a month', (tracked / Math.max(1, monthsSince)).toFixed(1), 'on average since ' + startLabel + ', re-reads included'],
tip: { heading: 'Books a month, by year', body: tipBars(perYearMonth, function (v) { return v.toFixed(1); }) } });
if (pageTotal) {
cards.push({ f: ['Pages a day', String(Math.round(perDay)), 'on average since ' + startLabel +
(perDay ? '; at that rate my longest book would take ' + Math.round(longest[0].n / perDay) + ' days' : '')],
tip: { heading: 'Pages a day, by year', body: tipBars(perDayByYear, function (v) { return String(Math.round(v)); }) } });
var bestYear = bestMonth.slice(0, 4);
var monthLabel = new Date(+bestYear, +bestMonth.slice(5, 7) - 1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
cards.push({ f: ['Most pages in a month', pagesByMonth[bestMonth].toLocaleString('en-GB'),
'in ' + monthLabel + ', across ' + countLabel(booksByMonth[bestMonth].length),
vizBars(['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'].map(function (mm) { return pagesByMonth[bestYear + '-' + mm] || 0; }),
+bestMonth.slice(5, 7) - 1)],
tip: { heading: 'Finished in ' + monthLabel, list: booksByMonth[bestMonth].slice().sort(function (a, b) { return b.n - a.n; }) } });
cards.push({ f: ['Pages read', pageTotal.toLocaleString('en-GB'), 'about ' + Math.round(pageTotal / 1225) +
' copies of War and Peace, across ' + paged.length + ' books with a page count'],
tip: { heading: 'Pages by year', body: tipBars(pagesByYear, function (v) { return v.toLocaleString('en-GB'); }) } });
cards.push({ f: ['Longest book', longest[0].n.toLocaleString('en-GB') + ' pages', krBookTitle(longest[0].t).title],
tip: { heading: 'The longest', body: '<ul class="kr-cal__tip-list">' + longest.slice(0, 6).map(function (b) {
var name = krBookTitle(b.t);
return '<li><span class="kr-cal__tip-title">' + krEscapeHtml(name.title) + '</span>' +
'<span class="kr-cal__tip-author">' + krEscapeHtml(b.a || '') + ', ' + b.n.toLocaleString('en-GB') + ' pages</span></li>';
}).join('') + '</ul>' } });
}
cards = cards.concat(extra.rest);
host.innerHTML = cards.map(function (c, i) {
var f = c.f;
return '<div class="kr-figure" tabindex="0" data-fig="' + i + '"><dt>' + krEscapeHtml(f[0]) + '</dt><dd><span class="kr-figure__n">' + krEscapeHtml(f[1]) + '</span>' +
(f[2] ? '<span class="kr-figure__sub">' + krEscapeHtml(f[2]) + '</span>' : '') + (f[3] || '') + '</dd></div>';
}).join('');
figureTips = cards.map(function (c) { return c.tip; });
if (!host.hasAttribute('data-tip')) {
host.setAttribute('data-tip', '');
initCalendarTip(host, function (fig) { return figureTips[+fig.getAttribute('data-fig')] || { list: [] }; }, '.kr-figure[data-fig]');
}
}
var FAILED = 'kr-reading__failed';
var FED = ['kr-last-finished', 'kr-reading-calendar', 'kr-shelf', 'kr-figures'];
function showFailure(retry, from) {
FED.forEach(function (id) {
var el = document.getElementById(id);
if (!el) return;
var note = document.createElement('p');
note.className = FAILED;
note.innerHTML = '<span>Could not load the books just now.</span> ' +
'<button type="button" class="kr-btn kr-btn--ghost kr-btn--sm">Try again</button>';
var button = note.querySelector('button');
button.addEventListener('click', function () { retry(id); });
el.parentNode.insertBefore(note, el.nextSibling);
if (id === from) button.focus();
});
var sub = document.getElementById('kr-year-sub');
if (sub) sub.textContent = 'Could not load the books just now.';
}
function clearFailure() {
Array.prototype.forEach.call(document.querySelectorAll('.' + FAILED), function (n) { n.remove(); });
var sub = document.getElementById('kr-year-sub');
if (sub) sub.textContent = '';
}
function focusHeading(id) {
var el = document.getElementById(id);
var area = el && el.closest ? el.closest('.kr-reading__col, .about-us-area') : null;
var heading = area ? area.querySelector('h2, h3') : null;
if (!heading) return;
if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
heading.focus();
}
function init() {
renderCurrentlyReading();
if (!document.getElementById('kr-shelf') && !document.getElementById('kr-reading-calendar') &&
!document.getElementById('kr-figures') && !document.getElementById('kr-last-finished')) return;
var calendar = initCalendar(document.getElementById('kr-reading-calendar'));
var asking = false;
function load(from) {
asking = true;
var analysis = document.getElementById('kr-figures') ?
krFetchJson('data/reading-analysis.json').then(function (a) { return a && a.shelves ? a : null; }, function () { return null; }) :
Promise.resolve(null);
krFetchJson('data/books.json').then(function (books) {
if (!Array.isArray(books)) throw new Error('data/books.json is not a list');
var read = books.filter(function (b) { return b && b.t; });
clearFailure();
render(read);
if (calendar) calendar.update(read);
renderNow(read);
analysis.then(function (a) { renderFigures(read, a); });
asking = false;
if (from) focusHeading(from);
}).catch(function () {
if (calendar) calendar.clear();
clearFailure();
asking = false;
showFailure(function (id) {
if (asking) return;
if (calendar) calendar.frame();
load(id);
}, from);
});
}
load();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
}());
