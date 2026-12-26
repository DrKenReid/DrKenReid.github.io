/* js/bluesky-replies.js without its comments (.github/scripts/minify_js.py). Read that one. */
(function () {
'use strict';
var API = 'https://public.api.bsky.app/xrpc/app.bsky.feed.getPostThread';
var LEVELS = 2;
var MAX_PER_LEVEL = 20;
var MAX_TEXT = 3000;
var MAX_FACETS = 40;
var POST_URI = /^at:\/\/(did:[a-z]+:[A-Za-z0-9._:%-]+)\/app\.bsky\.feed\.post\/([A-Za-z0-9._~:-]+)$/;
var POST_URL = /^https:\/\/bsky\.app\/profile\/[A-Za-z0-9._:%-]+\/post\/[A-Za-z0-9._~:-]+$/;
var HANDLE = /^[A-Za-z0-9.-]{1,253}$/;
var LANG = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
var THREAD_VIEW = 'app.bsky.feed.defs#threadViewPost';
var LINK_FACET = 'app.bsky.richtext.facet#link';
var INVISIBLE = /[\u0000-\u001f\u007f-\u009f­​-‏‪-‮⁠-⁩﻿]/g;
var DATE = { day: 'numeric', month: 'long', year: 'numeric' };
var encoder = window.TextEncoder ? new window.TextEncoder() : null;
var decoder = window.TextDecoder ? new window.TextDecoder() : null;
function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function list(v) { return Array.isArray(v) ? v : []; }
function str(v) { return typeof v === 'string' ? v : ''; }
function whole(v) { return typeof v === 'number' && isFinite(v) && Math.floor(v) === v; }
function count(v) { return whole(v) && v > 0 ? v : 0; }
function permalink(uri) {
var m = POST_URI.exec(str(uri));
return m ? 'https://bsky.app/profile/' + m[1] + '/post/' + m[2] : '';
}
function httpHref(uri) {
try {
var u = new URL(str(uri));
if (u.protocol !== 'http:' && u.protocol !== 'https:') return '';
return u.username || u.password ? '' : u.href;
} catch (e) {
return '';
}
}
function hostOf(href) {
try { return new URL(href).hostname.replace(/^www\./, ''); } catch (e) { return ''; }
}
function namesHost(label, host) {
var shown = label.replace(INVISIBLE, '').trim().toLowerCase()
.replace(/^https?:\/\//, '').replace(/^www\./, '');
if (shown.indexOf(host) !== 0) return false;
var next = shown.charAt(host.length);
return next === '' || '/:?#'.indexOf(next) !== -1;
}
function dateOf(created, indexed) {
var c = new Date(str(created)), i = new Date(str(indexed));
if (isNaN(c.getTime())) return isNaN(i.getTime()) ? null : i;
return !isNaN(i.getTime()) && c > i ? i : c;
}
function labelled(post) {
function live(label) { return !(isObj(label) && label.neg); }
return list(post.labels).some(live) ||
(isObj(post.author) && list(post.author.labels).some(live));
}
function hiddenReplies(root) {
var hidden = Object.create(null);
var gate = isObj(root.post) && isObj(root.post.threadgate) ? root.post.threadgate.record : null;
list(isObj(gate) ? gate.hiddenReplies : null).forEach(function(uri) {
if (typeof uri === 'string') hidden[uri] = true;
});
return hidden;
}
function replyOf(node, hidden, level) {
if (!isObj(node) || node.$type !== THREAD_VIEW || !isObj(node.post)) return null;
var post = node.post, record = post.record, author = post.author;
var href = permalink(post.uri);
if (!href || !isObj(record) || !isObj(author) || hidden[post.uri] || labelled(post)) return null;
var text = str(record.text).slice(0, MAX_TEXT).replace(/\s+$/, '');
var attached = isObj(record.embed);
if (!text && !attached) return null;
var handle = HANDLE.test(str(author.handle)) && author.handle !== 'handle.invalid' ? author.handle : '';
var name = str(author.displayName).replace(INVISIBLE, '').replace(/\s+/g, ' ').trim().slice(0, 80);
var lang = str(list(record.langs)[0]);
var below = level < LEVELS ? repliesOf(node, hidden, level + 1) : { replies: [], more: count(post.replyCount) > 0 };
return {
href: href,
name: name || (handle ? '@' + handle : 'Someone on Bluesky'),
handle: name ? handle : '',
when: dateOf(record.createdAt, post.indexedAt),
text: text,
facets: list(record.facets),
lang: LANG.test(lang) ? lang : '',
attached: attached,
likes: count(post.likeCount),
replies: below.replies,
more: below.more
};
}
function repliesOf(node, hidden, level) {
var replies = [];
list(node.replies).forEach(function(child) {
var reply = replyOf(child, hidden, level);
if (reply) replies.push(reply);
});
replies.sort(function(a, b) {
var ta = a.when ? a.when.getTime() : Infinity, tb = b.when ? b.when.getTime() : Infinity;
return ta === tb ? 0 : ta < tb ? -1 : 1;
});
return { replies: replies.slice(0, MAX_PER_LEVEL), more: replies.length > MAX_PER_LEVEL };
}
function total(replies) {
return replies.reduce(function(n, reply) { return n + 1 + total(reply.replies); }, 0);
}
function read(data) {
var root = isObj(data) ? data.thread : null;
if (!isObj(root) || root.$type !== THREAD_VIEW) return { replies: [], more: false, total: 0 };
var top = repliesOf(root, hiddenReplies(root), 1);
return { replies: top.replies, more: top.more, total: total(top.replies) };
}
function el(tag, cls, text) {
var node = document.createElement(tag);
if (cls) node.className = cls;
if (text) node.textContent = text;
return node;
}
function outLink(href, cls, text, rel) {
var a = el('a', cls, text);
a.href = href;
a.target = '_blank';
a.rel = rel || 'noopener noreferrer';
return a;
}
function tidy(s) { return s.replace(/\n{3,}/g, '\n\n'); }
function linkSpans(facets, size) {
var spans = [];
list(facets).slice(0, MAX_FACETS).forEach(function(facet) {
var index = isObj(facet) ? facet.index : null;
if (!isObj(index)) return;
var start = index.byteStart, end = index.byteEnd;
if (!whole(start) || !whole(end) || start < 0 || end <= start || end > size) return;
var href = '';
list(facet.features).some(function(feature) {
href = isObj(feature) && feature.$type === LINK_FACET ? httpHref(feature.uri) : '';
return !!href;
});
if (href) spans.push({ start: start, end: end, href: href });
});
spans.sort(function(a, b) { return a.start - b.start; });
var at = 0;
return spans.filter(function(span) {
if (span.start < at) return false;
at = span.end;
return true;
});
}
function fillText(box, text, facets) {
var bytes = encoder && decoder ? encoder.encode(text) : null;
var spans = bytes ? linkSpans(facets, bytes.length) : [];
if (!spans.length) {
box.textContent = tidy(text);
return;
}
var at = 0;
function plain(to) {
if (to > at) box.appendChild(document.createTextNode(tidy(decoder.decode(bytes.subarray(at, to)))));
}
spans.forEach(function(span) {
plain(span.start);
var label = decoder.decode(bytes.subarray(span.start, span.end));
box.appendChild(outLink(span.href, '', label, 'noopener noreferrer nofollow ugc'));
var host = hostOf(span.href);
if (host && !namesHost(label, host)) box.appendChild(document.createTextNode(' (' + host + ')'));
at = span.end;
});
plain(bytes.length);
}
function replyEl(reply) {
var item = el('div', 'kr-bsky-reply');
item.setAttribute('role', 'listitem');
var head = el('div', 'kr-bsky-reply__head');
var author = outLink(reply.href, 'kr-bsky-reply__author');
author.appendChild(el('bdi', 'kr-bsky-reply__name', reply.name));
if (reply.handle) {
author.appendChild(document.createTextNode(' '));
author.appendChild(el('span', 'kr-bsky-reply__handle', '@' + reply.handle));
}
author.appendChild(el('span', 'kr-sr-only', ', the reply on Bluesky'));
head.appendChild(author);
if (reply.when) {
var time = el('time', 'kr-bsky-reply__date', reply.when.toLocaleDateString('en-GB', DATE));
time.setAttribute('datetime', reply.when.toISOString());
head.appendChild(time);
}
item.appendChild(head);
if (reply.text) {
var text = el('div', 'kr-bsky-reply__text');
text.setAttribute('dir', 'auto');
if (reply.lang) text.setAttribute('lang', reply.lang);
fillText(text, reply.text, reply.facets);
item.appendChild(text);
}
if (reply.likes || reply.attached) {
var meta = el('div', 'kr-bsky-reply__meta');
if (reply.likes) meta.appendChild(el('span', '', reply.likes === 1 ? '1 like' : reply.likes + ' likes'));
if (reply.attached) meta.appendChild(outLink(reply.href, 'kr-bsky-more', 'See what is attached on Bluesky'));
item.appendChild(meta);
}
if (reply.replies.length) item.appendChild(threadEl(reply.replies, true));
if (reply.more) item.appendChild(moreEl(reply.href, 'Continue this thread on Bluesky'));
return item;
}
function threadEl(replies, nested) {
var box = el('div', nested ? 'kr-bsky-thread kr-bsky-thread--nested' : 'kr-bsky-thread');
box.setAttribute('role', 'list');
if (!nested) box.setAttribute('aria-label', 'Replies from Bluesky');
replies.forEach(function(reply) { box.appendChild(replyEl(reply)); });
return box;
}
function moreEl(href, words) {
var line = el('div', 'kr-bsky-reply__meta');
line.appendChild(outLink(href, 'kr-bsky-more', words));
return line;
}
function render(slot, data, url) {
var status = slot && slot.querySelector ? slot.querySelector('.kr-bsky-count') : null;
var host = status ? slot.querySelector('.kr-bsky-list') : null;
if (!host) return 0;
var thread;
try {
thread = read(data);
} catch (e) {
thread = { replies: [], more: false, total: 0 };
}
var words = !thread.total ? '' : thread.total === 1 ? '1 reply from Bluesky' : thread.total + ' replies from Bluesky';
if (status.textContent !== words) status.textContent = words;
host.textContent = '';
if (thread.total) {
host.appendChild(threadEl(thread.replies, false));
if (thread.more && POST_URL.test(str(url))) host.appendChild(moreEl(url, 'More replies on Bluesky'));
}
return thread.total;
}
function mount(slot, entry) {
var uri = isObj(entry) ? str(entry.uri) : '', url = isObj(entry) ? str(entry.url) : '';
if (!slot || slot.firstChild || !POST_URI.test(uri) || !POST_URL.test(url)) return Promise.resolve(0);
var invite = el('div', 'kr-bsky-invite');
invite.appendChild(el('span', 'kr-bsky-invite__text',
'Two ways to respond: reply to my Bluesky post about this one and it shows up here, ' +
'or comment with a GitHub account below.'));
invite.appendChild(outLink(url, 'kr-btn kr-btn--ghost kr-btn--sm', 'Reply on Bluesky'));
slot.appendChild(invite);
var status = el('div', 'kr-label kr-bsky-count');
status.setAttribute('role', 'status');
slot.appendChild(status);
slot.appendChild(el('div', 'kr-bsky-list'));
function load(again) {
if (!window.fetch) return Promise.resolve(0);
return fetch(API + '?uri=' + encodeURIComponent(uri) + '&depth=' + LEVELS + '&parentHeight=0', {
credentials: 'omit',
referrerPolicy: 'no-referrer',
cache: again ? 'reload' : 'default'
}).then(function(response) {
if (!response.ok) throw new Error('HTTP ' + response.status);
return response.json();
}).then(function(data) {
return render(slot, data, url);
}).catch(function() {
return 0;
});
}
var section = slot.closest ? slot.closest('.giscus-comments') : null;
var refresh = section ? section.querySelector('.kr-comments-refresh') : null;
if (refresh) refresh.addEventListener('click', function() { load(true); });
return load(false);
}
window.krBlueskyReplies = { mount: mount, render: render, read: read };
Array.prototype.forEach.call(document.querySelectorAll('.kr-bsky-replies[data-bsky-uri]'), function(slot) {
mount(slot, { uri: slot.getAttribute('data-bsky-uri'), url: slot.getAttribute('data-bsky-url') });
});
})();
