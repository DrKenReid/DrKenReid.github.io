/**
 * The command palette's typo tolerance, page aliases and empty state
 * (js/palette.js), through krPalette.search() and krPalette.suggest(), and
 * the edit-distance function read out of the file. Run with Node's own
 * runner:
 *   node --test "tests/js/*.test.js"
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT, loadRuntime } = require('./runtime.js');

const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
const source = fs.readFileSync(path.join(ROOT, 'js/palette.js'), 'utf8');

// editDistance as the file writes it, so the test runs the shipped code.
const body = /^[ \t]*function editDistance\(a, b, max\) \{\r?\n([\s\S]*?)^ {4}\}/m.exec(source);
const editDistance = new Function('a', 'b', 'max', body[1]);

const rt = loadRuntime('/index.html', ['palette.js']);
rt.loadBlogPosts = () => Promise.resolve(readJson('data/posts.json'));
rt.krFetchJson = (rel) => Promise.resolve(readJson(rel));
const palette = rt.window.krPalette;
const ready = palette.ready();

const titles = (query) => palette.search(query).map((r) => r.title);

test('edit distance counts a slip, a drop, an add and a swap as one', () => {
    assert.equal(editDistance('bayesian', 'bayesian', 2), 0);
    assert.equal(editDistance('bayesan', 'bayesian', 2), 1, 'dropped letter');
    assert.equal(editDistance('bayesiian', 'bayesian', 2), 1, 'added letter');
    assert.equal(editDistance('bayasian', 'bayesian', 2), 1, 'changed letter');
    assert.equal(editDistance('baeysian', 'bayesian', 2), 1, 'swapped neighbours');
    assert.equal(editDistance('photgraphy', 'photography', 2), 1);
    assert.equal(editDistance('algorthm', 'algorithm', 2), 1);
    assert.equal(editDistance('evolutionry', 'evolutionary', 2), 1);
});

test('edit distance gives up past the limit, and never undercounts', () => {
    assert.equal(editDistance('abcdef', 'abcxyz', 1), 2, 'max + 1 once past the limit');
    assert.equal(editDistance('abcdef', 'abcxyz', 3), 3);
    assert.equal(editDistance('abc', 'abcdefgh', 2), 3, 'length alone rules it out');
    assert.equal(editDistance('ab', 'ba', 1), 1);
    assert.equal(editDistance('ca', 'abc', 3), 3, 'two edits by the swap rule are three here');
    assert.equal(editDistance('', 'abc', 5), 3);
});

test('misspelt words find the posts that hold the right ones', async () => {
    await ready;
    // "bayesan" reads as a word only once a post is about Bayes.
    const cases = {
        'evolutionry algorthm': /evolution|algorithm/i,
        evolutionry: /evolution/i,
        algorthm: /algorithm/i,
        photgraphy: /photograph/i,
    };
    for (const [query, want] of Object.entries(cases)) {
        const rows = palette.search(query);
        assert.ok(rows.length > 0, `"${query}" finds something`);
        assert.ok(rows.some((r) => want.test(r.title + ' ' + r.sub)), `"${query}" finds ${want}: ${titles(query).join(' | ')}`);
    }
    assert.ok(palette.search('evolutionry algorthm').every((r) => r.fuzzy), 'both words misspelt: every row is a close match');
});

test('a close match ranks under every exact one and never displaces one', async () => {
    await ready;
    for (const query of ['photgraphy', 'evolutionry', 'evolutionry algorthm', 'photography', 'algorithms']) {
        const rows = palette.search(query);
        const first = rows.findIndex((r) => r.fuzzy);
        if (first > -1) {
            assert.ok(rows.slice(first).every((r) => r.fuzzy), `${query}: no exact row after a close one`);
            const low = Math.min(...rows.slice(0, first).map((r) => r.score), Infinity);
            assert.ok(rows.slice(first).every((r) => r.score <= low || first === 0), `${query}: scores`);
        }
        assert.ok(rows.length <= 10, `${query}: at most ten rows`);
    }
    // One that is spelt right has no close rows at all.
    assert.equal(palette.search('photography').filter((r) => r.fuzzy).length, 0);
    // A misspelt word beside a right one keeps the exact rows in front.
    const mixed = palette.search('photography evolutionry');
    const lead = mixed.findIndex((r) => r.fuzzy);
    assert.ok(lead === -1 || mixed.slice(lead).every((r) => r.fuzzy));
});

test('a word that is there is never corrected, and a short one is left alone', async () => {
    await ready;
    for (const query of ['bayes', 'algorithms', 'photos', 'lens', 'evolutionary algorithms']) {
        assert.equal(palette.search(query).filter((r) => r.fuzzy).length, 0, query);
    }
    assert.equal(palette.search('xyzzy').length, 0);
    assert.equal(palette.search('zzzzzzzz').length, 0, 'nothing is near it');
});

test('a query that finds nothing is offered a reading, or none', async () => {
    await ready;
    assert.equal(palette.suggest('zzzzzzzz'), null);
    assert.equal(palette.suggest('sepsis'), null);
    assert.equal(palette.suggest(''), null);
    // Two letters wrong in a seven-letter word: too far to act on, near
    // enough to ask about.
    const word = 'gallery';
    const far = 'gxllxry';
    assert.equal(palette.search(far).filter((r) => r.fuzzy).length, 0, 'not acted on');
    assert.equal(palette.suggest(far), word, 'but offered');
});

test('pages answer the words people type for them', async () => {
    await ready;
    const file = (r) => r.href.split('?')[0].split('/').pop();
    const wants = {
        'subscribe.html': ['rss', 'feed', 'subscribe', 'newsletter', 'email', 'follow'],
        'privacy.html': ['privacy', 'cookies', 'forget'],
        'contact.html': ['contact', 'email ken', 'email'],
        'colophon.html': ['colophon', 'how this site is built'],
        'slideshow.html': ['slideshow'],
        'map.html': ['map'],
        'quotes.html': ['quotes'],
        'lab.html': ['lab'],
    };
    for (const [page, queries] of Object.entries(wants)) {
        for (const q of queries) {
            assert.ok(palette.search(q).some((r) => file(r) === page), `"${q}" finds ${page}`);
        }
    }
    for (const q of ['rss', 'newsletter', 'subscribe']) {
        assert.equal(file(palette.search(q)[0]), 'subscribe.html', `"${q}": Subscribe first`);
    }
    assert.ok(palette.search('rss').some((r) => file(r) === 'blog.html'), 'the Blog still answers "rss"');
});

test('the theme switch is a row, named for what it does', async () => {
    await ready;
    for (const q of ['dark mode', 'light mode', 'theme']) {
        const row = palette.search(q).find((r) => r.kind === 'Action');
        // The runtime has no header, so no toggle to press and no row.
        assert.equal(row, undefined, `"${q}": no toggle on this page, no row`);
    }
});

const withToggle = loadRuntime('/index.html', ['palette.js']);
withToggle.loadBlogPosts = () => Promise.resolve(readJson('data/posts.json'));
withToggle.krFetchJson = (rel) => Promise.resolve(readJson(rel));

test('with a toggle on the page the row offers the other theme', async () => {
    const win = withToggle.window;
    const doc = win.document;
    if (!doc || typeof doc.getElementById !== 'function') return;
    const real = doc.getElementById.bind(doc);
    doc.getElementById = (id) => (id === 'theme-toggle' ? { click() {} } : real(id));
    await win.krPalette.ready();
    const row = win.krPalette.search('dark mode').find((r) => r.kind === 'Action');
    assert.ok(row, 'dark mode finds the action');
    assert.match(row.title, /^Switch to (light|dark) theme$/);
    for (const q of ['light mode', 'theme']) {
        assert.ok(win.krPalette.search(q).some((r) => r.kind === 'Action'), q);
    }
    doc.getElementById = real;
});
