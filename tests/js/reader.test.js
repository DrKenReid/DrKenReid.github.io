/**
 * js/reader.js's pure helpers (new since the last visit, saved reading
 * position, card notes), run with Node's own test runner:
 *   node --test "tests/js/*.test.js"
 *
 * The script is a browser global script, so it runs in a vm context with
 * a stub page that has no cards and no post: its start-up then only
 * records the visit and the helpers are read back from window.krReader.
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..', '..');

function load(local = {}, session = {}) {
    const noop = () => {};
    const store = (seed) => ({
        getItem: (k) => (k in seed ? seed[k] : null),
        setItem: (k, v) => { seed[k] = String(v); },
        removeItem: (k) => { delete seed[k]; },
    });
    const attrs = {};
    const el = { setAttribute: (k, v) => { attrs[k] = v; }, removeAttribute: (k) => { delete attrs[k]; } };
    const document = {
        documentElement: el, readyState: 'complete', addEventListener: noop,
        querySelector: () => null, querySelectorAll: () => [], getElementById: () => null,
    };
    const window = {
        localStorage: store(local), sessionStorage: store(session),
        location: { href: 'https://www.kenreid.co.uk/index.html', pathname: '/index.html' },
        addEventListener: noop, setTimeout, clearTimeout,
    };
    const context = vm.createContext({ window, document, URL, Date, JSON, Object });
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', 'reader.js'), 'utf8'), context, { filename: 'reader.js' });
    return { r: window.krReader, local, session, attrs };
}

const NOW = new Date(2026, 10, 30, 12, 0, 0).getTime();
const day = (y, m, d) => new Date(y, m - 1, d).getTime();

test('parseDay reads ISO days and the date text the cards show', () => {
    const { r } = load();
    assert.equal(r.parseDay('2026-11-20'), day(2026, 11, 20));
    assert.equal(r.parseDay('20 November 2026'), day(2026, 11, 20));
    assert.equal(r.parseDay('5 Nov 2026'), day(2026, 11, 5));
    assert.ok(isNaN(r.parseDay('')));
    assert.ok(isNaN(r.parseDay('5 Smarch 2026')));
});

test('the reference is capped at 60 days and never in the future', () => {
    const { r } = load();
    assert.ok(isNaN(r.referenceMs(null, NOW)));
    assert.ok(isNaN(r.referenceMs('-', NOW)));
    assert.ok(isNaN(r.referenceMs('garbage', NOW)));
    const recent = new Date(NOW - 3 * 864e5).toISOString();
    assert.equal(r.referenceMs(recent, NOW), Date.parse(recent));
    assert.equal(r.referenceMs('2020-01-01T00:00:00Z', NOW), NOW - 60 * 864e5);
    assert.equal(r.referenceMs(new Date(NOW + 1e7).toISOString(), NOW), NOW);
});

test('a post is new only on a later calendar day than the visit', () => {
    const { r } = load();
    const ref = new Date(2026, 10, 20, 18, 30).getTime();
    assert.equal(r.isNewSince(day(2026, 11, 20), ref), false);
    assert.equal(r.isNewSince(day(2026, 11, 21), ref), true);
    assert.equal(r.isNewSince(day(2026, 11, 1), ref), false);
    assert.equal(r.isNewSince(NaN, ref), false);
    assert.equal(r.isNewSince(day(2026, 11, 21), NaN), false);
});

test('the badge decision skips read posts and cards that already have one', () => {
    const { r } = load();
    const ref = day(2026, 11, 1);
    const d = day(2026, 11, 10);
    assert.equal(r.shouldBadge(d, ref, false, false), true);
    assert.equal(r.shouldBadge(d, ref, true, false), false);
    assert.equal(r.shouldBadge(d, ref, false, true), false);
    assert.equal(r.shouldBadge(d, NaN, false, false), false);
});

test('countNew counts unread posts after the visit; the line handles one', () => {
    const { r } = load();
    const posts = [
        { date: '2026-11-20', url: 'blog/a.html' },
        { date: '2026-11-10', url: 'blog/b.html' },
        { date: '2026-10-01', url: 'blog/c.html' },
    ];
    const ref = day(2026, 11, 1);
    assert.equal(r.countNew(posts, ref, {}), 2);
    assert.equal(r.countNew(posts, ref, { a: '2026-11-21' }), 1);
    assert.equal(r.countNew(posts, NaN, {}), 0);
    assert.equal(r.newLine(1), '1 new since your last visit');
    assert.equal(r.newLine(3), '3 new since your last visit');
});

test('slugOf matches post paths only', () => {
    const { r } = load();
    assert.equal(r.slugOf('/blog/voyager-is-still-talking.html'), 'voyager-is-still-talking');
    assert.equal(r.slugOf('blog/x.html'), 'x');
    assert.equal(r.slugOf('/blog/drafts/x.html'), '');
    assert.equal(r.slugOf('/index.html'), '');
});

test('fraction and scroll target agree down an article', () => {
    const { r } = load();
    assert.equal(r.fractionAt(1000, 1000, 5000, 800), 0);
    assert.equal(r.fractionAt(500, 1000, 5000, 800), 0);
    assert.equal(r.fractionAt(1000 + 4200, 1000, 5000, 800), 1);
    assert.equal(r.fractionAt(1000 + 2100, 1000, 5000, 800), 0.5);
    assert.equal(r.fractionAt(10, 0, 500, 800), 0);
    assert.equal(r.scrollTarget(0.5, 1000, 5000, 800), 3100);
});

test('updatePos records, drops read or finished posts and keeps the 30 newest', () => {
    const { r } = load();
    let map = r.updatePos({}, 'a', 0.4, 1000, false);
    assert.equal(JSON.stringify(map), JSON.stringify({ a: { f: 0.4, t: 1000 } }));
    map = r.updatePos(map, 'a', 0.96, 2000, false);
    assert.equal(JSON.stringify(map), '{}');
    map = r.updatePos({ a: { f: 0.4, t: 1 } }, 'a', 0.5, 2, true);
    assert.equal(JSON.stringify(map), '{}');
    map = {};
    for (let i = 0; i < 35; i++) map = r.updatePos(map, 'p' + i, 0.5, 1000 + i, false);
    assert.equal(Object.keys(map).length, 30);
    assert.ok(map.p34 && !map.p0 && !map.p4 && map.p5);
    map = r.updatePos({ bad: { f: 7, t: 1 }, worse: null, ok: { f: 0.2, t: 5 } }, 'x', 0.3, 9, false);
    assert.equal(Object.keys(map).sort().join(), 'ok,x');
});

test('resumeFor needs a mid-article fraction at least ten seconds old', () => {
    const { r } = load();
    const e = (f, t) => ({ f, t });
    assert.equal(r.resumeFor(e(0.4, 1000), 1000 + 10000), 0.4);
    assert.equal(r.resumeFor(e(0.4, 1000), 1000 + 9999), -1);
    assert.equal(r.resumeFor(e(0.05, 1), 1e9), -1);
    assert.equal(r.resumeFor(e(0.95, 1), 1e9), -1);
    assert.equal(r.resumeFor(undefined, 1e9), -1);
});

test('a card note gives the percentage, only for an unread part-read post', () => {
    const { r } = load();
    assert.equal(r.noteText({ f: 0.6, t: 1 }, false), '60% read');
    assert.equal(r.noteText({ f: 0.6, t: 1 }, true), '');
    assert.equal(r.noteText({ f: 0.02, t: 1 }, false), '');
    assert.equal(r.noteText(undefined, false), '');
});

test('start-up keeps one reference for the session and stores the visit', () => {
    const first = load();
    assert.equal(first.session['kr-visit-ref'], '-');
    assert.ok(!isNaN(Date.parse(first.local['kr-last-visit'])));
    const earlier = '2026-11-01T10:00:00.000Z';
    const second = load({ 'kr-last-visit': earlier });
    assert.equal(second.session['kr-visit-ref'], earlier);
    assert.notEqual(second.local['kr-last-visit'], earlier);
    const reload = load({ 'kr-last-visit': 'later' }, { 'kr-visit-ref': earlier });
    assert.equal(reload.session['kr-visit-ref'], earlier);
    assert.equal(reload.local['kr-last-visit'], 'later');
});

test('a stored text size is applied at once; the default leaves no attribute', () => {
    assert.equal(load({ 'kr-prose': 'l' }).attrs['data-prose'], 'l');
    assert.equal(load({ 'kr-prose': 's' }).attrs['data-prose'], 's');
    assert.equal(load({ 'kr-prose': 'x' }).attrs['data-prose'], undefined);
    assert.equal(load().attrs['data-prose'], undefined);
});
