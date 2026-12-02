/**
 * The palette and the listing search reading the words of the posts' text
 * (data/search-words.json, js/palette.js, krPostSearchTexts). Run with
 * Node's own runner:
 *   node --test "tests/js/*.test.js"
 *
 * Its own file because the palette keeps what it loads: once the words are
 * in, every later search in the same runtime carries their rows.
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT, loadRuntime } = require('./runtime.js');

const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
const posts = readJson('data/posts.json');
const words = readJson('data/search-words.json');
const slugOf = (p) => p.url.replace(/^.*\//, '').replace(/\.html$/, '');

// A word one post's text holds and no other's, so the post is the answer.
const counts = new Map();
for (const list of Object.values(words)) for (const w of new Set(list.split(' '))) counts.set(w, (counts.get(w) || 0) + 1);
const lone = Object.entries(words).map(([slug, list]) => [slug, list.split(' ').find((w) => counts.get(w) === 1)])
    .filter(([, w]) => w)[0];

function palette(fetchJson) {
    const rt = loadRuntime('/index.html', ['palette.js']);
    rt.loadBlogPosts = () => Promise.resolve(posts);
    rt.krFetchJson = fetchJson || ((rel) => Promise.resolve(readJson(rel)));
    return rt.window.krPalette;
}

test('the words are not fetched, and no rows carry them, until asked for', async () => {
    const asked = [];
    const p = palette((rel) => { asked.push(rel); return Promise.resolve(readJson(rel)); });
    await p.ready();
    assert.ok(!asked.includes('data/search-words.json'));
    assert.equal(p.search(lone[1]).filter((r) => r.text).length, 0);
});

test('a word only the text uses finds its post, marked, after every other row', async () => {
    const p = palette();
    await p.textReady();
    const [slug, word] = lone;
    const rows = p.search(word);
    const hit = rows.find((r) => r.href.endsWith(`/${slug}.html`) || r.href.endsWith(`blog/${slug}.html`));
    assert.ok(hit, `"${word}" finds ${slug}: ${JSON.stringify(rows)}`);
    assert.equal(hit.text, true);
    assert.equal(hit.sub, 'Mentioned in the text');
    assert.equal(hit.kind, 'Post');
    const first = rows.findIndex((r) => r.text);
    assert.ok(rows.slice(first).every((r) => r.text), 'no other row after a text row');
});

test('a text row never displaces a title, tag or close match, and never repeats a row', async () => {
    const p = palette();
    await p.textReady();
    for (const query of ['evolution', 'photography', 'evolutionry', 'algorithms']) {
        const rows = p.search(query);
        assert.ok(rows.length <= 10, query);
        const first = rows.findIndex((r) => r.text);
        if (first > -1) assert.ok(rows.slice(first).every((r) => r.text), `${query}: text rows come last`);
        assert.equal(new Set(rows.map((r) => r.href)).size, rows.length, `${query}: no row twice`);
    }
    // The same rows with and without the words, before the text ones.
    const q = 'photography';
    const without = palette();
    await without.ready();
    const plain = without.search(q).map((r) => r.href);
    assert.equal(JSON.stringify(p.search(q).filter((r) => !r.text).map((r) => r.href)), JSON.stringify(plain));
});

test('typo matching still corrects a misspelt word with the words loaded', async () => {
    const p = palette();
    await p.textReady();
    for (const [typo, want] of [['algorthm', /algorithm/i], ['photgraphy', /photograph/i]]) {
        const rows = p.search(typo);
        assert.ok(rows.some((r) => want.test(r.title + ' ' + r.sub)), rows.map((r) => r.title).join(' | '));
        assert.ok(rows.filter((r) => r.fuzzy).length > 0, typo);
        const firstText = rows.findIndex((r) => r.text);
        assert.ok(firstText === -1 || rows.slice(0, firstText).every((r) => !r.text));
    }
});

test('a word in no post finds nothing, and short words are left alone', async () => {
    const p = palette();
    await p.textReady();
    assert.equal(p.search('zzyzxqk').length, 0);
    assert.equal(p.search('ab').filter((r) => r.text).length, 0);
});

test('every word of a query must be in the post, in its title, summary or words', async () => {
    const p = palette();
    await p.textReady();
    const [slug, word] = lone;
    const post = posts.find((x) => slugOf(x) === slug);
    const title = post.title.split(/\s+/).find((w) => w.replace(/\W/g, '').length >= 4).replace(/\W/g, '');
    const both = p.search(`${word} ${title}`);
    assert.ok(both.some((r) => r.href.endsWith(`${slug}.html`)), `${word} ${title}`);
    assert.equal(p.search(`${word} zzyzxqk`).filter((r) => r.href.endsWith(`${slug}.html`)).length, 0);
});

test('the file failing to load leaves the palette as it was', async () => {
    const p = palette((rel) => (rel === 'data/search-words.json'
        ? Promise.reject(new Error('offline')) : Promise.resolve(readJson(rel))));
    await p.textReady();
    assert.equal(p.search(lone[1]).length, 0);
    assert.ok(p.search('evolution').length > 0);
});

test('krPostSearchTexts: the words join the texts once krLoadSearchWords has them', async () => {
    const rt = loadRuntime('/blog.html');
    rt.krFetchJson = (rel) => Promise.resolve(readJson(rel));
    const [slug, word] = lone;
    const post = posts.find((x) => slugOf(x) === slug);
    assert.equal(rt.krListMatches(word, rt.krPostSearchTexts(post)), false, 'not before the file');
    assert.ok(await rt.krLoadSearchWords());
    assert.equal(rt.krListMatches(word, rt.krPostSearchTexts(post)), true);
    assert.equal(rt.krListMatches(word.slice(0, 5), rt.krPostSearchTexts(post)), true, 'a word start');
    // Another post's words do not leak in.
    const other = posts.find((x) => slugOf(x) !== slug);
    assert.equal(rt.krListMatches(word, rt.krPostSearchTexts(other)), false);
});

test('krLoadSearchWords: a failed fetch gives null and the texts stay as they were', async () => {
    const rt = loadRuntime('/blog.html');
    rt.krFetchJson = () => Promise.reject(new Error('offline'));
    assert.equal(await rt.krLoadSearchWords(), null);
    assert.deepEqual(Array.from(rt.krPostSearchTexts(posts[0])).slice(0, 2), [posts[0].title, posts[0].excerpt]);
});
