/**
 * The photographs' lightbox helpers (js/lightbox.js): the caption markup
 * the gallery and the photo map share, and which thumbnail stands in for
 * a full frame while it loads. Run with Node's own runner:
 *   node --test "tests/js/*.test.js"
 *
 * lightbox.js runs after shared-components.js in the vm context that
 * tests/js/runtime.js builds, as it does on a page. That context has no
 * <dialog>, so krLightbox is unsupported and the script only defines its
 * helpers (and the pictureRect and captionOf the dialog is built on).
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { ROOT, loadRuntime } = require('./runtime.js');

const rt = loadRuntime('/gallery.html');
vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', 'lightbox.js'), 'utf8'), rt, { filename: 'lightbox.js' });
const caption = rt.window.krLightboxCaption;
const lightbox = rt.window.krLightbox;
const source = lightbox.previewSource;

// The link an item came from, reduced to the calls made on it.
function link(imgSrc, attrs = {}, alt = null) {
    return {
        getAttribute: (name) => (name in attrs ? attrs[name] : null),
        querySelector: () => (imgSrc ? { currentSrc: imgSrc, getAttribute: () => alt } : null),
    };
}

test('krLightboxCaption: words escaped, and carried whole for the announcement', () => {
    const html = caption({ text: 'Nature · <b>"Arbor"</b>', stem: '12' });
    assert.ok(!html.includes('<b>'), html);
    assert.match(html, /data-caption="Nature · &lt;b&gt;&quot;Arbor&quot;&lt;\/b&gt;"/);
    // The words and the number are one run of text.
    assert.match(html, /^<span class="kr-lightbox-what"><span class="kr-lightbox-words"[^>]*>[^<]*<\/span> <span class="kr-lightbox-num">#12<\/span><\/span>/);
});

test('krLightboxCaption: a place links to the map, and Copy link defaults to the gallery', () => {
    const html = caption({ text: 'Ann Arbor', stem: '12', place: 'Ann Arbor, Michigan' });
    assert.match(html, /href="\/map\.html\?region=Ann%20Arbor%2C%20Michigan"/);
    assert.ok(!html.includes('Open in the gallery'), html);
    assert.match(html, /<button type="button" class="kr-lightbox-copy" data-url="\/gallery\.html\?photo=12">Copy link<\/button>$/);
});

test('krLightboxCaption: the map asks for a gallery link; a given url is what Copy link copies', () => {
    const html = caption({ stem: '7', gallery: true, url: 'gallery.html?photo=7&tag=bw' });
    assert.ok(!html.includes('kr-lightbox-words'), 'no words, no words span');
    assert.match(html, /<a class="kr-lightbox-link" href="\/gallery\.html\?photo=7">Open in the gallery &rarr;<\/a>/);
    assert.match(html, /data-url="gallery\.html\?photo=7&amp;tag=bw"/);
    assert.ok(!html.includes('map.html'), html);
});

test('krLightboxCaption: a frame with camera data says how it was taken, in one line', () => {
    const exif = { n: 335, camera: 'Canon EOS 60D', lens: 'EF-S 55-250mm f/4-5.6 IS STM', focal: 250, aperture: 6.3, shutter: '1/400', iso: 500 };
    assert.equal(caption.exposure(exif), 'EOS 60D · 250mm · f/6.3 · 1/400s · ISO 500');
    const html = caption({ text: 'Animals', stem: '335', exif });
    // After the words and the number, before Copy link, with a lead-in only a screen reader hears.
    assert.match(html, /#335<\/span><\/span> <span class="kr-lightbox-exif"><span class="kr-sr-only">Taken with <\/span>EOS 60D · 250mm · f\/6\.3 · 1\/400s · ISO 500<\/span> <button/);
    assert.ok(!html.includes('EF-S'), 'the lens is left to the figures');
});

test('krLightboxCaption: no camera data, no line', () => {
    assert.equal(caption.exposure(undefined), '');
    assert.equal(caption.exposure({ n: 7 }), '');
    for (const o of [{ stem: '7' }, { stem: '7', exif: undefined }, { stem: '7', exif: { n: 7 } }]) {
        assert.ok(!caption(o).includes('kr-lightbox-exif'), JSON.stringify(o));
    }
});

test('krLightboxCaption.exposure: whichever values the frame kept, escaped in the caption', () => {
    assert.equal(caption.exposure({ focal: 18, shutter: '2.5' }), '18mm · 2.5s');
    assert.equal(caption.exposure({ camera: 'Motorola Nexus 6', iso: 100 }), 'Motorola Nexus 6 · ISO 100');
    const html = caption({ stem: '1', exif: { camera: '<b>X</b>', focal: 50 } });
    assert.ok(!html.includes('<b>'), html);
    assert.match(html, /&lt;b&gt;X&lt;\/b&gt; · 50mm/);
});

test('krLightbox.previewSource: the thumbnail the reader clicked', () => {
    const src = rt.KR_RELEASE + '12.png';
    assert.equal(source({ src, el: link('https://www.kenreid.co.uk/img/photography/thumb/12.webp') }),
        'https://www.kenreid.co.uk/img/photography/thumb/12.webp');
});

test('krLightbox.previewSource: the repository thumbnail of a release frame opened from data', () => {
    assert.equal(source({ src: rt.KR_RELEASE + '12.png' }), '/img/photography/thumb/12.webp');
    // A post in full resolution mode shows the original in its link: that
    // is the file being opened, not a smaller stand-in.
    assert.equal(source({ src: rt.KR_RELEASE + '12.png', el: link(rt.KR_RELEASE + '12.png') }),
        '/img/photography/thumb/12.webp');
});

test('krLightbox.previewSource: nothing for an image that is its own link', () => {
    assert.equal(source({ src: '/blog/img/chart.png', el: link('https://www.kenreid.co.uk/blog/img/chart.png') }), '');
    assert.equal(source({ src: '/blog/img/chart.png' }), '');
    assert.equal(source({ src: rt.KR_RELEASE + '../evil.png' }), '');
});

test('krLightbox: no dialog in this browser, so a link is left to go to its picture', () => {
    assert.equal(lightbox.supported, false);
    assert.equal(lightbox.open([{ src: '/a.png' }], 0), null);
    assert.equal(lightbox.current, null);
});

test('krLightbox.captionOf: the words an item says, in order of how directly it says them', () => {
    const words = lightbox.captionOf;
    assert.equal(words({ text: ' Plain words ', el: link('/t.webp', { 'data-caption': 'Link' }) }), 'Plain words');
    assert.equal(words({ el: link('/t.webp', { 'data-caption': 'From the link' }, 'Alt') }), 'From the link');
    assert.equal(words({ el: link('/t.webp', {}, 'Alt text') }), 'Alt text');
    assert.equal(words({}), '');
    assert.equal(words(null), '');
});

test('krLightbox.pictureRect: the picture is contained in its box, centred', () => {
    const img = (box, nw, nh) => ({
        naturalWidth: nw, naturalHeight: nh,
        getBoundingClientRect: () => ({ left: box[0], top: box[1], width: box[2], height: box[3] }),
    });
    // Plain objects: the script's own live in another realm.
    const fit = (i) => JSON.parse(JSON.stringify(lightbox.pictureRect(i)));
    // A box the picture's own shape: the picture fills it.
    assert.deepEqual(fit(img([10, 20, 400, 300], 4000, 3000)), { left: 10, top: 20, width: 400, height: 300 });
    // A tall box round a wide picture: letterboxed top and bottom.
    assert.deepEqual(fit(img([0, 0, 400, 600], 4000, 2000)), { left: 0, top: 200, width: 400, height: 200 });
    // A wide box round a tall picture: pillarboxed.
    assert.deepEqual(fit(img([100, 0, 800, 400], 1000, 2000)), { left: 400, top: 0, width: 200, height: 400 });
    // Not loaded yet: the box itself.
    assert.deepEqual(fit(img([5, 6, 70, 80], 0, 0)), { left: 5, top: 6, width: 70, height: 80 });
});
