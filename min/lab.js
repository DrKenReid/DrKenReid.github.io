/* js/lab.js without its comments (.github/scripts/minify_js.py). Read that one. */
(function() {
'use strict';
function initLab() {
var grid = document.getElementById('lab-grid');
if (!grid) return;
loadBlogPosts().then(function(posts) {
if (!Array.isArray(posts)) return;
var groups = labGroups(posts);
if (!groups.length) return;
grid.innerHTML = '';
groups.forEach(function(group, i) { renderGroup(grid, group, i); });
krLoadLiveCovers();
}).catch(function(e) {
console.error('Failed to load the Lab:', e);
krLoadFailed(grid, 'The demos could not load just now, so here they are as a plain list.',
krNoscriptMarkup(grid));
});
}
function labGroups(posts) {
var demos = posts.filter(function(p) { return !!p.interactive; });
var names = {};
demos.forEach(function(p) {
postSeriesList(p).forEach(function(s) { if (s && s.name) names[s.name] = true; });
});
var groups = [];
Object.keys(names).forEach(function(name) {
var parts = seriesParts(posts, name);
var live = parts.filter(function(p) { return !!p.interactive; });
if (live.length * 2 >= parts.length) groups.push({ name: name, parts: live });
});
groups.sort(function(a, b) {
return b.parts.length - a.parts.length || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
});
var placed = {};
groups.forEach(function(g) { g.parts.forEach(function(p) { placed[p.url] = true; }); });
var rest = demos.filter(function(p) { return !placed[p.url]; }).sort(function(a, b) {
return (b.date || '').localeCompare(a.date || '');
});
if (rest.length) groups.push({ name: null, parts: rest });
return groups;
}
function renderGroup(grid, group, index) {
grid.appendChild(groupHead(group, index === 0));
group.parts.forEach(function(post) {
var col = createBlogCardElement(post);
var chip = partLabel(post, group.name);
var cover = col.querySelector('.blog-card-img');
if (chip && cover) {
var span = document.createElement('span');
span.className = 'kr-series-chip';
span.textContent = chip;
cover.appendChild(span);
}
krMarkNewPost(col, post);
grid.appendChild(col);
});
}
function partLabel(post, groupName) {
var entry = groupName ? postSeriesEntry(post, groupName) : postSeriesList(post)[0];
if (!entry || !entry.part) return '';
return 'Part ' + entry.part + (groupName ? '' : ' · ' + entry.name);
}
function groupHead(group, first) {
var n = group.parts.length;
var col = document.createElement('div');
col.className = 'col-12';
var head = document.createElement('div');
head.className = 'section-heading section-heading--sm section-heading--left section-heading--snug' +
(first ? '' : ' mt-30');
var eyebrow = document.createElement('span');
eyebrow.className = 'section-eyebrow';
eyebrow.textContent = n + (n === 1 ? ' demo' : ' demos') +
(n === 1 ? '' : group.name ? ', in reading order' : ', newest first');
head.appendChild(eyebrow);
var h2 = document.createElement('h2');
if (group.name) {
var a = document.createElement('a');
a.className = 'kr-heading-link';
a.href = seriesPageHref(group.name);
a.textContent = group.name;
h2.appendChild(a);
} else {
h2.textContent = 'One-offs';
}
head.appendChild(h2);
col.appendChild(head);
return col;
}
window.initLab = initLab;
})();
