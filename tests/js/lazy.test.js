/**
 * The lazy parts of js/shared-components.js: the loader, the stubs the core
 * keeps for the names a lazy file defines, and the files themselves.
 *
 * runtime.js loads the core alone here (`lazy: false`), as a page runs it
 * before anything is fetched, and then each lazy file after it, as the
 * loader would. What this holds:
 *   - the loader asks for js/<name>.js once, from the right folder, and
 *     never rejects, so a file that cannot be fetched leaves the page as it
 *     was;
 *   - a stub waits for its file and then calls the real function, and ends
 *     the call when the file did not define the name;
 *   - every lazy file has an entry in KR_LAZY (the ?v= on its address), a
 *     header that answers the four questions, and the syntax the core is
 *     written in;
 *   - each name a lazy file lists is a stub in the core and the real thing
 *     once the file has run.
 *
 * Run: node --test tests/js/
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { ROOT, LAZY, loadRuntime } = require('./runtime.js');

// The names the core keeps as stubs, by the file that defines them.
const STUBS = {
    'post-end.js': ['renderPostEnd', 'renderNewsletterPopup', 'renderFloatingBlogShare',
        'renderRelatedPosts', 'renderGiscusComments', 'renderBlogThanksCta', 'renderMoreStories'],
    'post-extras.js': ['initCitePreviews', 'initDotplots'],
    'home-widgets.js': ['krQuoteRotator', 'renderBlueskyFeed'],
};

function read(rel) {
    return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

/** A page's core with `document.head` recording the scripts it is asked to add. */
function pageWith(pathname) {
    const rt = loadRuntime(pathname, [], { lazy: false });
    const added = [];
    rt.document.head.appendChild = (sc) => { added.push(sc); };
    return { rt, added };
}

test('krLoadLazy asks for each file once, from the folder the page is in', () => {
    const cases = [
        ['/index.html', ''],
        ['/blog/drafts/a.html', '../../'],
        ['/blog/drafts/series/b.html', '../../../'],
    ];
    for (const [pathname, prefix] of cases) {
        const { rt, added } = pageWith(pathname);
        const first = rt.krLoadLazy('post-end');
        const again = rt.krLoadLazy('post-end');
        assert.equal(first, again, 'the same promise for the same file');
        assert.equal(added.length, 1, `${pathname}: one script`);
        assert.match(added[0].src, new RegExp('^' + prefix.replace(/\./g, '\\.') + 'min/post-end\\.js\\?v=\\w+$'), pathname);
        rt.krLoadLazy('photo-strip');
        assert.equal(added.length, 2, 'a second file is its own request');
    }
});

test('krLoadLazy resolves true when the file runs and false when it fails, and never rejects', async () => {
    const { rt, added } = pageWith('/index.html');
    const ok = rt.krLoadLazy('post-extras');
    added[0].onload();
    assert.equal(await ok, true);
    const bad = rt.krLoadLazy('home-widgets');
    added[1].onerror();
    assert.equal(await bad, false);
});

test('a stub waits for its file, then runs the real function with the same arguments', async () => {
    const { rt, added } = pageWith('/blog/example.html');
    const call = rt.renderMoreStories('a', 'b');
    assert.equal(added.length, 1, 'the call asked for post-end.js');
    assert.match(added[0].src, /min\/post-end\.js/);
    // The file arrives and its declaration replaces the stub.
    vm.runInContext('function renderMoreStories() { return Array.prototype.join.call(arguments, "+"); }', rt);
    added[0].onload();
    assert.equal(await call, 'a+b');
});

test('a stub whose file did not define it ends the call instead of looping', async () => {
    const { rt, added } = pageWith('/blog/example.html');
    const call = rt.krQuoteRotator();
    added[0].onload();           // loaded, but the name is still the stub
    assert.equal(await call, undefined);
    const failed = rt.renderBlueskyFeed();
    added[0].onerror();          // home-widgets.js is the same file: already settled
    assert.equal(await failed, undefined);
});

test('every lazy file is in KR_LAZY, has its header, and keeps to the core\'s syntax', () => {
    const rt = loadRuntime('/index.html', [], { lazy: false });
    assert.ok(LAZY.length >= 4);
    for (const file of LAZY) {
        const name = file.replace(/\.js$/, '');
        assert.ok(rt.KR_LAZY[name], `${name} has no ?v= in KR_LAZY`);
        const src = read(`js/${file}`);
        for (const heading of ['Purpose', 'Loaded by', 'Exposes', 'Design notes']) {
            assert.ok(src.slice(0, src.indexOf('*/')).includes(heading), `${file}: header lacks "${heading}"`);
        }
        const code = src.split(String.fromCharCode(10)).filter((l) => !/^\s*(\*|\/\/|\/\*)/.test(l)).join(String.fromCharCode(10));
        assert.ok(!/=>|^\s*(let|const)\s|`/m.test(code), `${file}: ES5 only, like the core`);
        assert.ok(!/^['"]use strict['"]/m.test(code), `${file}: a plain global script`);
    }
});

test('every krLoadLazy name in the scripts has a version and a file', () => {
    const rt = loadRuntime('/index.html', [], { lazy: false });
    const used = new Set();
    for (const file of fs.readdirSync(path.join(ROOT, 'js')).filter((f) => f.endsWith('.js'))) {
        for (const m of read(`js/${file}`).matchAll(/kr(?:LoadLazy|LazyCall)\('([\w-]+)'/g)) used.add(m[1]);
    }
    assert.ok(used.size >= 7, `only ${used.size} lazy names found`);
    for (const name of used) {
        assert.ok(rt.KR_LAZY[name], `${name} is asked for but has no version in KR_LAZY`);
        assert.ok(fs.existsSync(path.join(ROOT, 'js', `${name}.js`)), `js/${name}.js does not exist`);
    }
    for (const name of Object.keys(rt.KR_LAZY)) {
        assert.ok(used.has(name), `${name} has a version in KR_LAZY but nothing asks for it`);
    }
});

test('the stubs are in the core, and the lazy files replace them', () => {
    const core = loadRuntime('/index.html', [], { lazy: false });
    const full = loadRuntime('/index.html');
    for (const [file, names] of Object.entries(STUBS)) {
        for (const name of names) {
            assert.equal(typeof core[name], 'function', `the core has no stub for ${name}`);
            assert.equal(typeof full[name], 'function', `${file} does not define ${name}`);
            assert.notEqual(core[name].toString(), full[name].toString(), `${file}: ${name} is still the stub`);
            assert.match(core[name].toString(), /krLazyCall/, `${name} in the core is not a stub`);
        }
    }
});

test('what the lazy files hold is not in the core, and what the pages call is', () => {
    const core = read('js/shared-components.js');
    // Every global an inline script of any page calls stays defined here.
    for (const name of ['renderHeader', 'renderFooter', 'renderPhotoStrip', 'renderSeriesPage', 'renderTopicPosts',
        'createBlogCardElement', 'krFetchJson', 'loadBlogPosts', 'krMarkNewPost', 'krParsePostDate',
        'applyJargonTooltips', 'krCopyText', 'krUpdateSearchCounter', 'renderFilterBar', 'openKrLightbox',
        'krLoadLiveCovers', 'krPhotoPool', 'updateLastfmStats', 'krHeaderHtml', 'krFooterHtml', 'krSkipLinkHtml',
        'krNavOptions', 'krBindHeader', 'krBindFooter']) {
        assert.match(core, new RegExp('^function ' + name + '\\b', 'm'), `${name} must stay in the core`);
    }
    // What the lazy files hold is defined in them only.
    for (const big of ['buildSignOff', 'buildGiscusSection', 'thanksActionsHtml', 'krShareRow', 'fillUpNext',
        'postNeighbours', 'addCarouselPauseControl', 'krFillPhotoStrip']) {
        assert.ok(!core.includes('function ' + big + '('), `${big} belongs to a lazy file`);
    }
});
