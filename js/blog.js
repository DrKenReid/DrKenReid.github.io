/**
 * Blog listing (blog.html): search, a faceted filter panel, sorting,
 * two layouts (cards a page at a time, or every post as a list) and the
 * "Start here" band, all over data/posts.json.
 *
 * STATE MODEL
 *   Everything a reader can change is one of the variables at the top of
 *   the closure below: searchQuery, activeTags, activeLengths, facetStates,
 *   seriesMode, sortKey/sortDir, view and currentPage. Controls never keep
 *   state of their own that the list reads back; each click changes a
 *   variable, then the same three steps follow: resync the controls that
 *   depend on it, syncUrl(), renderPosts(). renderPosts()
 *   draws the grid from state alone, so any mix of controls and a deep
 *   link produce the same page.
 *
 *   The groups combine as the panel reads: buttons within a group are
 *   OR'd, the groups are AND'd, search narrows further.
 *
 * SEARCH
 *   Every word typed must start a word in the post's title, summary,
 *   topics or series name, or in the distinctive words of its text
 *   (krListMatches, krPostSearchTexts): "log" no longer finds every
 *   "blog", and "wellness" finds the parts of Wellness From the Science.
 *   The words of the text (data/search-words.json) are fetched when the
 *   search box first takes focus, or at once for a link that arrives with
 *   a search (?q=), and the list is searched again when they arrive; until
 *   then, and if the file does not load, the search reads the rest. The
 *   listing is in date order whatever matched, so a post found only by its
 *   text sits among the others by date. A search or filter that leaves nothing offers the
 *   ways on instead of a dead end (krListEmpty): the series pages the
 *   words name, Clear search, Clear all filters, and the whole-site
 *   search on the same words.
 *
 * ARRIVING FILTERED
 *   A link with filters on (a post's tag chip, a hobby page's "See all")
 *   opens the Filter panel, leads the Topic row with the chosen tag
 *   (renderFilterBar's setActive), scrolls each phone-width row to its
 *   pressed pill (krRevealPressed) and names the filters in the count
 *   above the cards (filterWords), so a short list never passes for the
 *   whole blog.
 *
 * WHEN posts.json FAILS
 *   The grid says so, with a Try again link, over the page's own no-script
 *   list of every post (krLoadFailed), rather than holding a screen of
 *   nothing. The baked cards (below) stay, and the list holds the posts
 *   after them.
 *
 * SERIES
 *   The listing does not filter by a named series: each series has a page
 *   of its own (series-<slug>.html) with an introduction and every part in
 *   order, and a grid filtered to the same posts was a worse copy of it.
 *   The listing sends readers there instead: a card's "Part 3 · Everyday
 *   Ethics" label links to its series page (addSeriesChip), the toolbar
 *   links to the series index, and the "Read in order" band under the grid
 *   (written into blog.html by generate_series_band.py, hidden here while
 *   the list is narrowed) puts three longer series in front of a reader
 *   who has scrolled past a page of posts. The Filter panel keeps "In a
 *   series" and "Standalone".
 *
 * LAYOUTS
 *   Cards is the mosaic, POSTS_PER_PAGE to a page. List is the archive:
 *   every post the search and filters leave, one line each (date, title,
 *   its series and part, "Live" for a post with a demo, minutes, and
 *   "Read" for one this reader has finished: krHasRead), with a heading
 *   per year while the sort is by date. It has no pages: the
 *   point of it is to see the whole run at once, and a line is cheap. The
 *   toolbar's "Type: Cards" toggle opens a panel holding the Cards / List
 *   pair (fixed labels with aria-pressed), and names the one in force.
 *
 * BAKED CARDS
 *   blog.html carries the first posts of the default view (page 1, Cards,
 *   no filter, newest first) as markup in #blog-grid, written by
 *   generate_listing_fallback.py, so the page paints them before this
 *   script and posts.json have arrived. The first renderPosts() adopts
 *   them when they are what that render would draw (same posts in the
 *   same order, adoptBakedCards): they stay in the DOM, get the parts that
 *   depend on the day and the reader (the "New" badge, the "Read" mark),
 *   the cover glow, and the rest of the page's cards follow them. Any
 *   other state replaces them. A script in blog.html clears them before
 *   paint when the address names a non-default state, so they are never
 *   seen by a reader who asked for another list.
 *
 * START HERE
 *   Four posts chosen by hand, in blog.html's own markup (under the
 *   grid and its pager) so they read without script, as a list.
 *   fillStartHere() replaces the list with the site's post cards
 *   (createBlogCardElement), each with its reason as the chip on its
 *   cover, and drops a pick whose post is gone. Like the series band
 *   under it, the band is about the blog as a whole, so it shows only
 *   on the first page of the unfiltered listing.
 *
 * URL KEYS (syncUrl writes them, readStateFromUrl reads them back)
 *   q       search text                     ?q=annealing
 *   tag     topics, comma-separated         ?tag=books,ai
 *   len     LENGTH_BUCKETS keys             ?len=short,long
 *   only    TRI_FACETS keys to require      ?only=interactive
 *   not     TRI_FACETS keys to exclude      ?not=code
 *   in      'series' or 'standalone'        ?in=standalone
 *   series  not state: a link from when the listing filtered by series
 *           (?series=Algorithms%2C%20Live) goes on to that series' page
 *           (forwardSeriesLink)
 *   sort    SORT_OPTIONS key                ?sort=title
 *   dir     'asc' or 'desc'                 ?dir=asc
 *   view    'list' for the archive layout   ?view=list
 *   page    1-based page number             ?page=3
 *   A key at its default is left out, so the unfiltered listing is plain
 *   /blog.html. series.html uses tag, has, sort and dir the same way.
 *
 * VALIDATION
 *   Every value read from the URL is checked against what the corpus
 *   offers today (a tag some post carries, a bucket, facet or sort that
 *   exists, a series with at least one part). Anything else is dropped
 *   rather than obeyed, so a stale or hand-edited link opens a wider list,
 *   never an empty one. ?len=quick, say, is ignored: the key is 'short'.
 *   Once the first render has clamped the page number, syncUrl() writes
 *   what was kept back to the address bar, so a link copied from it is
 *   always one the page understands.
 *
 * WHY replaceState
 *   The query string is there so a narrowed list survives a reload and
 *   can be bookmarked or shared, not to make each click a step in the
 *   history. With four filter groups a pushState per click buried the
 *   page the reader came from under a stack of near-identical URLs, and
 *   Back stopped meaning "leave the blog".
 *
 * LENGTH_BUCKETS
 *   Reading-time bands for the Length group, read from posts.json's
 *   readMinutes (generate_read_times.py, 220 words a minute). The edges
 *   follow the corpus rather than round numbers; see the constant.
 *
 * FOCUS
 *   A control the reader presses keeps focus: the sort buttons are updated
 *   in place (krSortPanel), filter buttons resync rather than rebuild, and
 *   the two controls that do vanish hand focus on (Clear all filters to
 *   the Filter toggle, a page button to the result count, see
 *   krRenderListPagination).
 *
 * GLOBALS
 *   Only initBlog(), which blog.html calls once shared-components.js has
 *   loaded. The rest is private to the closure. It leans on these from
 *   shared-components.js: loadBlogPosts, krFetchJson, createBlogCardElement,
 *   krInitTogglePanels, krBuildListSearchBox,
 *   krUpdateSearchCounter, krRenderListPagination, krParsePostDate,
 *   postSeriesList, postSeriesEntry, seriesPageHref, krListMatches,
 *   krPostSearchTexts, krLoadSearchWords, krListEmpty, krLoadFailed, krNoscriptMarkup,
 *   krGlowHost, krMarkNewPost, krMarkReadCards, krArmPostPrerender,
 *   krLoadReader, DEFAULT_POST_IMAGE and
 *   the panel parts krFacetRow, krFacetButton,
 *   krCountLabel, krSetPressed, krEscapeHtml, krReadMap, krHasRead,
 *   KR_READ_MARK, krClearRow, krTagFacetRow, krSortPanel,
 *   krSortOption, krSortFromUrl, krSortToUrl, krToolbarLabels,
 *   krRevealPressed and krUrlList, which series-index.js shares.
 */
(function() {
	'use strict';

	var allPosts = [];
	var activeTags = [];
	var activeLengths = [];
	var seriesMode = '';        // '' | 'series' | 'standalone'
	var facetStates = {};       // tri-state facet key -> '' | 'only' | 'exclude'
	var sortKey = 'date';
	var sortDir = -1;
	var popularViews = {};
	var searchQuery = '';
	var view = 'cards';         // 'cards' | 'list'
	var currentPage = 1;
	var POSTS_PER_PAGE = 9;
	var tagFilterBar = null;
	var clearRow = null;        // krClearRow handle for the current panel
	var toolbar = null;         // krInitTogglePanels handle
	var firstRender = true;     // the first draw may adopt the baked cards

	// Reading-time bands. Boundaries follow the shape of the corpus rather
	// than round numbers: the three bands hold roughly a fifth, two fifths
	// and two fifths of the posts.
	var LENGTH_BUCKETS = [
		{ key: 'short', label: 'Quick read', hint: 'under 7 minutes', max: 6 },
		{ key: 'medium', label: 'Coffee break', hint: '7 to 11 minutes', max: 11 },
		{ key: 'long', label: 'Deep dive', hint: '12 minutes or more', max: Infinity }
	];

	// Facets a reader may want to seek out OR avoid, so each button cycles
	// off -> only -> exclude rather than toggling. Keys match the flags
	// .github/scripts/generate_post_facets.py writes into posts.json.
	// `only` and `exclude` are how the result count names those states
	// (filterWords).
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

	// Variable column widths matching the template's alternating masonry
	// pattern. Groups of 9 fill 3 rows: large-small-small / small-small-large /
	// small-large-small. Which tile reads as a lead (a Lora title) is decided
	// in CSS by the tile's own width, not by these classes, so the lead
	// treatment follows the tile at every breakpoint.
	var MASONRY_COLUMNS = [
		'col-12 col-lg-6',          // 0: large (left)
		'col-12 col-sm-6 col-lg-3', // 1: small
		'col-12 col-sm-6 col-lg-3', // 2: small
		'col-12 col-sm-6 col-lg-3', // 3: small
		'col-12 col-sm-6 col-lg-3', // 4: small
		'col-12 col-lg-6',          // 5: large (right)
		'col-12 col-lg-3',          // 6: small
		'col-12 col-lg-6',          // 7: large (center)
		'col-12 col-lg-3'           // 8: small
	];

	// That pattern assumes a full page. A handful of matches is ordinary once
	// several filters are on, and the pattern would strand a half-width card
	// beside an empty half-row, so short pages get an even split instead.
	var SHORT_PAGE_COLUMNS = {
		1: ['col-12 col-lg-8 mx-auto'],
		2: ['col-12 col-lg-6', 'col-12 col-lg-6'],
		3: ['col-12 col-md-4', 'col-12 col-md-4', 'col-12 col-md-4'],
		4: ['col-12 col-sm-6', 'col-12 col-sm-6', 'col-12 col-sm-6', 'col-12 col-sm-6']
	};

	function initBlog() {
		// aria-busy until the first draw: an empty grid is "still loading",
		// not "no posts", to assistive technology, and "false" is the one
		// signal that the listing has drawn whatever the filters leave (the
		// count stays empty on an unfiltered list), so tests wait on it.
		var grid = document.getElementById('blog-grid');
		if (grid) grid.setAttribute('aria-busy', 'true');
		// The same request the header and footer use (loadBlogPosts memoises it),
		// and a copy before sorting, because every caller shares the one array.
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
				// Building the panels fires their own change handlers, which
				// reset the page, so a deep-linked page is applied afterwards.
				currentPage = startPage;
				// Open the panel when the link arrived pre-filtered, so a short
				// list never looks like the whole blog (see ARRIVING FILTERED).
				if (activeFilterCount()) {
					toolbar.open('blog-filters');
					krRevealPressed(document.getElementById('blog-filters'));
				}
				renderPosts();
				if (searchQuery) loadSearchWords();
				// Write the validated state back once, after renderPosts has
				// clamped the page, so the address bar never shows a filter
				// that was dropped (see VALIDATION) or a page past the end.
				syncUrl();
				krFetchJson('data/popular.json').then(function(pop) {
					(Array.isArray(pop) ? pop : []).forEach(function(e) { popularViews[e.url] = e.views; });
					if (sortKey === 'popularity') renderPosts();
				}).catch(function() {});
			})
			.catch(function(e) {
				console.error('Failed to load posts:', e);
				// Baked cards stay: the plain list holds the posts after them.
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

	/**
	 * Fetches the words of the posts' text once, and searches again when
	 * they arrive if a search is waiting on them (see SEARCH).
	 */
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
			// Support /blog.html?q=term handoffs (e.g. from the 404 page's search box)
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

	/* ------------------------------------------------------------ the URL */

	/** Writes the current state into the query string (see WHY replaceState above). */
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

	/**
	 * Restores state from the query string, keeping only values the corpus
	 * offers (see VALIDATION above). Returns the page to open on.
	 */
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

	/* ---------------------------------------------------- old series links */

	/**
	 * A link from when the listing filtered by series (?series=<name>) goes
	 * to that series' own page, which lists the same parts in order under
	 * the introduction the grid never had. replace(), so Back skips the
	 * hop. A name no post carries is dropped like any other stale value
	 * (see VALIDATION): the listing opens and syncUrl() writes the address
	 * without it. True when the page is on its way out, so nothing is drawn.
	 */
	function forwardSeriesLink() {
		var name = new URLSearchParams(window.location.search).get('series');
		if (!name || !allPosts.some(function(p) { return postSeriesEntry(p, name); })) return false;
		window.location.replace(seriesPageHref(name));
		return true;
	}

	/* ------------------------------------------------------ filter panel */

	/**
	 * The filter panel is four independent groups: topic, length, format and
	 * series. Buttons within a group are OR'd, the groups are AND'd, so
	 * "ai" + "Quick read" means short AI posts rather than everything that is
	 * either one. Format buttons are tri-state (off / only / exclude) because
	 * a live demo or a wall of code is something a reader may want to avoid
	 * as readily as seek out.
	 */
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
		// aria-pressed has no value for "excluded", so the state lives in the
		// accessible name instead and the tooltip explains the next click.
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

	/** Every filter off. krClearRow then hands focus to the Filter toggle. */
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

	/** True when a post survives every facet group except the tag bar. */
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

	/* -------------------------------------------------------------- sort */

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

	/** Built once; krSortPanel updates its own buttons when one is pressed. */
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

	/* ------------------------------------------------------------ layout */

	/**
	 * The Cards / List pair in the Type panel: fixed labels, the pressed
	 * one is the layout, and the toolbar toggle names it ("Type: List").
	 */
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

	/**
	 * The archive: `posts` as one list, or a section per year (heading and
	 * count, then its list) while they are sorted by date. A row is the
	 * date, the title, and what there is to say about it in a few words:
	 * its series and part (a link to the series page), "Live" for a post
	 * with a demo, and its reading time.
	 */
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
					// The cards' titles are h2s under the page's h1, and so are the years.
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

	/**
	 * Start here: each item in blog.html names its post (data-post) and
	 * its reason (.kr-start__why). The list becomes a row of post cards,
	 * the reason on each cover where a series card has its part count;
	 * a pick whose post is no longer in posts.json is dropped, and the
	 * band with it if none is left.
	 */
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

	/** Shown on the first page of the unfiltered listing only (see START HERE). */
	function syncStartHere() {
		var band = document.getElementById('start-here');
		if (band) band.hidden = !isUnfiltered() || currentPage > 1;
	}

	/* ------------------------------------------------------------ render */

	function getFilteredPosts() {
		return sortPosts(allPosts.filter(function(p) {
			var matchesTag = activeTags.length === 0
				|| activeTags.some(function(t) { return (p.tags || []).indexOf(t) !== -1; });

			return matchesTag && krListMatches(searchQuery, krPostSearchTexts(p)) && matchesFacets(p);
		}));
	}

	/**
	 * The series whose names the search matches, for the empty state: with
	 * a filter on, a series can match while every one of its parts is
	 * filtered out, and its page is then the better answer.
	 */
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

	/**
	 * The baked cards (see BAKED CARDS), when this render is the one they
	 * were written for: the first, Cards, page 1, and every card in the
	 * grid is the one for the post in the same place of `pagePosts`.
	 * Anything else (the grid holds other markup, a card names another
	 * post, the page's posts.json has moved on) gives [], and the caller
	 * redraws the grid.
	 */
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
			// The builder's fallback cover; once, and a missing one must not
			// loop. A baked image may have failed before this ran, when its
			// error event had no listener to reach: that one is swapped now.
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
			// Out of every post, as the count with results says: passing
			// the empty list's own length left the search box reading
			// "0 of 0 posts" when filters alone emptied it.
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
			// The cards sit straight under the page's h1, so their titles are h2s.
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

		// Every card runs its post's own sketch on hover: js/live-covers.js
		// binds new cards by itself, and skips any post without one.
	}

	/**
	 * The post's one-line summary from posts.json, straight after the title
	 * so it is heard second. Every card gets it and CSS decides where it
	 * shows: only on a tile wide enough to be a lead (see "Overlay cards
	 * on the listing" in style.css §09). On a quarter-width tile there is
	 * no room beside the photograph, and there it is display: none, so it is
	 * not read out either. The overlay builder in shared-components.js emits
	 * no excerpt of its own, which is why it is added here.
	 */
	function addExcerpt(col, post) {
		var title = col.querySelector('.post-title');
		if (!post.excerpt || !title) return;
		var p = document.createElement('p');
		p.className = 'kr-card-excerpt';
		p.textContent = post.excerpt;
		title.insertAdjacentElement('afterend', p);
	}

	/**
	 * "Part 3 · Everyday Ethics" on a card whose post belongs to a series
	 * (its first, for a post in two), as a link to that series' page: the
	 * reader meets the series at the moment one of its parts has caught
	 * their eye, which is when "there is more of this, in order" is worth
	 * knowing.
	 *
	 * It goes in the card's text block, above the date, rather than on the
	 * photograph's corner where the series pages put theirs: the corner
	 * opposite is the topic chip, and with the series named in full the two
	 * collided on every quarter-width tile. The text block also sits above
	 * a running hover sketch, so the chip stays readable while one plays.
	 * It follows the title in source order, so the title is still heard
	 * first. The title's link is stretched over the whole card; style.css
	 * lifts the chip above that stretch (".kr-series-chip--kicker"), so the
	 * chip, and only the chip, goes to the series. Its name says where it
	 * goes beyond the words on screen, which start it (WCAG 2.5.3).
	 */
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

	/**
	 * The "Read in order" band (generate_series_band.py) is about the blog
	 * as a whole, so it shows under the unfiltered listing only: under a
	 * search or a filter it would sit below the answer to a question the
	 * reader has just asked, about something else.
	 */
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

	/**
	 * The filters in force, in words, for the count above the cards
	 * ("tagged books · Deep dive · with a live demo"), in the panel's
	 * order; '' when none is on. The search is left out: its words are in
	 * the box just above.
	 */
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
