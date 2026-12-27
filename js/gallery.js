/**
 * gallery.js: the photography grid on gallery.html.
 *
 * Data
 *   photography-files.json  every frame, newest first
 *   photo-tags.json         stem -> subject tags (CLIP-generated)
 *   photo-locations.json    regions, for tile captions, the globe badge and
 *                           the place filter (each region's path)
 *   photo-dims.json         stem -> [width, height] of the full frame (the
 *                           layout and the orientation filter)
 *   photo-variants.json     groups of frames that are one photograph
 *   photo-credits.json      stem -> a line naming someone else's work in the frame
 *   photo-colours.json      colour family -> its frames (the colour filter)
 *   photo-exif.json         how the frames that kept their camera data
 *                           were taken (the lightbox line, the figures)
 *   photo-picks.json        the frames behind the Best of button
 *
 * Layout
 *   Justified rows (packRows, layoutJustified): every row fills the width
 *   and every frame keeps its own aspect ratio. Ratios come from
 *   photo-dims.json, so a batch is laid out before any thumbnail arrives.
 *   A row always holds at least two frames, so a panorama on a phone
 *   shares its row instead of standing alone as a strip.
 *
 *   The row width is Math.floor of the grid's getBoundingClientRect()
 *   width, never clientWidth. clientWidth rounds to the nearest pixel, so
 *   a 353.7px grid reports 354; a row packed to fill 354px has no slack in
 *   353.7, and its last frame wraps onto a line of its own. That was the
 *   single-photo rows on phones.
 *
 * Batches
 *   Frames are added about BATCH_SIZE at a time: each batch runs on to
 *   the end of the row it would otherwise cut (rowAlignedEnd), so the
 *   grid never ends on a stub while more is to come. Scrolling near the
 *   last tile, or past it, loads the next batch on its own, up to
 *   AUTO_LOAD_LIMIT frames (autoLoadIfNear); after that the Load More
 *   button takes over, so the sections below the grid can be reached
 *   without paging through five hundred photographs. The grid reserves
 *   the height its auto-loaded frames will take, computed from
 *   photo-dims.json with the same packRows
 *   (reserveGridHeight): the sections below stay put while batches
 *   arrive, the lazy images in them stay out of range until someone
 *   scrolls there, and the frames not yet in the DOM stay unloaded. A
 *   filter rebuilds the grid from the filtered list rather than loading
 *   everything and hiding most of it.
 *
 * Tiles
 *   The thumbnail is the link to the full frame: one tab stop and one tap
 *   per tile, named by its aria-label. The hover layer (tags, place, the
 *   "+") is decoration over it, aria-hidden and click-through; the place
 *   name is a mouse shortcut to the photo map, out of the tab order
 *   because the lightbox carries the same link.
 *
 * Edits
 *   Frames that are one photograph (a colour and a black and white edit,
 *   a different grade, the same file listed twice) are one tile, from
 *   photo-variants.json. The view, the counts and the filters work on
 *   tiles: a group matches a subject when any of its edits has the tag,
 *   and shows that edit (the B&W filter shows the B&W one). The tile
 *   wears an "N edits" chip; with a mouse over it the other edits fade in
 *   one after another (bindEditCycle). The lightbox has an Edit button
 *   per edit (editButtons), and the edit chosen there becomes the tile's
 *   face (setTileFace), so the preview, the filmstrip and the morph back
 *   all show the frame on screen. ?photo= takes any edit's number and
 *   opens its group showing that edit.
 *
 * Filters
 *   Four filters narrow the grid together: Subject (the CLIP tags),
 *   Place (country, state in the US, town, place within a town; see
 *   "Places" below), Orientation (landscape, portrait or square, from
 *   photo-dims.json) and Colour (each frame's main colour, worked out
 *   from its pixels into photo-colours.json; see "Colour" below). Their
 *   rows start closed behind a line of toggles,
 *   each naming the filter in force (see "Filter toggles"), beside the
 *   number of photographs shown and, while any filter is in force, a
 *   Reset button that turns every one off. The bar stays pinned under
 *   the header while the grid scrolls (style.css). A row shows its
 *   PILLS_SHOWN largest pills and keeps the rest behind "+N more", and
 *   counts and lists only what the other filters leave, so every pill on
 *   screen narrows the grid to something. In a season that names photo
 *   tags (KR_SEASONS), its own subject leads the row: "Spooky" at
 *   Halloween is every abandoned or silhouette frame.
 *
 *   Best of (#gallery-best, ?view=best) starts the line: a button, pressed
 *   or not, that shows only Ken's picks (photo-picks.json). It opens no
 *   row, combines with the filters like one more of them, and Reset
 *   turns it off too. Without the file it is not offered.
 *
 * Order
 *   Newest first is the default; the Order toggle also offers Oldest and
 *   Shuffle (?order=oldest, ?order=shuffle; newest is the absence of the
 *   parameter). The order is a view of the same frames, so it combines with
 *   every filter, and the lightbox's previous and next follow the grid. A
 *   shuffle is seeded: one seed holds for the visit (sessionStorage, so a
 *   reload or a ?photo= link keeps the sequence) and "Shuffle again" draws
 *   a new one, so batches added while scrolling continue the same sequence.
 *
 * Deep links
 *   ?tag=<subject>, ?place=<place key>, ?shape=<orientation>,
 *   ?colour=<family>, ?view=best and ?order=<oldest|shuffle> open with
 *   those; ?photo=<stem> opens that frame in the lightbox,
 *   loading batches until it is in the grid. All are written back while
 *   browsing (a filter change, each frame viewed, the lightbox closing),
 *   so the address bar can always be shared, and the lightbox has a Copy
 *   link action for the frame on screen. The photo strip on other pages
 *   links here as gallery.html?photo=<stem>.
 *
 *   history.replaceState, not pushState, as in blog.js: paging through a
 *   set would otherwise leave a history entry per frame, and Back would
 *   walk through every photograph viewed before leaving the page.
 *
 * The lightbox's set
 *   The tiles in the grid when a tile is clicked are only the batches
 *   loaded so far. The set is the whole view instead: paging to within
 *   SET_LOOKAHEAD frames of the last loaded tile loads the next batch
 *   into the grid and onto the set (growSet), and paging back from the
 *   first frame loads the rest of the view and goes to its true last
 *   frame, rather than to the last tile that happened to be loaded. The counter and the "Photograph n of N" announcement count
 *   the whole view throughout.
 *
 * Slideshow
 *   The Slideshow link in the banner (#gallery-slideshow) goes to
 *   slideshow.html carrying the subject (?tag=), and the place (?place=)
 *   when the place filter is a single region, kept current as the
 *   filters change, so it opens in a new tab as it is. A plain click
 *   instead opens the slideshow over the gallery, full screen, on the
 *   same photographs (krOpenSlideshow in shared-components.js).
 *
 * By the numbers
 *   Under the grid, three figures on how the frames were shot (focal
 *   length, aperture, lens), counted from photo-exif.json on every load
 *   (renderShotFigures). Only the frames whose files kept their camera
 *   data are in it, and the section says how many that is; it stays
 *   hidden when the file does not arrive. The same entry is the small
 *   line under a photograph in the lightbox (krLightboxCaption).
 *
 * A failed load
 *   When neither the file list nor the tags arrive there is nothing to
 *   show, and the grid says so, with a Try again link that fetches them
 *   again in place (krFetchJson forgets a failure), rather than a count
 *   of 0 photos.
 *
 * Design notes: where the tags come from, in "Building a Photo Tagging
 * System with CLIP",
 * https://www.kenreid.co.uk/blog/photo-tagging-with-clip.html
 * and why the full frames live on a release rather than in the
 * repository, in "Hosting a Photography Portfolio on GitHub for Free",
 * https://www.kenreid.co.uk/blog/hosting-photography-on-github-for-free.html
 * Which data file holds what: .github/docs/DATA.md, "Photographs".
 */
/*
 * shared-components.js is loaded synchronously at the foot of
 * gallery.html and this file is deferred, so its globals (KR_RELEASE,
 * KR_PHOTO_CATEGORIES, KR_PHOTO_TAG_RENAMED, krFetchJson, krEscapeHtml)
 * are always defined by the time anything here runs, and are used
 * directly; so are lightbox.js's (krLightbox, krLightboxCaption),
 * which loads before it.
 */
var galleryAll = [];
var galleryView = [];
var galleryIndex = 0;
var BATCH_SIZE = 24;
var AUTO_LOAD_LIMIT = BATCH_SIZE * 3;
// How far below the viewport the last tile may still be when the next
// batch is fetched: two and a half rows at the desktop target height,
// more on a phone, so a steady scroll meets finished rows rather than
// the blank reserve.
var AUTO_LOAD_MARGIN = 800;
// A ?photo= deep link gives the tile's thumbnail THUMB_WAIT_MS to arrive
// for the morph before opening without it.
var THUMB_WAIT_MS = 1500;
// The lightbox adds the next batch to its set once the viewer is this
// many frames from the last one it holds: past the lightbox's preload of two,
// so the frames it fetches ahead are the real next ones.
var SET_LOOKAHEAD = 3;
var GAP = 6;                 // px between frames; matches .kr-justified's gap
var photoDims = {};          // stem -> [w, h], from data/photo-dims.json
var photoTags = {};
var photoPlaces = {};
var photoCoords = {};        // stem -> [lat, lng], for the tile's globe badge
var photoCredits = {};       // stem -> credit line, from data/photo-credits.json
var photoColour = {};        // stem -> colour family, from data/photo-colours.json
var photoExif = {};          // stem -> how it was taken, from data/photo-exif.json
var photoPicks = {};         // stem -> true, the Best of frames, from data/photo-picks.json
var frameCount = 0;          // every frame listed, edits counted one by one
var editsOf = {};            // the shown stem of a group -> every stem in it, shown first
var groupOf = {};            // any stem in a group -> the group's shown stem
// A hovered tile shows its next edit after EDIT_FIRST_MS, then every
// EDIT_STEP_MS until the pointer leaves.
var EDIT_FIRST_MS = 450;
var EDIT_STEP_MS = 1500;
var activeCat = '*';
var filterBar = null;
var quietFilter = false;     // true while the page sets the bar itself
var placeTree = null;        // country > (US state) > town > place, from the regions' paths
var placeNodes = {};         // node key ('scotland.stirling') -> node
var placeKeyOf = {};         // stem -> the key of its region's node
var activePlace = '';        // '' anywhere, else a node key
var activeShape = '';        // '' any, else a key of SHAPES
var activeColour = '';       // '' any, else a key of COLOURS
var activeBest = false;      // only the Best of frames
var activeOrder = 'newest';  // a key of ORDERS
var shuffleSeed = 0;         // the visit's shuffle, from sessionStorage
var SEED_KEY = 'kr-gallery-seed';
// Each filter row (subject, place) shows this many pills, the largest
// first, and keeps the rest behind "+N more", so the two rows stay a line
// each on a desktop screen.
var PILLS_SHOWN = 6;
var lastRowWidth = 0;

// The subject filters, keyed by tag, in the order the shared table
// (KR_PHOTO_CATEGORIES) offers them; the command palette reads that same
// table for its "photos" entries.
var CATEGORIES = {};
KR_PHOTO_CATEGORIES.forEach(function(cat) { CATEGORIES[cat.key] = cat; });
// In a season that names one (krSeason() in shared-components.js), a
// subject of its own: every frame carrying any of the season's tags
// ("Spooky" at Halloween). Whichever subject the season is about, its
// own or the one stored tag it names (Autumn in the fall), is offered
// first (SEASON_LEAD).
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
    return d && d[1] ? d[0] / d[1] : 1.5;   // unrecorded frames are assumed 3:2
}

/** Every edit of the photograph a tile stands for, the shown one first. */
function editsFor(stem) {
    return editsOf[stem] || [stem];
}

/** The edit a tile shows: under a subject filter, the first edit that has
    the subject; under a colour filter, the first edit of that colour;
    with both on, an edit that is both before one that only has the
    subject; otherwise the group's own first. */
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

/** A view entry's aspect ratio: the ratio of the edit its tile shows. */
function tileRatio(filename) {
    return ratioOf(faceOf(stemOf(filename)));
}

function thumbOfStem(stem) {
    return '/img/photography/thumb/' + stem + '.webp';
}

function labelOf(tag) {
    return CATEGORIES[tag] ? CATEGORIES[tag].label : tag;
}

// ----------------------------------------------------------------------
// Address bar
// ----------------------------------------------------------------------

function readParam(name) {
    try {
        return new URLSearchParams(window.location.search).get(name) || '';
    } catch (e) {
        return '';
    }
}

/** This page's URL with some parameters set (a value) or dropped (null). */
function galleryHref(changes) {
    var params = new URLSearchParams(window.location.search);
    Object.keys(changes).forEach(function(key) {
        if (changes[key]) params.set(key, changes[key]);
        else params.delete(key);
    });
    var qs = params.toString();
    return window.location.pathname + (qs ? '?' + qs : '') + window.location.hash;
}

// replaceState rather than pushState: see "Deep links" at the top.
function writeUrl(changes) {
    if (!window.history || !window.history.replaceState) return;
    try {
        window.history.replaceState(window.history.state, '', galleryHref(changes));
    } catch (e) {}
}

// ----------------------------------------------------------------------
// Start-up
// ----------------------------------------------------------------------

/**
 * Each file fails on its own. Without tags there are no filters or
 * captions, without places no place names, without dims every frame is
 * laid out as 3:2, without colours there is no Colour toggle, without the
 * camera data no exposure line and no figures; without the file list,
 * the tagged stems are the next best inventory (the originals in the
 * release are all N.png). Only
 * when both of those are missing is there nothing to show, and the grid
 * says so (showLoadFailure).
 */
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
        // Both files list frames by number; the rest of the page knows a
        // frame by its stem, a string. "none" (no colour to speak of) is
        // not a family the filter offers.
        photoColour = {};
        Object.keys(results[6] || {}).forEach(function(family) {
            if (COLOURS[family]) results[6][family].forEach(function(n) { photoColour[n] = family; });
        });
        photoExif = {};
        ((results[7] || {}).frames || []).forEach(function(f) { photoExif[f.n] = f; });
        photoPicks = {};
        ((results[8] || {}).frames || []).forEach(function(n) { photoPicks[n] = true; });
        // krFetchJson hands every caller the same parsed value, so the
        // list is copied before it is sorted.
        var files = Array.isArray(results[1]) ? results[1].slice()
            : Object.keys(photoTags).map(function(stem) { return stem + '.png'; });
        if (!files.length) {
            showLoadFailure();
            return;
        }
        frameCount = files.length;
        // One tile per photograph: a group's other edits leave the view
        // and travel with its first (see "Edits" at the top).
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

/**
 * Neither the file list nor the tags arrived: say so in the grid, with a
 * link that tries again in place. Its href is this page, so it still
 * works as a reload. A reader who tried again from the keyboard keeps
 * their place: focus goes to the first photograph when it works and back
 * to the link when it does not.
 */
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

    // ?tag= and ?place= apply their filters before anything is drawn, with
    // no morph: there is nothing on screen yet to morph from.
    // A subject folded into another (KR_PHOTO_TAG_RENAMED) opens the one
    // that took over, and the address takes its key.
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

// ----------------------------------------------------------------------
// Slideshow (see "Slideshow" at the top)
// ----------------------------------------------------------------------

/** The slideshow's own filters: the subject, and the place when the place
    filter is one region (the slideshow's place= takes a single region name,
    so a town or a country leaves it showing every place). */
function slideshowFilters() {
    var node = placeNodes[activePlace];
    return {
        // The slideshow knows the stored subjects only, not a season's.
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

// ----------------------------------------------------------------------
// Filters
// ----------------------------------------------------------------------

// A tile has a subject when any of its edits has it.
function hasTag(filename, cat) {
    var wanted = (CATEGORIES[cat] && CATEGORIES[cat].tags) || [cat];
    return editsFor(stemOf(filename)).some(function(stem) {
        return (photoTags[stem] || []).some(function(tag) { return wanted.indexOf(tag) !== -1; });
    });
}

/**
 * Whether a tile passes the filters, leaving one out when asked: each row
 * counts what the others leave, so its counts are what a click on it
 * would show.
 */
function passes(filename, skip) {
    return (skip === 'cat' || activeCat === '*' || hasTag(filename, activeCat)) &&
        (skip === 'place' || inPlace(filename, activePlace)) &&
        (skip === 'shape' || inShape(filename, activeShape)) &&
        (skip === 'colour' || inColour(filename, activeColour)) &&
        (!activeBest || editsFor(stemOf(filename)).some(function(stem) { return photoPicks[stem]; }));
}

/** A fresh copy of a filter row, since renderFilterBar binds its clicks
    to the element it is given and every row is drawn again on a change. */
function freshRow(id) {
    var row = document.getElementById(id);
    if (!row) return null;
    var fresh = row.cloneNode(false);
    row.parentNode.replaceChild(fresh, row);
    return fresh;
}

/** Whether keyboard focus is inside the element with this id. */
function focusIn(id) {
    var el = document.getElementById(id);
    return !!el && el.contains(document.activeElement);
}

/** After a redraw, keyboard focus goes back to the row's pressed button
    (or its reset), not to <body>. */
function refocusRow(row, hadFocus) {
    if (!hadFocus) return;
    var target = row.querySelector('button[aria-pressed="true"]');
    if (target) target.focus({ preventScroll: true });
}

/**
 * The subject row: counted in tiles, as the view is (a group counts once
 * for a subject any of its edits has), and only the subjects the other
 * filters leave, plus the one pressed, so every pill narrows the grid to
 * something.
 */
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

// The bar's setActive reports back through onChange; when the page itself
// is choosing the filter (a deep link), that echo is not a click.
function setBarQuietly(keys) {
    quietFilter = true;
    try { filterBar.setActive(keys); } finally { quietFilter = false; }
}

/** A reader's filter change: morph to the new set and note it in the URL. */
function filterGallery(cat) {
    writeUrl({ tag: cat === '*' ? null : cat, photo: null });
    var container = document.getElementById('gallery-grid');
    krGalleryMorph(container, function() { applyFilter(cat); });
}

/* Rebuild the grid from the filtered list, batched: no force-loading the
   whole archive to hide most of it. The subject, the place, the
   orientation and the colour narrow it together, and every row is drawn
   again with counts for the new view. */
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

// ----------------------------------------------------------------------
// Filter toggles
// ----------------------------------------------------------------------

/*
 * The rows start closed: a line of toggles (Subject, Place, Orientation,
 * Colour), each naming the filter in force, opens its row below it. One row is
 * open at a time, so the panel is never more than two lines; a click on
 * the open row's toggle closes it. A filter stays in force with its row
 * closed (a ?tag= link arrives that way), and its toggle says so.
 */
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
        // A row drawn while closed had no width to scroll its pressed
        // pill into view by; it has one now.
        if (open && typeof krRevealPressed === 'function') krRevealPressed(row);
    });
}

/** The Best of button: pressed, only the picks are left. */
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

/** Each toggle names the filter in force; one that narrows the grid is
    marked, so a closed panel still says the grid is filtered. */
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
    // The count beside the toggles is for the eye; the live counter under
    // the grid is the one a screen reader hears.
    var shown = document.getElementById('gallery-shown-count');
    if (shown) shown.textContent = galleryView.length + (galleryView.length === 1 ? ' photo' : ' photos');
}

/**
 * Reset, at the end of the toggles' line while any filter is in force:
 * every filter off at once, the open row left open. The button leaves
 * with the filters, so keyboard focus moves to the first toggle rather
 * than falling to <body>.
 */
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
    // On a phone the toggles' line can be wider than the screen and
    // scrolls sideways (style.css §09): a toggle that is set stays in
    // view. The line's own scroll, never the page's.
    var line = btn.parentNode.getBoundingClientRect(), r = btn.getBoundingClientRect();
    if (r.width && (r.right > line.right || r.left < line.left)) {
        btn.parentNode.scrollLeft += r.right > line.right ? r.right - line.right + 8 : r.left - line.left - 8;
    }
}

// ----------------------------------------------------------------------
// Order
// ----------------------------------------------------------------------

var ORDERS = {
    newest: { label: 'Newest', value: 'Newest' },
    oldest: { label: 'Oldest', value: 'Oldest' },
    shuffle: { label: 'Shuffle', value: 'Shuffled' }
};

/** A small seeded generator (mulberry32): the same seed, the same sequence. */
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

/** Every frame in the order chosen. The filters keep this order, so a
    frame's neighbours are the same with or without a filter in force. */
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

/** The Order row: three pills with fixed labels, one pressed, and while
    shuffled a button that draws a new sequence. */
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

/** A reader's order change; `reseed` draws a new shuffle. */
function setOrder(key, reseed) {
    if (!ORDERS[key] || (key === activeOrder && !reseed)) return;
    activeOrder = key;
    if (key === 'shuffle') shuffleSeed = reseed ? newSeed() : loadSeed();
    writeUrl({ order: key === 'newest' ? null : key, photo: null });
    var container = document.getElementById('gallery-grid');
    krGalleryMorph(container, function() { applyFilter(activeCat); });
}

// ----------------------------------------------------------------------
// Orientation
// ----------------------------------------------------------------------

// Frames by shape, from photo-dims.json: within SQUARE_SLACK of 1:1 is
// square. A group is in a shape when any of its edits is (a crop can
// change it).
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

/** A reader's orientation change. */
function filterByShape(key) {
    activeShape = SHAPES[key] ? key : '';
    writeUrl({ shape: activeShape || null, photo: null });
    var container = document.getElementById('gallery-grid');
    krGalleryMorph(container, function() { applyFilter(activeCat); });
}

// ----------------------------------------------------------------------
// Colour
// ----------------------------------------------------------------------

// The colour families of data/photo-colours.json, in its order (round the
// hue circle, then brown), each with the name its pill carries. A frame
// has one family, its main colour by its pixels
// (.github/scripts/generate_photo_colours.py), or none: the black and
// white frames, which the B&W subject finds, and the nearly grey. A group
// is in a family when any of its edits is, and shows that edit (faceOf).
var COLOURS = {
    red: 'Red', orange: 'Orange', yellow: 'Yellow', green: 'Green', teal: 'Teal',
    blue: 'Blue', purple: 'Purple', pink: 'Pink', brown: 'Brown'
};

function inColour(filename, colour) {
    if (!colour) return true;
    return editsFor(stemOf(filename)).some(function(stem) { return photoColour[stem] === colour; });
}

/** The colour row: a pill for each family the other filters leave any
    photograph of, with its swatch and its name. The swatch is decoration
    (.kr-hue, style.css §09); the name is the button's text, so
    nothing is said by colour alone. No count in the pill, unlike the
    other rows: with one the nine took two lines. */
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

/** A reader's colour change. */
function filterByColour(key) {
    activeColour = COLOURS[key] ? key : '';
    writeUrl({ colour: activeColour || null, photo: null });
    var container = document.getElementById('gallery-grid');
    krGalleryMorph(container, function() { applyFilter(activeCat); });
}

// ----------------------------------------------------------------------
// Places
// ----------------------------------------------------------------------

/*
 * The place filter walks the regions' paths in photo-locations.json:
 * country, then town, then a place within the town ("path": ["Scotland",
 * "Stirling", "Stirling Castle"]), with the state between country and
 * town in the United States (["United States", "Michigan", "Ann Arbor"]).
 * The tree takes paths of any depth. Any level filters: Scotland is every
 * frame under it, Stirling the town and the places in it, Stirling Castle
 * the castle alone. The row lists one level at a time, behind an "Anywhere
 * in ..." button for the level itself: choosing a place with places inside
 * it opens its level, choosing one without keeps the row where it is with
 * that place pressed. The trail above the row climbs back up. A node's key
 * is its path in slugs joined by dots (?place=scotland.stirling), which
 * the address keeps as it is.
 */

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
        if (node === placeTree) return;      // a region with no path stays off the filter
        node.regions.push(region.name);
        (region.photos || []).forEach(function(stem) { placeKeyOf[String(stem)] = node.key; });
    });
}

// A tile is in a place when any of its edits was taken there or anywhere
// inside it.
function inPlace(filename, key) {
    if (!key) return true;
    return editsFor(stemOf(filename)).some(function(stem) {
        var at = placeKeyOf[stem];
        return !!at && (at === key || at.indexOf(key + '.') === 0);
    });
}

/** "the United States", "Scotland": a place's name after "in" or "from". */
function placeName(node) {
    return /^United /.test(node.name) ? 'the ' + node.name : node.name;
}

/** Tiles under the other filters in each place, every level counted. */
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

/**
 * Draw the place row for the place chosen: its trail, and the level it
 * belongs to. Redrawn on every filter change (the counts follow the
 * subject), into a new row each time, since renderFilterBar binds its
 * clicks to the element it is given. Keyboard focus inside the row stays
 * on the button for the place now chosen.
 */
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

/** A reader's place change (a row button or a crumb). */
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

/**
 * A filter change is a same-document view transition. Every tile on
 * screen is named after its photo, so a frame that survives the filter
 * slides to its new row while the rest fade; the browser matches old
 * and new by name and draws the in-between. Names are set only for the
 * duration, because a page-wide name lingering on 24 tiles would join
 * every later navigation as well.
 */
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

// ----------------------------------------------------------------------
// By the numbers (see "By the numbers" at the top)
// ----------------------------------------------------------------------

// The bands a focal length (as marked on the lens, in mm) and an f-number
// are counted in: [label, the value a band stops short of].
var FOCAL_BANDS = [['Under 35mm', 35], ['35 to 70mm', 71], ['71 to 135mm', 136], ['Over 135mm', Infinity]];
var APERTURE_BANDS = [['Up to f/2.8', 2.9], ['f/3.2 to f/5.6', 5.7], ['f/6.3 to f/11', 11.1], ['f/13 and up', Infinity]];
var LENSES_SHOWN = 5;

/** [[label, count]] of `values` over `bands`. */
function countBands(values, bands) {
    return bands.map(function(band, i) {
        return [band[0], values.filter(function(v) {
            return v < band[1] && (!i || v >= bands[i - 1][1]);
        }).length];
    });
}

/** [[value, count]] of `values`, the most frequent first. */
function countValues(values) {
    var counts = {};
    values.forEach(function(v) { counts[v] = (counts[v] || 0) + 1; });
    return Object.keys(counts).map(function(k) { return [k, counts[k]]; })
        .sort(function(a, b) { return b[1] - a[1] || a[0].localeCompare(b[0]); });
}

/** Rows of [label, count] as a list, each with a bar as long as its share
    of the largest. The bar is decoration; the count is in the words. */
function shotRows(rows) {
    var top = Math.max.apply(null, rows.map(function(r) { return r[1]; })) || 1;
    return '<ul class="kr-shot">' + rows.map(function(r) {
        return '<li><span>' + krEscapeHtml(r[0]) + '</span><span aria-hidden="true"><span class="kr-shot__bar" style="width:' +
            (r[1] ? Math.max(3, Math.round(100 * r[1] / top)) : 0) + '%"></span></span><span>' + r[1] +
            '<span class="kr-sr-only">' + (r[1] === 1 ? ' frame' : ' frames') + '</span></span></li>';
    }).join('') + '</ul>';
}

/**
 * The three figures, as the reading page draws its own (.kr-figure, a
 * label, a figure, a line of words), each over a short bar list. Bar
 * widths are inline: they are the data.
 */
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

// ----------------------------------------------------------------------
// Justified rows
// ----------------------------------------------------------------------

/**
 * Pack aspect ratios into rows that fill `width`. Pure arithmetic, so the
 * same function lays out the tiles on screen and predicts the height of
 * frames that are not in the DOM yet (reserveGridHeight).
 *
 * A row closes once its frames, at the target height, would fill the
 * width, and never before it has two frames. The final row keeps the
 * target height rather than stretching, unless it is nearly full, so a
 * lone portrait at the end of a filter never becomes a mural.
 *
 * Returns [{ start, count, height, loose }].
 */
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

// See "Layout" at the top for why this is floor(getBoundingClientRect).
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

/**
 * Hold open the height of every frame scrolling will load on its own
 * (see "Batches" at the top). Rows already on screen are the first rows
 * of this same packing, so the reservation is never shorter than the
 * grid. An empty view reserves nothing, which also releases the
 * stylesheet's placeholder height for a grid still waiting for data.
 */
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

// Relayout when the grid's width changes for any reason: a window resize,
// but also the scrollbar arriving as the page grows, which narrows the
// grid without resizing the window. Straight from the observer, so the
// new rows are in place before that frame paints.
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

// ----------------------------------------------------------------------
// Tiles and batches
// ----------------------------------------------------------------------

/** The link's name and caption for the edit `stem` of a tile with `count`
    edits: the number, New, how many edits, the subjects, the place and
    the credit for anyone else's work in the frame. */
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
    // Sharp on a high-density screen: the tile's 800px double at 2x.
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
    // data-stem names the photograph (the group), data-face the edit shown.
    col.setAttribute('data-stem', lead);
    col.setAttribute('data-face', stem);

    var wrapper = document.createElement('div');
    wrapper.className = 'single-portfolio-content';

    var isNew = edits.some(krIsNewPhoto);
    var link = document.createElement('a');
    link.className = 'portfolio-img';
    link.href = KR_RELEASE + stem + '.png';
    describeLink(link, stem, edits.length);

    // The link carries the name, so the picture inside it is decorative.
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
    // The newest set (KR_NEW_PHOTOS) wears the "New" badge; the link's
    // name already says it, so the badge itself is hidden from readers.
    if (isNew) {
        var badge = document.createElement('span');
        badge.className = 'kr-new-badge';
        badge.setAttribute('aria-hidden', 'true');
        badge.textContent = 'New';
        wrapper.appendChild(badge);
    }
    // A photograph with more than one edit says how many, and shows the
    // others while hovered (see "Edits" at the top). The link's name
    // already gives the count, so the chip is hidden from readers.
    if (edits.length > 1) {
        wrapper.classList.add('kr-has-edits');
        var chip = document.createElement('span');
        chip.className = 'kr-tile-edits';
        chip.setAttribute('aria-hidden', 'true');
        chip.textContent = edits.length + ' edits';
        wrapper.appendChild(chip);
        bindEditCycle(wrapper, col);
    }
    // A placed frame gets a small globe in its corner on hover, turned
    // to where the photograph was taken (js/covers-site.js, gallery:globe).
    // The column is the host; the badge is only where the canvas goes.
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

/**
 * With a mouse over a tile that has edits, fade the next edit in over the
 * shown one after EDIT_FIRST_MS and step on every EDIT_STEP_MS; leaving
 * puts the shown edit back. The chip counts along ("Edit 2 of 3"). Mouse
 * only: a tap opens the photograph, and its Edit buttons are the way
 * through on a touch screen or a keyboard. The fade is the stylesheet's,
 * and goes under reduced motion; the swap itself stays, since it only
 * runs while the pointer is held there.
 */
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

/**
 * Make `stem` the edit a tile shows: its thumbnail, the full frame its
 * link opens, its name and caption. The lightbox calls this when an Edit
 * button is pressed, and a ?photo= deep link before it opens, so the tile
 * under the lightbox always matches the frame on screen. A re-edit can be
 * cropped differently, so the rows are laid out again.
 */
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

/**
 * Where a batch that would stop at `end` should stop instead, so that it
 * ends on a full row. Rows do not care about batches: cut at frame 24 and
 * the grid ends on a stub, a lone frame at the target height, until the
 * next batch arrives and packs it into a row. Carrying the batch on to
 * the end of the row it cuts through keeps the lower edge straight, so
 * only the last row of the whole view is ever short. packRows works from
 * the first frame forward, so packing the whole view gives exactly the
 * rows layoutJustified will draw. The whole view rather than a few frames
 * past the cut: it is arithmetic on a few hundred numbers, and it needs
 * no guess at how many narrow portraits a wide row can hold.
 */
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

/** Append the next batch. `silent` skips the counter (a deep link paging). */
function loadMoreImages(silent) {
    var container = document.getElementById('gallery-grid');
    if (!container) return;

    var end = rowAlignedEnd(Math.min(galleryIndex + BATCH_SIZE, galleryView.length));
    var batch = document.createDocumentFragment();
    for (var i = galleryIndex; i < end; i++) batch.appendChild(buildTile(galleryView[i]));
    container.appendChild(batch);
    galleryIndex = end;

    // Sizes come from photo-dims.json, so the new batch can be laid out
    // now rather than after its images arrive.
    layoutJustified();
    if (!silent) updateCounter();
    // The reader may already be past the new last tile too (a jump into
    // the reserve), in which case the next frame loads the next batch.
    queueAutoLoad();

    var btn = document.getElementById('load-more-btn');
    if (btn) btn.hidden = galleryIndex >= galleryView.length;
}

/**
 * Scrolling loads the next batch while the last tile is within
 * AUTO_LOAD_MARGIN of the viewport's lower edge or anywhere above it: a
 * reader who drags the scrollbar or presses End lands below it, and the
 * reserved rows should fill in behind them. Only up to AUTO_LOAD_LIMIT;
 * after that it is the button's job.
 *
 * A position test on scroll, not an IntersectionObserver on the tile.
 * An observer reports only a change of state, and a jump (End without
 * smooth scrolling, a dragged scrollbar, a restored scroll position, a
 * wheel that moves thousands of pixels a notch) can carry the tile from
 * below the margin to above the viewport between two frames. It is
 * never seen intersecting, nothing fires, and the reserve stays blank
 * with the counter and Load More thousands of pixels further down. The
 * test runs at most once a frame, and returns at once past the limit.
 */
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

// ----------------------------------------------------------------------
// Lightbox
// ----------------------------------------------------------------------

/**
 * Add tiles to the open set (see "The lightbox's set" at the top): the
 * next batch when the viewer is near the last frame the set holds, or
 * with `all`, the rest of the view. The new tiles go into the grid as a
 * batch always does, so closing the lightbox morphs back into a real
 * tile, and onto the set in grid order. True when the set grew.
 */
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

// One frame of the set: the tile's link, which holds its address and the
// words the caption and the announcement take.
function setItem(link) {
    return { src: link.getAttribute('href'), el: link };
}

// The caption of the frame on screen: its words, number, place, Copy link
// and the exposure line, then the Edit buttons.
function captionFor(item) {
    var stem = stemOf(item.src);
    return window.krLightboxCaption({
        text: item.el.getAttribute('data-caption') || '',
        stem: stem,
        place: item.el.getAttribute('data-place') || '',
        url: galleryHref({ photo: stem }),
        // The edit on screen, so each edit of a photograph
        // gives its own exposure, or none.
        exif: photoExif[stem]
    }) + editButtons(stem);
}

/**
 * Open the lightbox on the tile `link`. The set is the tiles the grid
 * holds now, so batches and filters need no rebinding, and it grows as the
 * viewer pages (growSet).
 */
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
        // Counts the whole view, not the tiles loaded so far.
        counter: function(box) { return (box.index + 1) + ' of ' + galleryView.length; },
        on: {
            open: function(box) {
                // The lightbox wraps from the first frame to the last item
                // it holds, which is only the last tile loaded so far.
                // Every way back (the arrow, the key, a swipe) calls
                // prev(), so this one override covers them.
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
            // A frame that cannot load must not leave the ghost over the message.
            error: function(box) { krLightboxMorph.change(box); },
            load: function(box) { krLightboxMorph.settle(box); },
            change: function(box) {
                growSet(box);
                krLightboxMorph.change(box);
                krLightboxStrip.sync(box);
                writeUrl({ photo: stemOf(box.item().src) });
            },
            beforeclose: function(box) {
                // Focus goes back to the tile of the frame on screen, not
                // the one first clicked: the viewer may have paged far from
                // it, and the morph has just shrunk into this one.
                var el = box.item() && box.item().el;
                if (el && el.isConnected) box.returnFocus = el;
                krLightboxMorph.close(box);
            },
            close: function() {
                krLightboxMorph.kill();
                krLightboxStrip.close();
                writeUrl({ photo: null });
                // Batches the set loaded went in silently.
                updateCounter();
            }
        }
    });
}

/**
 * One delegated click handler on the grid, made once. A click with a
 * modifier key is left to the browser, which opens the frame in a new tab.
 */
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

/**
 * The caption's Edit buttons, one per edit of the photograph on screen,
 * the one shown pressed. A fixed label with aria-pressed, as the filter
 * pills are. Nothing for a photograph with one edit.
 */
function editButtons(stem) {
    var edits = editsFor(groupOf[stem] || stem);
    if (edits.length < 2) return '';
    return ' <span class="kr-lightbox-edits" role="group" aria-label="Edits of this photograph">' +
        edits.map(function(s, i) {
            return '<button type="button" class="kr-lightbox-edit" data-edit="' + krEscapeHtml(s) +
                '" aria-pressed="' + (s === stem) + '">Edit ' + (i + 1) + '</button>';
        }).join('') + '</span>';
}

/**
 * An Edit button: show that edit in place. The tile takes it as its face
 * first (setTileFace), so the preview lightbox.js shows while the full
 * frame loads is the right thumbnail; then the item's source changes and
 * the lightbox draws it again, which also runs the change handler (the
 * address, the filmstrip, the reader's announcement). Focus returns to
 * the pressed button, which the redraw replaced.
 */
function showEdit(stem) {
    var lb = window.krLightbox && krLightbox.current;
    var item = lb && lb.isOpen ? lb.item() : null;
    if (!item || stemOf(item.src) === stem) return;
    setTileFace(item.el, stem);
    item.src = KR_RELEASE + stem + '.png';
    lb.refresh();
    // The filmstrip drew its thumbnails from the tiles when it opened.
    krLightboxStrip.open(lb);
    var edits = editsFor(groupOf[stem] || stem);
    lb.announce('Edit ' + (edits.indexOf(stem) + 1) + ' of ' + edits.length);
    // The redraw took the pressed button away with the old caption, and
    // the new one is hidden until the lightbox knows the frame's size, so
    // keep trying for a moment.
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

/**
 * ?photo=<stem>: load batches until the frame is in the grid, bring its
 * tile on screen, and open it from there, so the lightbox grows out of
 * the tile the way a click would. A frame outside the ?tag= filter drops
 * the filters; an unknown stem is dropped from the address.
 */
function openFromUrl() {
    var stem = readParam('photo');
    if (!stem) return;
    // Any edit's number opens its photograph's tile, showing that edit.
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
    // Focus first, so closing the lightbox hands focus back to this tile.
    link.focus({ preventScroll: true });
    var img = link.querySelector('img');
    var opened = false;
    function go() {
        if (opened) return;
        opened = true;
        openLightbox(grid, link);
    }
    // The morph flies the thumbnail itself, so let it arrive first (it is
    // lazy, and was off screen a moment ago), but not for long.
    if (!img || (img.complete && img.naturalWidth)) { go(); return; }
    img.loading = 'eager';
    img.addEventListener('load', go);
    img.addEventListener('error', go);
    setTimeout(go, THUMB_WAIT_MS);
}


/**
 * Lightbox morph. The lightbox fades; this grows the thumbnail you
 * clicked into the full frame instead, and shrinks it back on close.
 *
 * A ghost <img> (the thumbnail's own source, so it is already decoded)
 * is fixed over the tile, inside the dialog so it sits in the top layer
 * with it, then animated to where the full image will sit. That box is
 * predicted from photo-dims.json and the stage's own paddings, because
 * the full frame comes from the photos release and can take a moment. As
 * soon as the frame's size is known (the lightbox's size event, long
 * before a large PNG has finished) the ghost is nudged to the real box and
 * faded out over the lightbox's own image, which shows the same thumbnail
 * until the full frame has arrived (the preview in lightbox.js), so
 * nothing grey ever shows between the two. Closing does the same in
 * reverse, aimed at whichever tile matches the frame on screen (the
 * viewer may have paged through). Off under reduced motion.
 */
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
    // Where the picture will sit: the frame fitted to the stage's content
    // box, less the caption's row, the two centred together as the
    // figure is. The caption is measured as it stands, which is a guess
    // until the picture's own width is known; settle() corrects it.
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
        // A frame whose size never arrives (offline, a missing release
        // file) must not leave the viewer staring at a ghost: hand over to
        // the lightbox's own spinner or error message after a while.
        setTimeout(function() { if (ghost === g) { kill(); reveal(lb); } }, 5000);
    }
    // The frame's size is known (or the ghost has landed): match the real
    // box, then hand over to the lightbox's own image. The size is known a
    // moment before the figure is laid out, so a box not laid out yet is
    // measured again on the next frames.
    function settle(lb, tries) {
        if (!ghost) { reveal(lb); return; }
        var img = lb.img;
        if (!img || !img.naturalWidth || anim) return;   // still travelling, or no size yet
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
        // The viewer may have paged well past the tile they opened.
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


/**
 * Lightbox filmstrip. Every frame in the set as a thumbnail along the
 * bottom of the lightbox, the current one ringed, so a viewer can see
 * where they are and jump. Thumbnails are the tiles' own images, already
 * decoded. Only where there is room for it: two or more frames, a wide
 * enough viewport, and a tall enough one that the frame does not lose
 * more than a strip's worth of height.
 */
var krLightboxStrip = (function() {
    var strip = null;
    var builtFor = 0;    // how many frames the set held when the strip was built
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
        // A rebuild (the set grew) keeps a keyboard user's place in it.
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
        // One Tab stop: see "roving" below.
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
    // The strip is one Tab stop: the current frame's button takes it and
    // the rest are reached by Left and Right (Home and End for the ends),
    // which move focus along the strip without changing the frame; Enter or
    // Space shows the frame focused. The key stops here, so the viewer's
    // own Left and Right (which page the frame) act only when focus is
    // elsewhere in the dialog.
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
    // Ring the current frame and bring it to the middle of the strip:
    // smoothly as the viewer pages, at once when the strip was just
    // rebuilt (it would otherwise glide in from the first frame) or under
    // reduced motion. Returns the current frame's button.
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
    // A frame changed: ring it, or rebuild the strip when the set has grown
    // since it was drawn (growSet). Nothing before open() has built one.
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
