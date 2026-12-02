/**
 * Loads js/shared-components.js for the Node tests, as a page at
 * `pathname` would run it. Not a *.test.js file, so the runner's glob
 * does not take it for a suite.
 *
 * The script is a browser global script, so it is evaluated in a vm
 * context with just enough of a document for its top level to run on a
 * page that has no header, post or listing mount (every render* call then
 * returns early). The helpers under test touch no DOM, or only the few
 * element methods the stubs provide. One copy, so a global the script
 * starts to need at load (URLSearchParams did) is added for every suite.
 *
 * The lazy parts (LAZY, below) run after it in the same context, as they
 * do on a page once the core has fetched them, so the globals they define
 * are there to test; `lazy: false` leaves the core on its own, with its
 * stubs (tests/js/lazy.test.js). `scripts` names more files under js/ to
 * run after them, as a page loads them (palette.js for its search). The
 * document reports itself still loading, so a script that waits for
 * DOMContentLoaded to build its DOM waits for ever and builds none.
 *
 * No season is on (sessionStorage says 'none', as the browser checks'
 * set_season does), so a suite run on 31 October sees the site it sees
 * on any other day; the season tests call krSeasonOnDate with dates.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..', '..');

// The files the core loads when they are wanted (krLoadLazy). They define
// plain globals and start themselves only on a page that has what they
// draw, so in this document, which has none, they only define.
const LAZY = ['post-end.js', 'photo-strip.js', 'post-extras.js', 'home-widgets.js'];

function loadRuntime(pathname = '/index.html', scripts = [], { lazy = true } = {}) {
    const noop = () => {};
    const element = {
        classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
        getAttribute: () => null,
        setAttribute: noop,
        removeAttribute: noop,
        style: {},
    };
    const document = {
        documentElement: element,
        body: element,
        head: element,
        baseURI: 'https://www.kenreid.co.uk' + pathname,
        readyState: 'loading',
        querySelector: () => null,
        querySelectorAll: () => [],
        getElementById: () => null,
        addEventListener: noop,
        createElement: () => Object.assign({}, element),
    };
    const window = {
        addEventListener: noop,
        matchMedia: () => ({ matches: false, addEventListener: noop }),
        location: { pathname, hostname: 'www.kenreid.co.uk', protocol: 'https:', search: '' },
        requestAnimationFrame: noop,
    };
    const store = (seed) => ({
        getItem: (k) => (k in seed ? seed[k] : null),
        setItem: (k, v) => { seed[k] = String(v); },
        removeItem: (k) => { delete seed[k]; },
    });
    const context = vm.createContext({
        window, document, navigator: {}, location: window.location,
        console, URL, URLSearchParams, setTimeout, clearTimeout, Promise,
        sessionStorage: store({ 'kr-season-preview': 'none' }), localStorage: store({}),
    });
    window.document = document;
    for (const name of ['shared-components.js', ...(lazy ? LAZY : []), ...scripts]) {
        const source = fs.readFileSync(path.join(ROOT, 'js', name), 'utf8');
        vm.runInContext(source, context, { filename: name });
    }
    return context;
}

module.exports = { ROOT, LAZY, loadRuntime };
