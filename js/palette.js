/**
 * palette.js: the site-wide command palette (Ctrl+K, Cmd+K on a Mac, or /).
 *
 * WHAT IT FINDS
 *   - every page marked inPalette in KR_PAGES (shared-components.js), the
 *     site map the footer reads too, with a live count for a few (LIVE_SUB)
 *   - every post, by title, tags and excerpt        (data/posts.json)
 *   - every post, by the distinctive words of its text, after everything
 *     else and marked "Mentioned in the text"       (data/search-words.json)
 *   - every series, named in those same posts       (data/posts.json)
 *   - the gallery's photo tags, as filtered views   (KR_PHOTO_CATEGORIES -> gallery.html?tag=)
 *   - the photo map's places                        (data/photo-locations.json -> map.html?region=)
 *   - the authors I have read or saved quotes from, each as up to two
 *     filtered views: their quotes on the Quote Wall and their books on
 *     Every Book                                    (data/quotes-all.json -> quotes.html?author=,
 *                                                    data/books.json -> books.html?author=)
 *
 * WHAT IT DOES NOT, ON PURPOSE
 *   No paragraphs: no individual quotes, no individual photographs, and no
 *   full-text index of the posts. A post's text reaches the palette only as
 *   a list of its distinctive words (generate_search_words.py: about a
 *   hundred a post, rare ones and proper nouns first, under 35 KB gzipped
 *   for the whole blog), enough to answer "which post mentioned sepsis"
 *   with a link to the post, never with a passage. Those rows come last
 *   (see TEXT, below). Titles, tags and excerpts still answer "take me to
 *   the thing I half remember". The first argument is made in
 *   blog/ctrl-k-for-a-static-site.html (https://kenreid.co.uk/blog/ctrl-k-for-a-static-site.html).
 *   A new source should be a destination (a page, a filtered view, a place),
 *   never a paragraph. The authors keep to that: a name leads to a page
 *   filtered to that author, the row's second line counts what is there,
 *   and the words of the quotes and the titles of the books are not searched.
 *
 * LOADED BY
 *   A deferred <script> in the <head> of every page, the 404 page included
 *   (generate_post_head.py writes it into posts); offline.html, the service
 *   worker's no-network page, has nothing to search and goes without.
 *   Beyond its two buttons in the header (the Search pill, and the phone
 *   bar's search button) it builds no DOM and fetches nothing until the
 *   first open, because most visitors never press the key. The reading
 *   data behind the author rows, far larger than everything else it
 *   reads, waits longer: for the first character typed (loadAuthors).
 *
 * RANKING (match(), below)
 *   Where the query sits in a field decides the score, each field's weight
 *   scales it, and anything under MIN_SCORE is dropped rather than shown as a
 *   near miss. Letters-in-order matching ("phto" finds Photography) is allowed
 *   in titles only, inside one word, for queries of four letters or more.
 *   A title is a few words, so letters
 *   falling in order inside one of them mean something; across a thirty-word
 *   excerpt almost any query's letters fall in order somewhere, which is how
 *   "rothfuss" used to return ten posts when one mentions him, and across the
 *   gap between two words of a title the same happens on a smaller scale
 *   ("ant" matched "and The" in five titles). Outside titles a hit must also
 *   start a word. Initials count anywhere ("tsp", Travelling Salesman
 *   Problem), within the limits initials() sets out. A plural that misses
 *   an entry is tried again as a singular, at a small discount
 *   (singular()), and a page can carry `also` words in KR_PAGES for what
 *   people type that its name does not say ("cv", "email", "rss").
 *   A word of five letters or more that matches nothing the palette knows
 *   (no word holds it, as typed or as a singular) is tried against the
 *   words of titles, topics and names within one misspelling (two from
 *   nine letters up): "bayesan" finds Bayesian. Those results come after
 *   every other one and fill only the rows the others leave (search(),
 *   below); the distance is Damerau-Levenshtein, since typed words go
 *   wrong by a slipped, dropped, added or swapped letter.
 *   An author's name is a title held to the word-start rule (a field
 *   flagged `tight`): there are hundreds of names, and inside a word "art"
 *   is in Stuart, Martin and Bartlett, enough rows to push the posts out.
 *
 * TEXT (search(), textRows())
 *   The words of the posts' text are fetched when they might matter, not
 *   on every open: the first query typed (or handed to open()) that fills
 *   fewer than MAX_RESULTS rows, through krFetchJson, so the listing's
 *   search box, which reads the same file, shares the request. Until they
 *   arrive a query that finds nothing says it is looking in the text
 *   instead of "No matches", so the answer is not given twice. A post is
 *   found when every word of the query (each of three letters or more)
 *   starts a word in its title, tags, summary, series names or those
 *   words, and the rows go after every other: below title, tag and alias
 *   matches and below close matches, in the rows they leave over. They
 *   name no passage, only "Mentioned in the text". The typo vocabulary
 *   (vocab) does not read them: a misspelt word is corrected to a word
 *   someone would search for, and the text's rare words are not that.
 *
 * PATHS
 *   Every href goes through siteRootPrefix() and every fetch through
 *   krFetchJson(), both in shared-components.js: they know every depth pages
 *   are served from (posts in blog/, draft previews nested below blog/drafts/,
 *   and the 404 page, which marks itself data-kr-root="/" because it is
 *   served at whatever URL was missed).
 *
 * SHARED HELPERS
 *   Every page that loads this file also loads shared-components.js, as a
 *   plain script at the foot of <body>; this one is deferred, so it runs
 *   after that has, and its helpers (siteRootPrefix, krFetchJson,
 *   loadBlogPosts, krEscapeHtml, krIsMac, seriesPageHref,
 *   KR_PHOTO_CATEGORIES, KR_PAGES) are called directly rather than copied here.
 *   They are only ever read inside functions that run on DOMContentLoaded
 *   or later, never while this file is parsed: drafts copied from an older
 *   head still load it without defer, above shared-components.js, and a
 *   top-level reference would throw there and take Ctrl+K with it.
 *
 * PUBLIC
 *   window.krPalette = { open(query?), close(), isOpen(), ready(), authorsReady(), textReady(), search(query), suggest(query) }
 *   open/close for any other control that wants to summon it (open with
 *   a query starts the search on those words); ready()
 *   resolves once the JSON sources every open fetches have loaded (posts
 *   and places; the 404 page calls it on load, so it must stay light);
 *   authorsReady() fetches the reading data as the first typed character
 *   does and resolves once the author rows are in; textReady() fetches the
 *   words of the posts' text and resolves once they are in (search() adds
 *   their rows only after that, and never starts the fetch itself);
 *   search() returns the ranked results as data, which is what tests
 *   should assert on (`fuzzy` marks a row found by typo tolerance, `text`
 *   one found only in the text); suggest() is the reading offered for a
 *   query that finds nothing, or null.
 */
(() => {
    'use strict';

    // Results scoring below this are dropped. It admits a hit anywhere in a
    // title (60), a word-start hit or initials in an excerpt (80 x 0.6 = 48)
    // and a tight letters-in-order title match (47 and up), and nothing
    // looser.
    const MIN_SCORE = 40;
    const MAX_RESULTS = 10;

    // Typo tolerance: the shortest word that is corrected, or corrected to;
    // how far a word may be from the one it is read as (one change, two
    // from FUZZY_LONG letters); and what rows found that way score against
    // the same rows typed right.
    const FUZZY_MIN = 5;
    const FUZZY_LONG = 9;
    const FUZZY_FACTOR = 0.5;

    // How much a hit in each kind of field counts, so a title hit outranks a
    // tag hit, which outranks one in a description. `name` is the title of a
    // filtered view (a photo tag, a place): a destination, but a post or a
    // page of the same name should come first.
    // `alias` is a word the palette adds for a page (PAGE_ALIASES), a little
    // over the page's own `also` words, so "rss" lands on the page that
    // explains the feeds before the one that only mentions them.
    const WEIGHT = { title: 1, name: 0.9, alias: 0.75, tag: 0.7, excerpt: 0.6, subtitle: 0.5 };

    // A plural retried as a singular (singular(), below) scores this much
    // of a match on the word as typed, so the entries that hold the plural
    // come first. And the fewest letters a cut word may keep.
    const SINGULAR_FACTOR = 0.9;
    const SINGULAR_MIN = 4;

    // Subtitles worked out from the loaded data, by KR_PAGES key, in place
    // of the page's written blurb. Counts are only ever counted, never
    // typed in, so they cannot drift from the site; each returns null
    // until its data arrives and the blurb shows meanwhile.
    const LIVE_SUB = {
        map: () => (places && places.length
            ? `${plural(places.reduce((n, p) => n + p.count, 0), 'photograph')} in ${plural(places.length, 'place')}`
            : null),
        blog: () => (posts ? `All ${plural(posts.length, 'post')}` : null),
        series: () => (series.length ? `All ${series.length} series` : null)
    };

    // The palette's pages, from the site map. Read when the catalogue is
    // built, never at parse time (see SHARED HELPERS). `also` is the words
    // someone types for a page that its name and blurb do not hold ("cv",
    // "email", "rss"), matched as tags.
    function pages() {
        const list = KR_PAGES.filter((p) => p.inPalette);
        // A page the site map does not list (yet), kept after Contact.
        for (const extra of EXTRA_PAGES) {
            if (list.some((p) => p.href === extra.href)) continue;
            const at = list.findIndex((p) => p.key === 'contact');
            list.splice(at === -1 ? list.length : at + 1, 0, extra);
        }
        return list.map((p) => ({
            title: p.label,
            sub: (LIVE_SUB[p.key] && LIVE_SUB[p.key]()) || p.blurb,
            url: p.href,
            also: p.also,
            alias: PAGE_ALIASES[p.key] || (p.href === 'subscribe.html' ? PAGE_ALIASES.subscribe : '')
        }));
    }

    // More words people type for a page, by KR_PAGES key, matched like the
    // page's `also` words but a little higher (WEIGHT.alias). A phrase and
    // each word of it are separate tags ("email ken" and "email").
    const PAGE_ALIASES = {
        subscribe: 'rss feed feeds subscribe newsletter email follow updates atom',
        contact: 'email ken email me get in touch',
        privacy: 'cookies forget delete my data tracking',
        colophon: 'how this site is built credits',
        slideshow: 'slideshow slides',
        map: 'map places',
        quotes: 'quotes',
        lab: 'lab'
    };

    // The email newsletter and the feeds have a page of their own.
    const EXTRA_PAGES = [
        { key: 'subscribe', label: 'Subscribe', href: 'subscribe.html', blurb: 'The email newsletter and the RSS feeds' }
    ];
    // Initials only count over words at least this long. Shorter words are
    // mostly "the", "and", "a", and let "tsp" find "the selection pressure"
    // and "ant" find "and no tracking". Measured on the post excerpts in
    // September 2026: about one three-letter string in sixty then matches
    // anything, and nearly always a single post.
    const INITIALS_MIN_WORD = 4;

    let overlay = null;
    let input = null;
    let list = null;
    let empty = null;
    let note = null;
    let live = null;
    let items = [];
    let active = 0;
    let posts = null;
    let series = [];
    let places = null;
    let authors = null;
    let entries = null;
    let known = [];
    let vocab = new Map();
    let themeEntry = null;
    let indexReady = null;
    let authorsLoading = null;
    let textIndex = null;        // slug -> the post's searchable words, folded; null until loaded
    let textLoading = null;
    let textFailed = false;
    let returnFocus = null;

    // Looked up when called, not when this file is parsed (see SHARED
    // HELPERS): an alias taken here threw on every page that still loads
    // this file without defer, above shared-components.js.
    // 'x' for blog/x.html, the key data/search-words.json uses.
    function slugOf(url) {
        const m = /([^/]+)\.html$/.exec(String(url || ''));
        return m ? m[1] : '';
    }

    function esc(text) {
        return krEscapeHtml(text);
    }

    // seriesPageHref() names the series pages from the site root ('/...');
    // the palette prefixes every destination with siteRootPrefix() itself.
    function seriesUrl(name) {
        return seriesPageHref(name).replace(/^\//, '');
    }

    function plural(n, word) {
        return `${n} ${word}${n === 1 ? '' : 's'}`;
    }

    /* ------------------------------------------------------------------ *
     * Authors
     * ------------------------------------------------------------------ */

    // An author's name as a key, so one author is one row however the name
    // was written down: lower case, without accents, spaces or punctuation
    // ("Ursula K. LeGuin" is "Ursula K. Le Guin", and "Scott  Meyer" with
    // two spaces is Scott Meyer). The pages the rows lead to read the name
    // back with the same function: js/bookwall.js, the script in
    // quotes.html and js/post-shelf.js each carry a copy, written the same
    // way to the letter, and tests/js/palette.test.js fails when one
    // differs.
    function authorKey(name) {
        var s = String(name || '');
        if (s.normalize) s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        return s.toLowerCase().replace(/[^a-z0-9]+/g, '') || s.toLowerCase().replace(/\s+/g, ' ').trim();
    }

    const tidy = (name) => String(name || '').replace(/\s+/g, ' ').trim();

    // One record per author across the two reading files:
    //   { name, books, quotes, spellings }
    // `books` counts what Every Book shows (the books I rated, as
    // js/bookwall.js does) and `quotes` what the Quote Wall holds, so the
    // number in a row is the number the link lands on. The name is spelled
    // as books.json has it, else as most of the author's quotes do. Most
    // read and quoted first: when a query ties ("john" starts several
    // names) the fuller shelves take the rows.
    function authorIndex(books, quotes) {
        const by = new Map();
        const note = (name, onShelf) => {
            const spelling = tidy(name);
            if (!spelling) return null;
            const key = authorKey(spelling);
            if (!by.has(key)) by.set(key, { name: '', books: 0, quotes: 0, spellings: new Map() });
            const a = by.get(key);
            a.spellings.set(spelling, (a.spellings.get(spelling) || 0) + 1);
            if (onShelf && !a.name) a.name = spelling;
            return a;
        };
        for (const b of books) {
            const a = note(b && b.a, true);
            if (a && b.r) a.books++;
        }
        for (const q of quotes) {
            const a = note(q && q.a, false);
            if (a) a.quotes++;
        }
        const out = [];
        for (const a of by.values()) {
            if (!a.books && !a.quotes) continue;
            const spellings = [...a.spellings].sort((x, y) => y[1] - x[1]).map((s) => s[0]);
            out.push({ name: a.name || spellings[0], books: a.books, quotes: a.quotes, spellings });
        }
        return out.sort((x, y) => (y.books + y.quotes) - (x.books + x.quotes));
    }

    // What an author's rows are found by: the name, at word starts only
    // (`tight`, see RANKING), and every other way it may be typed: the
    // spellings saved with the quotes ("Ursula K. LeGuin") and the name
    // without its accents and full stops ("China Mieville", "JRR Tolkien").
    function authorFields(a) {
        const plain = a.name.normalize ? a.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : a.name;
        const fields = [{ text: a.name, weight: WEIGHT.name, title: true, tight: true }];
        const seen = new Set([a.name.toLowerCase()]);
        for (const text of [...a.spellings, plain, tidy(plain.replace(/\./g, ''))]) {
            if (seen.has(text.toLowerCase())) continue;
            seen.add(text.toLowerCase());
            fields.push({ text, weight: WEIGHT.name });
        }
        return fields;
    }

    /* ------------------------------------------------------------------ *
     * Matching
     * ------------------------------------------------------------------ */

    // One query against one field. Returns { score, hits } or null, where
    // hits are [start, end) ranges of the field to highlight.
    //
    //   the whole field                       120
    //   the start of the field                100
    //   the start of a word                    80
    //   the initials of consecutive words      80
    //   inside a word (titles only)            60
    //   several words, each found as above     their mean, less 10
    //   letters in order in one word (titles)  40 to 55, by how tightly they cluster
    function match(query, text, isTitle) {
        if (!text) return null;
        const t = text.toLowerCase();
        const whole = locate(query, t, isTitle);
        if (whole) return whole;
        const words = query.split(' ');
        if (words.length > 1) {
            const found = words.map((w) => locate(w, t, isTitle));
            if (found.every(Boolean)) {
                const mean = found.reduce((sum, f) => sum + f.score, 0) / found.length;
                return { score: mean - 10, hits: found.flatMap((f) => f.hits) };
            }
        }
        return initials(query, t) || (isTitle ? inOrder(query, t) : null);
    }

    function locate(q, t, anywhere) {
        if (t === q) return { score: 120, hits: [[0, q.length]] };
        let inside = -1;
        // A later hit at a word start beats an earlier one mid-word:
        // "art" should light up "Art" in a title before "stARTing".
        for (let i = t.indexOf(q); i !== -1; i = t.indexOf(q, i + 1)) {
            if (i === 0) return { score: 100, hits: [[0, q.length]] };
            if (!/[a-z0-9]/.test(t[i - 1])) return { score: 80, hits: [[i, i + q.length]] };
            if (inside === -1) inside = i;
        }
        return anywhere && inside !== -1 ? { score: 60, hits: [[inside, inside + q.length]] } : null;
    }

    // A query typed as initials: "tsp" for Travelling Salesman Problem,
    // "vns" for Variable Neighbourhood Search. The words must follow one
    // another and be INITIALS_MIN_WORD letters or longer. Each initial is
    // highlighted, which shows why the result is there.
    function initials(q, t) {
        if (q.length < 3 || q.includes(' ')) return null;
        const words = [...t.matchAll(/[a-z0-9]+/g)];
        for (let i = 0; i + q.length <= words.length; i++) {
            let k = 0;
            while (k < q.length && words[i + k][0].length >= INITIALS_MIN_WORD &&
                words[i + k][0][0] === q[k]) k++;
            if (k === q.length) {
                return { score: 80, hits: words.slice(i, i + k).map((w) => [w.index, w.index + 1]) };
            }
        }
        return null;
    }

    // The query's letters in order, forgiving dropped letters ("phto",
    // "rothfus"). Only the tightest window counts, and one more than twice
    // the query's length is not a match: by then the letters are scattered.
    // The window stays inside one run of non-space characters, which is
    // still a word for "mash" in M*A*S*H; letters picked up on both sides
    // of a space are initials() or nothing. The whole window is
    // highlighted, not letter by letter, which reads as "near here" rather
    // than as a word with holes in it. Four letters at least: three can
    // spread over six, and "ant" then found "Aren't" in three titles. A
    // three-letter query still finds substrings and initials.
    function inOrder(q, t) {
        if (q.length < 4) return null;
        let best = null;
        for (const m of t.matchAll(/\S+/g)) {
            const w = m[0];
            for (let start = w.indexOf(q[0]); start !== -1; start = w.indexOf(q[0], start + 1)) {
                let pos = start;
                for (let k = 1; k < q.length && pos !== -1; k++) pos = w.indexOf(q[k], pos + 1);
                // Starting further along can only run out sooner.
                if (pos === -1) break;
                if (!best || pos + 1 - start < best.end - best.start) {
                    best = { start: m.index + start, end: m.index + pos + 1 };
                }
            }
        }
        const span = best ? best.end - best.start : Infinity;
        if (span > q.length * 2) return null;
        return { score: 40 + 15 * q.length / span, hits: [[best.start, best.end]] };
    }

    /* ------------------------------------------------------------------ *
     * The catalogue: everything the palette can find, in one shape.
     *   { id, kind, title, sub, href, fields: [{ text, weight, title?, tight?, excerpt? }] }
     * A field flagged `title` gets the looser title matching and its hits
     * highlight the title (`tight` with it keeps the highlight and takes
     * the looser matching away); one flagged `excerpt` shows its hit in
     * place of the subtitle, so a result found by its excerpt says why it
     * is there.
     * ------------------------------------------------------------------ */

    function catalogue() {
        if (entries) return entries;
        const root = siteRootPrefix();
        const out = [];
        const add = (kind, title, sub, url, fields) => {
            out.push({ id: optionId(kind, url, out), kind, title, sub, href: root + url, fields });
        };

        for (const p of pages()) {
            // Each `also` word is a tag of its own, so "books" matches
            // Literature's "books" whole, as it does a post tagged books
            // (and on the tie the page comes first); the words together
            // are one more, for a query of several ("email me").
            const words = (text, weight) => (text
                ? [text, ...new Set(text.split(' '))].map((t) => ({ text: t, weight }))
                : []);
            add('Page', p.title, p.sub, p.url, [
                { text: p.title, weight: WEIGHT.title, title: true },
                { text: p.sub, weight: WEIGHT.subtitle },
                ...words(p.also, WEIGHT.tag),
                ...words(p.alias, WEIGHT.alias)
            ]);
        }
        themeAction(out);
        // Series before posts: a series and one of its parts often share a
        // word ("Live"), and on a tie the collection is the better landing.
        for (const s of series) {
            add('Series', s.name, plural(s.parts, 'part'), seriesUrl(s.name), [
                { text: s.name, weight: WEIGHT.title, title: true }
            ]);
        }
        for (const p of posts || []) {
            const tags = p.tags || [];
            add('Post', p.title, tags.join(' · '), p.url || 'blog.html', [
                { text: p.title, weight: WEIGHT.title, title: true },
                ...tags.map((tag) => ({ text: tag, weight: WEIGHT.tag })),
                { text: p.excerpt, weight: WEIGHT.excerpt, excerpt: true }
            ]);
            out[out.length - 1].slug = slugOf(p.url);
        }
        for (const tag of KR_PHOTO_CATEGORIES) {
            add('Photos', `${tag.label} photos`, 'Gallery filter', `gallery.html?tag=${encodeURIComponent(tag.key)}`, [
                { text: tag.label, weight: WEIGHT.name, title: true },
                { text: tag.key, weight: WEIGHT.name },
                { text: tag.also, weight: WEIGHT.tag }
            ]);
        }
        for (const pl of places || []) {
            add('Place', pl.name, `${plural(pl.count, 'photo')} on the map`,
                `map.html?region=${encodeURIComponent(pl.name)}`, [
                    { text: pl.name, weight: WEIGHT.name, title: true }
                ]);
        }
        seasonEntries(add, out);
        // Authors last, so a post or a page of the same name comes first
        // on a tie. Up to two rows each, one per page that has something
        // of theirs, the quotes first: the Quote Wall is there to be
        // read, and a wall of covers says less. The kind says which page;
        // the second line counts what the link will show.
        for (const a of authors || []) {
            const fields = authorFields(a);
            const to = `?${new URLSearchParams({ author: a.name })}`;
            if (a.quotes) {
                add('Quotes', a.name, `${plural(a.quotes, 'quote')} saved, on the Quote Wall`,
                    `quotes.html${to}`, fields);
            }
            if (a.books) {
                add('Books', a.name, `${plural(a.books, 'book')} read, on Every Book`,
                    `books.html${to}`, fields);
            }
        }
        entries = out;
        indexWords(out);
        return out;
    }

    // The theme switch, as a row: it presses the header's own toggle, so
    // the choice is stored and the page changed by js/theme.js, not here.
    // Only where there is a toggle to press. Its title follows the theme
    // on every search (syncTheme).
    function themeAction(out) {
        themeEntry = null;
        if (!document.getElementById('theme-toggle')) return;
        themeEntry = { id: optionId('Action', 'theme', out), kind: 'Action', title: '', sub: 'On this device', href: '#',
            fields: [{ text: '', weight: WEIGHT.title, title: true },
                { text: 'dark mode light mode theme appearance colour scheme night day', weight: WEIGHT.tag }],
            run: () => {
                const toggle = document.getElementById('theme-toggle');
                close();
                if (toggle) toggle.click();
            } };
        out.push(themeEntry);
        syncTheme();
    }

    function syncTheme() {
        if (!themeEntry) return;
        const dark = document.documentElement.getAttribute('data-theme') !== 'light';
        themeEntry.title = `Switch to ${dark ? 'light' : 'dark'} theme`;
        themeEntry.fields[0].text = themeEntry.title;
    }

    // What typo tolerance reads, built with the catalogue: every word the
    // entries hold (`known`, to tell a word that is there from a misspelt
    // one), and the words of titles, topics and names of FUZZY_MIN letters
    // or more (`vocab`, with how many fields hold each, the commoner word
    // winning a tie). Excerpts are in `known` and never in `vocab`: a
    // correction is to a word someone would search for.
    function indexWords(list) {
        const all = new Set();
        vocab = new Map();
        for (const e of list) {
            for (const f of e.fields) {
                const words = f.text ? f.text.toLowerCase().match(/[a-z0-9]+/g) : null;
                if (!words) continue;
                for (const w of words) {
                    all.add(w);
                    if (!f.excerpt && f.weight !== WEIGHT.subtitle && w.length >= FUZZY_MIN) {
                        vocab.set(w, (vocab.get(w) || 0) + 1);
                    }
                }
            }
        }
        known = [...all];
    }

    // A season's entries (KR_SEASONS in shared-components.js): its photos
    // as a gallery subject, a random one of them ("Trick or treat", from
    // the frames js/season.js lists in krSeasonTreats), and the switch for
    // its decorations, which reloads this page with ?season=off or on
    // (an entry's `treat` names the random one).
    // Outside a season's dates there are none; on its dates with the
    // decorations off, only the switch back on.
    function seasonEntries(add, out) {
        if (typeof krSeasonOnDate !== 'function') return;
        const season = krSeason();
        const dated = krSeasonOnDate(new Date());
        const words = (s) => `${s.label.toLowerCase()} seasonal decorations theme`;
        const toggle = (title, sub, flag, s) => {
            out.push({ id: optionId('Season', flag, out), kind: 'Season', title, sub,
                href: window.location.pathname + '?season=' + flag + window.location.hash,
                fields: [
                    { text: title, weight: WEIGHT.title, title: true },
                    { text: words(s), weight: WEIGHT.tag }
                ] });
        };
        if (!season) {
            if (dated && krSeasonsOff()) {
                toggle(`Turn on ${dated.label} decorations`, 'Seasonal look, on this device', 'on', dated);
            }
            return;
        }
        if (season.subject) {
            add('Photos', `${season.subject.label} photos`, `Gallery filter, for ${season.label}`,
                `gallery.html?tag=${encodeURIComponent(season.subject.key)}`, [
                    { text: season.subject.label, weight: WEIGHT.name, title: true },
                    { text: words(season), weight: WEIGHT.tag }
                ]);
        }
        const treats = window.krSeasonTreats || [];
        if (season.treat && treats.length) {
            const stem = treats[Math.floor(Math.random() * treats.length)];
            add('Season', season.treat.title, season.treat.sub, `gallery.html?photo=${encodeURIComponent(stem)}`, [
                { text: season.treat.title, weight: WEIGHT.title, title: true },
                { text: `${season.treat.also} random photo ${words(season)}`, weight: WEIGHT.tag }
            ]);
        }
        // Sounds for clicks on the season's footer pieces (season.js), off
        // until asked for.
        if (window.krSeasonSounds) {
            const on = window.krSeasonSounds.on();
            const title = `Turn ${on ? 'off' : 'on'} ${season.label} sounds`;
            out.push({ id: optionId('Season', 'sounds', out), kind: 'Season', title,
                sub: on ? 'No more sounds from the footer, on this device'
                    : 'Click the things on the footer to hear them, on this device',
                href: window.location.pathname + '?season-sounds=' + (on ? 'off' : 'on') + window.location.hash,
                fields: [
                    { text: title, weight: WEIGHT.title, title: true },
                    { text: `${words(season)} sound audio noise`, weight: WEIGHT.tag }
                ] });
        }
        if (season === dated) {
            toggle(`Turn off ${season.label} decorations`, 'Seasonal look, on this device', 'off', season);
        } else {
            toggle(`End the ${season.label} preview`, 'Back to the usual look', 'on', season);
        }
    }

    // Derived from the destination, not the position in the list, so an
    // option keeps its id while the query changes around it. That is what
    // makes aria-activedescendant change (and a screen reader speak) when a
    // different result moves to the top, and stay put when the same one does.
    function optionId(kind, url, taken) {
        let h = 5381;
        const key = `${kind}|${url}`;
        for (let i = 0; i < key.length; i++) h = ((h << 5) + h + key.charCodeAt(i)) | 0;
        let id = `kr-palette-opt-${(h >>> 0).toString(36)}`;
        while (taken.some((e) => e.id === id)) id += 'x';
        return id;
    }

    // The query with its plurals made singular ("photos" to "photo",
    // "watches" to "watch"), or null when it has none. Only words that keep
    // SINGULAR_MIN letters once cut: "news" cut to "new" would find every
    // excerpt with "new" in it, and "lens" to "len" every "length". A cut
    // word is matched as typed, so it still finds what starts with it:
    // "photo" finds Photography, and "quote" Quote Wall.
    function singular(q) {
        let changed = false;
        const words = q.split(' ').map((w) => {
            if (!w.endsWith('s') || w.endsWith('ss')) return w;
            const cut = /(?:[sxz]|[cs]h)es$/.test(w) ? w.slice(0, -2) : w.slice(0, -1);
            if (cut.length < SINGULAR_MIN) return w;
            changed = true;
            return cut;
        });
        return changed ? words.join(' ') : null;
    }

    // An entry's best field for the query, scaled by `factor`, or null.
    function best(e, q, factor) {
        let top = null;
        for (const f of e.fields) {
            const m = match(q, f.text, f.title && !f.tight);
            const score = m ? m.score * f.weight * factor : 0;
            if (m && (!top || score > top.score)) top = { score, hits: m.hits, field: f };
        }
        return top;
    }

    function normalise(query) {
        return String(query || '').trim().toLowerCase().replace(/\s+/g, ' ');
    }

    // An entry's best field for the query, then for its singular.
    function bestOf(e, q) {
        const one = singular(q);
        let top = best(e, q, 1);
        if (one && (!top || top.score < MIN_SCORE)) {
            const again = best(e, one, SINGULAR_FACTOR);
            if (again && (!top || again.score > top.score)) top = again;
        }
        return top && top.score >= MIN_SCORE ? top : null;
    }

    // Every entry the query finds, best first, not cut to a length. An
    // entry the query misses gets a second try with its plurals made
    // singular, a little below what the word as typed would score:
    // "photos" finds Photography, "quotes" Quote Wall. A query of several
    // words that no one field holds whole finds, as a last resort, the
    // entries whose fields hold each word between them (a title for one,
    // the excerpt for the next), at the mean of the words less 10. With
    // `partial` (a misspelt query's reading, never one typed as it is),
    // and still nothing, the entries that hold some of the words, at the
    // best word's score in proportion to the words held.
    function rank(q, partial) {
        const all = catalogue();
        const results = [];
        for (const e of all) {
            const top = bestOf(e, q);
            if (top) results.push({ entry: e, ...top });
        }
        if (!results.length && q.includes(' ')) {
            const words = q.split(' ');
            for (const e of all) {
                const parts = words.map((w) => bestOf(e, w));
                if (!parts.every(Boolean)) continue;
                const mean = parts.reduce((sum, t) => sum + t.score, 0) / parts.length - 10;
                const lead = parts.reduce((a, b) => (b.score > a.score ? b : a));
                if (mean >= MIN_SCORE) results.push({ entry: e, ...lead, score: mean });
            }
        }
        if (!results.length && partial && q.includes(' ')) {
            const words = q.split(' ');
            for (const e of all) {
                const parts = words.map((w) => bestOf(e, w)).filter(Boolean);
                if (!parts.length) continue;
                const lead = parts.reduce((a, b) => (b.score > a.score ? b : a));
                results.push({ entry: e, ...lead, score: lead.score * parts.length / words.length });
            }
        }
        // Array sort is stable, so equal scores keep catalogue order:
        // pages, series, posts newest first, photo tags, places, authors.
        return results.sort((a, b) => b.score - a.score);
    }

    // The Damerau-Levenshtein distance (optimal string alignment) between
    // two words: the fewest inserted, dropped or changed letters, or swaps
    // of two neighbours, that make one the other. Gives up past `max` and
    // returns max + 1, so a far word costs a few cells, not a table.
    function editDistance(a, b, max) {
        const n = a.length;
        const m = b.length;
        if (Math.abs(n - m) > max) return max + 1;
        let before = null;
        let prev = [];
        for (let j = 0; j <= m; j++) prev.push(j);
        let prevLow = 0;
        for (let i = 1; i <= n; i++) {
            const cur = [i];
            let low = i;
            for (let j = 1; j <= m; j++) {
                let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
                if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
                    v = Math.min(v, before[j - 2] + 1);
                }
                cur[j] = v;
                if (v < low) low = v;
            }
            if (low > max && prevLow > max) return max + 1;
            before = prev;
            prev = cur;
            prevLow = low;
        }
        return Math.min(prev[m], max + 1);
    }

    // Is this word one the palette has: inside a word it holds, as typed
    // or as a singular?
    function isKnown(w) {
        const one = singular(w);
        return known.some((k) => k.includes(w) || (one && k.includes(one)));
    }

    // The nearest word of the vocabulary to `w`, or null. `loose` is the
    // reach of a suggestion (two changes from six letters); a correction
    // made without asking reaches one (two from FUZZY_LONG letters).
    function nearest(w, loose) {
        const reach = w.length >= FUZZY_LONG || (loose && w.length > FUZZY_MIN) ? 2 : 1;
        let pick = null;
        for (const [word, count] of vocab) {
            if (w.length - word.length > reach) continue;
            let d = editDistance(w, word, reach);
            // A word cut short ("algorthm" for algorithms) is near the
            // start of the longer word: as near as a whole word is, but
            // behind it on a tie.
            let cut = 0;
            if (d > reach && word.length > w.length && word[0] === w[0]) {
                for (let k = -1; k <= 1; k++) {
                    const dp = editDistance(w, word.slice(0, w.length + k), reach);
                    if (dp < d) { d = dp; cut = 1; }
                }
            }
            if (d > reach) continue;
            if (!pick || d < pick.d || (d === pick.d && (cut < pick.cut || (cut === pick.cut && (count > pick.count ||
                (count === pick.count && word.length < pick.word.length)))))) {
                pick = { word, d, cut, count };
            }
        }
        return pick && pick.word;
    }

    // The query with each long word the palette does not know read as its
    // nearest vocabulary word, or null when nothing changed.
    function correct(q, loose) {
        let changed = false;
        const words = q.split(' ').map((w) => {
            if (w.length < FUZZY_MIN || isKnown(w)) return w;
            const near = nearest(w, loose);
            if (!near) return w;
            changed = true;
            return near;
        });
        return changed ? words.join(' ') : null;
    }

    // The results, best first. Those found as typed come first and are the
    // same with or without typo tolerance; what a misspelt word's reading
    // finds (flagged `fuzzy`, scored under FUZZY_FACTOR) only takes the
    // rows left over. `corrected` on the array is the reading, when any
    // such rows were added.
    function search(query) {
        const q = normalise(query);
        syncTheme();
        // No query: the pages, as a menu.
        if (!q) return catalogue().filter((e) => e.kind === 'Page').map((e) => ({ entry: e, score: 0 }));

        const out = rank(q).slice(0, MAX_RESULTS);
        const fixed = out.length < MAX_RESULTS ? correct(q, false) : null;
        if (fixed) {
            const seen = new Set(out.map((r) => r.entry.id));
            const more = rank(fixed, true).filter((r) => !seen.has(r.entry.id)).slice(0, MAX_RESULTS - out.length);
            more.forEach((r) => { r.fuzzy = true; r.score *= FUZZY_FACTOR; });
            if (more.length) {
                out.push(...more);
                out.corrected = fixed;
            }
        }
        // Last: the posts whose text mentions the words, in the rows left.
        if (textIndex && out.length < MAX_RESULTS) {
            const seen = new Set(out.map((r) => r.entry.id));
            out.push(...textRows(q).filter((r) => !seen.has(r.entry.id)).slice(0, MAX_RESULTS - out.length));
        }
        return out;
    }

    // The words of a query as a text hit reads them: letters and digits,
    // each at least TEXT_MIN long, or none.
    const TEXT_MIN = 3;
    const TEXT_NOTE = 'Mentioned in the text';
    const fold = (text) => String(text || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    function textWords(q) {
        const words = fold(q).split(' ').filter(Boolean);
        return words.length && words.every((w) => w.length >= TEXT_MIN) ? words : [];
    }

    // The posts whose title, tags, summary, series or text words hold every
    // word of the query at the start of a word, as rows scored 0, under
    // any a normal result can have, newest first (catalogue order). A row
    // is the post's own, told apart by `text` and a second line that says
    // where the words are.
    function textRows(q) {
        const words = textWords(q);
        if (!words.length) return [];
        const rows = [];
        for (const e of catalogue()) {
            const hay = e.slug && textIndex.get(e.slug);
            if (hay && words.every((w) => hay.includes(' ' + w))) {
                rows.push({ entry: { ...e, sub: TEXT_NOTE }, score: 0, text: true });
            }
        }
        return rows;
    }

    // For a query that finds nothing: a looser reading than the one
    // search() acts on, offered only when it finds something.
    function suggest(query) {
        const q = normalise(query);
        const loose = q && correct(q, true);
        return loose && rank(loose).length ? loose : null;
    }

    /* ------------------------------------------------------------------ *
     * Rendering
     * ------------------------------------------------------------------ */

    // Escapes the text and wraps each hit in <mark>. A multi-word query can
    // hit overlapping or touching ranges ("live" and "li"), so those are
    // merged first and never nest.
    function highlight(text, hits) {
        if (!hits || !hits.length) return esc(text);
        const ranges = hits
            .map(([a, b]) => [Math.max(0, a), Math.min(text.length, b)])
            .filter(([a, b]) => b > a)
            .sort((x, y) => x[0] - y[0])
            .reduce((acc, r) => {
                const last = acc[acc.length - 1];
                if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
                else acc.push(r);
                return acc;
            }, []);
        let html = '';
        let at = 0;
        for (const [a, b] of ranges) {
            html += `${esc(text.slice(at, a))}<mark class="kr-palette-mark">${esc(text.slice(a, b))}</mark>`;
            at = b;
        }
        return html + esc(text.slice(at));
    }

    // An excerpt is longer than the line it gets, so a hit far into it is
    // shown from the start of a word shortly before, after an ellipsis.
    // Returns the text to show and the hits moved to match it.
    function excerptWindow(text, hits) {
        const first = Math.min(...hits.map((h) => h[0]));
        const from = first > 24 ? text.lastIndexOf(' ', first - 12) + 1 : 0;
        if (!from) return { text, hits };
        // +1 for the ellipsis, which is one character.
        const moved = hits.filter(([a]) => a >= from).map(([a, b]) => [a - from + 1, b - from + 1]);
        return { text: `…${text.slice(from)}`, hits: moved };
    }

    function optionHtml(r) {
        const e = r.entry;
        const f = r.field || {};
        const title = f.title && f.text && e.title.toLowerCase().startsWith(f.text.toLowerCase())
            ? highlight(e.title, r.hits)
            : esc(e.title);
        const sub = f.excerpt ? excerptWindow(f.text, r.hits) : { text: e.sub || '', hits: null };
        // The option's name is spelled out because the markup order puts
        // the kind first and has no pauses: read as is, it came out as
        // "Series Research, Live 3 parts". Title first, commas between.
        const name = e.label || [e.title, e.kind.toLowerCase(), sub.text.replace(/ · /g, ', '),
            r.fuzzy ? 'close match' : ''].filter(Boolean).join(', ');
        return `<a href="${esc(e.href)}" id="${e.id}" class="kr-palette-item" role="option" ` +
            `aria-selected="false" aria-label="${esc(name)}" tabindex="-1">` +
            `<span class="kr-palette-kind">${esc(e.kind)}</span>` +
            `<span class="kr-palette-text"><span class="kr-palette-title">${title}</span>` +
            (sub.text ? `<span class="kr-palette-sub">${highlight(sub.text, sub.hits)}</span>` : '') +
            '</span></a>';
    }

    // The two ways on for a query that finds nothing, as rows of the list:
    // the nearest reading (rerun on the spot), and the blog's own search,
    // which takes its words from ?q= (js/blog.js) and reads titles,
    // summaries, topics, series names and the words of the posts' text.
    function emptyRows(raw) {
        const rows = [];
        const meant = suggest(raw);
        if (meant) {
            rows.push({ entry: { id: 'kr-palette-opt-meant', kind: 'Try', title: `Did you mean ${meant}`,
                label: `Did you mean ${meant}`, sub: 'Search for this instead', href: '#',
                run: () => {
                    input.value = meant;
                    render(false);
                    input.focus();
                } }, score: 0 });
        }
        rows.push({ entry: { id: 'kr-palette-opt-blog', kind: 'Blog', title: `Search the blog for "${raw}"`,
            label: `Search the blog for ${raw}`, sub: 'Titles, summaries, topics and the words in each post',
            href: `${siteRootPrefix()}blog.html?q=${encodeURIComponent(raw)}` }, score: 0 });
        return rows;
    }

    // keepPlace: re-rendering because data arrived, not because the query
    // changed, so the reader's highlighted row stays highlighted.
    function render(keepPlace) {
        const was = keepPlace && items[active] ? items[active].entry.id : null;
        const raw = input.value.trim().replace(/\s+/g, ' ');
        items = search(input.value);
        // A query that fills few rows may be answered by the text: ask for it.
        if (raw && items.length < MAX_RESULTS && textWords(raw).length) loadText();
        // Nothing found, and the text is on its way: say so rather than
        // announce "no matches" and then take it back.
        if (!items.length && raw && textWords(raw).length && textLoading && !textIndex && !textFailed) {
            list.innerHTML = '';
            list.hidden = true;
            note.hidden = true;
            empty.hidden = false;
            empty.textContent = 'Looking in the text of the posts...';
            input.setAttribute('aria-expanded', 'false');
            input.removeAttribute('aria-activedescendant');
            live.textContent = '';
            return;
        }
        const none = !items.length;
        const found = items.length;
        const reading = items.corrected;
        const near = reading ? items.filter((r) => r.fuzzy).length : 0;
        const inText = items.filter((r) => r.text).length;
        if (none) items = emptyRows(raw);
        list.innerHTML = items.map(optionHtml).join('');
        list.hidden = !items.length;
        empty.hidden = !none;
        empty.textContent = none ? `No matches for "${raw}". Try a post title, page, series, author, photo tag, or place.` : '';
        note.hidden = !near;
        note.textContent = !near ? '' : near === found
            ? `Showing results for "${reading}"` : `Also showing close matches for "${reading}"`;
        input.setAttribute('aria-expanded', String(items.length > 0));
        live.textContent = none ? `No results. ${plural(items.length, 'other option')}`
            : near === found ? `${plural(found, 'result')}, close matches for ${reading}`
                : near ? `${plural(found, 'result')}, ${near} of them close matches`
                    : inText ? `${plural(found, 'result')}, ${inText} found in the text of posts`
                        : plural(found, 'result');
        const again = was ? items.findIndex((r) => r.entry.id === was) : -1;
        setActive(again > -1 ? again : 0);
    }

    function setActive(i) {
        const options = list.querySelectorAll('.kr-palette-item');
        if (!options.length) {
            input.removeAttribute('aria-activedescendant');
            return;
        }
        active = (i + options.length) % options.length;
        options.forEach((el, j) => {
            el.classList.toggle('active', j === active);
            el.setAttribute('aria-selected', String(j === active));
        });
        input.setAttribute('aria-activedescendant', options[active].id);
        options[active].scrollIntoView({ block: 'nearest' });
    }

    /* ------------------------------------------------------------------ *
     * The dialog
     * ------------------------------------------------------------------ */

    function build() {
        overlay = document.createElement('div');
        overlay.className = 'kr-palette-overlay';
        // The key hints and the Close button share the footer; CSS shows the
        // hints where there is a pointer that hovers and the button where
        // there is not (phones), which is where Escape does not exist. The
        // hints are hidden from screen readers: "combobox" already tells
        // their users which keys work, and the arrows read out as symbols.
        overlay.innerHTML =
            '<div class="kr-palette" role="dialog" aria-modal="true" aria-label="Search the site">' +
            '<input type="text" class="kr-palette-input" placeholder="Search posts, pages, photos…" ' +
            'aria-label="Search the site" role="combobox" aria-expanded="false" aria-controls="kr-palette-list" ' +
            'aria-autocomplete="list" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go">' +
            '<p class="kr-palette-note" hidden></p>' +
            '<p class="kr-palette-empty" hidden></p>' +
            '<div class="kr-palette-list" id="kr-palette-list" role="listbox" aria-label="Results"></div>' +
            '<div class="kr-palette-live sr-only" aria-live="polite"></div>' +
            '<div class="kr-palette-foot">' +
            '<span class="kr-palette-key" aria-hidden="true">&uarr;&darr; navigate</span>' +
            '<span class="kr-palette-key" aria-hidden="true">&crarr; open</span>' +
            '<span class="kr-palette-key" aria-hidden="true">esc close</span>' +
            '<button type="button" class="kr-palette-close">Close</button>' +
            '</div></div>';
        document.body.appendChild(overlay);
        input = overlay.querySelector('.kr-palette-input');
        list = overlay.querySelector('.kr-palette-list');
        empty = overlay.querySelector('.kr-palette-empty');
        note = overlay.querySelector('.kr-palette-note');
        live = overlay.querySelector('.kr-palette-live');

        overlay.addEventListener('mousedown', (e) => {
            if (e.target === overlay) close();
        });
        overlay.querySelector('.kr-palette-close').addEventListener('click', close);
        input.addEventListener('input', () => {
            if (input.value.trim()) loadAuthors();
            render(false);
        });
        input.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
            else if (e.key === 'Tab') {
                // Focus trap: the input is the palette's single focus stop;
                // Tab moves the selection instead of leaving the dialog.
                e.preventDefault();
                setActive(active + (e.shiftKey ? -1 : 1));
            } else if (e.key === 'Enter') {
                e.preventDefault();
                const row = items[active] && items[active].entry;
                if (row && row.run) row.run();
                else if (row) window.location.href = row.href;
            } else if (e.key === 'Escape') {
                e.preventDefault();
                close();
            }
        });
        // A row with something to run (the theme switch, a suggestion) is
        // run, not followed; every other row is a plain link.
        list.addEventListener('click', (e) => {
            const el = e.target.closest('.kr-palette-item');
            const row = el && items.find((r) => r.entry.id === el.id);
            if (row && row.entry.run) {
                e.preventDefault();
                row.entry.run();
            }
        });
        list.addEventListener('mousemove', (e) => {
            const el = e.target.closest('.kr-palette-item');
            if (!el) return;
            const i = Array.prototype.indexOf.call(list.children, el);
            if (i !== active) setActive(i);
        });
    }

    function loadIndex() {
        if (indexReady) return indexReady;
        // A source that fails stays empty and the rest still work: the pages
        // are written in above, so the palette is never useless.
        const settle = (promise, apply) => promise.then((data) => {
            apply(data);
            entries = null;
            if (isOpen()) render(true);
        }).catch(() => {});
        // Through the page's shared cache, so a page that has already
        // fetched either file (the header reads posts.json, the gallery
        // photo-locations.json) does not fetch it again.
        indexReady = Promise.all([
            settle(loadBlogPosts(), (data) => {
                posts = Array.isArray(data) ? data : [];
                const counts = new Map();
                for (const p of posts) {
                    for (const s of [].concat(p.series || [])) {
                        if (s && s.name) counts.set(s.name, (counts.get(s.name) || 0) + 1);
                    }
                }
                series = [...counts].map(([name, parts]) => ({ name, parts }));
            }),
            settle(krFetchJson('data/photo-locations.json'), (data) => {
                places = (data.regions || []).map((r) => ({ name: r.name, count: (r.photos || []).length }));
            })
        ]).then(() => undefined);
        return indexReady;
    }

    // The author rows' data: every book and every saved quote, two files
    // several times the size of the posts list. So they wait for the first
    // character typed (or a query handed to open()): a palette opened and
    // closed, or used as a menu of pages, downloads neither, and a page
    // that never opens it downloads nothing. Through krFetchJson, so the
    // reading pages, which fetch books.json for themselves, ask once.
    //
    // The authors are worked out here on purpose, not read from an index
    // built ahead of time: books.json changes every week, and a second
    // file would need a generator, a schema, a staleness check and a step
    // in the weekly job to stay in step with it, all to save a download
    // that only a reader who types in the palette ever makes.
    //
    // A file that fails counts as empty and the other still gives its rows.
    function loadAuthors() {
        if (authorsLoading) return authorsLoading;
        const read = (path) => krFetchJson(path)
            .then((data) => (Array.isArray(data) ? data : []))
            .catch(() => []);
        authorsLoading = Promise.all([read('data/books.json'), read('data/quotes-all.json')])
            .then(([books, quotes]) => {
                authors = authorIndex(books, quotes);
                entries = null;
                if (isOpen()) render(true);
            });
        return authorsLoading;
    }

    // The words of the posts' text (data/search-words.json), folded the way
    // a query is and padded with a space each end, so a word start is a
    // plain substring test: each post's title, tags, summary and series
    // names go in beside its words, since a query may split its words
    // between them. Fetched once, when a query might need them (see TEXT);
    // through krFetchJson, so the blog's search box shares the request. A
    // file that fails leaves the palette as it was.
    function loadText() {
        if (textLoading) return textLoading;
        // After the posts, whose slugs key the words.
        textLoading = loadIndex().then(() => krFetchJson('data/search-words.json'))
            .then((data) => {
                const words = data && typeof data === 'object' ? data : {};
                const index = new Map();
                for (const p of posts || []) {
                    const slug = slugOf(p.url);
                    if (!slug || typeof words[slug] !== 'string') continue;
                    const own = [p.title, p.excerpt, p.category, ...(p.tags || []),
                        ...[].concat(p.series || []).map((s) => s && s.name)];
                    index.set(slug, ' ' + fold(own.join(' ')) + ' ' + fold(words[slug]) + ' ');
                }
                textIndex = index;
                if (isOpen()) render(true);
            })
            .catch(() => {
                textFailed = true;
                if (isOpen()) render(true);
            });
        return textLoading;
    }

    const isOpen = () => Boolean(overlay) && overlay.classList.contains('is-open');

    // `query`, when a caller passes one, is typed into the box: an empty
    // listing's "Search the whole site" (krListEmpty) hands over the words
    // the reader searched it for. The keys and the nav button open it empty.
    function open(query) {
        if (!overlay) build();
        if (isOpen()) return;
        // Remembered so closing hands focus back to whatever summoned the
        // palette (the nav button, the bar's search button, or the link
        // the reader was on).
        returnFocus = document.activeElement;
        // Summoned with the phone menu open: the menu makes the rest of
        // the page inert, this overlay included, so it closes first.
        // Closing hands focus to the menu button, which stands in for
        // anything inside the menu (its Search item is hidden with it);
        // the bar's search button is still there, so focus goes back to it.
        if (window.krNavMenu && window.krNavMenu.isOpen()) {
            window.krNavMenu.close();
            if (!returnFocus || !returnFocus.closest || returnFocus.closest('.classy-menu')) {
                returnFocus = document.activeElement;
            }
        }
        loadIndex();
        overlay.classList.add('is-open');
        document.body.classList.add('kr-palette-open');
        input.value = typeof query === 'string' ? query : '';
        if (input.value.trim()) loadAuthors();
        render(false);
        // Focus synchronously: mobile browsers only raise the soft keyboard
        // when focus happens inside the user gesture. The retry covers the
        // display change not having applied yet on some engines.
        input.focus();
        setTimeout(() => { if (isOpen()) input.focus(); }, 30);
    }

    function close() {
        if (!isOpen()) return;
        overlay.classList.remove('is-open');
        document.body.classList.remove('kr-palette-open');
        const back = returnFocus;
        returnFocus = null;
        if (back && back !== document.body && back.isConnected && typeof back.focus === 'function') {
            back.focus({ preventScroll: true });
        }
    }

    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            if (isOpen()) close(); else open();
        } else if (e.key === '/' && !isOpen()) {
            const t = e.target;
            const typing = t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
            if (!typing) { e.preventDefault(); open(); }
        } else if (e.key === 'Escape' && isOpen()) {
            close();
        }
    });

    const SEARCH_ICON = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false">' +
        '<path fill="currentColor" d="M15.5 14h-.79l-.28-.27a6.5 6.5 0 1 0-.7.7l.27.28v.79l5 4.99L20.49 19zm-6 0A4.5 4.5 0 1 1 14 9.5 4.5 4.5 0 0 1 9.5 14z"/></svg>';

    // The phone bar's search button, just before the theme toggle. CSS
    // shows it at 991px and under only (style.css §04, "Search button"),
    // where the bar otherwise holds nothing that says the site can be
    // searched: the Search row is inside the closed menu, and the Ctrl K
    // hints are hidden where nothing hovers. Focused before opening so
    // the palette hands focus back to it, which a tap alone does not do
    // in every browser.
    function insertBarButton() {
        const toggle = document.getElementById('theme-toggle');
        if (!toggle || document.querySelector('.kr-bar-search')) return;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'kr-bar-search';
        button.setAttribute('aria-label', 'Search the site');
        button.setAttribute('aria-haspopup', 'dialog');
        button.innerHTML = SEARCH_ICON;
        button.addEventListener('click', () => {
            button.focus({ preventScroll: true });
            open();
        });
        toggle.parentNode.insertBefore(button, toggle);
    }

    // The nav's Search button. The header is injected by shared-components.js,
    // so wait for #nav to exist before appending it.
    function insertNavButton() {
        const nav = document.getElementById('nav');
        if (!nav || document.querySelector('.kr-palette-hint')) return Boolean(nav);
        insertBarButton();
        const mac = krIsMac();
        const li = document.createElement('li');
        li.innerHTML = `<a href="#" class="kr-palette-hint" role="button" aria-label="Search the site" ` +
            `aria-haspopup="dialog" aria-keyshortcuts="${mac ? 'Meta+K' : 'Control+K'}">` +
            SEARCH_ICON +
            '<span class="kr-palette-word">Search</span>' +
            `<span class="kr-palette-kbd" aria-hidden="true">${mac ? '⌘K' : 'Ctrl K'}</span></a>`;
        const button = li.querySelector('a');
        button.addEventListener('click', (e) => {
            e.preventDefault();
            open();
        });
        // role="button" promises Space works as well as Enter.
        button.addEventListener('keydown', (e) => {
            if (e.key === ' ') {
                e.preventDefault();
                open();
            }
        });
        nav.appendChild(li);
        return true;
    }

    function whenNavExists() {
        if (insertNavButton()) return;
        const mo = new MutationObserver(() => {
            if (insertNavButton()) mo.disconnect();
        });
        mo.observe(document.body, { childList: true, subtree: true });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', whenNavExists);
    else whenNavExists();

    window.krPalette = {
        open,
        close,
        isOpen,
        ready: loadIndex,
        authorsReady: loadAuthors,
        textReady: loadText,
        search: (query) => search(query).map((r) => ({
            kind: r.entry.kind,
            title: r.entry.title,
            sub: r.entry.sub,
            href: r.entry.href,
            score: Math.round(r.score),
            fuzzy: Boolean(r.fuzzy),
            text: Boolean(r.text)
        })),
        suggest
    };
})();
