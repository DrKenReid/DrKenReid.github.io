/**
 * The header, skip link and footer builders (js/shared-components.js):
 * krHeaderHtml, krFooterHtml and krSkipLinkHtml return markup as strings
 * and touch no DOM, which is what lets the page generator run them under
 * Node and bake the result into every page. Run with Node's own runner:
 *   node --test "tests/js/*.test.js"
 *
 * What is pinned here is the markup itself: which item is current, where
 * the links point from each kind of page, and that the footer follows
 * KR_PAGES. That the browser binds baked markup and builds the same DOM
 * for an empty slot is the smoke suite's check, since it needs a DOM.
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadRuntime } = require('./runtime.js');

const rt = loadRuntime('/index.html');

const hrefs = (html) => [...html.matchAll(/<a [^>]*href="([^"]*)"/g)].map((m) => m[1]);
const current = (html) => [...html.matchAll(/<a [^>]*href="([^"]*)"[^>]*aria-current="page"/g)].map((m) => m[1]);

test('the builders are pure: no DOM, the same string for the same options', () => {
    const opts = { basePath: '/', active: 'gallery', child: 'map' };
    assert.equal(rt.krHeaderHtml(opts), rt.krHeaderHtml(opts));
    assert.equal(rt.krFooterHtml({ prefix: './', share: true, year: 2026 }),
        rt.krFooterHtml({ prefix: './', share: true, year: 2026 }));
});

test('the header opens with the skip link and holds one nav, one toggle, one menu button', () => {
    const html = rt.krHeaderHtml({ basePath: '/', active: 'about' });
    assert.ok(html.startsWith(rt.krSkipLinkHtml()));
    assert.equal(rt.krSkipLinkHtml(), '<a class="skip-link" href="#main-content">Skip to main content</a>');
    for (const needle of ['id="alimeNav"', 'id="theme-toggle"', 'class="classy-navbar-toggler"']) {
        assert.equal(html.split(needle).length - 1, 1, needle);
    }
    assert.match(html, /<nav [^>]*aria-label="Primary"/);
});

test('the header is written as the desktop bar, for the script to set from the width', () => {
    const html = rt.krHeaderHtml({ basePath: '/' });
    assert.match(html, /classy-nav-container breakpoint-off/);
    assert.doesNotMatch(html, /breakpoint-on/);
});

test('an item with a menu carries the classes krInitNav would add, in its order', () => {
    const html = rt.krHeaderHtml({ basePath: '/', active: 'literature' });
    assert.match(html, /<li class="active cn-dropdown-item has-down"><a href="\/literature\.html"/);
    assert.match(html, /<li class="cn-dropdown-item has-down"><a href="\/blog\.html"/);
    assert.match(html, /<li class="cn-dropdown-item has-down"><a href="\/gallery\.html"/);
    assert.match(html, /<li class="cn-dropdown-item has-down"><a href="\/data_science\.html"/);
});

test('the current page is marked once, and a child page marks the child, not its parent', () => {
    const cases = [
        [{ active: 'about' }, ['/about.html']],
        [{ active: 'blog' }, ['/blog.html']],
        [{ active: 'blog', blogChild: 'series-index' }, ['/series.html']],
        [{ active: 'blog', blogChild: 'series-feedback' }, []],
        [{ active: 'gallery' }, ['/gallery.html']],
        [{ active: 'gallery', child: 'map' }, ['/map.html']],
        [{ active: 'data_science', child: 'lab' }, ['/lab.html']],
        [{ active: 'literature', child: 'quotes' }, ['/quotes.html']],
        [{ active: 'music' }, ['/music.html']],
        [{ active: 'contact' }, ['/contact.html']],
        [{ active: '' }, []],
        [{}, []],
    ];
    for (const [opts, want] of cases) {
        const html = rt.krHeaderHtml(Object.assign({ basePath: '/' }, opts));
        assert.deepEqual(current(html), want, JSON.stringify(opts));
    }
});

test('a page that names itself the old way is placed by KR_NAV_LEGACY', () => {
    const html = rt.krHeaderHtml({ basePath: '/', active: 'hobbies', hobbiesChild: 'quotes' });
    assert.deepEqual(current(html), ['/quotes.html']);
    assert.match(html, /<li class="active cn-dropdown-item has-down"><a href="\/literature\.html"/);
});

test('every link is under the page\'s base path', () => {
    for (const basePath of ['/', '../', './']) {
        const links = hrefs(rt.krHeaderHtml({ basePath })).filter((h) => h !== '#main-content');
        assert.ok(links.length >= 12, `${links.length} links`);
        for (const href of links) assert.ok(href.startsWith(basePath), `${href} under ${basePath}`);
    }
});

test('the header reaches every section and the pages under them without script', () => {
    const links = hrefs(rt.krHeaderHtml({ basePath: '/' }));
    for (const file of ['about', 'blog', 'series', 'gallery', 'map', 'slideshow', 'data_science', 'lab', 'literature',
        'books', 'quotes', 'music', 'contact', 'index']) {
        assert.ok(links.includes(`/${file}.html`), `no link to ${file}.html`);
    }
});

test('the toggle names its action for the theme the page is in', () => {
    assert.match(rt.krHeaderHtml({ basePath: '/' }), /id="theme-toggle" class="theme-toggle" aria-label="Switch to dark mode"/);
    assert.match(rt.krHeaderHtml({ basePath: '/', dark: true }), /aria-label="Switch to light mode" title="Switch to light mode"/);
});

test('what comes from posts.json is not baked', () => {
    const html = rt.krHeaderHtml({ basePath: '/', active: 'blog' });
    assert.doesNotMatch(html, /kr-nav-recent/);
    assert.equal((html.match(/kr-nav-group-label/g) || []).length, 2);
    const footer = rt.krFooterHtml({ prefix: './', share: false, year: 2026 });
    assert.equal((footer.match(/<ul class="kr-footer-posts" id="kr-footer-posts"><li><a href="\.\/blog\.html">All posts<\/a><\/li><\/ul>/g) || []).length, 1);
});

test('the footer lists the pages KR_PAGES puts there, under the page\'s prefix', () => {
    for (const prefix of ['./', '../', '/']) {
        const links = hrefs(rt.krFooterHtml({ prefix, share: true, year: 2026 }));
        for (const page of rt.KR_PAGES.filter((p) => p.inFooter)) {
            assert.ok(links.includes(prefix + page.href), `${prefix}${page.href}`);
        }
        assert.ok(!links.includes(prefix + 'index.html'), 'home is not in the footer');
    }
});

test('the share button is on a page, not on a post', () => {
    assert.match(rt.krFooterHtml({ prefix: './', share: true, year: 2026 }), /class="kr-footer-share"/);
    assert.doesNotMatch(rt.krFooterHtml({ prefix: '../', share: false, year: 2026 }), /kr-footer-share/);
});

test('the footer states its year and keeps the RSS link and the palette hint', () => {
    const html = rt.krFooterHtml({ prefix: './', share: false, year: 2031 });
    assert.match(html, /Copyright &copy; 2031 Ken Reid\./);
    assert.ok(hrefs(html).includes('/feed.xml'));
    assert.match(html, /<kbd class="kr-kbd-mod">Ctrl<\/kbd>/);
});
