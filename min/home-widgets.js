/* js/home-widgets.js without its comments (.github/scripts/minify_js.py). Read that one. */
var KR_QUOTE = { FADE_MS: 340, DWELL_PER_WORD: 260, DWELL_MIN: 7000, DWELL_MAX: 16000, LONG_WORDS: 45, SWIPE_MIN: 50 };
function krQuoteRotator(section, quotes, opts) {
if (!section || !quotes || !quotes.length) return;
var body = section.querySelector('.kr-home-quote__body');
var text = section.querySelector('.kr-home-quote__text');
var attr = section.querySelector('.kr-home-quote__attr');
if (!body || !text || !attr) return;
var controls = section.querySelector('.kr-home-quote__controls');
var toggle = section.querySelector('.kr-home-quote__toggle');
var bar = section.querySelector('.kr-home-quote__bar');
var reduceMotion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
var still = !!(reduceMotion && reduceMotion.matches);
var paused = false;
var held = false;
var count = quotes.length;
var start = ((((opts && opts.start) || 0) % count) + count) % count;
var pending = start, fading = null;
function line(q) {
if (!q.book) return krEscapeHtml(q.author);
return krEscapeHtml(q.author) + ' · <a class="kr-home-quote__book" href="' +
krEscapeHtml(krGoodreadsHref(q.book, q.author, q.g)) +
'" target="_blank" rel="noopener noreferrer">' + krEscapeHtml(krBookTitle(q.book).title) + '</a>';
}
function words(q) { return String(q.quote).split(/\s+/).length; }
function set(textEl, attrEl, q) {
textEl.textContent = '“' + q.quote + '”';
textEl.classList.toggle('kr-home-quote__text--long', words(q) > KR_QUOTE.LONG_WORDS);
attrEl.innerHTML = line(q);
}
function reserve() {
var ghost = body.cloneNode(true);
ghost.removeAttribute('id');
ghost.setAttribute('aria-hidden', 'true');
ghost.style.cssText = 'position:absolute;left:0;right:0;top:0;min-height:0;visibility:hidden;pointer-events:none;';
body.parentNode.appendChild(ghost);
var gt = ghost.querySelector('.kr-home-quote__text');
var ga = ghost.querySelector('.kr-home-quote__attr');
[gt, ga].forEach(function(el) { el.style.setProperty('transition', 'none', 'important'); });
var tall = 0;
quotes.forEach(function(q) {
set(gt, ga, q);
tall = Math.max(tall, ghost.offsetHeight);
});
ghost.parentNode.removeChild(ghost);
body.style.minHeight = tall + 'px';
}
function show(n) {
var q = quotes[n];
set(text, attr, q);
if (still || !bar) return;
section.style.setProperty('--kr-quote-dwell',
Math.min(Math.max(words(q) * KR_QUOTE.DWELL_PER_WORD, KR_QUOTE.DWELL_MIN), KR_QUOTE.DWELL_MAX) + 'ms');
bar.style.animation = 'none';
void bar.offsetWidth;
bar.style.animation = '';
}
function step(d, asked) {
pending = ((pending + d) % count + count) % count;
body.setAttribute('aria-live', asked || paused || still ? 'polite' : 'off');
if (still) { show(pending); return; }
clearTimeout(fading);
body.style.opacity = '0';
fading = setTimeout(function() {
show(pending);
body.style.opacity = '1';
}, KR_QUOTE.FADE_MS);
}
function stop() {
still = true;
clearTimeout(fading);
body.style.opacity = '1';
section.classList.remove('kr-home-quote--running');
body.setAttribute('aria-live', 'polite');
}
show(start);
body.setAttribute('aria-live', still ? 'polite' : 'off');
if (document.fonts && document.fonts.ready) document.fonts.ready.then(reserve); else reserve();
var resized = null;
window.addEventListener('resize', function() {
clearTimeout(resized);
resized = setTimeout(reserve, 200);
});
if (controls) controls.hidden = false;
var prev = section.querySelector('.kr-home-quote__nav:not(.kr-home-quote__nav--next)');
var next = section.querySelector('.kr-home-quote__nav--next');
if (prev) prev.addEventListener('click', function() { step(-1, true); });
if (next) next.addEventListener('click', function() { step(1, true); });
var startX = 0;
section.addEventListener('touchstart', function(e) { startX = e.changedTouches[0].screenX; }, { passive: true });
section.addEventListener('touchend', function(e) {
var dx = startX - e.changedTouches[0].screenX;
if (Math.abs(dx) > KR_QUOTE.SWIPE_MIN) step(dx > 0 ? 1 : -1, true);
}, { passive: true });
if (still) return;
section.classList.add('kr-home-quote--running');
if (bar) bar.addEventListener('animationend', function() {
if (paused || still) return;
if (!held) { step(1, false); return; }
bar.style.animation = 'none';
void bar.offsetWidth;
bar.style.animation = '';
});
var hold = function(on) { return function(e) {
if (e.target.closest && e.target.closest('.kr-home-quote__book')) held = on;
}; };
attr.addEventListener('mouseover', hold(true));
attr.addEventListener('mouseout', hold(false));
attr.addEventListener('focusin', hold(true));
attr.addEventListener('focusout', hold(false));
if (toggle) {
toggle.addEventListener('click', function() {
paused = !paused;
section.classList.toggle('kr-home-quote--paused', paused);
toggle.setAttribute('aria-label', paused ? 'Resume the quotations' : 'Pause the quotations');
body.setAttribute('aria-live', paused ? 'polite' : 'off');
});
}
if (reduceMotion && reduceMotion.addEventListener) {
reduceMotion.addEventListener('change', function(e) { if (e.matches) stop(); });
}
}
function renderBlueskyFeed(el, opts) {
if (!el) return Promise.resolve();
var limit = (opts && opts.limit) || 5;
var profileLink = '<a class="bsky-post-view-link" href="' + KR_BSKY_PROFILE + '" target="_blank" rel="noopener noreferrer">View on Bluesky</a>';
el.innerHTML = ('<div class="bsky-post-card"><span class="kr-skel-bar" style="width:35%;"></span>' +
'<span class="kr-skel-bar" style="width:92%;"></span>' +
'<span class="kr-skel-bar" style="width:78%;"></span></div>').repeat(Math.min(limit, 3));
function card(item) {
var post = item.post, record = post.record, author = post.author || {};
var handle = krEscapeHtml(author.handle || 'kenreid.co.uk');
var created = new Date(record.createdAt);
var date = isNaN(created) ? '' : created.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
var profile = krEscapeHtml('https://bsky.app/profile/' + encodeURIComponent(author.handle || 'kenreid.co.uk'));
var embed = post.embed || {};
var media = embed.$type === 'app.bsky.embed.recordWithMedia#view' ? embed.media : embed;
var images = media && media.$type === 'app.bsky.embed.images#view' ? (media.images || []).slice(0, 4) : [];
var imagesHtml = images.length
? '<div class="bsky-post-images count-' + images.length + '">' + images.map(function(img) {
return '<img class="bsky-post-img" src="' + krEscapeHtml(img.thumb) + '" alt="' +
krEscapeHtml(img.alt || 'Image attached to the post') + '" loading="lazy">';
}).join('') + '</div>'
: '';
return '<div class="bsky-post-card">' +
'<div class="bsky-post-header">' +
(author.avatar
? '<a href="' + profile + '" target="_blank" rel="noopener noreferrer" aria-label="@' + handle + ' on Bluesky">' +
'<img class="bsky-post-avatar" src="' + krEscapeHtml(author.avatar) + '" alt="" loading="lazy"></a>'
: '') +
'<div><div class="bsky-post-handle">@' + handle + '</div>' +
'<div class="bsky-post-date">' + krEscapeHtml(date) + '</div></div>' +
'</div>' +
'<p class="bsky-post-text">' + krEscapeHtml(record.text || '').replace(/\n/g, '<br>') + '</p>' +
imagesHtml +
'<div class="bsky-post-meta"><a class="bsky-post-view-link" href="' + krEscapeHtml(krBlueskyPermalink(post)) +
'" target="_blank" rel="noopener noreferrer">View on Bluesky &rarr;</a></div>' +
'</div>';
}
return krBlueskyPosts().then(function(items) {
el.innerHTML = items.length
? items.slice(0, limit).map(card).join('')
: '<p class="bsky-post-meta text-center">No recent posts. ' + profileLink + '</p>';
}).catch(function() {
el.innerHTML = '<p class="bsky-post-meta text-center">Could not load posts. ' + profileLink + '</p>';
});
}
