/* js/series-index.js without its comments (.github/scripts/minify_js.py). Read that one. */
(function() {
'use strict';
var allSeries = [];
var seriesQuery = '';
var seriesTags = [];
var seriesFormats = {};
var seriesSortKey = 'updated';
var seriesSortDir = -1;
var seriesTagBar = null;
var clearRow = null;
var SERIES_FORMATS = [
{ key: 'interactive', label: 'Interactive', noun: 'series with a live demo', words: 'with a live demo' },
{ key: 'code', label: 'Code', noun: 'series with code samples', words: 'with code samples' }
];
var SERIES_SORTS = [
{ key: 'updated', label: 'Updated', defaultDir: -1 },
{ key: 'parts', label: 'Parts', defaultDir: -1 },
{ key: 'minutes', label: 'Read time', defaultDir: -1 },
{ key: 'title', label: 'Title', defaultDir: 1 }
];
function initSeriesIndex() {
loadBlogPosts().then(function(posts) {
if (!Array.isArray(posts)) return;
allSeries = collectSeries(posts);
readSeriesUrl();
buildSeriesSearchBox();
buildSeriesFilterPanel();
buildSeriesSortPanel();
var toolbar = krInitTogglePanels([
['kr-filter-toggle', 'blog-filters'],
['kr-sort-toggle', 'blog-sort']
]);
updateSeriesToolbar();
if (seriesFilterCount()) {
toolbar.open('blog-filters');
krRevealPressed(document.getElementById('blog-filters'));
}
renderSeriesIndex();
syncSeriesUrl();
}).catch(function(e) {
console.error('Failed to load series:', e);
var grid = document.getElementById('series-index-grid');
krLoadFailed(grid, 'The series could not load just now, so here they are as a plain list.',
krNoscriptMarkup(grid));
});
}
function collectSeries(posts) {
var map = {};
posts.forEach(function(p) {
postSeriesList(p).forEach(function(s) {
if (s && s.name) (map[s.name] = map[s.name] || []).push(p);
});
});
return Object.keys(map).map(function(name) {
var members = map[name];
var parts = members.slice().sort(function(a, b) {
return (postSeriesEntry(a, name).part || 0) - (postSeriesEntry(b, name).part || 0);
});
var latest = members.slice().sort(function(a, b) {
return b.date.localeCompare(a.date);
})[0];
var tags = {};
members.forEach(function(p) { (p.tags || []).forEach(function(t) { tags[t] = true; }); });
return {
name: name,
parts: parts,
latest: latest,
updated: latest.date,
minutes: members.reduce(function(sum, p) { return sum + (p.readMinutes || 0); }, 0),
tags: Object.keys(tags).sort(),
interactive: members.some(function(p) { return !!p.interactive; }),
code: members.some(function(p) { return !!p.code; }),
own: [name].concat(Object.keys(tags))
};
});
}
function buildSeriesSearchBox() {
krBuildListSearchBox({
total: allSeries.length,
noun: 'series',
onPresetQuery: function(q) { seriesQuery = q; },
onInput: function(q) {
seriesQuery = q;
syncSeriesUrl();
renderSeriesIndex();
}
});
}
function partMatches(s, p) {
return krListMatches(seriesQuery, [p.title, p.excerpt].concat(s.own));
}
function seriesMatches(s) {
return !seriesQuery || krListMatches(seriesQuery, s.own) ||
s.parts.some(function(p) { return partMatches(s, p); });
}
function matchedPart(s) {
if (!seriesQuery || krListMatches(seriesQuery, s.own)) return null;
for (var i = 0; i < s.parts.length; i++) {
if (partMatches(s, s.parts[i])) return s.parts[i];
}
return null;
}
function buildSeriesFilterPanel() {
var container = document.getElementById('blog-filters');
if (!container) return;
container.innerHTML = '';
buildSeriesTagFilters(krFacetRow(container, 'Topic', 'Filter series by topic'));
buildSeriesFormatFilters(krFacetRow(container, 'Format', 'Filter series by format'));
clearRow = krClearRow(container, clearSeriesFilters);
syncSeriesClearRow();
}
function clearSeriesFilters() {
seriesTags = [];
SERIES_FORMATS.forEach(function(f) { seriesFormats[f.key] = false; });
buildSeriesFilterPanel();
onSeriesFilterChange();
}
function buildSeriesTagFilters(holder) {
if (!holder) return;
seriesTagBar = krTagFacetRow(holder, allSeries, function(s) { return s.tags; }, {
active: seriesTags,
onChange: function(keys) {
seriesTags = keys;
onSeriesFilterChange();
}
});
}
function buildSeriesFormatFilters(holder) {
if (!holder) return;
SERIES_FORMATS.forEach(function(facet) {
var count = allSeries.filter(function(s) { return s[facet.key]; }).length;
var btn = krFacetButton(holder, krCountLabel(facet.label, count), function() {
seriesFormats[facet.key] = !seriesFormats[facet.key];
syncSeriesFormatButtons(holder);
onSeriesFilterChange();
});
btn.setAttribute('data-facet-key', facet.key);
btn.title = 'Show only ' + facet.noun;
});
syncSeriesFormatButtons(holder);
}
function syncSeriesFormatButtons(holder) {
holder.querySelectorAll('button[data-facet-key]').forEach(function(btn) {
krSetPressed(btn, !!seriesFormats[btn.getAttribute('data-facet-key')]);
});
}
function syncSeriesClearRow() {
if (clearRow) clearRow.sync(seriesFilterCount());
}
function seriesFilterCount() {
var n = seriesTags.length;
SERIES_FORMATS.forEach(function(f) { if (seriesFormats[f.key]) n++; });
return n;
}
function buildSeriesSortPanel() {
var panel = document.getElementById('blog-sort');
if (!panel) return;
krSortPanel(panel, {
options: SERIES_SORTS,
ariaLabel: 'Sort series',
state: function() { return { key: seriesSortKey, dir: seriesSortDir }; },
onChange: function(key, dir) {
seriesSortKey = key;
seriesSortDir = dir;
updateSeriesToolbar();
syncSeriesUrl();
renderSeriesIndex();
}
});
}
function updateSeriesToolbar() {
krToolbarLabels(seriesFilterCount(), krSortOption(SERIES_SORTS, seriesSortKey).label,
seriesSortDir);
}
function syncSeriesUrl() {
if (!window.history || !window.history.replaceState) return;
var params = new URLSearchParams();
if (seriesQuery) params.set('q', seriesQuery);
if (seriesTags.length) params.set('tag', seriesTags.join(','));
var formats = SERIES_FORMATS.filter(function(f) {
return seriesFormats[f.key];
}).map(function(f) { return f.key; });
if (formats.length) params.set('has', formats.join(','));
krSortToUrl(params, SERIES_SORTS, seriesSortKey, seriesSortDir);
var qs = params.toString();
window.history.replaceState(null, '', qs ? '?' + qs : window.location.pathname);
}
function readSeriesUrl() {
var params = new URLSearchParams(window.location.search);
var known = {};
allSeries.forEach(function(s) { s.tags.forEach(function(t) { known[t] = true; }); });
seriesTags = krUrlList(params, 'tag').filter(function(t) { return known[t]; });
var formatKeys = SERIES_FORMATS.map(function(f) { return f.key; });
SERIES_FORMATS.forEach(function(f) { seriesFormats[f.key] = false; });
krUrlList(params, 'has').forEach(function(k) {
if (formatKeys.indexOf(k) !== -1) seriesFormats[k] = true;
});
var sort = krSortFromUrl(params, SERIES_SORTS);
seriesSortKey = sort.key;
seriesSortDir = sort.dir;
}
function onSeriesFilterChange() {
syncSeriesClearRow();
updateSeriesToolbar();
syncSeriesUrl();
renderSeriesIndex();
}
function filteredSeries() {
var list = allSeries.filter(function(s) {
var tagOk = seriesTags.length === 0 || seriesTags.some(function(t) {
return s.tags.indexOf(t) !== -1;
});
var formatOk = SERIES_FORMATS.every(function(f) {
return !seriesFormats[f.key] || s[f.key];
});
return tagOk && formatOk && seriesMatches(s);
});
var dir = seriesSortDir;
return list.sort(function(a, b) {
if (seriesSortKey === 'title') return dir * a.name.localeCompare(b.name);
if (seriesSortKey === 'parts') {
return dir * (a.parts.length - b.parts.length) || b.updated.localeCompare(a.updated);
}
if (seriesSortKey === 'minutes') {
return dir * (a.minutes - b.minutes) || b.updated.localeCompare(a.updated);
}
return dir * a.updated.localeCompare(b.updated);
});
}
function renderSeriesIndex() {
var grid = document.getElementById('series-index-grid');
if (!grid) return;
var list = filteredSeries();
if (!list.length) {
grid.innerHTML = '';
krListEmpty(grid, {
query: seriesQuery,
clearFilters: seriesFilterCount() ? clearSeriesFilters : null
});
} else {
grid.innerHTML = list.map(seriesCardHtml).join('');
}
krUpdateSearchCounter(list.length, allSeries.length, 'series',
seriesFilterCount() === 0 && !seriesQuery, null, seriesFilterWords());
}
function seriesFilterWords() {
var parts = [];
if (seriesTags.length) parts.push('tagged ' + seriesTags.join(' or '));
SERIES_FORMATS.forEach(function(f) {
if (seriesFormats[f.key]) parts.push(f.words);
});
return parts.join(' · ');
}
function seriesCardHtml(s) {
var cover = krEscapeHtml('/' + (s.parts[0].image || DEFAULT_POST_IMAGE));
var name = krEscapeHtml(s.name);
var liveFrom = s.parts[0];
var liveAttr = liveFrom ? ' data-live-href="' + krEscapeHtml(liveFrom.url) + '"' : '';
return '<div class="col-12 col-md-6 col-lg-4 mb-30 kr-glow-host" style="--kr-cover: url(\'' + cover + '\')">' +
'<a href="' + seriesPageHref(s.name) + '" class="blog-card kr-lit"' + liveAttr + '>' +
'<span class="kr-lit__ring" aria-hidden="true"></span>' +
'<div class="blog-card-img"><img src="' + cover + '"' +
krSrcsetAttr('/' + (s.parts[0].image || DEFAULT_POST_IMAGE)) + ' alt="" loading="lazy">' +
'<span class="kr-series-chip">' + (s.parts.length === 1 ? 'Just started' : s.parts.length + ' parts') +
' &middot; ' + s.minutes + ' min</span></div>' +
'<div class="blog-card-body">' +
'<div class="blog-card-date">Updated ' + formatPostDate(s.updated) + '</div>' +
'<h2 class="blog-card-title">' + name + '</h2>' +
'<p class="blog-card-excerpt">' + cardLine(s) + '</p>' +
'</div></a></div>';
}
function cardLine(s) {
var hit = matchedPart(s);
return hit ? 'Includes: ' + krEscapeHtml(hit.title) : 'Latest: ' + krEscapeHtml(s.latest.title);
}
window.initSeriesIndex = initSeriesIndex;
})();
