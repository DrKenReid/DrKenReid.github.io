/* js/blog.js without its comments (.github/scripts/minify_js.py). Read that one. */
(function() {
'use strict';
var allPosts = [];
var activeTags = [];
var activeLengths = [];
var seriesMode = '';
var facetStates = {};
var sortKey = 'date';
var sortDir = -1;
var popularViews = {};
var searchQuery = '';
var view = 'cards';
var currentPage = 1;
var POSTS_PER_PAGE = 9;
var tagFilterBar = null;
var clearRow = null;
var toolbar = null;
var firstRender = true;
var LENGTH_BUCKETS = [
{ key: 'short', label: 'Quick read', hint: 'under 7 minutes', max: 6 },
{ key: 'medium', label: 'Coffee break', hint: '7 to 11 minutes', max: 11 },
{ key: 'long', label: 'Deep dive', hint: '12 minutes or more', max: Infinity }
];
var TRI_FACETS = [
{ key: 'interactive', label: 'Interactive', noun: 'posts with a live demo',
only: 'with a live demo', exclude: 'without a live demo' },
{ key: 'code', label: 'Code', noun: 'posts with code samples',
only: 'with code samples', exclude: 'without code samples' }
];
var SERIES_MODES = [
{ key: 'series', label: 'In a series', words: 'in a series' },
{ key: 'standalone', label: 'Standalone', words: 'standalone' }
];
var SORT_OPTIONS = [
{ key: 'date', label: 'Date', defaultDir: -1 },
{ key: 'popularity', label: 'Popularity', defaultDir: -1 },
{ key: 'title', label: 'Title', defaultDir: 1 },
{ key: 'minutes', label: 'Read time', defaultDir: -1 }
];
var MASONRY_COLUMNS = [
'col-12 col-lg-6',
'col-12 col-sm-6 col-lg-3',
'col-12 col-sm-6 col-lg-3',
'col-12 col-sm-6 col-lg-3',
'col-12 col-sm-6 col-lg-3',
'col-12 col-lg-6',
'col-12 col-lg-3',
'col-12 col-lg-6',
'col-12 col-lg-3'
];
var SHORT_PAGE_COLUMNS = {
1: ['col-12 col-lg-8 mx-auto'],
2: ['col-12 col-lg-6', 'col-12 col-lg-6'],
3: ['col-12 col-md-4', 'col-12 col-md-4', 'col-12 col-md-4'],
4: ['col-12 col-sm-6', 'col-12 col-sm-6', 'col-12 col-sm-6', 'col-12 col-sm-6']
};
function initBlog() {
var grid = document.getElementById('blog-grid');
if (grid) grid.setAttribute('aria-busy', 'true');
loadBlogPosts()
.then(function(data) {
allPosts = data.slice().sort(function(a, b) {
return krParsePostDate(b.date) - krParsePostDate(a.date);
});
if (forwardSeriesLink()) return;
var startPage = readStateFromUrl();
buildSearchBox();
buildFilterPanel();
buildSortPanel();
initToolbar();
initViewToggle();
fillStartHere();
currentPage = startPage;
if (activeFilterCount()) {
toolbar.open('blog-filters');
krRevealPressed(document.getElementById('blog-filters'));
}
renderPosts();
if (searchQuery) loadSearchWords();
syncUrl();
krFetchJson('data/popular.json').then(function(pop) {
(Array.isArray(pop) ? pop : []).forEach(function(e) { popularViews[e.url] = e.views; });
if (sortKey === 'popularity') renderPosts();
}).catch(function() {});
})
.catch(function(e) {
console.error('Failed to load posts:', e);
var baked = grid && grid.children.length;
var note = baked ? document.createElement('div') : grid;
krLoadFailed(note, baked
? 'The listing could not load just now, so here are the other posts as a plain list.'
: 'The listing could not load just now, so here is every post as a plain list.',
krNoscriptMarkup(grid));
if (baked) grid.appendChild(note.firstChild);
if (grid) grid.setAttribute('aria-busy', 'false');
});
}
var wordsAsked = false;
function loadSearchWords() {
if (wordsAsked) return;
wordsAsked = true;
krLoadSearchWords().then(function(words) {
if (words && searchQuery) renderPosts();
});
}
function buildSearchBox() {
var box = krBuildListSearchBox({
total: allPosts.length,
noun: 'posts',
onPresetQuery: function(q) { searchQuery = q; },
onInput: function(q) {
searchQuery = q;
currentPage = 1;
syncUrl();
renderPosts();
}
});
if (box) box.addEventListener('focus', loadSearchWords, { once: true });
}
function syncUrl() {
if (!window.history || !window.history.replaceState) return;
var params = new URLSearchParams();
if (searchQuery) params.set('q', searchQuery);
if (activeTags.length) params.set('tag', activeTags.join(','));
if (activeLengths.length) params.set('len', activeLengths.join(','));
var only = [], excluded = [];
TRI_FACETS.forEach(function(f) {
if (facetStates[f.key] === 'only') only.push(f.key);
if (facetStates[f.key] === 'exclude') excluded.push(f.key);
});
if (only.length) params.set('only', only.join(','));
if (excluded.length) params.set('not', excluded.join(','));
if (seriesMode) params.set('in', seriesMode);
krSortToUrl(params, SORT_OPTIONS, sortKey, sortDir);
if (view === 'list') params.set('view', 'list');
if (currentPage > 1 && view !== 'list') params.set('page', String(currentPage));
var qs = params.toString();
window.history.replaceState(null, '', qs ? '?' + qs : window.location.pathname);
}
function readStateFromUrl() {
var params = new URLSearchParams(window.location.search);
var known = {};
allPosts.forEach(function(p) {
(p.tags || []).forEach(function(t) { known[t] = true; });
});
activeTags = krUrlList(params, 'tag').filter(function(t) { return known[t]; });
var lengths = LENGTH_BUCKETS.map(function(b) { return b.key; });
activeLengths = krUrlList(params, 'len').filter(function(k) {
return lengths.indexOf(k) !== -1;
});
var facets = TRI_FACETS.map(function(f) { return f.key; });
TRI_FACETS.forEach(function(f) { facetStates[f.key] = ''; });
krUrlList(params, 'only').forEach(function(k) {
if (facets.indexOf(k) !== -1) facetStates[k] = 'only';
});
krUrlList(params, 'not').forEach(function(k) {
if (facets.indexOf(k) !== -1) facetStates[k] = 'exclude';
});
var mode = params.get('in');
seriesMode = (mode === 'series' || mode === 'standalone') ? mode : '';
var sort = krSortFromUrl(params, SORT_OPTIONS);
sortKey = sort.key;
sortDir = sort.dir;
view = params.get('view') === 'list' ? 'list' : 'cards';
var page = parseInt(params.get('page'), 10);
return page > 1 && view !== 'list' ? page : 1;
}
function forwardSeriesLink() {
var name = new URLSearchParams(window.location.search).get('series');
if (!name || !allPosts.some(function(p) { return postSeriesEntry(p, name); })) return false;
window.location.replace(seriesPageHref(name));
return true;
}
function buildFilterPanel() {
var container = document.getElementById('blog-filters');
if (!container) return;
container.removeAttribute('aria-label');
container.innerHTML = '';
buildTagFilters(krFacetRow(container, 'Topic', 'Filter posts by topic'));
buildLengthFilters(krFacetRow(container, 'Length', 'Filter posts by reading time'));
buildFormatFilters(krFacetRow(container, 'Format', 'Filter posts by format'));
buildSeriesFilters(krFacetRow(container, 'Series', 'Filter posts by series membership'));
clearRow = krClearRow(container, clearAllFilters);
syncClearRow();
}
function buildTagFilters(holder) {
if (!holder) return;
tagFilterBar = krTagFacetRow(holder, allPosts, function(p) { return p.tags; }, {
active: activeTags,
onChange: function(activeKeys) {
activeTags = activeKeys;
onFilterChange();
}
});
}
function buildLengthFilters(holder) {
if (!holder) return;
LENGTH_BUCKETS.forEach(function(bucket) {
var count = allPosts.filter(function(p) {
return postLengthKey(p) === bucket.key;
}).length;
var btn = krFacetButton(holder, krCountLabel(bucket.label, count), function() {
var at = activeLengths.indexOf(bucket.key);
if (at === -1) activeLengths.push(bucket.key); else activeLengths.splice(at, 1);
syncLengthButtons(holder);
onFilterChange();
});
btn.title = bucket.hint;
btn.setAttribute('data-length-key', bucket.key);
});
syncLengthButtons(holder);
}
function syncLengthButtons(holder) {
holder.querySelectorAll('button[data-length-key]').forEach(function(btn) {
krSetPressed(btn, activeLengths.indexOf(btn.getAttribute('data-length-key')) !== -1);
});
}
function buildFormatFilters(holder) {
if (!holder) return;
TRI_FACETS.forEach(function(facet) {
facetStates[facet.key] = facetStates[facet.key] || '';
var count = allPosts.filter(function(p) { return !!p[facet.key]; }).length;
var btn = krFacetButton(holder, krCountLabel(facet.label, count), function() {
var next = { '': 'only', 'only': 'exclude', 'exclude': '' };
facetStates[facet.key] = next[facetStates[facet.key] || ''];
syncFormatButton(btn, facet, count);
onFilterChange();
});
btn.setAttribute('data-facet-key', facet.key);
syncFormatButton(btn, facet, count);
});
}
function syncFormatButton(btn, facet, count) {
var state = facetStates[facet.key];
var mark = state === 'only' ? '✓ ' : (state === 'exclude' ? '✕ ' : '');
btn.innerHTML = mark + krCountLabel(facet.label, count);
btn.classList.toggle('active', state === 'only');
btn.classList.toggle('kr-facet-btn--excluded', state === 'exclude');
btn.setAttribute('aria-label', facet.label + ': ' + (
state === 'only' ? 'showing only ' + facet.noun :
state === 'exclude' ? 'hiding ' + facet.noun :
'not filtered'
));
btn.title = state === 'only' ? 'Click to hide ' + facet.noun
: state === 'exclude' ? 'Click to stop filtering on this'
: 'Click to show only ' + facet.noun;
}
function buildSeriesFilters(holder) {
if (!holder) return;
SERIES_MODES.forEach(function(mode) {
var count = allPosts.filter(function(p) {
return (postSeriesList(p).length > 0) === (mode.key === 'series');
}).length;
var btn = krFacetButton(holder, krCountLabel(mode.label, count), function() {
seriesMode = seriesMode === mode.key ? '' : mode.key;
syncSeriesButtons(holder);
onFilterChange();
});
btn.setAttribute('data-series-mode', mode.key);
});
syncSeriesButtons(holder);
}
function syncSeriesButtons(holder) {
holder.querySelectorAll('button[data-series-mode]').forEach(function(btn) {
krSetPressed(btn, seriesMode === btn.getAttribute('data-series-mode'));
});
}
function syncClearRow() {
if (clearRow) clearRow.sync(activeFilterCount());
}
function clearAllFilters() {
activeTags = [];
activeLengths = [];
seriesMode = '';
TRI_FACETS.forEach(function(f) { facetStates[f.key] = ''; });
buildFilterPanel();
onFilterChange();
}
function activeFilterCount() {
var n = activeTags.length + activeLengths.length + (seriesMode ? 1 : 0);
TRI_FACETS.forEach(function(f) { if (facetStates[f.key]) n++; });
return n;
}
function postLengthKey(p) {
var minutes = p.readMinutes || 0;
for (var i = 0; i < LENGTH_BUCKETS.length; i++) {
if (minutes <= LENGTH_BUCKETS[i].max) return LENGTH_BUCKETS[i].key;
}
return '';
}
function matchesFacets(p) {
if (activeLengths.length && activeLengths.indexOf(postLengthKey(p)) === -1) return false;
if (seriesMode) {
var inSeries = postSeriesList(p).length > 0;
if (inSeries !== (seriesMode === 'series')) return false;
}
for (var i = 0; i < TRI_FACETS.length; i++) {
var state = facetStates[TRI_FACETS[i].key];
if (!state) continue;
var has = !!p[TRI_FACETS[i].key];
if (state === 'only' && !has) return false;
if (state === 'exclude' && has) return false;
}
return true;
}
function onFilterChange() {
currentPage = 1;
syncClearRow();
updateToolbarLabels();
syncUrl();
renderPosts();
}
function sortPosts(list) {
var key = sortKey, dir = sortDir;
return list.slice().sort(function(a, b) {
if (key === 'popularity') {
var pv = (popularViews[a.url] || 0) - (popularViews[b.url] || 0);
return dir * pv || (krParsePostDate(b.date) - krParsePostDate(a.date));
}
if (key === 'title') return dir * a.title.localeCompare(b.title);
if (key === 'minutes') {
return dir * ((a.readMinutes || 0) - (b.readMinutes || 0)) ||
(krParsePostDate(b.date) - krParsePostDate(a.date));
}
return dir * (krParsePostDate(a.date) - krParsePostDate(b.date));
});
}
function updateToolbarLabels() {
krToolbarLabels(activeFilterCount(), krSortOption(SORT_OPTIONS, sortKey).label, sortDir);
}
function buildSortPanel() {
var panel = document.getElementById('blog-sort');
if (!panel) return;
krSortPanel(panel, {
options: SORT_OPTIONS,
ariaLabel: 'Sort posts',
state: function() {
return { key: sortKey, dir: sortDir };
},
onChange: function(key, dir) {
sortKey = key;
sortDir = dir;
currentPage = 1;
updateToolbarLabels();
syncUrl();
renderPosts();
}
});
}
function initToolbar() {
toolbar = krInitTogglePanels([
['kr-filter-toggle', 'blog-filters'],
['kr-sort-toggle', 'blog-sort'],
['kr-type-toggle', 'blog-type']
]);
updateToolbarLabels();
}
function initViewToggle() {
var cards = document.getElementById('kr-view-cards');
var list = document.getElementById('kr-view-list');
var toggle = document.getElementById('kr-type-toggle');
if (!cards || !list) return;
function sync() {
krSetPressed(cards, view === 'cards');
krSetPressed(list, view === 'list');
if (toggle) toggle.textContent = 'Type: ' + (view === 'list' ? 'List' : 'Cards') + ' ▾';
}
function choose(next) {
if (view === next) return;
view = next;
currentPage = 1;
sync();
syncUrl();
renderPosts();
}
cards.addEventListener('click', function() { choose('cards'); });
list.addEventListener('click', function() { choose('list'); });
sync();
}
function renderArchive(container, posts) {
var byYear = sortKey === 'date';
var root = siteRootPrefix() || '';
var readMap = krReadMap();
var html = '<div class="col-12"><div class="kr-archive' + (byYear ? '' : ' kr-archive--flat') + '">';
var open = null;
function row(post) {
var when = krParsePostDate(post.date);
var shown = when.toLocaleDateString('en-GB', byYear
? { day: 'numeric', month: 'short' }
: { day: 'numeric', month: 'short', year: 'numeric' });
var entry = postSeriesList(post)[0];
var meta = '';
if (entry && entry.name) {
meta += '<a class="kr-archive__series" href="' + krEscapeHtml(seriesPageHref(entry.name)) + '">Part ' +
krEscapeHtml(String(entry.part)) + ' · ' + krEscapeHtml(entry.name) + '</a>';
}
if (post.interactive) meta += '<span class="kr-archive__live">Live</span>';
if (post.readMinutes) meta += '<span class="kr-archive__mins">' + krEscapeHtml(String(post.readMinutes)) + ' min</span>';
if (krHasRead(post, readMap)) meta += KR_READ_MARK;
return '<li class="kr-archive__row">' +
'<time class="kr-archive__date" datetime="' + krEscapeHtml(String(post.date || '')) + '">' + krEscapeHtml(shown) + '</time>' +
'<a class="kr-archive__title" href="' + krEscapeHtml(root + (post.url || 'blog.html')) + '">' + krEscapeHtml(post.title || '') + '</a>' +
(meta ? '<span class="kr-archive__meta">' + meta + '</span>' : '') + '</li>';
}
if (!byYear) {
html += '<ol class="kr-archive__list">' + posts.map(row).join('') + '</ol>';
} else {
var counts = {};
posts.forEach(function(p) {
var y = krParsePostDate(p.date).getFullYear();
counts[y] = (counts[y] || 0) + 1;
});
posts.forEach(function(p) {
var y = krParsePostDate(p.date).getFullYear();
if (y !== open) {
if (open !== null) html += '</ol>';
html += '<h2 class="kr-archive__year">' + y + ' <span class="kr-archive__count">' +
counts[y] + (counts[y] === 1 ? ' post' : ' posts') + '</span></h2><ol class="kr-archive__list">';
open = y;
}
html += row(p);
});
if (open !== null) html += '</ol>';
}
container.innerHTML = html + '</div></div>';
}
function fillStartHere() {
var band = document.getElementById('start-here');
var list = band && band.querySelector('.kr-start__list');
if (!band || !list) return;
var row = document.createElement('div');
row.className = 'row justify-content-center';
Array.prototype.forEach.call(list.querySelectorAll('.kr-start__item'), function(item) {
var url = item.getAttribute('data-post');
var post = allPosts.filter(function(p) { return p.url === url; })[0];
if (!post) return;
var col = createBlogCardElement(post, { colClass: 'col-12 col-md-6 col-lg-3 mb-30', headingLevel: 3 });
var why = item.querySelector('.kr-start__why');
var cover = col.querySelector('.blog-card-img');
if (why && cover) {
var chip = document.createElement('span');
chip.className = 'kr-series-chip';
chip.textContent = why.textContent;
cover.appendChild(chip);
}
row.appendChild(col);
});
if (!row.children.length) {
band.parentNode.removeChild(band);
return;
}
list.parentNode.replaceChild(row, list);
}
function syncStartHere() {
var band = document.getElementById('start-here');
if (band) band.hidden = !isUnfiltered() || currentPage > 1;
}
function getFilteredPosts() {
return sortPosts(allPosts.filter(function(p) {
var matchesTag = activeTags.length === 0
|| activeTags.some(function(t) { return (p.tags || []).indexOf(t) !== -1; });
return matchesTag && krListMatches(searchQuery, krPostSearchTexts(p)) && matchesFacets(p);
}));
}
function seriesNamedBySearch() {
if (!searchQuery) return [];
var names = [];
allPosts.forEach(function(p) {
postSeriesList(p).forEach(function(s) {
if (s && s.name && names.indexOf(s.name) === -1 && krListMatches(searchQuery, [s.name])) {
names.push(s.name);
}
});
});
return names;
}
function adoptBakedCards(container, pagePosts) {
var held = firstRender && view === 'cards' ? container.children : [];
firstRender = false;
var root = siteRootPrefix() || '';
var cards = [];
for (var i = 0; i < held.length; i++) {
var area = held[i].querySelector('.single-post-area[data-href]');
if (!area || !pagePosts[i] || area.getAttribute('data-href') !== root + pagePosts[i].url) return [];
cards.push(held[i]);
}
if (cards.length > pagePosts.length) return [];
var total = pagePosts.length;
cards.forEach(function(col, i) {
var img = col.querySelector('img');
col.className = columnClassFor(i, total);
krGlowHost(col, img.getAttribute('src'));
krMarkNewPost(col, pagePosts[i]);
krMarkReadCards(col);
krArmPostPrerender();
krLoadReader();
function fallBack() {
img.removeAttribute('srcset');
img.src = root + DEFAULT_POST_IMAGE;
}
if (img.complete && !img.naturalWidth) fallBack();
else img.addEventListener('error', fallBack, { once: true });
});
return cards;
}
function renderPosts() {
var container = document.getElementById('blog-grid');
if (!container) return;
container.setAttribute('aria-busy', 'false');
var filtered = getFilteredPosts();
syncSeriesBand();
var totalPages = view === 'list' ? 1 : Math.ceil(filtered.length / POSTS_PER_PAGE);
if (currentPage > totalPages) currentPage = Math.max(1, totalPages);
syncStartHere();
var start = (currentPage - 1) * POSTS_PER_PAGE;
var pagePosts = filtered.slice(start, start + POSTS_PER_PAGE);
var baked = currentPage === 1 ? adoptBakedCards(container, pagePosts) : [];
firstRender = false;
if (!baked.length) container.innerHTML = '';
if (filtered.length === 0) {
krListEmpty(container, {
query: searchQuery,
series: seriesNamedBySearch(),
clearFilters: activeFilterCount() ? clearAllFilters : null
});
krRenderListPagination(0, 0, setBlogPage);
updateBlogCounter(0, allPosts.length);
return;
}
if (view === 'list') {
renderArchive(container, filtered);
updateBlogCounter(filtered.length, allPosts.length);
krRenderListPagination(0, 0, setBlogPage);
return;
}
pagePosts.forEach(function(post, i) {
if (i < baked.length) return;
var col = createBlogCardElement(post, {
cardStyle: 'overlay',
colClass: columnClassFor(i, pagePosts.length),
headingLevel: 2
});
addExcerpt(col, post);
addSeriesChip(col, post);
krMarkNewPost(col, post);
container.appendChild(col);
});
updateBlogCounter(filtered.length, allPosts.length);
krRenderListPagination(currentPage, totalPages, setBlogPage);
}
function addExcerpt(col, post) {
var title = col.querySelector('.post-title');
if (!post.excerpt || !title) return;
var p = document.createElement('p');
p.className = 'kr-card-excerpt';
p.textContent = post.excerpt;
title.insertAdjacentElement('afterend', p);
}
function addSeriesChip(col, post) {
var entry = postSeriesList(post)[0];
var content = col.querySelector('.post-content');
if (!entry || !entry.name || !content) return;
var chip = document.createElement('a');
chip.className = 'kr-series-chip kr-series-chip--kicker';
chip.href = seriesPageHref(entry.name);
chip.textContent = 'Part ' + entry.part + ' · ' + entry.name;
chip.setAttribute('aria-label', chip.textContent + ': the whole series, in order');
content.appendChild(chip);
}
function syncSeriesBand() {
var band = document.getElementById('series-band');
if (band) band.hidden = !isUnfiltered();
}
function isUnfiltered() {
return !searchQuery && activeFilterCount() === 0;
}
function columnClassFor(index, pageCount) {
var short = SHORT_PAGE_COLUMNS[pageCount];
return short ? short[index] : MASONRY_COLUMNS[index % 9];
}
function setBlogPage(page) {
currentPage = page;
syncUrl();
renderPosts();
}
function updateBlogCounter(filtered, total) {
krUpdateSearchCounter(filtered, total, 'posts', isUnfiltered(), null, filterWords());
}
function filterWords() {
var parts = [];
if (activeTags.length) parts.push('tagged ' + activeTags.join(' or '));
var lengths = LENGTH_BUCKETS.filter(function(b) {
return activeLengths.indexOf(b.key) !== -1;
}).map(function(b) { return b.label; });
if (lengths.length) parts.push(lengths.join(' or '));
TRI_FACETS.forEach(function(f) {
if (facetStates[f.key]) parts.push(f[facetStates[f.key]]);
});
SERIES_MODES.forEach(function(m) {
if (seriesMode === m.key) parts.push(m.words);
});
return parts.join(' · ');
}
window.initBlog = initBlog;
})();
