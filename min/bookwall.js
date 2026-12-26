/* js/bookwall.js without its comments (.github/scripts/minify_js.py). Read that one. */
(function () {
'use strict';
var SEARCH_DEBOUNCE_MS = 120;
var YEARS_SHOWN = 8;
var AUTHOR_MIN = 5;
var AUTHORS_SHOWN = 6;
var GENRES = [
{ key: 'fantasy', label: 'Fantasy', words: 'fantasy', live: 'genre:fantasy' },
{ key: 'litrpg', label: 'LitRPG and progression', words: 'LitRPG and progression', live: 'genre:fantasy' },
{ key: 'scifi', label: 'Science fiction', words: 'science fiction', live: 'genre:scifi' },
{ key: 'horror', label: 'Horror', words: 'horror', live: 'genre:fiction' },
{ key: 'crime', label: 'Crime and thriller', words: 'crime and thriller', live: 'genre:fiction' },
{ key: 'literary', label: 'Literary fiction', words: 'literary fiction', live: 'genre:fiction' },
{ key: 'history', label: 'History', words: 'history', live: 'genre:nonfiction' },
{ key: 'science', label: 'Science and technology', words: 'science and technology', live: 'genre:nonfiction' },
{ key: 'philosophy', label: 'Philosophy and religion', words: 'philosophy and religion', live: 'genre:nonfiction' },
{ key: 'psychology', label: 'Psychology and self-help', words: 'psychology and self-help', live: 'genre:nonfiction' },
{ key: 'biography', label: 'Biography and memoir', words: 'biography and memoir', live: 'genre:nonfiction' },
{ key: 'politics', label: 'Politics and society', words: 'politics and society', live: 'genre:nonfiction' }
];
var LENGTHS = [
{ key: 'short', label: 'Under 200', words: 'under 200 pages', max: 199 },
{ key: 'medium', label: '200 to 399', words: '200 to 399 pages', max: 399 },
{ key: 'long', label: '400 to 599', words: '400 to 599 pages', max: 599 },
{ key: 'epic', label: '600 or more', words: '600 pages or more', max: Infinity }
];
var SORTS = [
{ key: 'read', label: 'Date read', defaultDir: -1 },
{ key: 'title', label: 'Title', defaultDir: 1 },
{ key: 'author', label: 'Author', defaultDir: 1 },
{ key: 'published', label: 'Published', defaultDir: -1 },
{ key: 'rating', label: 'Rating', defaultDir: -1 },
{ key: 'pages', label: 'Pages', defaultDir: -1 }
];
function onTheWall(b) { return !!b.r; }
function reread(b) { return !!(b.p && b.p.length) || b.rc >= 2; }
function authorKey(name) {
var s = String(name || '');
if (s.normalize) s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
return s.toLowerCase().replace(/[^a-z0-9]+/g, '') || s.toLowerCase().replace(/\s+/g, ' ').trim();
}
function readYears(b) {
var seen = {};
krBookshelf.sessions(b).forEach(function (d) {
var y = String(d || '').slice(0, 4);
if (/^\d{4}$/.test(y)) seen[y] = true;
});
return Object.keys(seen).sort().reverse();
}
function periodKey(y) {
if (!(y > 0)) return '';
if (y >= 1950) return Math.floor(y / 10) * 10 + 's';
return y >= 1900 ? '1900-1949' : 'before-1900';
}
function periodLabel(key) {
if (key === '1900-1949') return { label: '1900 to 1949', words: 'from 1900 to 1949' };
if (key === 'before-1900') return { label: 'Before 1900', words: 'before 1900' };
return { label: key, words: 'in the ' + key };
}
function periodOrder(key) {
if (key === 'before-1900') return 0;
if (key === '1900-1949') return 1;
return parseInt(key, 10) || 0;
}
function lengthKey(n) {
if (!(n > 0)) return '';
for (var i = 0; i < LENGTHS.length; i++) {
if (n <= LENGTHS[i].max) return LENGTHS[i].key;
}
return '';
}
function titleSortKey(t) {
var name = typeof krBookTitle === 'function' ? krBookTitle(t).title : String(t || '');
return String(name).toLowerCase().replace(/^(the|a|an)\s+/, '').trim();
}
var PARTICLES = /^(de|da|del|della|der|den|di|du|la|le|van|von|ter|st\.?)$/i;
function authorSortKey(name) {
var parts = String(name || '').trim().split(/\s+/).filter(Boolean);
while (parts.length > 1 && /^(jr\.?|sr\.?|ii|iii|iv),?$/i.test(parts[parts.length - 1])) parts.pop();
if (parts.length > 1) parts[parts.length - 2] = parts[parts.length - 2].replace(/,$/, '');
var i = parts.length - 1;
while (i > 0 && PARTICLES.test(parts[i - 1])) i--;
return (parts.slice(i).join(' ') + ' ' + parts.slice(0, i).join(' ')).trim().toLowerCase();
}
var collator = typeof Intl !== 'undefined' && Intl.Collator
? new Intl.Collator('en-GB', { numeric: true, sensitivity: 'base' }) : null;
function textCompare(a, b) {
return collator ? collator.compare(a, b) : (a < b ? -1 : a > b ? 1 : 0);
}
function numberCompare(x, y, dir) {
var hx = x > 0, hy = y > 0;
if (hx !== hy) return hx ? -1 : 1;
return hx ? dir * (x - y) : 0;
}
function readCompare(a, b) {
var da = String(a.d || ''), db = String(b.d || '');
if (!da !== !db) return da ? -1 : 1;
return da < db ? 1 : da > db ? -1 : 0;
}
function comparator(key, dir, index) {
return function (a, b) {
var c = 0;
if (key === 'title') {
c = dir * textCompare(titleSortKey(a.t), titleSortKey(b.t)) ||
textCompare(authorSortKey(a.a), authorSortKey(b.a));
} else if (key === 'author') {
c = dir * textCompare(authorSortKey(a.a), authorSortKey(b.a)) ||
textCompare(titleSortKey(a.t), titleSortKey(b.t));
} else if (key === 'published') {
c = numberCompare(a.y, b.y, dir);
} else if (key === 'rating') {
c = dir * ((a.r || 0) - (b.r || 0));
} else if (key === 'pages') {
c = numberCompare(a.n, b.n, dir);
} else {
c = dir < 0 ? readCompare(a, b) : -readCompare(a, b);
}
if (!c && key !== 'read') c = readCompare(a, b);
return c || (index ? index.get(a) - index.get(b) : 0);
};
}
function passes(b, f) {
if (f.genres.length && !(b.gn || []).some(function (g) { return f.genres.indexOf(g) !== -1; })) return false;
if (f.ratings.length && f.ratings.indexOf(String(b.r)) === -1) return false;
if (f.years.length && !readYears(b).some(function (y) { return f.years.indexOf(y) !== -1; })) return false;
if (f.periods.length && f.periods.indexOf(periodKey(b.y)) === -1) return false;
if (f.lengths.length && f.lengths.indexOf(lengthKey(b.n)) === -1) return false;
if (f.reread && !reread(b)) return false;
if (f.author) return authorKey(b.a) === f.author;
return !f.query || (b.t + ' ' + b.a).toLowerCase().indexOf(f.query) !== -1;
}
function tally(books, keysOf) {
var counts = {};
books.forEach(function (b) {
var seen = {};
(keysOf(b) || []).forEach(function (k) {
if (!k || seen[k]) return;
seen[k] = true;
counts[k] = (counts[k] || 0) + 1;
});
});
return counts;
}
function orList(words) {
if (words.length < 2) return words.join('');
return words.slice(0, -1).join(', ') + ' or ' + words[words.length - 1];
}
window.krBookWall = {
GENRES: GENRES,
LENGTHS: LENGTHS,
SORTS: SORTS,
authorKey: authorKey,
readYears: readYears,
periodKey: periodKey,
lengthKey: lengthKey,
titleSortKey: titleSortKey,
authorSortKey: authorSortKey,
comparator: comparator,
passes: passes,
tally: tally,
orList: orList
};
if (typeof document === 'undefined' || !document.addEventListener) return;
var books = [];
var wall = [];
var order = null;
var searchQuery = '';
var activeAuthor = '';
var filters = { genres: [], ratings: [], years: [], periods: [], lengths: [], reread: false };
var sortKey = SORTS[0].key;
var sortDir = SORTS[0].defaultDir;
var bars = {};
var clearRow = null;
var toolbar = null;
var syncing = false;
var search = null;
var GENRE_BY_KEY = {};
GENRES.forEach(function (g) { GENRE_BY_KEY[g.key] = g; });
var LENGTH_BY_KEY = {};
LENGTHS.forEach(function (l) { LENGTH_BY_KEY[l.key] = l; });
function stars(n) {
return '★'.repeat(n);
}
function wallAuthor(name) {
var key = authorKey(name);
for (var i = 0; key && i < wall.length; i++) {
if (authorKey(wall[i].a) === key) return wall[i].a;
}
return '';
}
var SCIFI = /\b(space|star|stars|galaxy|galactic|planet|mars|robot|android|cyber|dune|foundation|hyperion|alien|expanse|culture|orbit|quantum|neuromancer|ender|children of time|three-body|martian|ship|machine|time)\b/i;
var FANTASY = /\b(dragon|magic|wizard|witch|sword|kingdom|king|queen|throne|realm|elf|elves|dwarf|hobbit|ring|tower|blade|mage|sorcer\w*|quest|dungeon|crawler|chicken|kingkiller|storm|light|mist|shadow|dark|spell|cradle|lord|gods?)\b/i;
var NONFICTION = /\b(introduction|guide|history|science|course|courses|how to|why|philosophy|economics|psychology|thinking|habits|art of|theory|data|statistics|brief|lives|biography|memoir|essays|notes|manual|principles|lessons|great courses)\b/i;
function sketchOf(b) {
var g = b.gn && GENRE_BY_KEY[b.gn[0]];
if (g) return g.live;
var t = b.t || '';
if (NONFICTION.test(t)) return 'genre:nonfiction';
if (SCIFI.test(t)) return 'genre:scifi';
if (FANTASY.test(t)) return 'genre:fantasy';
return 'genre:fiction';
}
function sortNote(b) {
if (sortKey === 'published' && b.y) return [String(b.y), ', first published ' + b.y];
if (sortKey === 'pages' && b.n) return [b.n + ' pages', ', ' + b.n + ' pages'];
return null;
}
function tile(b) {
var name = krBookTitle(b.t);
var called = krEscapeHtml(name.title + ' by ' + b.a);
var attrs = krBookshelf.coverAttrs(b, 'M');
var note = sortNote(b);
var cover = attrs
? '<img' + attrs + ' alt="' + called + '" loading="lazy"' + krTypeCover.dataAttrs(b) + '>'
: krTypeCover(b, { decorative: true }).outerHTML + '<span class="sr-only">' + called + '</span>';
return '<a class="book-wall-item" data-live="' + sketchOf(b) + '" href="' + krEscapeHtml(krBookshelf.goodreadsUrl(b)) + '"' +
' target="_blank" rel="noopener noreferrer" title="' + krEscapeHtml(krBookshelf.label(b)) + '">' +
cover +
'<span class="book-wall-stars"><span aria-hidden="true">' + stars(b.r) + '</span>' +
(note ? '<span class="book-wall-note" aria-hidden="true">' + krEscapeHtml(note[0]) + '</span>' : '') +
'<span class="sr-only">, rated ' + b.r + ' of 5' + (note ? krEscapeHtml(note[1]) : '') + '</span></span>' +
'</a>';
}
function filterCount() {
return filters.genres.length + filters.ratings.length + filters.years.length +
filters.periods.length + filters.lengths.length + (filters.reread ? 1 : 0) +
(activeAuthor ? 1 : 0);
}
function currentFilters() {
return {
genres: filters.genres, ratings: filters.ratings, years: filters.years,
periods: filters.periods, lengths: filters.lengths, reread: filters.reread,
author: activeAuthor ? authorKey(activeAuthor) : '',
query: activeAuthor ? '' : searchQuery.trim().toLowerCase()
};
}
function filterWords() {
var parts = [];
if (activeAuthor) parts.push('by ' + activeAuthor);
if (filters.years.length) parts.push('read in ' + orList(filters.years.slice().sort().reverse()));
if (filters.periods.length) {
parts.push('published ' + orList(filters.periods.slice().sort(function (a, b) {
return periodOrder(b) - periodOrder(a);
}).map(function (k) { return periodLabel(k).words; })));
}
var genres = GENRES.filter(function (g) { return filters.genres.indexOf(g.key) !== -1; });
if (genres.length) parts.push(orList(genres.map(function (g) { return g.words; })));
if (filters.ratings.length) {
var r = filters.ratings.slice().sort();
parts.push('rated ' + orList(r) + (r.length === 1 && r[0] === '1' ? ' star' : ' stars'));
}
var lengths = LENGTHS.filter(function (l) { return filters.lengths.indexOf(l.key) !== -1; });
if (lengths.length) parts.push(orList(lengths.map(function (l) { return l.words; })));
if (filters.reread) parts.push('read more than once');
return parts.join(', ');
}
function pillRow(container, name, caption, ariaLabel, items, opts) {
var holder = krFacetRow(container, caption, ariaLabel);
if (opts.id) holder.id = opts.id;
var bar = renderFilterBar(holder, items, {
multi: opts.multi !== false,
allLabel: 'All',
collapseAfter: opts.collapseAfter || 0,
onChange: function (keys) {
if (syncing) return;
opts.set(keys);
changed();
}
});
bars[name] = bar;
return bar;
}
function buildFilterPanel() {
var panel = document.getElementById('book-wall-panel');
if (!panel) return;
panel.innerHTML = '';
bars = {};
var genreCounts = tally(wall, function (b) { return b.gn; });
pillRow(panel, 'genre', 'Genre', 'Filter books by genre',
GENRES.filter(function (g) { return genreCounts[g.key]; }).map(function (g) {
return { key: g.key, label: krEscapeHtml(g.label), count: genreCounts[g.key] };
}), { set: function (keys) { filters.genres = keys; } });
var ratingCounts = tally(wall, function (b) { return [String(b.r)]; });
pillRow(panel, 'rating', 'Rating', 'Filter books by my rating',
['5', '4', '3', '2', '1'].filter(function (r) { return ratingCounts[r]; }).map(function (r) {
return {
key: r,
label: r + '<span aria-hidden="true">★</span><span class="sr-only"> star' + (r === '1' ? '' : 's') + '</span>',
count: ratingCounts[r]
};
}), { id: 'book-wall-filters', set: function (keys) { filters.ratings = keys; } });
var yearCounts = tally(wall, readYears);
pillRow(panel, 'year', 'Read in', 'Filter books by the year I read them',
Object.keys(yearCounts).sort().reverse().map(function (y) {
return { key: y, label: y, count: yearCounts[y] };
}), { collapseAfter: YEARS_SHOWN, set: function (keys) { filters.years = keys; } });
var periodCounts = tally(wall, function (b) { return [periodKey(b.y)]; });
pillRow(panel, 'period', 'Published', 'Filter books by when they were first published',
Object.keys(periodCounts).sort(function (a, b) {
return periodOrder(b) - periodOrder(a);
}).map(function (k) {
return { key: k, label: krEscapeHtml(periodLabel(k).label), count: periodCounts[k] };
}), { set: function (keys) { filters.periods = keys; } });
var lengthCounts = tally(wall, function (b) { return [lengthKey(b.n)]; });
pillRow(panel, 'length', 'Pages', 'Filter books by length',
LENGTHS.filter(function (l) { return lengthCounts[l.key]; }).map(function (l) {
return { key: l.key, label: krEscapeHtml(l.label), count: lengthCounts[l.key] };
}), { set: function (keys) { filters.lengths = keys; } });
var authors = topAuthors();
pillRow(panel, 'author', 'Author', 'Filter books by author',
authors.map(function (a) {
return { key: a.key, label: krEscapeHtml(a.name), count: a.count };
}), {
multi: false,
collapseAfter: AUTHORS_SHOWN,
set: function (keys) {
var pick = keys.length ? authors.filter(function (a) { return a.key === keys[0]; })[0] : null;
activeAuthor = pick ? pick.name : '';
searchQuery = activeAuthor;
if (search) search.value = activeAuthor;
}
});
var rereads = wall.filter(reread).length;
if (rereads) {
var holder = krFacetRow(panel, 'Re-read', 'Filter books I have read more than once');
var btn = krFacetButton(holder, krCountLabel('Read more than once', rereads), function () {
filters.reread = !filters.reread;
krSetPressed(btn, filters.reread);
changed();
});
btn.id = 'book-wall-reread';
krSetPressed(btn, filters.reread);
}
clearRow = krClearRow(panel, clearAll);
syncBars();
}
function topAuthors() {
var by = {};
wall.forEach(function (b) {
var k = authorKey(b.a);
if (!by[k]) by[k] = { key: k, name: b.a, count: 0 };
by[k].count++;
});
var list = Object.keys(by).map(function (k) { return by[k]; }).filter(function (a) {
return a.count >= AUTHOR_MIN;
}).sort(function (a, b) {
return b.count - a.count || textCompare(authorSortKey(a.name), authorSortKey(b.name));
});
var current = activeAuthor ? by[authorKey(activeAuthor)] : null;
if (current && list.indexOf(current) === -1) list.unshift(current);
return list;
}
function syncBars() {
syncing = true;
try {
if (bars.genre) bars.genre.setActive(filters.genres);
if (bars.rating) bars.rating.setActive(filters.ratings);
if (bars.year) bars.year.setActive(filters.years);
if (bars.period) bars.period.setActive(filters.periods);
if (bars.length) bars.length.setActive(filters.lengths);
if (bars.author) bars.author.setActive(activeAuthor ? [authorKey(activeAuthor)] : []);
} finally {
syncing = false;
}
var reread = document.getElementById('book-wall-reread');
if (reread) krSetPressed(reread, filters.reread);
if (clearRow) clearRow.sync(filterCount());
}
function clearAll() {
filters = { genres: [], ratings: [], years: [], periods: [], lengths: [], reread: false };
if (activeAuthor) {
activeAuthor = '';
searchQuery = '';
if (search) search.value = '';
}
syncBars();
changed();
}
function buildSortPanel() {
var panel = document.getElementById('book-wall-sort');
if (!panel) return;
krSortPanel(panel, {
options: SORTS,
ariaLabel: 'Sort books',
state: function () { return { key: sortKey, dir: sortDir }; },
onChange: function (key, dir) {
sortKey = key;
sortDir = dir;
changed();
}
});
}
function syncToolbar() {
krToolbarLabels(filterCount(), krSortOption(SORTS, sortKey).label, sortDir);
}
function syncUrl() {
if (!window.history || !window.history.replaceState) return;
var params = new URLSearchParams();
var q = searchQuery.trim();
if (activeAuthor) params.set('author', activeAuthor);
else if (q) params.set('q', q);
if (filters.ratings.length) params.set('rating', filters.ratings.join(','));
if (filters.genres.length) params.set('genre', filters.genres.join(','));
if (filters.years.length) params.set('read', filters.years.join(','));
if (filters.periods.length) params.set('published', filters.periods.join(','));
if (filters.lengths.length) params.set('len', filters.lengths.join(','));
if (filters.reread) params.set('reread', '1');
krSortToUrl(params, SORTS, sortKey, sortDir);
var qs = params.toString();
try {
window.history.replaceState(window.history.state, '', window.location.pathname + (qs ? '?' + qs : '') + window.location.hash);
} catch (e) {}
}
function readUrl(params) {
function known(key, counts) {
var seen = {};
return krUrlList(params, key).filter(function (v) {
if (!counts[v] || seen[v]) return false;
seen[v] = true;
return true;
});
}
filters.genres = known('genre', tally(wall, function (b) { return b.gn; }));
filters.ratings = known('rating', tally(wall, function (b) { return [String(b.r)]; }));
filters.years = known('read', tally(wall, readYears));
filters.periods = known('published', tally(wall, function (b) { return [periodKey(b.y)]; }));
filters.lengths = known('len', tally(wall, function (b) { return [lengthKey(b.n)]; }));
filters.reread = params.get('reread') === '1' && wall.some(reread);
var sort = krSortFromUrl(params, SORTS);
sortKey = sort.key;
sortDir = sort.dir;
}
function changed() {
if (clearRow) clearRow.sync(filterCount());
syncToolbar();
syncUrl();
renderWall();
}
function renderWall() {
var grid = document.getElementById('book-wall-grid');
if (!grid) return;
var f = currentFilters();
var subset = wall.filter(function (b) { return passes(b, f); });
subset.sort(comparator(sortKey, sortDir, order));
grid.removeAttribute('aria-busy');
if (subset.length) {
grid.innerHTML = subset.map(tile).join('');
} else {
grid.innerHTML = '';
showEmpty(grid, f.query || (activeAuthor ? activeAuthor : ''));
}
krUpdateSearchCounter(subset.length, wall.length, 'books', filterCount() === 0 && !f.query,
{ input: null, counter: 'book-wall-count' }, filterWords());
}
function showEmpty(grid, q) {
krListEmpty(grid, { clearFilters: filterCount() ? clearAll : null });
if (!q || !search) return;
var box = grid.querySelector('.kr-list-empty');
if (!box) return;
var row = box.querySelector('.kr-btn-row');
if (!row) {
row = document.createElement('div');
row.className = 'kr-btn-row';
box.appendChild(row);
}
function action(label, onClick) {
var btn = document.createElement('button');
btn.type = 'button';
btn.className = 'kr-btn kr-btn--ghost kr-btn--sm';
btn.textContent = label;
btn.addEventListener('click', onClick);
return btn;
}
row.insertBefore(action('Clear search', function () {
search.value = '';
search.dispatchEvent(new Event('input'));
search.focus();
}), row.firstChild);
if (window.krPalette && typeof window.krPalette.open === 'function') {
row.appendChild(action('Search the whole site', function () { window.krPalette.open(q); }));
}
}
document.addEventListener('DOMContentLoaded', function () {
var grid = document.getElementById('book-wall-grid');
if (!grid) return;
search = document.getElementById('book-wall-search');
var params = new URLSearchParams(window.location.search);
var presetAuthor = (params.get('author') || '').trim();
var presetQuery = presetAuthor || (params.get('q') || '').trim();
var debounce = null;
if (search) {
if (presetQuery) search.value = presetQuery;
search.addEventListener('input', function () {
clearTimeout(debounce);
debounce = setTimeout(function () {
var hadAuthor = !!activeAuthor;
activeAuthor = '';
searchQuery = search.value;
if (hadAuthor) syncBars();
changed();
}, SEARCH_DEBOUNCE_MS);
});
}
searchQuery = presetQuery;
grid.setAttribute('aria-busy', 'true');
krFetchJson('data/books.json').then(function (data) {
books = Array.isArray(data) ? data : [];
wall = books.filter(onTheWall);
order = new Map();
wall.forEach(function (b, i) { order.set(b, i); });
var total = document.getElementById('book-wall-total');
if (total) total.textContent = wall.length + ' rated books';
if (presetAuthor && (!search || search.value.trim() === presetAuthor)) {
activeAuthor = wallAuthor(presetAuthor);
if (activeAuthor && search) search.value = activeAuthor;
}
readUrl(params);
buildFilterPanel();
buildSortPanel();
toolbar = krInitTogglePanels([
['kr-filter-toggle', 'book-wall-panel'],
['kr-sort-toggle', 'book-wall-sort']
]);
syncToolbar();
if (filterCount() - (activeAuthor ? 1 : 0) > 0) {
toolbar.open('book-wall-panel');
krRevealPressed(document.getElementById('book-wall-panel'));
}
renderWall();
syncUrl();
}).catch(function () {
grid.removeAttribute('aria-busy');
grid.innerHTML = '';
var counter = document.getElementById('book-wall-count');
if (counter) counter.textContent = 'The books could not be loaded just now.';
});
});
}());
