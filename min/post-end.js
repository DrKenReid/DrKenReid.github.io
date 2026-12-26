/* js/post-end.js without its comments (.github/scripts/minify_js.py). Read that one. */
KR_SHARE_ICONS.bluesky = BLUESKY_SVG;
KR_SHARE_ICONS.facebook = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 21v-7.5h2.55l.38-2.97H13.5V8.66c0-.86.24-1.45 1.48-1.45h1.58V4.55c-.27-.04-1.21-.12-2.31-.12-2.29 0-3.86 1.4-3.86 3.96v2.21H7.84v2.97h2.55V21h3.11z"/></svg>';
KR_SHARE_ICONS.linkedin = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.13 1.45-2.13 2.95v5.66H9.37V9h3.41v1.56h.05c.47-.9 1.64-1.85 3.37-1.85 3.6 0 4.26 2.37 4.26 5.45v6.29zM5.34 7.44a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45z"/></svg>';
KR_SHARE_ICONS.x = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.244 2H21l-6.52 7.45L22 22h-6.77l-4.74-6.2L4.86 22H2l7.02-8.01L2 2h6.91l4.27 5.66L18.244 2zm-1.18 18h1.85L7.04 4H5.07l11.99 16z"/></svg>';
KR_SHARE_ICONS.threads = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.18 22h-.05C8.43 21.98 5.58 20.77 3.66 18.4 1.95 16.29 1.07 13.34 1.05 9.62v-.04c.02-3.72.9-6.67 2.61-8.78C5.58.23 8.43-.98 12.13-1h.05c2.83.02 5.21.76 7.06 2.2 1.75 1.36 2.98 3.3 3.66 5.78l-2.27.6c-1.16-4.31-4.21-6.5-9.07-6.55C8.42 1.06 6.5 2 5.21 3.58 4 5.07 3.36 7.23 3.34 10c.02 2.78.66 4.94 1.87 6.43 1.29 1.58 3.21 2.52 6.35 2.55 2.83-.02 4.7-.69 6.26-2.24.92-.91 1.49-2.02 1.71-3.31-.18-.99-.73-1.79-1.66-2.41-.74-.49-1.7-.88-2.85-1.15-.08 1.32-.42 2.39-1.02 3.18-.69.9-1.7 1.34-3 1.34h-.05c-1.07-.01-2.05-.32-2.77-.86-.83-.63-1.27-1.51-1.27-2.55 0-2.05 1.65-3.47 4.11-3.55.94-.03 1.84.07 2.66.3-.18-1.16-.55-2.07-1.11-2.71-.79-.91-2.02-1.39-3.66-1.39-1.55 0-2.83.62-3.81 1.84l-1.66-1.32c1.41-1.78 3.25-2.69 5.47-2.69 2.32 0 4.18.81 5.37 2.34.79 1.02 1.25 2.37 1.36 4.04 1.95.55 3.36 1.32 4.27 2.35.91 1.04 1.36 2.34 1.36 3.91 0 .14 0 .29-.02.43-.32 1.99-1.21 3.7-2.66 5.07-1.93 1.84-4.39 2.73-7.51 2.75zm.49-9.27c-.27 0-.55.01-.83.03-1.92.06-2.6.79-2.6 1.49 0 .55.45 1.43 2.04 1.45h.03c.96 0 1.55-.27 1.92-.86.34-.55.51-1.31.49-2.04-.34-.04-.69-.07-1.05-.07z"/></svg>';
function krShareRow(parent) {
var targets = krShareTargets();
targets.networks.forEach(function(network) {
var el = document.createElement('a');
el.className = 'kr-share-btn';
el.setAttribute('data-net', network.id);
el.setAttribute('aria-label', network.label);
el.setAttribute('title', network.label);
el.innerHTML = KR_SHARE_ICONS[network.id];
if (network.id === 'copy') {
el.href = '#';
el.addEventListener('click', function(evt) {
evt.preventDefault();
krCopyText(targets.url, function(ok) {
if (!ok) return;
el.classList.add('is-copied');
el.innerHTML = KR_SHARE_ICONS.copyDone;
setTimeout(function() {
el.classList.remove('is-copied');
el.innerHTML = KR_SHARE_ICONS.copy;
}, 1800);
});
});
} else {
el.href = network.href;
el.target = '_blank';
el.rel = 'noopener noreferrer';
}
parent.appendChild(el);
});
return parent;
}
var KR_SHARE_DISMISSED = 'kr-share-dismissed';
function renderFloatingBlogShare() {
var blogPost = document.querySelector('.blog-post, .story-post');
if (!blogPost || document.querySelector('.kr-share-rail')) return;
var rail = document.createElement('div');
rail.className = 'kr-share-rail kr-offstage';
rail.setAttribute('role', 'complementary');
rail.setAttribute('aria-label', 'Share this post');
rail.innerHTML = '<div class="kr-share-label" aria-hidden="true">Share</div>';
krShareRow(rail);
var endBand = blogPost.querySelector(':scope > .kr-post-end');
if (endBand) {
blogPost.insertBefore(rail, endBand);
} else {
blogPost.appendChild(rail);
}
var phone = window.matchMedia('(max-width: 991px)');
var wide = krWidePost();
var keyboardInText = false;
blogPost.addEventListener('focusin', function(evt) {
var t = evt.target;
var byKeyboard = false;
try { byKeyboard = t.matches(':focus-visible'); } catch (e) {}
keyboardInText = byKeyboard && !t.closest('.kr-post-end, .blog-thanks-cta');
if (keyboardInText && !phone.matches && !wide.matches) rail.classList.add('is-visible');
krQueueScrollJobs();
});
blogPost.addEventListener('focusout', function(evt) {
if (!evt.relatedTarget || !blogPost.contains(evt.relatedTarget)) {
keyboardInText = false;
krQueueScrollJobs();
}
});
var modal = document.createElement('div');
modal.className = 'kr-share-modal kr-offstage';
modal.setAttribute('role', 'region');
modal.setAttribute('aria-label', 'Share this post');
modal.innerHTML =
'<div class="kr-share-modal-header">' +
'<div class="kr-share-modal-title">Enjoyed this? Share it.</div>' +
'<button type="button" class="kr-share-modal-close" aria-label="Dismiss share prompt">&times;</button>' +
'</div>' +
'<div class="kr-share-modal-row"></div>';
krShareRow(modal.querySelector('.kr-share-modal-row'));
document.body.appendChild(modal);
var dismissed = false;
try {
dismissed = sessionStorage.getItem(KR_SHARE_DISMISSED) === '1';
} catch (e) {}
function setModalVisible(visible) {
modal.classList.toggle('is-visible', !!visible);
document.body.classList.toggle('kr-share-modal-open', !!visible);
}
function dismissModal() {
setModalVisible(false);
dismissed = true;
try {
sessionStorage.setItem(KR_SHARE_DISMISSED, '1');
} catch (e) {}
}
modal.querySelector('.kr-share-modal-close').addEventListener('click', dismissModal);
document.addEventListener('keydown', function(evt) {
if ((evt.key === 'Escape' || evt.key === 'Esc') && modal.classList.contains('is-visible')) {
dismissModal();
}
});
var breakouts = null;
function listBreakouts() {
var width = blogPost.getBoundingClientRect().width;
breakouts = Array.prototype.filter.call(blogPost.querySelectorAll(':scope > *'), function(el) {
return el !== rail && el.getBoundingClientRect().width > width + 1;
});
}
window.addEventListener('resize', function() { breakouts = null; }, { passive: true });
krOnScroll(function() {
var rect = blogPost.getBoundingClientRect();
var viewportHeight = window.innerHeight || document.documentElement.clientHeight;
var viewportWidth = document.documentElement.clientWidth || window.innerWidth;
var railWidth = rail.offsetWidth || 40;
if (!breakouts) listBreakouts();
var railBox = rail.getBoundingClientRect();
var underRail = breakouts.some(function(el) {
var r = el.getBoundingClientRect();
return r.right > railBox.left && r.left < railBox.right
&& r.bottom > railBox.top && r.top < railBox.bottom;
});
var passed = postMainEndPassed(blogPost);
var after = document.querySelector('.kr-upnext, .kr-post-end__related, .more-stories, .giscus-comments, #footer-section');
var afterOnScreen = !!after && after.getBoundingClientRect().top < viewportHeight;
var inviteUp = krInviteUp;
return function() {
if (phone.matches) {
rail.classList.remove('is-visible');
setModalVisible(!dismissed && !inviteUp && passed && !afterOnScreen);
return;
}
setModalVisible(false);
if (wide.matches) {
rail.classList.remove('is-visible');
return;
}
var gap = 24;
var left = rect.right + gap;
if (left + railWidth > viewportWidth - 8) {
left = Math.max(8, rect.left - gap - railWidth);
}
rail.style.left = left + 'px';
rail.classList.toggle('is-visible', keyboardInText || (rect.top < viewportHeight * 0.7 && !passed && !underRail));
};
});
}
var KR_ROUTES = {
'Books & Media': [
{ label: 'Literature', href: 'literature.html' },
{ label: 'Every Book', href: 'books.html' },
{ label: 'Quote Wall', href: 'quotes.html' }
],
'Data & AI': [
{ label: 'Data Science', href: 'data_science.html' },
{ label: 'Algorithms, Live', href: 'series-algorithms-live.html' },
{ label: 'Research, Live', href: 'series-research-live.html' }
],
'Photography': [
{ label: 'Photography', href: 'gallery.html' },
{ label: 'Photo Map', href: 'map.html' },
{ label: 'Photography posts', href: 'blog.html?tag=photography' }
],
'Technology': [
{ label: 'Colophon', href: 'colophon.html' },
{ label: 'How This Site Is Built', href: 'series-how-this-site-is-built.html' },
{ label: 'Technology posts', href: 'blog.html?tag=technology' }
],
'Ideas': [
{ label: 'Everyday Ethics', href: 'series-everyday-ethics.html' },
{ label: 'Cognitive Biases', href: 'series-cognitive-biases.html' },
{ label: 'Quote Wall', href: 'quotes.html' }
],
'Personal': [
{ label: 'About', href: 'about.html' },
{ label: 'Photography', href: 'gallery.html' },
{ label: 'Music', href: 'music.html' }
],
'Money': [
{ label: 'Optimizing Your Schedule', href: 'series-optimizing-your-schedule.html' },
{ label: 'Advice posts', href: 'blog.html?tag=advice' },
{ label: 'Every series', href: 'series.html' }
]
};
KR_ROUTES['Data Science'] = KR_ROUTES['Data & AI'];
var KR_ROUTES_DEFAULT = [
{ label: 'About', href: 'about.html' },
{ label: 'Every series', href: 'series.html' },
{ label: 'All posts', href: 'blog.html' }
];
function postRoutes(post) {
var routes = KR_ROUTES[postCategory(post)] || KR_ROUTES_DEFAULT;
var entry = postSeriesList(post)[0];
if (!entry || !entry.name) return routes;
var href = seriesPageHref(entry.name).replace(/^\//, '');
return [{ label: entry.name, href: href }].concat(routes.filter(function(r) {
return r.href !== href;
})).slice(0, 3);
}
function postCategory(post) {
if (post && post.category) return post.category;
var kicker = document.querySelector('.kr-opener__kicker');
if (!kicker) return '';
return (kicker.textContent || '').split('·')[0].trim();
}
function buildSignOff() {
var root = siteRootPrefix();
var el = document.createElement('div');
el.className = 'kr-post-end__slot kr-signoff';
el.innerHTML =
'<div class="kr-author">' +
'<img class="kr-author__photo" src="' + root + 'img/core-img/ken-avatar.webp" alt="" width="64" height="64" loading="lazy" decoding="async">' +
'<div class="kr-author__text">' +
'<span class="kr-author__eyebrow">Written by</span>' +
'<a class="kr-author__name" href="' + root + 'about.html">Ken Reid</a>' +
'<span class="kr-author__line">' + krEscapeHtml(KR_TAGLINE) + '</span>' +
'<div class="kr-author__routes"><span class="kr-author__routes-label">Explore</span></div>' +
'</div>' +
'</div>' +
'<div class="kr-signoff__row">' +
'<div class="blog-thanks-cta kr-signoff__cta">' + thanksActionsHtml() + '</div>' +
'<div class="kr-signoff__share" role="group" aria-label="Share this post">' +
'<span class="kr-signoff__share-label" aria-hidden="true">Share</span>' +
'</div>' +
'</div>' +
'<div class="post-disclaimer">The views expressed in this post are my own and do not represent any organisation, employer, or institution.</div>';
krShareRow(el.querySelector('.kr-signoff__share'));
var routes = el.querySelector('.kr-author__routes');
el.setRoutes = function(list) {
Array.prototype.forEach.call(routes.querySelectorAll('a'), function(a) { routes.removeChild(a); });
(list || KR_ROUTES_DEFAULT).forEach(function(route) {
var a = document.createElement('a');
a.href = root + route.href;
a.textContent = route.label;
routes.appendChild(a);
});
};
el.setRoutes(KR_ROUTES[postCategory(null)]);
return el;
}
function thanksActionsHtml() {
var season = typeof krSeason === 'function' ? krSeason() : null;
var coffee = krBirthday() ? KR_BIRTHDAY_COFFEE : (season && season.coffee) || 'Buy me a coffee';
return '' +
'<div class="blog-thanks-cta__actions">' +
'<a class="kr-btn kr-btn--ghost kr-cta-btn" href="https://drkenreid.substack.com/subscribe" target="_blank" rel="noopener noreferrer">' + SUBSTACK_SVG + '<span>Subscribe by email</span></a>' +
'<a class="kr-btn kr-btn--ghost kr-cta-btn' + (coffee.length >= 30 ? ' kr-cta-btn--long' : '') +
'" href="https://buymeacoffee.com/drkenreid" target="_blank" rel="noopener noreferrer">' +
'<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" focusable="false">' +
'<path d="M6.1 7.9h11.8l-1.45 11.6a2.2 2.2 0 0 1-2.18 1.9H9.73a2.2 2.2 0 0 1-2.18-1.9Z" fill="#ffffff" stroke="#0D0C22" stroke-width="1.3" stroke-linejoin="round"/>' +
'<path d="M6.55 11.5h10.9l-.42 3.4c-1.55.85-2.6-.55-4.13-.1-1.4.4-2.3 1.15-3.55.7-.7-.25-1.55-.75-2.4-.6Z" fill="#FFDD00"/>' +
'<rect x="4.9" y="4.4" width="14.2" height="2.7" rx="1.35" fill="#FFDD00" stroke="#0D0C22" stroke-width="1.3"/>' +
'</svg>' +
'<span>' + krEscapeHtml(coffee) + '</span></a>' +
'</div>';
}
var KR_INVITES = {
'Books & Media': {
title: 'More books, by email',
line: "I write about the books and shows I can't stop thinking about, from LitRPG to the Culture, alongside data science and photography."
},
'Data & AI': {
title: 'Get the next one by email',
line: 'I write about data science and AI from inside the job, with live demos you can break, alongside books and photography.'
},
'Technology': {
title: 'Get the next one by email',
line: 'I write about the tech I build and use, alongside books, data science and photography.'
},
'Ideas': {
title: 'Get the next one by email',
line: 'I write about ideas like this one, from everyday ethics to the Fermi paradox, alongside books and data science.'
},
'Personal': {
title: 'Get the next one by email',
line: 'I write about life as a Scot in Michigan, alongside books, data science and photography.'
},
'Photography': {
title: 'Get the next one by email',
line: 'I write about photography and the stories behind the pictures, alongside books and data science.'
},
'Money': {
title: 'Get the next one by email',
line: 'I write about money, time and everyday decisions, alongside books and data science.'
}
};
KR_INVITES['Data Science'] = KR_INVITES['Data & AI'];
var KR_INVITE_DEFAULT = {
title: 'Get the next post by email',
line: "I write about data science, books, photography and whatever else I'm thinking through."
};
var KR_INVITE_RSS_SERIES = {
'How This Site Is Built': {
title: 'Follow the build',
line: "This series doesn't go out in the newsletter, so the RSS feed is the way to keep up with it.",
note: "This series isn't sent by email. The newsletter carries everything else, and the feed has every post."
}
};
var KR_INVITE_NOTE = 'New posts go out in full, free. Unsubscribe whenever you like.';
var KR_INVITE_FOLLOWED = 'kr-invite-followed';
var KR_INVITE_CLOSED = 'kr-invite-closed';
var KR_INVITE_REST_DAYS = 30;
var krInviteUp = false;
function krInviteResting() {
try {
if (localStorage.getItem(KR_INVITE_FOLLOWED)) return true;
var closed = Date.parse(localStorage.getItem(KR_INVITE_CLOSED) || '');
return !isNaN(closed) && Date.now() - closed < KR_INVITE_REST_DAYS * 864e5;
} catch (e) {
return false;
}
}
function krInviteRemember(key) {
try { localStorage.setItem(key, new Date().toISOString().slice(0, 10)); } catch (e) {}
}
function renderNewsletterPopup() {
var blogPost = document.querySelector('.blog-post');
if (!blogPost || document.querySelector('.kr-invite') || krInviteResting()) return;
var root = siteRootPrefix();
var slug = resolveCurrentPostFileName().replace(/\.html$/, '');
var el = document.createElement('div');
el.className = 'kr-invite kr-offstage';
el.setAttribute('role', 'region');
el.setAttribute('aria-labelledby', 'kr-invite-title');
el.innerHTML = '<div class="kr-invite__body"></div>' +
'<button type="button" class="kr-invite__close" aria-label="Close the newsletter invitation">' +
'<span aria-hidden="true">&times;</span></button>';
var body = el.querySelector('.kr-invite__body');
var endBand = blogPost.querySelector(':scope > .kr-post-end');
blogPost.insertBefore(el, endBand || null);
function track(name, params) {
if (typeof window.gtag === 'function') window.gtag('event', name, params);
}
function draw(copy, rss) {
var email = '<a class="kr-btn' + (rss ? ' kr-btn--ghost' : '') + ' kr-invite__email" href="' +
'https://drkenreid.substack.com/subscribe?utm_source=kenreid.co.uk&amp;utm_medium=post-popup&amp;utm_campaign=' +
encodeURIComponent(slug) + '" target="_blank" rel="noopener noreferrer">' + SUBSTACK_SVG +
'<span>Subscribe by email</span></a>';
var feed = '<a class="kr-btn' + (rss ? '' : ' kr-btn--ghost') + ' kr-invite__rss" href="' + root + 'feed.xml">' +
'<i class="ti-rss" aria-hidden="true"></i><span>Follow by RSS</span></a>';
body.innerHTML =
'<div class="kr-invite__title" id="kr-invite-title">' + krEscapeHtml(copy.title) + '</div>' +
'<div class="kr-invite__line">' + krEscapeHtml(copy.line) + '</div>' +
'<div class="kr-invite__actions">' + (rss ? feed + email : email + feed) + '</div>' +
'<div class="kr-invite__note">' + krEscapeHtml(copy.note || KR_INVITE_NOTE) + '</div>';
}
function setPost(post, own) {
var rssSeries = postSeriesList(post).map(function(s) { return s.name; })
.filter(function(name) { return KR_INVITE_RSS_SERIES[name]; })[0];
var series = rssSeries ? KR_INVITE_RSS_SERIES[rssSeries] : null;
var copy = own || series || KR_INVITES[postCategory(post)] || KR_INVITE_DEFAULT;
draw({ title: copy.title, line: copy.line, note: series ? series.note : null }, !!series);
}
setPost(null, null);
var record = loadBlogPosts().then(function(posts) {
return postByFile(posts, resolveCurrentPostFileName());
}).catch(function() { return null; });
var words = krFetchJson('data/invites.json').then(function(data) {
var own = data && data.invites && data.invites[slug];
return own && own.title && own.line ? own : null;
}).catch(function() { return null; });
Promise.all([record, words]).then(function(got) { setPost(got[0], got[1]); });
var done = false;
var shown = false;
function setVisible(visible) {
el.classList.toggle('is-visible', visible);
document.body.classList.toggle('kr-invite-open', visible);
if (visible && !shown) {
shown = true;
track('newsletter_invite_shown', { post: slug });
}
}
function putAway(key) {
var hadFocus = el.contains(document.activeElement);
done = true;
krInviteUp = false;
setVisible(false);
krInviteRemember(key);
if (hadFocus) {
var next = document.querySelector('.kr-signoff a');
if (next) next.focus();
}
krQueueScrollJobs();
}
el.querySelector('.kr-invite__close').addEventListener('click', function() {
putAway(KR_INVITE_CLOSED);
});
document.addEventListener('keydown', function(evt) {
if ((evt.key === 'Escape' || evt.key === 'Esc') && el.classList.contains('is-visible')) {
putAway(KR_INVITE_CLOSED);
}
});
el.addEventListener('click', function(evt) {
var a = evt.target.closest && evt.target.closest('.kr-invite__email, .kr-invite__rss');
if (!a) return;
track('newsletter_invite', { post: slug, via: a.classList.contains('kr-invite__rss') ? 'rss' : 'email' });
putAway(KR_INVITE_FOLLOWED);
});
krOnScroll(function() {
if (done) return;
var viewportHeight = window.innerHeight || document.documentElement.clientHeight;
var fin = blogPost.querySelector('.kr-post-end .kr-fin');
var read = fin ? fin.getBoundingClientRect().bottom <= viewportHeight : postMainEndPassed(blogPost);
var footer = document.getElementById('footer-section');
var footerOnScreen = !!footer && footer.getBoundingClientRect().top < viewportHeight;
var after = blogPost.querySelector('.kr-post-end .kr-post-shelf, .kr-post-end .kr-upnext, .kr-post-end .kr-post-end__related, .kr-post-end .giscus-comments');
var covering = false;
if (after) {
var box = el.getBoundingClientRect();
var next = after.getBoundingClientRect();
var foot = parseFloat(getComputedStyle(el).bottom) || 0;
covering = next.top < viewportHeight - foot && next.right > box.left && next.left < box.right;
}
var up = read && !footerOnScreen && !covering;
krInviteUp = up;
return function() {
setVisible(up);
};
});
}
function renderBlogThanksCta() {
var storyPost = document.querySelector('.story-post');
if (!storyPost || storyPost.querySelector('.blog-thanks-cta')) return;
var cta = document.createElement('section');
cta.className = 'blog-thanks-cta';
cta.setAttribute('aria-label', 'Stay connected with Ken Reid');
cta.innerHTML = thanksActionsHtml();
var moreStories = storyPost.querySelector('.more-stories');
if (moreStories) {
storyPost.insertBefore(cta, moreStories);
} else {
storyPost.appendChild(cta);
}
}
var KR_SAME_CATEGORY = { 'Data Science': 'Data & AI' };
function categoryKey(post) {
var c = post && post.category;
return c ? (KR_SAME_CATEGORY[c] || c) : '';
}
function nearestInCategory(posts, current, idx, step) {
var key = categoryKey(current);
if (!key || idx < 0) return null;
for (var i = idx + step; i >= 0 && i < posts.length; i += step) {
if (categoryKey(posts[i]) === key) return posts[i];
}
return null;
}
function postNeighbours(posts, current) {
var idx = posts.indexOf(current);
var older = nearestInCategory(posts, current, idx, 1) ||
(idx >= 0 && idx < posts.length - 1 ? posts[idx + 1] : null);
var newer = nearestInCategory(posts, current, idx, -1) || (idx > 0 ? posts[idx - 1] : null);
var prev = null, next = null;
postSeriesList(current).some(function(entry) {
if (!entry || !entry.name) return false;
var parts = seriesParts(posts, entry.name);
var at = parts.indexOf(current);
var before = at > 0 ? parts[at - 1] : null;
var after = at >= 0 && at < parts.length - 1 ? parts[at + 1] : null;
if (!before && !after) return false;
if (before) prev = { post: before, label: 'Part ' + postSeriesEntry(before, entry.name).part };
if (after) next = { post: after, label: 'Part ' + postSeriesEntry(after, entry.name).part };
return true;
});
var names = postSeriesList(current).map(function(e) { return e && e.name; }).filter(Boolean);
function fallback(post, label) {
var leaves = names.length && !names.some(function(name) { return postSeriesEntry(post, name); });
return { post: post, label: leaves ? label + ', outside the series' : label };
}
if (!prev && older && !(next && next.post === older)) prev = fallback(older, 'Older');
if (!next && newer && !(prev && prev.post === newer)) next = fallback(newer, 'Newer');
return { prev: prev, next: next };
}
function fillUpNext(slot, posts, current) {
var pair = current ? postNeighbours(posts, current) : { prev: null, next: null };
if (!pair.prev && !pair.next) {
slot.parentNode.removeChild(slot);
return;
}
var root = siteRootPrefix();
function link(side, cls) {
if (!side) return '<span class="post-pagination-spacer"></span>';
var arrow = '<span class="post-pagination-arrow" aria-hidden="true">' + (cls === 'prev' ? '&larr;' : '&rarr;') + '</span>';
return '<a href="' + krEscapeHtml(root + (side.post.url || '')) + '" class="post-pagination-link post-pagination-' + cls + '"' +
' data-live="" data-live-under data-live-href="' + krEscapeHtml(side.post.url || '') + '">' +
'<span class="post-pagination-label">' +
(cls === 'prev' ? arrow + ' ' + side.label : side.label + ' ' + arrow) +
'</span>' +
'<span class="post-pagination-title">' + krEscapeHtml(side.post.title) + '</span>' +
'</a>';
}
slot.querySelector('.post-pagination').innerHTML = link(pair.prev, 'prev') + link(pair.next, 'next');
}
function giscusTheme() {
var mode = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
if (krIsLocalhost()) return mode;
return 'https://www.kenreid.co.uk/css/giscus-' + mode + '.css';
}
function buildGiscusSection() {
var section = document.createElement('section');
section.id = 'giscus-comments';
section.className = 'giscus-comments';
section.setAttribute('aria-label', 'Comments');
section.innerHTML =
'<div class="kr-comments-head">' +
'<h2>Comments</h2>' +
'<button type="button" class="kr-comments-refresh" title="Reload to show new comments and reactions">' +
'<span class="kr-refresh-icon" aria-hidden="true">&#x21bb;</span>Refresh' +
'</button>' +
'</div>' +
'<div class="kr-comments-body"></div>';
var mounted = false;
function mountGiscus() {
mounted = true;
var body = section.querySelector('.kr-comments-body');
body.innerHTML = '';
var script = document.createElement('script');
script.src = 'https://giscus.app/client.js';
script.async = true;
script.crossOrigin = 'anonymous';
var config = {
'data-repo': 'DrKenReid/DrKenReid.github.io',
'data-repo-id': 'MDEwOlJlcG9zaXRvcnkyMjg0MTkzNDU=',
'data-category': 'Announcements',
'data-category-id': 'DIC_kwDODZ1nEc4DAtHj',
'data-mapping': 'pathname',
'data-strict': '0',
'data-reactions-enabled': '1',
'data-emit-metadata': '0',
'data-input-position': 'bottom',
'data-theme': giscusTheme(),
'data-lang': 'en',
'data-loading': 'lazy'
};
for (var key in config) {
script.setAttribute(key, config[key]);
}
body.appendChild(script);
}
var wanted = window.location.hash === '#' + section.id ||
/[?&]giscus=/.test(window.location.search);
if (wanted || !('IntersectionObserver' in window)) {
mountGiscus();
} else {
var watch = new IntersectionObserver(function(entries) {
if (!entries.some(function(e) { return e.isIntersecting; })) return;
watch.disconnect();
if (!mounted) mountGiscus();
}, { rootMargin: '800px 0px' });
watch.observe(section);
}
section.querySelector('.kr-comments-refresh').addEventListener('click', function() {
var btn = this;
btn.classList.add('is-spinning');
setTimeout(function() { btn.classList.remove('is-spinning'); }, 850);
mountGiscus();
});
if ('MutationObserver' in window) {
new MutationObserver(function() {
var frame = section.querySelector('iframe.giscus-frame');
if (!frame || !frame.contentWindow) return;
frame.contentWindow.postMessage(
{ giscus: { setConfig: { theme: giscusTheme() } } },
'https://giscus.app'
);
}).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}
return section;
}
function renderGiscusComments() {
var storyPost = document.querySelector('.story-post');
if (!storyPost || document.getElementById('giscus-comments')) return;
storyPost.appendChild(buildGiscusSection());
}
function renderRelatedPosts(targetId) {
var el = document.getElementById(targetId);
if (!el) return Promise.resolve();
var currentFileName = resolveCurrentPostFileName();
var tagNodes = document.querySelectorAll('.blog-post .blog-meta .blog-tag');
var currentTags = Array.prototype.map.call(tagNodes, function(node) {
return (node.textContent || '').trim().toLowerCase();
}).filter(Boolean);
function newestFirst(a, b) {
return krParsePostDate(b.date) - krParsePostDate(a.date);
}
function sharedTags(post) {
return (post.tags || []).filter(function(tag) {
return currentTags.indexOf(String(tag).toLowerCase()) !== -1;
}).length;
}
return loadBlogPosts()
.then(function(posts) {
var self = postByFile(posts, currentFileName);
if (self && self.tags && self.tags.length) {
currentTags = self.tags.map(function(tag) { return String(tag).toLowerCase(); });
}
var others = posts.filter(function(post) {
return (post.url || '').split('/').pop() !== currentFileName;
});
var related = others
.filter(function(post) { return sharedTags(post) > 0; })
.sort(function(a, b) { return (sharedTags(b) - sharedTags(a)) || newestFirst(a, b); })
.slice(0, 3);
if (related.length < 3) {
others
.filter(function(post) { return related.indexOf(post) === -1; })
.sort(newestFirst)
.slice(0, 3 - related.length)
.forEach(function(post) { related.push(post); });
}
if (!related.length) {
el.innerHTML = '';
return;
}
el.innerHTML = '<div class="related-posts"><h2>Related posts</h2>' +
'<div class="row related-posts-grid"></div></div>';
var grid = el.querySelector('.related-posts-grid');
related.forEach(function(post) {
grid.appendChild(createBlogCardElement(post));
});
})
.catch(function(error) {
console.error('Failed to load related posts:', error);
el.innerHTML = '';
return null;
});
}
function ensureRelatedPostsSection(slot) {
var blogPost = document.querySelector('.blog-post');
if (!blogPost || !slot) return Promise.resolve(null);
var existingRelated = blogPost.querySelector('.related-posts') ||
document.querySelector('main .related-posts:not(.more-stories)');
if (existingRelated) {
if (existingRelated.parentNode !== slot) slot.appendChild(existingRelated);
return Promise.resolve(existingRelated);
}
var mount = blogPost.querySelector('#related-posts-section');
if (!mount) {
mount = document.createElement('div');
mount.id = 'related-posts-section';
mount.setAttribute('data-auto-generated', 'related-posts');
}
slot.appendChild(mount);
return renderRelatedPosts('related-posts-section').then(function() {
return slot.querySelector('.related-posts') || mount;
});
}
function renderRelatedSeriesChips() {
var cards = document.querySelectorAll('.related-posts .blog-card');
if (!cards.length) return;
loadBlogPosts().then(function(posts) {
var byFile = {};
posts.forEach(function(p) {
byFile[(p.url || '').split('/').pop()] = p;
});
var current = postByFile(posts, resolveCurrentPostFileName());
Array.prototype.forEach.call(cards, function(card) {
var imgWrap = card.querySelector('.blog-card-img');
if (!imgWrap || imgWrap.querySelector('.kr-series-chip')) return;
var file = (card.getAttribute('href') || '').split('/').pop().split('#')[0];
var text = relatedSeriesChipText(byFile[file], current);
if (!text) return;
var chip = document.createElement('span');
chip.className = 'kr-series-chip';
chip.textContent = text;
imgWrap.appendChild(chip);
});
}).catch(function() {});
}
function renderMoreStories() {
var storyPost = document.querySelector('.story-post');
if (!storyPost || storyPost.querySelector('.more-stories')) return Promise.resolve();
var currentFileName = resolveCurrentPostFileName();
return krFetchJson('data/stories.json')
.then(function(stories) {
var others = (Array.isArray(stories) ? stories : []).filter(function(s) {
return (s.url || '').split('/').pop() !== currentFileName;
}).slice(0, 3);
if (!others.length) return;
var section = document.createElement('div');
section.className = 'related-posts more-stories';
section.innerHTML = '<h2>More stories</h2><div class="row related-posts-grid"></div>';
var grid = section.querySelector('.related-posts-grid');
others.forEach(function(s) { grid.appendChild(createBlogCardElement(s)); });
storyPost.appendChild(section);
})
.catch(function() {});
}
function renderPostEnd() {
var blogPost = document.querySelector('.blog-post');
if (!blogPost) return Promise.resolve();
var end = krPostEndFrame();
if (end.querySelector('.kr-signoff')) return Promise.resolve();
var related = end.querySelector('.kr-post-end__related');
var signOff = buildSignOff();
end.insertBefore(signOff, related);
var upNext = document.createElement('nav');
upNext.className = 'kr-post-end__slot kr-upnext';
upNext.setAttribute('aria-labelledby', 'kr-upnext-title');
upNext.innerHTML = '<h2 class="kr-post-end__title" id="kr-upnext-title">Up next</h2>' +
'<div class="post-pagination"></div>';
end.insertBefore(upNext, related);
if (!related) {
related = document.createElement('div');
related.className = 'kr-post-end__slot kr-post-end__related';
end.appendChild(related);
}
var comments = buildGiscusSection();
comments.classList.add('kr-post-end__slot');
end.appendChild(comments);
var bskyNear = function() {
var slug = resolveCurrentPostFileName().replace(/\.html$/, '');
krFetchJson('data/bluesky.json').then(function(data) {
var share = ((data && data.posts) || []).filter(function(p) { return p.slug === slug; })[0];
if (!share || comments.querySelector('.kr-bsky-replies')) return;
var slot = document.createElement('div');
slot.className = 'kr-bsky-replies';
slot.setAttribute('data-bsky-uri', share.uri);
slot.setAttribute('data-bsky-url', share.url);
comments.insertBefore(slot, comments.querySelector('.kr-comments-body'));
krLoadLazy('bluesky-replies');
}).catch(function() {});
};
if ('IntersectionObserver' in window) {
var bskyWatch = new IntersectionObserver(function(entries) {
if (!entries.some(function(e) { return e.isIntersecting; })) return;
bskyWatch.disconnect();
bskyNear();
}, { rootMargin: '1250px 0px' });
bskyWatch.observe(comments);
} else {
bskyNear();
}
var neighbours = loadBlogPosts().then(function(posts) {
var current = postByFile(posts, resolveCurrentPostFileName());
signOff.setRoutes(postRoutes(current));
fillUpNext(upNext, posts, current);
if (current && current.shelf && current.shelf.length) {
var shelf = document.createElement('section');
shelf.className = 'kr-post-end__slot kr-post-shelf';
shelf.hidden = true;
end.insertBefore(shelf, signOff.nextSibling);
krLoadLazy('post-shelf').then(function(ok) {
if (!ok && shelf.parentNode) shelf.parentNode.removeChild(shelf);
});
}
}).catch(function() {
if (upNext.parentNode) upNext.parentNode.removeChild(upNext);
});
function dropEmptyRelated() {
if (related.parentNode && !related.querySelector('.related-posts')) related.parentNode.removeChild(related);
}
var cards = ensureRelatedPostsSection(related).then(function() {
dropEmptyRelated();
renderRelatedSeriesChips();
}).catch(dropEmptyRelated);
return Promise.all([neighbours, cards]);
}
function renderStoryEnd() {
return renderMoreStories().then(function() {
renderBlogThanksCta();
renderGiscusComments();
}).catch(function() {
renderBlogThanksCta();
renderGiscusComments();
});
}
function krPostEndStart() {
if (document.querySelector('.blog-post')) {
renderPostEnd();
renderNewsletterPopup();
renderFloatingBlogShare();
} else if (document.querySelector('.story-post')) {
renderFloatingBlogShare();
renderStoryEnd();
}
initLazyImageFade();
if (krPostEndHeadedFor) {
var place = document.getElementById(krPostEndHeadedFor);
if (place && place.scrollIntoView) place.scrollIntoView();
}
}
krPostEndStart();
