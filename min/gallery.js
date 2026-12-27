/* js/gallery.js without its comments (.github/scripts/minify_js.py). Read that one. */
var galleryAll = [];
var galleryView = [];
var galleryIndex = 0;
var BATCH_SIZE = 24;
var AUTO_LOAD_LIMIT = BATCH_SIZE * 3;
var AUTO_LOAD_MARGIN = 800;
var THUMB_WAIT_MS = 1500;
var SET_LOOKAHEAD = 3;
var GAP = 6;
var photoDims = {};
var photoTags = {};
var photoPlaces = {};
var photoCoords = {};
var photoCredits = {};
var photoColour = {};
var photoExif = {};
var photoPicks = {};
var frameCount = 0;
var editsOf = {};
var groupOf = {};
var EDIT_FIRST_MS = 450;
var EDIT_STEP_MS = 1500;
var activeCat = '*';
var filterBar = null;
var quietFilter = false;
var placeTree = null;
var placeNodes = {};
var placeKeyOf = {};
var activePlace = '';
var activeShape = '';
var activeColour = '';
var activeBest = false;
var activeOrder = 'newest';
var shuffleSeed = 0;
var SEED_KEY = 'kr-gallery-seed';
var PILLS_SHOWN = 6;
var lastRowWidth = 0;
var CATEGORIES = {};
KR_PHOTO_CATEGORIES.forEach(function(cat) { CATEGORIES[cat.key] = cat; });
var SEASON_SUBJECT = null;
var SEASON_LEAD = null;
(function() {
var season = typeof krSeason === 'function' ? krSeason() : null;
if (!season || !season.photoTags) return;
if (season.subject) {
SEASON_SUBJECT = SEASON_LEAD = season.subject.key;
CATEGORIES[SEASON_SUBJECT] = { key: SEASON_SUBJECT, label: season.subject.label, tags: season.photoTags };
} else if (season.photoTags.length === 1 && CATEGORIES[season.photoTags[0]]) {
SEASON_LEAD = season.photoTags[0];
}
})();
function compareFileNames(a, b) {
return b.localeCompare(a, undefined, {numeric: true, sensitivity: 'base'});
}
function stemOf(filename) {
var name = String(filename).split('/').pop();
var dot = name.lastIndexOf('.');
return dot > -1 ? name.slice(0, dot) : name;
}
function ratioOf(stem) {
var d = photoDims[stem];
return d && d[1] ? d[0] / d[1] : 1.5;
}
function editsFor(stem) {
return editsOf[stem] || [stem];
}
function faceOf(stem) {
var edits = editsFor(stem);
var best = edits[0], bestScore = 0;
if (edits.length > 1 && (activeCat !== '*' || activeColour)) {
edits.forEach(function(e) {
var score = (activeCat !== '*' && (photoTags[e] || []).indexOf(activeCat) !== -1 ? 2 : 0) +
(activeColour && photoColour[e] === activeColour ? 1 : 0);
if (score > bestScore) { best = e; bestScore = score; }
});
}
return best;
}
function tileRatio(filename) {
return ratioOf(faceOf(stemOf(filename)));
}
function thumbOfStem(stem) {
return '/img/photography/thumb/' + stem + '.webp';
}
function labelOf(tag) {
return CATEGORIES[tag] ? CATEGORIES[tag].label : tag;
}
function readParam(name) {
try {
return new URLSearchParams(window.location.search).get(name) || '';
} catch (e) {
return '';
}
}
function galleryHref(changes) {
var params = new URLSearchParams(window.location.search);
Object.keys(changes).forEach(function(key) {
if (changes[key]) params.set(key, changes[key]);
else params.delete(key);
});
var qs = params.toString();
return window.location.pathname + (qs ? '?' + qs : '') + window.location.hash;
}
function writeUrl(changes) {
if (!window.history || !window.history.replaceState) return;
try {
window.history.replaceState(window.history.state, '', galleryHref(changes));
} catch (e) {}
}
function initGallery() {
bindLoadMoreButton();
bindSlideshowButton();
loadGallery();
}
function loadGallery() {
function soft(path) {
return krFetchJson(path).catch(function() { return null; });
}
return Promise.all([
soft('data/photo-tags.json'),
soft('data/photography-files.json'),
soft('data/photo-locations.json'),
soft('data/photo-dims.json'),
soft('data/photo-variants.json'),
soft('data/photo-credits.json'),
soft('data/photo-colours.json'),
soft('data/photo-exif.json'),
soft('data/photo-picks.json')
]).then(function(results) {
photoTags = results[0] || {};
photoDims = results[3] || {};
photoCredits = (results[5] || {}).credits || {};
photoColour = {};
Object.keys(results[6] || {}).forEach(function(family) {
if (COLOURS[family]) results[6][family].forEach(function(n) { photoColour[n] = family; });
});
photoExif = {};
((results[7] || {}).frames || []).forEach(function(f) { photoExif[f.n] = f; });
photoPicks = {};
((results[8] || {}).frames || []).forEach(function(n) { photoPicks[n] = true; });
var files = Array.isArray(results[1]) ? results[1].slice()
: Object.keys(photoTags).map(function(stem) { return stem + '.png'; });
if (!files.length) {
showLoadFailure();
return;
}
frameCount = files.length;
editsOf = {};
groupOf = {};
((results[4] || {}).groups || []).forEach(function(group) {
var stems = group.map(String);
if (stems.length < 2) return;
editsOf[stems[0]] = stems;
stems.forEach(function(s) { groupOf[s] = stems[0]; });
});
galleryAll = files.filter(function(f) {
var g = groupOf[stemOf(f)];
return !g || g === stemOf(f);
}).sort(compareFileNames);
photoPlaces = {};
((results[2] || {}).regions || []).forEach(function(region) {
(region.photos || []).forEach(function(stem) {
photoPlaces[String(stem)] = region.name;
if (region.lat && region.lng) photoCoords[String(stem)] = [+region.lat, +region.lng];
});
});
buildPlaceTree((results[2] || {}).regions || []);
startGallery();
});
}
function showLoadFailure(refocus) {
var grid = document.getElementById('gallery-grid');
var btn = document.getElementById('load-more-btn');
if (btn) btn.hidden = true;
if (!grid) return;
grid.innerHTML = '<p class="kr-gallery-failed">Could not load this just now. ' +
'<a href="' + krEscapeHtml(window.location.href) + '">Try again</a></p>';
var link = grid.querySelector('a');
if (refocus) link.focus();
link.addEventListener('click', function(e) {
e.preventDefault();
var hadFocus = document.activeElement === link;
link.textContent = 'Trying again…';
loadGallery().then(function() {
if (!galleryAll.length) {
showLoadFailure(hadFocus);
} else if (hadFocus) {
var first = grid.querySelector('.portfolio-img');
if (first) first.focus({ preventScroll: true });
}
});
});
}
function startGallery() {
var totalEl = document.getElementById('gallery-total-count');
if (totalEl) totalEl.textContent = galleryAll.length;
watchGridWidth();
window.addEventListener('scroll', queueAutoLoad, { passive: true });
window.addEventListener('resize', queueAutoLoad);
filterBar = buildFilterButtons();
bindGalleryLightbox();
var asked = readParam('tag');
var wanted = KR_PHOTO_TAG_RENAMED[asked] || asked;
var cat = CATEGORIES[wanted] && galleryAll.some(function(f) { return hasTag(f, wanted); }) ? wanted : '*';
if (cat !== '*' && filterBar) setBarQuietly([cat]);
if (asked && cat !== asked) writeUrl({ tag: cat === '*' ? null : cat });
var wantedPlace = readParam('place');
activePlace = placeNodes[wantedPlace] ? wantedPlace : '';
if (wantedPlace && !activePlace) writeUrl({ place: null });
var wantedShape = readParam('shape');
activeShape = SHAPES[wantedShape] ? wantedShape : '';
if (wantedShape && !activeShape) writeUrl({ shape: null });
var wantedColour = readParam('colour');
activeColour = COLOURS[wantedColour] && galleryAll.some(function(f) { return inColour(f, wantedColour); }) ? wantedColour : '';
if (wantedColour && !activeColour) writeUrl({ colour: null });
var wantedView = readParam('view');
activeBest = wantedView === 'best' && Object.keys(photoPicks).length > 0;
if (wantedView && !activeBest) writeUrl({ view: null });
var wantedOrder = readParam('order');
activeOrder = ORDERS[wantedOrder] ? wantedOrder : 'newest';
if (wantedOrder && (activeOrder === 'newest')) writeUrl({ order: null });
if (activeOrder === 'shuffle') shuffleSeed = loadSeed();
renderOrderRow();
var placeToggle = document.querySelector('#gallery-filter-toggles button[aria-controls="gallery-places"]');
if (placeToggle) placeToggle.hidden = !placeTree || !placeTree.children.length;
var colourToggle = document.querySelector('#gallery-filter-toggles button[aria-controls="gallery-colour-row"]');
if (colourToggle) colourToggle.hidden = !Object.keys(photoColour).length;
bindBestButton();
bindFilterToggles();
bindResetButton();
applyFilter(cat);
renderShotFigures();
openFromUrl();
}
function slideshowFilters() {
var node = placeNodes[activePlace];
return {
tag: activeCat === '*' || activeCat === SEASON_SUBJECT ? '' : activeCat,
place: node && !node.children.length && node.regions.length === 1 ? node.regions[0] : ''
};
}
function slideshowHref() {
var f = slideshowFilters();
var q = new URLSearchParams();
if (f.tag) q.set('tag', f.tag);
if (f.place) q.set('place', f.place);
var qs = q.toString();
return '/slideshow.html' + (qs ? '?' + qs : '');
}
function bindSlideshowButton() {
var link = document.getElementById('gallery-slideshow');
if (!link || link.dataset.bound) return;
link.dataset.bound = 'true';
link.href = slideshowHref();
link.addEventListener('click', function(e) {
if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
e.preventDefault();
krOpenSlideshow(link, slideshowFilters);
});
}
function bindLoadMoreButton() {
var btn = document.getElementById('load-more-btn');
if (btn && !btn.dataset.bound) {
btn.addEventListener('click', function() {
loadMoreImages();
});
btn.dataset.bound = 'true';
}
}
function hasTag(filename, cat) {
var wanted = (CATEGORIES[cat] && CATEGORIES[cat].tags) || [cat];
return editsFor(stemOf(filename)).some(function(stem) {
return (photoTags[stem] || []).some(function(tag) { return wanted.indexOf(tag) !== -1; });
});
}
function passes(filename, skip) {
return (skip === 'cat' || activeCat === '*' || hasTag(filename, activeCat)) &&
(skip === 'place' || inPlace(filename, activePlace)) &&
(skip === 'shape' || inShape(filename, activeShape)) &&
(skip === 'colour' || inColour(filename, activeColour)) &&
(!activeBest || editsFor(stemOf(filename)).some(function(stem) { return photoPicks[stem]; }));
}
function freshRow(id) {
var row = document.getElementById(id);
if (!row) return null;
var fresh = row.cloneNode(false);
row.parentNode.replaceChild(fresh, row);
return fresh;
}
function focusIn(id) {
var el = document.getElementById(id);
return !!el && el.contains(document.activeElement);
}
function refocusRow(row, hadFocus) {
if (!hadFocus) return;
var target = row.querySelector('button[aria-pressed="true"]');
if (target) target.focus({ preventScroll: true });
}
function buildFilterButtons() {
if (typeof renderFilterBar !== 'function') return null;
var hadFocus = focusIn('gallery-filters');
var container = freshRow('gallery-filters');
if (!container) return null;
var counts = {};
galleryAll.forEach(function(filename) {
if (!passes(filename, 'cat')) return;
var tags = {};
editsFor(stemOf(filename)).forEach(function(stem) {
(photoTags[stem] || []).forEach(function(tag) { tags[tag] = true; });
});
Object.keys(tags).forEach(function(tag) {
counts[tag] = (counts[tag] || 0) + 1;
});
if (SEASON_SUBJECT && hasTag(filename, SEASON_SUBJECT)) {
counts[SEASON_SUBJECT] = (counts[SEASON_SUBJECT] || 0) + 1;
}
});
var items = Object.keys(CATEGORIES)
.filter(function(cat) { return counts[cat] || cat === activeCat; })
.sort(function(a, b) {
return (b === SEASON_LEAD) - (a === SEASON_LEAD) || (counts[b] || 0) - (counts[a] || 0);
})
.map(function(cat) {
return {
key: cat,
label: krEscapeHtml(CATEGORIES[cat].label),
count: counts[cat] || 0
};
});
container.setAttribute('aria-label', 'Filter photos by subject');
var bar = renderFilterBar(container, items, {
multi: false,
collapseAfter: PILLS_SHOWN,
onChange: function(activeKeys) {
if (quietFilter) return;
filterGallery(activeKeys.length ? activeKeys[0] : '*');
}
});
if (activeCat !== '*') {
quietFilter = true;
try { bar.setActive([activeCat]); } finally { quietFilter = false; }
}
refocusRow(container, hadFocus);
return bar;
}
function setBarQuietly(keys) {
quietFilter = true;
try { filterBar.setActive(keys); } finally { quietFilter = false; }
}
function filterGallery(cat) {
writeUrl({ tag: cat === '*' ? null : cat, photo: null });
var container = document.getElementById('gallery-grid');
krGalleryMorph(container, function() { applyFilter(cat); });
}
function applyFilter(cat) {
activeCat = cat;
galleryView = orderedAll().filter(function(filename) { return passes(filename); });
galleryIndex = 0;
var container = document.getElementById('gallery-grid');
if (container) container.innerHTML = '';
var show = document.getElementById('gallery-slideshow');
if (show) show.href = slideshowHref();
filterBar = buildFilterButtons();
renderPlaceBar();
renderShapeBar();
renderColourBar();
syncFilterToggles();
loadMoreImages();
}
function bindFilterToggles() {
var bar = document.getElementById('gallery-filter-toggles');
if (!bar || bar.dataset.bound) return;
bar.dataset.bound = 'true';
bar.addEventListener('click', function(e) {
var btn = e.target.closest('button[aria-controls]');
if (!btn) return;
openFilterRow(btn.getAttribute('aria-expanded') === 'true' ? '' : btn.getAttribute('aria-controls'));
});
}
function openFilterRow(id) {
var toggles = document.querySelectorAll('#gallery-filter-toggles button[aria-controls]');
Array.prototype.forEach.call(toggles, function(btn) {
var rowId = btn.getAttribute('aria-controls');
var open = rowId === id;
btn.setAttribute('aria-expanded', open ? 'true' : 'false');
var row = document.getElementById(rowId);
if (!row) return;
row.hidden = !open;
if (open && typeof krRevealPressed === 'function') krRevealPressed(row);
});
}
function bindBestButton() {
var btn = document.getElementById('gallery-best');
if (!btn || btn.dataset.bound) return;
btn.dataset.bound = 'true';
btn.hidden = !Object.keys(photoPicks).length;
btn.addEventListener('click', function() {
activeBest = !activeBest;
writeUrl({ view: activeBest ? 'best' : null, photo: null });
krGalleryMorph(document.getElementById('gallery-grid'), function() { applyFilter(activeCat); });
});
}
function syncFilterToggles() {
var place = placeNodes[activePlace];
var shape = SHAPES[activeShape];
setToggle('gallery-subject-row', activeCat === '*' ? 'All' : labelOf(activeCat), activeCat !== '*');
setToggle('gallery-places', place && place !== placeTree ? place.name : 'Anywhere', !!activePlace);
setToggle('gallery-shape-row', shape ? shape.label : 'Any', !!shape);
setToggle('gallery-colour-row', COLOURS[activeColour] || 'Any', !!activeColour);
setToggle('gallery-order-row', ORDERS[activeOrder].value, activeOrder !== 'newest');
syncOrderRow();
var best = document.getElementById('gallery-best');
if (best) krSetPressed(best, activeBest);
var reset = document.getElementById('gallery-reset-filters');
if (reset) reset.hidden = activeCat === '*' && !activePlace && !shape && !activeColour && !activeBest;
var shown = document.getElementById('gallery-shown-count');
if (shown) shown.textContent = galleryView.length + (galleryView.length === 1 ? ' photo' : ' photos');
}
function bindResetButton() {
var btn = document.getElementById('gallery-reset-filters');
if (!btn || btn.dataset.bound) return;
btn.dataset.bound = 'true';
btn.addEventListener('click', function() {
var hadFocus = document.activeElement === btn;
activePlace = '';
activeShape = '';
activeColour = '';
activeBest = false;
writeUrl({ tag: null, place: null, shape: null, colour: null, view: null, photo: null });
var container = document.getElementById('gallery-grid');
krGalleryMorph(container, function() { applyFilter('*'); });
if (hadFocus) {
var first = document.querySelector('#gallery-filter-toggles button:not([hidden])');
if (first) first.focus({ preventScroll: true });
}
});
}
function setToggle(rowId, value, isSet) {
var btn = document.querySelector('#gallery-filter-toggles button[aria-controls="' + rowId + '"]');
if (!btn) return;
var out = btn.querySelector('.kr-gallery-toggle__value');
if (out) out.textContent = value;
btn.classList.toggle('is-set', isSet);
if (!isSet) return;
var line = btn.parentNode.getBoundingClientRect(), r = btn.getBoundingClientRect();
if (r.width && (r.right > line.right || r.left < line.left)) {
btn.parentNode.scrollLeft += r.right > line.right ? r.right - line.right + 8 : r.left - line.left - 8;
}
}
var ORDERS = {
newest: { label: 'Newest', value: 'Newest' },
oldest: { label: 'Oldest', value: 'Oldest' },
shuffle: { label: 'Shuffle', value: 'Shuffled' }
};
function seededRandom(seed) {
var a = seed >>> 0;
return function() {
a = (a + 0x6D2B79F5) >>> 0;
var t = a;
t = Math.imul(t ^ (t >>> 15), t | 1);
t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
}
function newSeed() {
var seed = Math.floor(Math.random() * 4294967295) + 1;
try { sessionStorage.setItem(SEED_KEY, String(seed)); } catch (e) {}
return seed;
}
function loadSeed() {
var seed = 0;
try { seed = parseInt(sessionStorage.getItem(SEED_KEY), 10) || 0; } catch (e) {}
return seed || newSeed();
}
function orderedAll() {
if (activeOrder === 'oldest') return galleryAll.slice().reverse();
if (activeOrder !== 'shuffle') return galleryAll;
var list = galleryAll.slice();
var random = seededRandom(shuffleSeed);
for (var i = list.length - 1; i > 0; i--) {
var j = Math.floor(random() * (i + 1));
var held = list[i];
list[i] = list[j];
list[j] = held;
}
return list;
}
function renderOrderRow() {
var row = document.getElementById('gallery-order');
if (!row || row.dataset.bound) return;
row.dataset.bound = 'true';
row.innerHTML = Object.keys(ORDERS).map(function(key) {
return '<button type="button" class="btn gallery-filter-btn" data-order="' + key + '" aria-pressed="false">' +
ORDERS[key].label + '</button>';
}).join('') +
'<button type="button" class="btn gallery-filter-btn" id="gallery-reshuffle" hidden>Shuffle again</button>';
row.addEventListener('click', function(e) {
var again = e.target.closest('#gallery-reshuffle');
var pill = e.target.closest('button[data-order]');
if (again) setOrder('shuffle', true);
else if (pill) setOrder(pill.getAttribute('data-order'), false);
});
syncOrderRow();
}
function syncOrderRow() {
var row = document.getElementById('gallery-order');
if (!row) return;
Array.prototype.forEach.call(row.querySelectorAll('button[data-order]'), function(btn) {
krSetPressed(btn, btn.getAttribute('data-order') === activeOrder);
});
var again = document.getElementById('gallery-reshuffle');
if (again) again.hidden = activeOrder !== 'shuffle';
}
function setOrder(key, reseed) {
if (!ORDERS[key] || (key === activeOrder && !reseed)) return;
activeOrder = key;
if (key === 'shuffle') shuffleSeed = reseed ? newSeed() : loadSeed();
writeUrl({ order: key === 'newest' ? null : key, photo: null });
var container = document.getElementById('gallery-grid');
krGalleryMorph(container, function() { applyFilter(activeCat); });
}
var SHAPES = {
landscape: { label: 'Landscape' },
portrait: { label: 'Portrait' },
square: { label: 'Square' }
};
var SQUARE_SLACK = 0.05;
function shapeOf(stem) {
var d = photoDims[stem];
if (!d || !d[1]) return '';
var r = d[0] / d[1];
return r > 1 + SQUARE_SLACK ? 'landscape' : r < 1 - SQUARE_SLACK ? 'portrait' : 'square';
}
function inShape(filename, shape) {
if (!shape) return true;
return editsFor(stemOf(filename)).some(function(stem) { return shapeOf(stem) === shape; });
}
function renderShapeBar() {
var hadFocus = focusIn('gallery-shapes');
var row = freshRow('gallery-shapes');
if (!row || typeof renderFilterBar !== 'function') return;
var counts = {};
galleryAll.forEach(function(filename) {
if (!passes(filename, 'shape')) return;
var seen = {};
editsFor(stemOf(filename)).forEach(function(stem) {
var s = shapeOf(stem);
if (s && !seen[s]) { seen[s] = true; counts[s] = (counts[s] || 0) + 1; }
});
});
var items = Object.keys(SHAPES)
.filter(function(key) { return counts[key] || key === activeShape; })
.map(function(key) { return { key: key, label: SHAPES[key].label, count: counts[key] || 0 }; });
row.setAttribute('aria-label', 'Filter photos by orientation');
var bar = renderFilterBar(row, items, {
multi: false,
allLabel: 'Any',
onChange: function(keys) {
if (quietFilter) return;
filterByShape(keys.length ? keys[0] : '');
}
});
if (activeShape) {
quietFilter = true;
try { bar.setActive([activeShape]); } finally { quietFilter = false; }
}
refocusRow(row, hadFocus);
}
function filterByShape(key) {
activeShape = SHAPES[key] ? key : '';
writeUrl({ shape: activeShape || null, photo: null });
var container = document.getElementById('gallery-grid');
krGalleryMorph(container, function() { applyFilter(activeCat); });
}
var COLOURS = {
red: 'Red', orange: 'Orange', yellow: 'Yellow', green: 'Green', teal: 'Teal',
blue: 'Blue', purple: 'Purple', pink: 'Pink', brown: 'Brown'
};
function inColour(filename, colour) {
if (!colour) return true;
return editsFor(stemOf(filename)).some(function(stem) { return photoColour[stem] === colour; });
}
function renderColourBar() {
var hadFocus = focusIn('gallery-colours');
var row = freshRow('gallery-colours');
if (!row || typeof renderFilterBar !== 'function') return;
var left = {};
galleryAll.forEach(function(filename) {
if (!passes(filename, 'colour')) return;
editsFor(stemOf(filename)).forEach(function(stem) { left[photoColour[stem]] = true; });
});
var items = Object.keys(COLOURS)
.filter(function(key) { return left[key] || key === activeColour; })
.map(function(key) {
return {
key: key,
label: '<span class="kr-hue kr-hue--' + key + '" aria-hidden="true"></span>' + COLOURS[key]
};
});
row.setAttribute('aria-label', 'Filter photos by main colour');
var bar = renderFilterBar(row, items, {
multi: false,
allLabel: 'Any',
onChange: function(keys) {
if (quietFilter) return;
filterByColour(keys.length ? keys[0] : '');
}
});
if (activeColour) {
quietFilter = true;
try { bar.setActive([activeColour]); } finally { quietFilter = false; }
}
refocusRow(row, hadFocus);
}
function filterByColour(key) {
activeColour = COLOURS[key] ? key : '';
writeUrl({ colour: activeColour || null, photo: null });
var container = document.getElementById('gallery-grid');
krGalleryMorph(container, function() { applyFilter(activeCat); });
}
function placeSlug(name) {
return String(name).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
.replace(/['\u2019]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}
function buildPlaceTree(regions) {
placeTree = { key: '', name: '', parent: null, children: [], regions: [] };
placeNodes = { '': placeTree };
placeKeyOf = {};
regions.forEach(function(region) {
var path = Array.isArray(region.path) ? region.path : [];
var node = placeTree;
path.forEach(function(name) {
var key = (node.key ? node.key + '.' : '') + placeSlug(name);
if (!placeNodes[key]) {
placeNodes[key] = { key: key, name: String(name), parent: node, children: [], regions: [] };
node.children.push(placeNodes[key]);
}
node = placeNodes[key];
});
if (node === placeTree) return;
node.regions.push(region.name);
(region.photos || []).forEach(function(stem) { placeKeyOf[String(stem)] = node.key; });
});
}
function inPlace(filename, key) {
if (!key) return true;
return editsFor(stemOf(filename)).some(function(stem) {
var at = placeKeyOf[stem];
return !!at && (at === key || at.indexOf(key + '.') === 0);
});
}
function placeName(node) {
return /^United /.test(node.name) ? 'the ' + node.name : node.name;
}
function placeCounts() {
var counts = {};
galleryAll.forEach(function(filename) {
if (!passes(filename, 'place')) return;
var seen = {};
editsFor(stemOf(filename)).forEach(function(stem) {
var key = placeKeyOf[stem];
while (key) {
if (!seen[key]) { seen[key] = true; counts[key] = (counts[key] || 0) + 1; }
key = key.lastIndexOf('.') > -1 ? key.slice(0, key.lastIndexOf('.')) : '';
}
});
});
return counts;
}
function renderPlaceBar() {
var holder = document.getElementById('gallery-places');
if (!holder || !placeTree || !placeTree.children.length) return;
var node = placeNodes[activePlace] || placeTree;
var level = node.children.length ? node : node.parent;
var counts = placeCounts();
var hadFocus = holder.contains(document.activeElement);
var trail = [];
for (var up = level.parent; up; up = up.parent) trail.unshift(up);
var crumbs = trail.map(function(t) {
return '<li><button type="button" class="kr-place-crumb" data-place="' + krEscapeHtml(t.key) + '">' +
krEscapeHtml(t === placeTree ? 'Anywhere' : t.name) + '</button></li>';
}).join('');
holder.innerHTML = (crumbs ? '<ol class="kr-place-trail" aria-label="Back up to">' + crumbs + '</ol>' : '') +
'<div class="kr-facet-row__btns"></div>';
var items = level.children
.filter(function(c) { return counts[c.key] || c === node; })
.sort(function(a, b) { return (counts[b.key] || 0) - (counts[a.key] || 0) || a.name.localeCompare(b.name); })
.map(function(c) {
return {
key: c.key,
label: krEscapeHtml(c.name) + (c.children.length ? '<span class="kr-place-more" aria-hidden="true"></span>' : ''),
count: counts[c.key] || 0
};
});
var row = holder.lastChild;
row.setAttribute('aria-label', level === placeTree ? 'Filter photos by place' : 'Filter photos by place in ' + placeName(level));
var bar = renderFilterBar(row, items, {
multi: false,
collapseAfter: PILLS_SHOWN,
allLabel: level === placeTree ? 'Anywhere' : 'Anywhere in ' + placeName(level),
onChange: function(keys) {
if (quietFilter) return;
filterByPlace(keys.length ? keys[0] : level.key);
}
});
if (node !== level) {
quietFilter = true;
try { bar.setActive([node.key]); } finally { quietFilter = false; }
}
if (hadFocus) {
var focusKey = node === level ? '*' : node.key;
var target = row.querySelector('button[data-filter-key="' + focusKey.replace(/["\\]/g, '\\$&') + '"]');
if (target) target.focus({ preventScroll: true });
}
}
function filterByPlace(key) {
activePlace = placeNodes[key] ? key : '';
writeUrl({ place: activePlace || null, photo: null });
var container = document.getElementById('gallery-grid');
krGalleryMorph(container, function() { applyFilter(activeCat); });
}
document.addEventListener('click', function(e) {
var crumb = e.target && e.target.closest ? e.target.closest('.kr-place-crumb') : null;
if (crumb) filterByPlace(crumb.getAttribute('data-place'));
});
function krGalleryMorph(container, rebuild) {
var canMorph = container && document.startViewTransition &&
!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
if (!canMorph) { rebuild(); return; }
function name(tiles) {
Array.prototype.forEach.call(tiles, function(t) {
t.style.viewTransitionName = 'kr-ph-' + t.getAttribute('data-stem');
});
}
function unname(tiles) {
Array.prototype.forEach.call(tiles, function(t) { t.style.viewTransitionName = ''; });
}
function done() {
unname(container.children);
document.documentElement.classList.remove('kr-gallery-vt');
}
name(container.children);
document.documentElement.classList.add('kr-gallery-vt');
var vt = document.startViewTransition(function() {
rebuild();
name(container.children);
});
vt.finished.then(done, done);
}
var FOCAL_BANDS = [['Under 35mm', 35], ['35 to 70mm', 71], ['71 to 135mm', 136], ['Over 135mm', Infinity]];
var APERTURE_BANDS = [['Up to f/2.8', 2.9], ['f/3.2 to f/5.6', 5.7], ['f/6.3 to f/11', 11.1], ['f/13 and up', Infinity]];
var LENSES_SHOWN = 5;
function countBands(values, bands) {
return bands.map(function(band, i) {
return [band[0], values.filter(function(v) {
return v < band[1] && (!i || v >= bands[i - 1][1]);
}).length];
});
}
function countValues(values) {
var counts = {};
values.forEach(function(v) { counts[v] = (counts[v] || 0) + 1; });
return Object.keys(counts).map(function(k) { return [k, counts[k]]; })
.sort(function(a, b) { return b[1] - a[1] || a[0].localeCompare(b[0]); });
}
function shotRows(rows) {
var top = Math.max.apply(null, rows.map(function(r) { return r[1]; })) || 1;
return '<ul class="kr-shot">' + rows.map(function(r) {
return '<li><span>' + krEscapeHtml(r[0]) + '</span><span aria-hidden="true"><span class="kr-shot__bar" style="width:' +
(r[1] ? Math.max(3, Math.round(100 * r[1] / top)) : 0) + '%"></span></span><span>' + r[1] +
'<span class="kr-sr-only">' + (r[1] === 1 ? ' frame' : ' frames') + '</span></span></li>';
}).join('') + '</ul>';
}
function renderShotFigures() {
var section = document.getElementById('numbers');
var host = document.getElementById('gallery-figures');
if (!section || !host) return;
var shots = Object.keys(photoExif).map(function(n) { return photoExif[n]; });
section.hidden = !shots.length;
if (!shots.length) return;
function all(field) {
return shots.map(function(s) { return s[field]; }).filter(Boolean);
}
function figure(label, n, sub, rows) {
return '<div class="kr-figure"><dt>' + label + '</dt><dd><span class="kr-figure__n">' + krEscapeHtml(n) +
'</span><span class="kr-figure__sub">' + krEscapeHtml(sub) + '</span>' + shotRows(rows) + '</dd></div>';
}
var focal = all('focal').sort(function(a, b) { return a - b; });
var stops = countValues(all('aperture'));
var lenses = countValues(all('lens'));
var cover = document.getElementById('gallery-exif-cover');
if (cover) cover.textContent = shots.length + ' of ' + frameCount;
host.innerHTML =
(focal.length ? figure('Focal length', focal[Math.floor(focal.length / 2)] + 'mm',
'the median, from ' + focal[0] + 'mm to ' + focal[focal.length - 1] + 'mm',
countBands(focal, FOCAL_BANDS)) : '') +
(stops.length ? figure('Aperture', 'f/' + stops[0][0],
'the most used, on ' + stops[0][1] + (stops[0][1] === 1 ? ' frame' : ' frames'),
countBands(all('aperture'), APERTURE_BANDS)) : '') +
(lenses.length ? figure(lenses.length === 1 ? 'Lens' : 'Lenses', String(lenses.length),
lenses.length === 1 ? 'lens behind these frames' : 'lenses behind these frames',
lenses.slice(0, LENSES_SHOWN)) : '');
}
function updateCounter() {
var counter = document.getElementById('gallery-counter');
if (!counter) return;
var noun = activeCat === '*' ? 'photos' : labelOf(activeCat) + ' photos';
var place = placeNodes[activePlace];
if (place && place !== placeTree) noun += ' from ' + placeName(place);
if (SHAPES[activeShape]) noun += ', ' + SHAPES[activeShape].label.toLowerCase() + ' format';
if (COLOURS[activeColour]) noun += ', mostly ' + COLOURS[activeColour].toLowerCase();
if (activeOrder === 'oldest') noun += ', oldest first';
else if (activeOrder === 'shuffle') noun += ', shuffled';
counter.textContent = 'Showing ' + galleryIndex + ' of ' + galleryView.length + ' ' + noun;
}
function packRows(ratios, width, target, gap) {
var rows = [];
var start = 0, sum = 0;
for (var i = 0; i < ratios.length; i++) {
sum += ratios[i];
var count = i - start + 1;
if (count >= 2 && sum * target + gap * (count - 1) >= width) {
rows.push({ start: start, count: count, height: (width - gap * (count - 1)) / sum, loose: false });
start = i + 1;
sum = 0;
}
}
if (start < ratios.length) {
var n = ratios.length - start;
var h = (width - gap * (n - 1)) / sum;
var loose = h > target * 1.35;
rows.push({ start: start, count: n, height: loose ? target : h, loose: loose });
}
return rows;
}
function rowsHeight(rows, gap) {
if (!rows.length) return 0;
return rows.reduce(function(total, row) { return total + Math.round(row.height); }, 0) +
gap * (rows.length - 1);
}
function targetRowHeight(width) {
if (width < 640) return 170;
if (width < 1000) return 230;
if (width < 1300) return 280;
return 320;
}
function rowWidth(grid) {
return Math.floor(grid.getBoundingClientRect().width);
}
function layoutJustified() {
var grid = document.getElementById('gallery-grid');
if (!grid || !grid.classList.contains('kr-justified')) return;
var width = rowWidth(grid);
if (!width) return;
lastRowWidth = width;
var target = targetRowHeight(width);
var tiles = Array.prototype.filter.call(grid.children, function(el) {
return el.classList.contains('single_gallery_item');
});
var ratios = tiles.map(function(t) { return ratioOf(t.getAttribute('data-face') || t.getAttribute('data-stem')); });
packRows(ratios, width, target, GAP).forEach(function(row) {
for (var i = row.start; i < row.start + row.count; i++) {
tiles[i].style.width = Math.floor(ratios[i] * row.height) + 'px';
tiles[i].style.height = Math.round(row.height) + 'px';
tiles[i].classList.toggle('kr-justified__loose', row.loose);
}
});
reserveGridHeight(grid, width, target);
}
function reserveGridHeight(grid, width, target) {
var count = Math.max(galleryIndex, rowAlignedEnd(Math.min(galleryView.length, AUTO_LOAD_LIMIT)));
var ratios = galleryView.slice(0, count).map(tileRatio);
grid.style.minHeight = rowsHeight(packRows(ratios, width, target, GAP), GAP) + 'px';
}
var relayoutTimer = null;
function scheduleRelayout() {
clearTimeout(relayoutTimer);
relayoutTimer = setTimeout(layoutJustified, 60);
}
function watchGridWidth() {
var grid = document.getElementById('gallery-grid');
if (!grid) return;
if ('ResizeObserver' in window) {
new ResizeObserver(function() {
if (rowWidth(grid) !== lastRowWidth) layoutJustified();
}).observe(grid);
} else {
window.addEventListener('resize', scheduleRelayout);
}
}
function describeLink(link, stem, count) {
var labels = (photoTags[stem] || []).map(labelOf);
var place = photoPlaces[stem] || '';
var credit = photoCredits[stem] || '';
link.setAttribute('aria-label', 'Photograph ' + stem + (krIsNewPhoto(stem) ? ', new' : '') +
(count > 1 ? ', one of ' + count + ' edits' : '') +
(labels.length ? ': ' + labels.join(', ') : '') +
(place ? (labels.length ? ', ' : ': ') + 'taken near ' + place : '') +
(credit ? '. ' + credit : ''));
link.setAttribute('data-caption', labels.concat(place ? [place] : [], credit ? [credit] : []).join(' · '));
if (place) link.setAttribute('data-place', place);
else link.removeAttribute('data-place');
}
function setThumb(img, stem) {
img.src = thumbOfStem(stem);
var set = krThumbSrcset(img.getAttribute('src'));
if (set) img.srcset = set;
else img.removeAttribute('srcset');
}
function buildTile(filename) {
var lead = String(stemOf(filename));
var edits = editsFor(lead);
var stem = faceOf(lead);
var tags = photoTags[stem] || [];
var labels = tags.map(labelOf);
var place = photoPlaces[stem] || '';
var credit = photoCredits[stem] || '';
var col = document.createElement('div');
col.className = 'single_gallery_item ' + tags.join(' ');
col.setAttribute('data-stem', lead);
col.setAttribute('data-face', stem);
var wrapper = document.createElement('div');
wrapper.className = 'single-portfolio-content';
var isNew = edits.some(krIsNewPhoto);
var link = document.createElement('a');
link.className = 'portfolio-img';
link.href = KR_RELEASE + stem + '.png';
describeLink(link, stem, edits.length);
var img = document.createElement('img');
setThumb(img, stem);
img.alt = '';
img.loading = 'lazy';
img.onerror = function() {
var tile = this.closest('.single_gallery_item');
if (tile && tile.parentNode) {
tile.parentNode.removeChild(tile);
scheduleRelayout();
queueAutoLoad();
}
};
link.appendChild(img);
var hover = document.createElement('div');
hover.className = 'hover-content';
hover.setAttribute('aria-hidden', 'true');
if (labels.length || place || credit) {
var caption = document.createElement('div');
caption.className = 'kr-tile-caption';
caption.innerHTML = (labels.length ? '<span class="kr-tile-tags">' + krEscapeHtml(labels.join(' · ')) + '</span>' : '') +
(credit ? '<span class="kr-tile-tags">' + krEscapeHtml(credit) + '</span>' : '') +
(place ? '<a class="kr-tile-place" tabindex="-1" href="map.html?region=' + encodeURIComponent(place) +
'" title="See this place on the photo map">' + krEscapeHtml(place) + '</a>' : '');
hover.appendChild(caption);
}
var plus = document.createElement('span');
plus.className = 'kr-tile-plus';
plus.textContent = '+';
hover.appendChild(plus);
wrapper.appendChild(link);
wrapper.appendChild(hover);
if (isNew) {
var badge = document.createElement('span');
badge.className = 'kr-new-badge';
badge.setAttribute('aria-hidden', 'true');
badge.textContent = 'New';
wrapper.appendChild(badge);
}
if (edits.length > 1) {
wrapper.classList.add('kr-has-edits');
var chip = document.createElement('span');
chip.className = 'kr-tile-edits';
chip.setAttribute('aria-hidden', 'true');
chip.textContent = edits.length + ' edits';
wrapper.appendChild(chip);
bindEditCycle(wrapper, col);
}
var coords = photoCoords[stem];
if (coords) {
col.setAttribute('data-live', 'gallery:globe');
col.setAttribute('data-live-arg', JSON.stringify({ lat: coords[0], lng: coords[1] }));
var globe = document.createElement('span');
globe.className = 'kr-tile-globe';
globe.setAttribute('data-live-host', '');
globe.setAttribute('aria-hidden', 'true');
wrapper.appendChild(globe);
}
col.appendChild(wrapper);
return col;
}
function bindEditCycle(wrapper, col) {
var timer = null;
var layer = null;
function chipText(text) {
var chip = wrapper.querySelector('.kr-tile-edits');
if (chip) chip.textContent = text;
}
function show(edits, i) {
var face = col.getAttribute('data-face');
chipText('Edit ' + (i + 1) + ' of ' + edits.length);
if (edits[i] === face) {
if (layer) layer.classList.remove('is-showing');
return;
}
if (!layer) {
layer = document.createElement('img');
layer.className = 'kr-tile-edit';
layer.alt = '';
layer.setAttribute('aria-hidden', 'true');
layer.addEventListener('load', function() {
if (timer) layer.classList.add('is-showing');
});
wrapper.insertBefore(layer, wrapper.querySelector('.hover-content'));
}
layer.classList.remove('is-showing');
setThumb(layer, edits[i]);
if (layer.complete && layer.naturalWidth) layer.classList.add('is-showing');
}
function stop() {
clearTimeout(timer);
timer = null;
if (layer) layer.classList.remove('is-showing');
chipText(editsFor(col.getAttribute('data-stem')).length + ' edits');
}
wrapper.addEventListener('pointerenter', function(e) {
if (e.pointerType !== 'mouse') return;
stop();
var edits = editsFor(col.getAttribute('data-stem'));
var i = edits.indexOf(col.getAttribute('data-face'));
timer = setTimeout(function step() {
i = (i + 1) % edits.length;
show(edits, i);
timer = setTimeout(step, EDIT_STEP_MS);
}, EDIT_FIRST_MS);
});
wrapper.addEventListener('pointerleave', stop);
}
function setTileFace(link, stem) {
var col = link && link.closest ? link.closest('.single_gallery_item') : null;
if (!col || col.getAttribute('data-face') === stem) return;
col.setAttribute('data-face', stem);
link.href = KR_RELEASE + stem + '.png';
describeLink(link, stem, editsFor(col.getAttribute('data-stem')).length);
var img = link.querySelector('img');
if (img) setThumb(img, stem);
var tags = col.querySelector('.kr-tile-tags');
if (tags) tags.textContent = (photoTags[stem] || []).map(labelOf).join(' · ');
scheduleRelayout();
}
function rowAlignedEnd(end) {
var grid = document.getElementById('gallery-grid');
var width = grid ? rowWidth(grid) : 0;
if (!width || end >= galleryView.length) return end;
var ratios = galleryView.map(tileRatio);
var rows = packRows(ratios, width, targetRowHeight(width), GAP);
for (var i = 0; i < rows.length; i++) {
var rowEnd = rows[i].start + rows[i].count;
if (rowEnd >= end) return rows[i].loose ? end : rowEnd;
}
return end;
}
function loadMoreImages(silent) {
var container = document.getElementById('gallery-grid');
if (!container) return;
var end = rowAlignedEnd(Math.min(galleryIndex + BATCH_SIZE, galleryView.length));
var batch = document.createDocumentFragment();
for (var i = galleryIndex; i < end; i++) batch.appendChild(buildTile(galleryView[i]));
container.appendChild(batch);
galleryIndex = end;
layoutJustified();
if (!silent) updateCounter();
queueAutoLoad();
var btn = document.getElementById('load-more-btn');
if (btn) btn.hidden = galleryIndex >= galleryView.length;
}
var autoLoadQueued = false;
function queueAutoLoad() {
if (autoLoadQueued) return;
autoLoadQueued = true;
window.requestAnimationFrame(function() {
autoLoadQueued = false;
autoLoadIfNear();
});
}
function autoLoadIfNear() {
if (galleryIndex >= Math.min(galleryView.length, AUTO_LOAD_LIMIT)) return;
var grid = document.getElementById('gallery-grid');
var last = grid && grid.lastElementChild;
if (last && last.getBoundingClientRect().top < window.innerHeight + AUTO_LOAD_MARGIN) loadMoreImages();
}
function growSet(lb, all) {
if (galleryIndex >= galleryView.length) return false;
if (!all && lb.index < lb.items.length - SET_LOOKAHEAD) return false;
do {
loadMoreImages(true);
} while (all && galleryIndex < galleryView.length);
var held = lb.items.map(function(it) { return it.el; });
var grew = false;
var links = document.querySelectorAll('#gallery-grid .portfolio-img');
Array.prototype.forEach.call(links, function(link) {
if (held.indexOf(link) === -1) {
lb.items.push(setItem(link));
grew = true;
}
});
if (grew) lb.updateChrome();
return grew;
}
function setItem(link) {
return { src: link.getAttribute('href'), el: link };
}
function captionFor(item) {
var stem = stemOf(item.src);
return window.krLightboxCaption({
text: item.el.getAttribute('data-caption') || '',
stem: stem,
place: item.el.getAttribute('data-place') || '',
url: galleryHref({ photo: stem }),
exif: photoExif[stem]
}) + editButtons(stem);
}
function openLightbox(grid, link) {
if (!window.krLightbox || !krLightbox.supported) return null;
var links = Array.prototype.slice.call(grid.querySelectorAll('.portfolio-img'));
var morph = krLightboxMorph.enabled();
return krLightbox.open(links.map(setItem), links.indexOf(link), {
noun: 'Photograph',
total: galleryView.length,
className: morph ? 'kr-morph' : '',
removalDelay: morph ? 340 : 0,
preload: [0, 2],
returnFocus: link,
caption: captionFor,
counter: function(box) { return (box.index + 1) + ' of ' + galleryView.length; },
on: {
open: function(box) {
var prev = box.prev;
box.prev = function() {
if (box.index === 0) growSet(box, true);
prev.call(box);
};
growSet(box);
krLightboxStrip.open(box);
krLightboxMorph.open(box);
writeUrl({ photo: stemOf(box.item().src) });
},
size: function(box) { krLightboxMorph.settle(box); },
error: function(box) { krLightboxMorph.change(box); },
load: function(box) { krLightboxMorph.settle(box); },
change: function(box) {
growSet(box);
krLightboxMorph.change(box);
krLightboxStrip.sync(box);
writeUrl({ photo: stemOf(box.item().src) });
},
beforeclose: function(box) {
var el = box.item() && box.item().el;
if (el && el.isConnected) box.returnFocus = el;
krLightboxMorph.close(box);
},
close: function() {
krLightboxMorph.kill();
krLightboxStrip.close();
writeUrl({ photo: null });
updateCounter();
}
}
});
}
function bindGalleryLightbox() {
var grid = document.getElementById('gallery-grid');
if (!grid || !window.krLightbox || !krLightbox.supported) return;
grid.addEventListener('click', function(e) {
if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
var link = e.target && e.target.closest ? e.target.closest('.portfolio-img') : null;
if (!link || !grid.contains(link)) return;
e.preventDefault();
openLightbox(grid, link);
});
}
function editButtons(stem) {
var edits = editsFor(groupOf[stem] || stem);
if (edits.length < 2) return '';
return ' <span class="kr-lightbox-edits" role="group" aria-label="Edits of this photograph">' +
edits.map(function(s, i) {
return '<button type="button" class="kr-lightbox-edit" data-edit="' + krEscapeHtml(s) +
'" aria-pressed="' + (s === stem) + '">Edit ' + (i + 1) + '</button>';
}).join('') + '</span>';
}
function showEdit(stem) {
var lb = window.krLightbox && krLightbox.current;
var item = lb && lb.isOpen ? lb.item() : null;
if (!item || stemOf(item.src) === stem) return;
setTileFace(item.el, stem);
item.src = KR_RELEASE + stem + '.png';
lb.refresh();
krLightboxStrip.open(lb);
var edits = editsFor(groupOf[stem] || stem);
lb.announce('Edit ' + (edits.indexOf(stem) + 1) + ' of ' + edits.length);
var sel = window.CSS && CSS.escape ? CSS.escape(stem) : stem;
var tries = 0;
(function refocus() {
var btn = lb.dialog && lb.dialog.querySelector('.kr-lightbox-edit[data-edit="' + sel + '"]');
if (btn) btn.focus();
if ((!btn || document.activeElement !== btn) && lb.isOpen && ++tries < 40) setTimeout(refocus, 50);
})();
}
document.addEventListener('click', function(e) {
var btn = e.target && e.target.closest ? e.target.closest('.kr-lightbox-edit') : null;
if (btn) showEdit(btn.getAttribute('data-edit'));
});
function openFromUrl() {
var stem = readParam('photo');
if (!stem) return;
var lead = groupOf[stem] || stem;
function indexIn(list) {
for (var i = 0; i < list.length; i++) if (stemOf(list[i]) === lead) return i;
return -1;
}
var at = indexIn(galleryView);
if (at === -1 && (activeCat !== '*' || activePlace || activeShape || activeColour) && indexIn(galleryAll) !== -1) {
if (filterBar) setBarQuietly([]);
activePlace = '';
activeShape = '';
activeColour = '';
writeUrl({ tag: null, place: null, shape: null, colour: null });
applyFilter('*');
at = indexIn(galleryView);
}
if (at === -1) { writeUrl({ photo: null }); return; }
while (galleryIndex <= at) loadMoreImages(true);
updateCounter();
var grid = document.getElementById('gallery-grid');
var sel = window.CSS && CSS.escape ? CSS.escape(lead) : lead;
var link = grid.querySelector('.single_gallery_item[data-stem="' + sel + '"] .portfolio-img');
if (!link) return;
setTileFace(link, stem);
openTile(grid, link);
}
function openTile(grid, link) {
link.scrollIntoView({ block: 'center', behavior: 'instant' });
link.focus({ preventScroll: true });
var img = link.querySelector('img');
var opened = false;
function go() {
if (opened) return;
opened = true;
openLightbox(grid, link);
}
if (!img || (img.complete && img.naturalWidth)) { go(); return; }
img.loading = 'eager';
img.addEventListener('load', go);
img.addEventListener('error', go);
setTimeout(go, THUMB_WAIT_MS);
}
var krLightboxMorph = (function() {
var ghost = null, anim = null, DUR = 380, EASE = 'cubic-bezier(0.22, 0.61, 0.36, 1)';
function enabled() {
return !!(window.Element && Element.prototype.animate) &&
!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}
function thumbFor(item) {
var el = item && item.el;
var tile = el && el.closest ? el.closest('.single-portfolio-content') : null;
return tile ? tile.querySelector('img') : null;
}
function rect(el) { var r = el.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; }
function px(v) { return parseFloat(v) || 0; }
function stemOfItem(item) { return ((item && item.src) || '').split('/').pop().replace(/\.\w+$/, ''); }
function predicted(lb, item, thumb) {
var d = photoDims[stemOfItem(item)];
var ar = d && d[1] ? d[0] / d[1] : (thumb ? thumb.naturalWidth / (thumb.naturalHeight || 1) : 1.5);
var s = lb.stage.getBoundingClientRect(), cs = getComputedStyle(lb.stage);
var left = s.left + px(cs.paddingLeft), top = s.top + px(cs.paddingTop);
var availW = s.width - px(cs.paddingLeft) - px(cs.paddingRight);
var availH = s.height - px(cs.paddingTop) - px(cs.paddingBottom);
var gap = px(getComputedStyle(lb.figure).rowGap);
var below = lb.bar.offsetHeight + gap;
var maxH = Math.max(1, availH - below);
var w = availW, h = w / ar;
if (h > maxH) { h = maxH; w = h * ar; }
return { left: left + (availW - w) / 2, top: top + (availH - h - below) / 2, width: w, height: h };
}
function frame(r) { return { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }; }
function makeGhost(lb, src, r) {
kill();
ghost = document.createElement('img');
ghost.className = 'kr-lightbox-ghost';
ghost.src = src;
ghost.alt = '';
Object.assign(ghost.style, frame(r));
lb.dialog.appendChild(ghost);
return ghost;
}
function kill() {
if (anim) { anim.cancel(); anim = null; }
if (ghost && ghost.parentNode) ghost.parentNode.removeChild(ghost);
ghost = null;
}
function reveal(lb) { if (lb && lb.dialog) lb.dialog.classList.add('kr-morph-in'); }
function open(lb) {
if (!enabled()) return;
var thumb = thumbFor(lb.item());
if (!thumb) { reveal(lb); return; }
var from = rect(thumb), to = predicted(lb, lb.item(), thumb);
var g = makeGhost(lb, thumb.currentSrc || thumb.src, from);
anim = g.animate([frame(from), frame(to)], { duration: DUR, easing: EASE, fill: 'forwards' });
anim.onfinish = function() { anim = null; if (ghost === g) settle(lb); };
setTimeout(function() { if (ghost === g) { kill(); reveal(lb); } }, 5000);
}
function settle(lb, tries) {
if (!ghost) { reveal(lb); return; }
var img = lb.img;
if (!img || !img.naturalWidth || anim) return;
var g = ghost, real = krLightbox.pictureRect(img);
if (!real.height) {
if ((tries || 0) < 10) {
requestAnimationFrame(function() { if (ghost === g) settle(lb, (tries || 0) + 1); });
} else {
kill();
reveal(lb);
}
return;
}
anim = g.animate([frame(rect(g)), frame(real)], { duration: 140, easing: 'ease-out', fill: 'forwards' });
anim.onfinish = function() {
anim = null;
reveal(lb);
g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }).onfinish = function() { if (ghost === g) kill(); };
};
}
function change(lb) { if (lb.dialog.classList.contains('is-ready')) { kill(); reveal(lb); } }
function close(lb) {
if (!enabled()) return;
var item = lb.item(), thumb = thumbFor(item), img = lb.img;
if (!thumb || !img || !img.naturalWidth) { kill(); return; }
var from = krLightbox.pictureRect(img);
var tr = thumb.getBoundingClientRect();
if (tr.bottom < 0 || tr.top > window.innerHeight) {
thumb.scrollIntoView({ block: 'center', behavior: 'instant' });
}
var to = rect(thumb);
lb.dialog.classList.remove('kr-morph-in');
lb.dialog.classList.add('kr-morph-out');
var g = makeGhost(lb, thumb.currentSrc || thumb.src, from);
anim = g.animate([frame(from), frame(to)], { duration: 320, easing: EASE, fill: 'forwards' });
anim.onfinish = function() { anim = null; if (ghost === g) kill(); };
}
return { enabled: enabled, open: open, settle: settle, change: change, close: close, kill: kill };
}());
var krLightboxStrip = (function() {
var strip = null;
var builtFor = 0;
function fits() {
return window.innerWidth >= 720 && window.innerHeight >= 560;
}
function thumbOf(it) {
var el = it && it.el;
var tile = el && el.closest ? el.closest('.single-portfolio-content') : null;
var img = tile ? tile.querySelector('img') : null;
return img ? (img.currentSrc || img.src) : '';
}
function open(lb) {
var hadFocus = !!(strip && strip.contains(document.activeElement));
var rebuilding = !!strip;
close();
if (!fits() || !lb.items || lb.items.length < 2) return;
strip = document.createElement('div');
strip.className = 'kr-lightbox-strip';
strip.setAttribute('role', 'group');
strip.setAttribute('aria-label', 'Frames in this set');
var total = Math.max(lb.items.length, galleryView.length);
builtFor = lb.items.length;
strip.innerHTML = lb.items.map(function(it, i) {
var src = thumbOf(it);
return src ? '<button type="button" class="kr-lightbox-strip__item" data-i="' + i + '" aria-label="Frame ' + (i + 1) + ' of ' + total + '">' +
'<img src="' + src + '" alt="" loading="lazy"></button>' : '';
}).join('');
strip.addEventListener('keydown', roving);
strip.addEventListener('click', function(e) {
var b = e.target.closest('.kr-lightbox-strip__item');
if (b) lb.goTo(+b.getAttribute('data-i'));
});
lb.dialog.appendChild(strip);
lb.dialog.classList.add('kr-strip');
var current = change(lb, rebuilding);
if (hadFocus && current) current.focus({ preventScroll: true });
}
function roving(e) {
var keys = { ArrowLeft: -1, ArrowRight: 1, Home: -Infinity, End: Infinity };
if (!(e.key in keys) || e.altKey || e.ctrlKey || e.metaKey) return;
var items = Array.prototype.slice.call(strip.querySelectorAll('.kr-lightbox-strip__item'));
var at = items.indexOf(document.activeElement);
if (at === -1) return;
e.preventDefault();
e.stopPropagation();
var to = Math.max(0, Math.min(items.length - 1, isFinite(keys[e.key]) ? at + keys[e.key] : (keys[e.key] < 0 ? 0 : items.length - 1)));
items[to].focus({ preventScroll: true });
items[to].scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'instant' });
}
function change(lb, instant) {
if (!strip) return null;
var still = instant || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
var current = null;
var items = strip.querySelectorAll('.kr-lightbox-strip__item');
Array.prototype.forEach.call(items, function(b) {
var on = +b.getAttribute('data-i') === lb.index;
b.classList.toggle('is-current', on);
if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
b.tabIndex = on ? 0 : -1;
if (on) {
current = b;
b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: still ? 'instant' : 'smooth' });
}
});
return current;
}
function sync(lb) {
if (!strip) return;
if (lb.items.length !== builtFor) open(lb);
else change(lb);
}
function close() {
if (strip && strip.parentNode) strip.parentNode.removeChild(strip);
strip = null;
}
return { fits: fits, open: open, sync: sync, close: close };
}());
