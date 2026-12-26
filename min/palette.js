/* js/palette.js without its comments (.github/scripts/minify_js.py). Read that one. */
(() => {
'use strict';
const MIN_SCORE = 40;
const MAX_RESULTS = 10;
const FUZZY_MIN = 5;
const FUZZY_LONG = 9;
const FUZZY_FACTOR = 0.5;
const WEIGHT = { title: 1, name: 0.9, alias: 0.75, tag: 0.7, excerpt: 0.6, subtitle: 0.5 };
const SINGULAR_FACTOR = 0.9;
const SINGULAR_MIN = 4;
const LIVE_SUB = {
map: () => (places && places.length
? `${plural(places.reduce((n, p) => n + p.count, 0), 'photograph')} in ${plural(places.length, 'place')}`
: null),
blog: () => (posts ? `All ${plural(posts.length, 'post')}` : null),
series: () => (series.length ? `All ${series.length} series` : null)
};
function pages() {
const list = KR_PAGES.filter((p) => p.inPalette);
for (const extra of EXTRA_PAGES) {
if (list.some((p) => p.href === extra.href)) continue;
const at = list.findIndex((p) => p.key === 'contact');
list.splice(at === -1 ? list.length : at + 1, 0, extra);
}
return list.map((p) => ({
title: p.label,
sub: (LIVE_SUB[p.key] && LIVE_SUB[p.key]()) || p.blurb,
url: p.href,
also: p.also,
alias: PAGE_ALIASES[p.key] || (p.href === 'subscribe.html' ? PAGE_ALIASES.subscribe : '')
}));
}
const PAGE_ALIASES = {
subscribe: 'rss feed feeds subscribe newsletter email follow updates atom',
contact: 'email ken email me get in touch',
privacy: 'cookies forget delete my data tracking',
colophon: 'how this site is built credits',
slideshow: 'slideshow slides',
map: 'map places',
quotes: 'quotes',
lab: 'lab'
};
const EXTRA_PAGES = [
{ key: 'subscribe', label: 'Subscribe', href: 'subscribe.html', blurb: 'The email newsletter and the RSS feeds' }
];
const INITIALS_MIN_WORD = 4;
let overlay = null;
let input = null;
let list = null;
let empty = null;
let note = null;
let live = null;
let items = [];
let active = 0;
let posts = null;
let series = [];
let places = null;
let authors = null;
let entries = null;
let known = [];
let vocab = new Map();
let themeEntry = null;
let indexReady = null;
let authorsLoading = null;
let textIndex = null;
let textLoading = null;
let textFailed = false;
let returnFocus = null;
function slugOf(url) {
const m = /([^/]+)\.html$/.exec(String(url || ''));
return m ? m[1] : '';
}
function esc(text) {
return krEscapeHtml(text);
}
function seriesUrl(name) {
return seriesPageHref(name).replace(/^\//, '');
}
function plural(n, word) {
return `${n} ${word}${n === 1 ? '' : 's'}`;
}
function authorKey(name) {
var s = String(name || '');
if (s.normalize) s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
return s.toLowerCase().replace(/[^a-z0-9]+/g, '') || s.toLowerCase().replace(/\s+/g, ' ').trim();
}
const tidy = (name) => String(name || '').replace(/\s+/g, ' ').trim();
function authorIndex(books, quotes) {
const by = new Map();
const note = (name, onShelf) => {
const spelling = tidy(name);
if (!spelling) return null;
const key = authorKey(spelling);
if (!by.has(key)) by.set(key, { name: '', books: 0, quotes: 0, spellings: new Map() });
const a = by.get(key);
a.spellings.set(spelling, (a.spellings.get(spelling) || 0) + 1);
if (onShelf && !a.name) a.name = spelling;
return a;
};
for (const b of books) {
const a = note(b && b.a, true);
if (a && b.r) a.books++;
}
for (const q of quotes) {
const a = note(q && q.a, false);
if (a) a.quotes++;
}
const out = [];
for (const a of by.values()) {
if (!a.books && !a.quotes) continue;
const spellings = [...a.spellings].sort((x, y) => y[1] - x[1]).map((s) => s[0]);
out.push({ name: a.name || spellings[0], books: a.books, quotes: a.quotes, spellings });
}
return out.sort((x, y) => (y.books + y.quotes) - (x.books + x.quotes));
}
function authorFields(a) {
const plain = a.name.normalize ? a.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : a.name;
const fields = [{ text: a.name, weight: WEIGHT.name, title: true, tight: true }];
const seen = new Set([a.name.toLowerCase()]);
for (const text of [...a.spellings, plain, tidy(plain.replace(/\./g, ''))]) {
if (seen.has(text.toLowerCase())) continue;
seen.add(text.toLowerCase());
fields.push({ text, weight: WEIGHT.name });
}
return fields;
}
function match(query, text, isTitle) {
if (!text) return null;
const t = text.toLowerCase();
const whole = locate(query, t, isTitle);
if (whole) return whole;
const words = query.split(' ');
if (words.length > 1) {
const found = words.map((w) => locate(w, t, isTitle));
if (found.every(Boolean)) {
const mean = found.reduce((sum, f) => sum + f.score, 0) / found.length;
return { score: mean - 10, hits: found.flatMap((f) => f.hits) };
}
}
return initials(query, t) || (isTitle ? inOrder(query, t) : null);
}
function locate(q, t, anywhere) {
if (t === q) return { score: 120, hits: [[0, q.length]] };
let inside = -1;
for (let i = t.indexOf(q); i !== -1; i = t.indexOf(q, i + 1)) {
if (i === 0) return { score: 100, hits: [[0, q.length]] };
if (!/[a-z0-9]/.test(t[i - 1])) return { score: 80, hits: [[i, i + q.length]] };
if (inside === -1) inside = i;
}
return anywhere && inside !== -1 ? { score: 60, hits: [[inside, inside + q.length]] } : null;
}
function initials(q, t) {
if (q.length < 3 || q.includes(' ')) return null;
const words = [...t.matchAll(/[a-z0-9]+/g)];
for (let i = 0; i + q.length <= words.length; i++) {
let k = 0;
while (k < q.length && words[i + k][0].length >= INITIALS_MIN_WORD &&
words[i + k][0][0] === q[k]) k++;
if (k === q.length) {
return { score: 80, hits: words.slice(i, i + k).map((w) => [w.index, w.index + 1]) };
}
}
return null;
}
function inOrder(q, t) {
if (q.length < 4) return null;
let best = null;
for (const m of t.matchAll(/\S+/g)) {
const w = m[0];
for (let start = w.indexOf(q[0]); start !== -1; start = w.indexOf(q[0], start + 1)) {
let pos = start;
for (let k = 1; k < q.length && pos !== -1; k++) pos = w.indexOf(q[k], pos + 1);
if (pos === -1) break;
if (!best || pos + 1 - start < best.end - best.start) {
best = { start: m.index + start, end: m.index + pos + 1 };
}
}
}
const span = best ? best.end - best.start : Infinity;
if (span > q.length * 2) return null;
return { score: 40 + 15 * q.length / span, hits: [[best.start, best.end]] };
}
function catalogue() {
if (entries) return entries;
const root = siteRootPrefix();
const out = [];
const add = (kind, title, sub, url, fields) => {
out.push({ id: optionId(kind, url, out), kind, title, sub, href: root + url, fields });
};
for (const p of pages()) {
const words = (text, weight) => (text
? [text, ...new Set(text.split(' '))].map((t) => ({ text: t, weight }))
: []);
add('Page', p.title, p.sub, p.url, [
{ text: p.title, weight: WEIGHT.title, title: true },
{ text: p.sub, weight: WEIGHT.subtitle },
...words(p.also, WEIGHT.tag),
...words(p.alias, WEIGHT.alias)
]);
}
themeAction(out);
for (const s of series) {
add('Series', s.name, plural(s.parts, 'part'), seriesUrl(s.name), [
{ text: s.name, weight: WEIGHT.title, title: true }
]);
}
for (const p of posts || []) {
const tags = p.tags || [];
add('Post', p.title, tags.join(' · '), p.url || 'blog.html', [
{ text: p.title, weight: WEIGHT.title, title: true },
...tags.map((tag) => ({ text: tag, weight: WEIGHT.tag })),
{ text: p.excerpt, weight: WEIGHT.excerpt, excerpt: true }
]);
out[out.length - 1].slug = slugOf(p.url);
}
for (const tag of KR_PHOTO_CATEGORIES) {
add('Photos', `${tag.label} photos`, 'Gallery filter', `gallery.html?tag=${encodeURIComponent(tag.key)}`, [
{ text: tag.label, weight: WEIGHT.name, title: true },
{ text: tag.key, weight: WEIGHT.name },
{ text: tag.also, weight: WEIGHT.tag }
]);
}
for (const pl of places || []) {
add('Place', pl.name, `${plural(pl.count, 'photo')} on the map`,
`map.html?region=${encodeURIComponent(pl.name)}`, [
{ text: pl.name, weight: WEIGHT.name, title: true }
]);
}
seasonEntries(add, out);
for (const a of authors || []) {
const fields = authorFields(a);
const to = `?${new URLSearchParams({ author: a.name })}`;
if (a.quotes) {
add('Quotes', a.name, `${plural(a.quotes, 'quote')} saved, on the Quote Wall`,
`quotes.html${to}`, fields);
}
if (a.books) {
add('Books', a.name, `${plural(a.books, 'book')} read, on Every Book`,
`books.html${to}`, fields);
}
}
entries = out;
indexWords(out);
return out;
}
function themeAction(out) {
themeEntry = null;
if (!document.getElementById('theme-toggle')) return;
themeEntry = { id: optionId('Action', 'theme', out), kind: 'Action', title: '', sub: 'On this device', href: '#',
fields: [{ text: '', weight: WEIGHT.title, title: true },
{ text: 'dark mode light mode theme appearance colour scheme night day', weight: WEIGHT.tag }],
run: () => {
const toggle = document.getElementById('theme-toggle');
close();
if (toggle) toggle.click();
} };
out.push(themeEntry);
syncTheme();
}
function syncTheme() {
if (!themeEntry) return;
const dark = document.documentElement.getAttribute('data-theme') !== 'light';
themeEntry.title = `Switch to ${dark ? 'light' : 'dark'} theme`;
themeEntry.fields[0].text = themeEntry.title;
}
function indexWords(list) {
const all = new Set();
vocab = new Map();
for (const e of list) {
for (const f of e.fields) {
const words = f.text ? f.text.toLowerCase().match(/[a-z0-9]+/g) : null;
if (!words) continue;
for (const w of words) {
all.add(w);
if (!f.excerpt && f.weight !== WEIGHT.subtitle && w.length >= FUZZY_MIN) {
vocab.set(w, (vocab.get(w) || 0) + 1);
}
}
}
}
known = [...all];
}
function seasonEntries(add, out) {
if (typeof krSeasonOnDate !== 'function') return;
const season = krSeason();
const dated = krSeasonOnDate(new Date());
const words = (s) => `${s.label.toLowerCase()} seasonal decorations theme`;
const toggle = (title, sub, flag, s) => {
out.push({ id: optionId('Season', flag, out), kind: 'Season', title, sub,
href: window.location.pathname + '?season=' + flag + window.location.hash,
fields: [
{ text: title, weight: WEIGHT.title, title: true },
{ text: words(s), weight: WEIGHT.tag }
] });
};
if (!season) {
if (dated && krSeasonsOff()) {
toggle(`Turn on ${dated.label} decorations`, 'Seasonal look, on this device', 'on', dated);
}
return;
}
if (season.subject) {
add('Photos', `${season.subject.label} photos`, `Gallery filter, for ${season.label}`,
`gallery.html?tag=${encodeURIComponent(season.subject.key)}`, [
{ text: season.subject.label, weight: WEIGHT.name, title: true },
{ text: words(season), weight: WEIGHT.tag }
]);
}
const treats = window.krSeasonTreats || [];
if (season.treat && treats.length) {
const stem = treats[Math.floor(Math.random() * treats.length)];
add('Season', season.treat.title, season.treat.sub, `gallery.html?photo=${encodeURIComponent(stem)}`, [
{ text: season.treat.title, weight: WEIGHT.title, title: true },
{ text: `${season.treat.also} random photo ${words(season)}`, weight: WEIGHT.tag }
]);
}
if (window.krSeasonSounds) {
const on = window.krSeasonSounds.on();
const title = `Turn ${on ? 'off' : 'on'} ${season.label} sounds`;
out.push({ id: optionId('Season', 'sounds', out), kind: 'Season', title,
sub: on ? 'No more sounds from the footer, on this device'
: 'Click the things on the footer to hear them, on this device',
href: window.location.pathname + '?season-sounds=' + (on ? 'off' : 'on') + window.location.hash,
fields: [
{ text: title, weight: WEIGHT.title, title: true },
{ text: `${words(season)} sound audio noise`, weight: WEIGHT.tag }
] });
}
if (season === dated) {
toggle(`Turn off ${season.label} decorations`, 'Seasonal look, on this device', 'off', season);
} else {
toggle(`End the ${season.label} preview`, 'Back to the usual look', 'on', season);
}
}
function optionId(kind, url, taken) {
let h = 5381;
const key = `${kind}|${url}`;
for (let i = 0; i < key.length; i++) h = ((h << 5) + h + key.charCodeAt(i)) | 0;
let id = `kr-palette-opt-${(h >>> 0).toString(36)}`;
while (taken.some((e) => e.id === id)) id += 'x';
return id;
}
function singular(q) {
let changed = false;
const words = q.split(' ').map((w) => {
if (!w.endsWith('s') || w.endsWith('ss')) return w;
const cut = /(?:[sxz]|[cs]h)es$/.test(w) ? w.slice(0, -2) : w.slice(0, -1);
if (cut.length < SINGULAR_MIN) return w;
changed = true;
return cut;
});
return changed ? words.join(' ') : null;
}
function best(e, q, factor) {
let top = null;
for (const f of e.fields) {
const m = match(q, f.text, f.title && !f.tight);
const score = m ? m.score * f.weight * factor : 0;
if (m && (!top || score > top.score)) top = { score, hits: m.hits, field: f };
}
return top;
}
function normalise(query) {
return String(query || '').trim().toLowerCase().replace(/\s+/g, ' ');
}
function bestOf(e, q) {
const one = singular(q);
let top = best(e, q, 1);
if (one && (!top || top.score < MIN_SCORE)) {
const again = best(e, one, SINGULAR_FACTOR);
if (again && (!top || again.score > top.score)) top = again;
}
return top && top.score >= MIN_SCORE ? top : null;
}
function rank(q, partial) {
const all = catalogue();
const results = [];
for (const e of all) {
const top = bestOf(e, q);
if (top) results.push({ entry: e, ...top });
}
if (!results.length && q.includes(' ')) {
const words = q.split(' ');
for (const e of all) {
const parts = words.map((w) => bestOf(e, w));
if (!parts.every(Boolean)) continue;
const mean = parts.reduce((sum, t) => sum + t.score, 0) / parts.length - 10;
const lead = parts.reduce((a, b) => (b.score > a.score ? b : a));
if (mean >= MIN_SCORE) results.push({ entry: e, ...lead, score: mean });
}
}
if (!results.length && partial && q.includes(' ')) {
const words = q.split(' ');
for (const e of all) {
const parts = words.map((w) => bestOf(e, w)).filter(Boolean);
if (!parts.length) continue;
const lead = parts.reduce((a, b) => (b.score > a.score ? b : a));
results.push({ entry: e, ...lead, score: lead.score * parts.length / words.length });
}
}
return results.sort((a, b) => b.score - a.score);
}
function editDistance(a, b, max) {
const n = a.length;
const m = b.length;
if (Math.abs(n - m) > max) return max + 1;
let before = null;
let prev = [];
for (let j = 0; j <= m; j++) prev.push(j);
let prevLow = 0;
for (let i = 1; i <= n; i++) {
const cur = [i];
let low = i;
for (let j = 1; j <= m; j++) {
let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
v = Math.min(v, before[j - 2] + 1);
}
cur[j] = v;
if (v < low) low = v;
}
if (low > max && prevLow > max) return max + 1;
before = prev;
prev = cur;
prevLow = low;
}
return Math.min(prev[m], max + 1);
}
function isKnown(w) {
const one = singular(w);
return known.some((k) => k.includes(w) || (one && k.includes(one)));
}
function nearest(w, loose) {
const reach = w.length >= FUZZY_LONG || (loose && w.length > FUZZY_MIN) ? 2 : 1;
let pick = null;
for (const [word, count] of vocab) {
if (w.length - word.length > reach) continue;
let d = editDistance(w, word, reach);
let cut = 0;
if (d > reach && word.length > w.length && word[0] === w[0]) {
for (let k = -1; k <= 1; k++) {
const dp = editDistance(w, word.slice(0, w.length + k), reach);
if (dp < d) { d = dp; cut = 1; }
}
}
if (d > reach) continue;
if (!pick || d < pick.d || (d === pick.d && (cut < pick.cut || (cut === pick.cut && (count > pick.count ||
(count === pick.count && word.length < pick.word.length)))))) {
pick = { word, d, cut, count };
}
}
return pick && pick.word;
}
function correct(q, loose) {
let changed = false;
const words = q.split(' ').map((w) => {
if (w.length < FUZZY_MIN || isKnown(w)) return w;
const near = nearest(w, loose);
if (!near) return w;
changed = true;
return near;
});
return changed ? words.join(' ') : null;
}
function search(query) {
const q = normalise(query);
syncTheme();
if (!q) return catalogue().filter((e) => e.kind === 'Page').map((e) => ({ entry: e, score: 0 }));
const out = rank(q).slice(0, MAX_RESULTS);
const fixed = out.length < MAX_RESULTS ? correct(q, false) : null;
if (fixed) {
const seen = new Set(out.map((r) => r.entry.id));
const more = rank(fixed, true).filter((r) => !seen.has(r.entry.id)).slice(0, MAX_RESULTS - out.length);
more.forEach((r) => { r.fuzzy = true; r.score *= FUZZY_FACTOR; });
if (more.length) {
out.push(...more);
out.corrected = fixed;
}
}
if (textIndex && out.length < MAX_RESULTS) {
const seen = new Set(out.map((r) => r.entry.id));
out.push(...textRows(q).filter((r) => !seen.has(r.entry.id)).slice(0, MAX_RESULTS - out.length));
}
return out;
}
const TEXT_MIN = 3;
const TEXT_NOTE = 'Mentioned in the text';
const fold = (text) => String(text || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
function textWords(q) {
const words = fold(q).split(' ').filter(Boolean);
return words.length && words.every((w) => w.length >= TEXT_MIN) ? words : [];
}
function textRows(q) {
const words = textWords(q);
if (!words.length) return [];
const rows = [];
for (const e of catalogue()) {
const hay = e.slug && textIndex.get(e.slug);
if (hay && words.every((w) => hay.includes(' ' + w))) {
rows.push({ entry: { ...e, sub: TEXT_NOTE }, score: 0, text: true });
}
}
return rows;
}
function suggest(query) {
const q = normalise(query);
const loose = q && correct(q, true);
return loose && rank(loose).length ? loose : null;
}
function highlight(text, hits) {
if (!hits || !hits.length) return esc(text);
const ranges = hits
.map(([a, b]) => [Math.max(0, a), Math.min(text.length, b)])
.filter(([a, b]) => b > a)
.sort((x, y) => x[0] - y[0])
.reduce((acc, r) => {
const last = acc[acc.length - 1];
if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
else acc.push(r);
return acc;
}, []);
let html = '';
let at = 0;
for (const [a, b] of ranges) {
html += `${esc(text.slice(at, a))}<mark class="kr-palette-mark">${esc(text.slice(a, b))}</mark>`;
at = b;
}
return html + esc(text.slice(at));
}
function excerptWindow(text, hits) {
const first = Math.min(...hits.map((h) => h[0]));
const from = first > 24 ? text.lastIndexOf(' ', first - 12) + 1 : 0;
if (!from) return { text, hits };
const moved = hits.filter(([a]) => a >= from).map(([a, b]) => [a - from + 1, b - from + 1]);
return { text: `…${text.slice(from)}`, hits: moved };
}
function optionHtml(r) {
const e = r.entry;
const f = r.field || {};
const title = f.title && f.text && e.title.toLowerCase().startsWith(f.text.toLowerCase())
? highlight(e.title, r.hits)
: esc(e.title);
const sub = f.excerpt ? excerptWindow(f.text, r.hits) : { text: e.sub || '', hits: null };
const name = e.label || [e.title, e.kind.toLowerCase(), sub.text.replace(/ · /g, ', '),
r.fuzzy ? 'close match' : ''].filter(Boolean).join(', ');
return `<a href="${esc(e.href)}" id="${e.id}" class="kr-palette-item" role="option" ` +
`aria-selected="false" aria-label="${esc(name)}" tabindex="-1">` +
`<span class="kr-palette-kind">${esc(e.kind)}</span>` +
`<span class="kr-palette-text"><span class="kr-palette-title">${title}</span>` +
(sub.text ? `<span class="kr-palette-sub">${highlight(sub.text, sub.hits)}</span>` : '') +
'</span></a>';
}
function emptyRows(raw) {
const rows = [];
const meant = suggest(raw);
if (meant) {
rows.push({ entry: { id: 'kr-palette-opt-meant', kind: 'Try', title: `Did you mean ${meant}`,
label: `Did you mean ${meant}`, sub: 'Search for this instead', href: '#',
run: () => {
input.value = meant;
render(false);
input.focus();
} }, score: 0 });
}
rows.push({ entry: { id: 'kr-palette-opt-blog', kind: 'Blog', title: `Search the blog for "${raw}"`,
label: `Search the blog for ${raw}`, sub: 'Titles, summaries, topics and the words in each post',
href: `${siteRootPrefix()}blog.html?q=${encodeURIComponent(raw)}` }, score: 0 });
return rows;
}
function render(keepPlace) {
const was = keepPlace && items[active] ? items[active].entry.id : null;
const raw = input.value.trim().replace(/\s+/g, ' ');
items = search(input.value);
if (raw && items.length < MAX_RESULTS && textWords(raw).length) loadText();
if (!items.length && raw && textWords(raw).length && textLoading && !textIndex && !textFailed) {
list.innerHTML = '';
list.hidden = true;
note.hidden = true;
empty.hidden = false;
empty.textContent = 'Looking in the text of the posts...';
input.setAttribute('aria-expanded', 'false');
input.removeAttribute('aria-activedescendant');
live.textContent = '';
return;
}
const none = !items.length;
const found = items.length;
const reading = items.corrected;
const near = reading ? items.filter((r) => r.fuzzy).length : 0;
const inText = items.filter((r) => r.text).length;
if (none) items = emptyRows(raw);
list.innerHTML = items.map(optionHtml).join('');
list.hidden = !items.length;
empty.hidden = !none;
empty.textContent = none ? `No matches for "${raw}". Try a post title, page, series, author, photo tag, or place.` : '';
note.hidden = !near;
note.textContent = !near ? '' : near === found
? `Showing results for "${reading}"` : `Also showing close matches for "${reading}"`;
input.setAttribute('aria-expanded', String(items.length > 0));
live.textContent = none ? `No results. ${plural(items.length, 'other option')}`
: near === found ? `${plural(found, 'result')}, close matches for ${reading}`
: near ? `${plural(found, 'result')}, ${near} of them close matches`
: inText ? `${plural(found, 'result')}, ${inText} found in the text of posts`
: plural(found, 'result');
const again = was ? items.findIndex((r) => r.entry.id === was) : -1;
setActive(again > -1 ? again : 0);
}
function setActive(i) {
const options = list.querySelectorAll('.kr-palette-item');
if (!options.length) {
input.removeAttribute('aria-activedescendant');
return;
}
active = (i + options.length) % options.length;
options.forEach((el, j) => {
el.classList.toggle('active', j === active);
el.setAttribute('aria-selected', String(j === active));
});
input.setAttribute('aria-activedescendant', options[active].id);
options[active].scrollIntoView({ block: 'nearest' });
}
function build() {
overlay = document.createElement('div');
overlay.className = 'kr-palette-overlay';
overlay.innerHTML =
'<div class="kr-palette" role="dialog" aria-modal="true" aria-label="Search the site">' +
'<input type="text" class="kr-palette-input" placeholder="Search posts, pages, photos…" ' +
'aria-label="Search the site" role="combobox" aria-expanded="false" aria-controls="kr-palette-list" ' +
'aria-autocomplete="list" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go">' +
'<p class="kr-palette-note" hidden></p>' +
'<p class="kr-palette-empty" hidden></p>' +
'<div class="kr-palette-list" id="kr-palette-list" role="listbox" aria-label="Results"></div>' +
'<div class="kr-palette-live sr-only" aria-live="polite"></div>' +
'<div class="kr-palette-foot">' +
'<span class="kr-palette-key" aria-hidden="true">&uarr;&darr; navigate</span>' +
'<span class="kr-palette-key" aria-hidden="true">&crarr; open</span>' +
'<span class="kr-palette-key" aria-hidden="true">esc close</span>' +
'<button type="button" class="kr-palette-close">Close</button>' +
'</div></div>';
document.body.appendChild(overlay);
input = overlay.querySelector('.kr-palette-input');
list = overlay.querySelector('.kr-palette-list');
empty = overlay.querySelector('.kr-palette-empty');
note = overlay.querySelector('.kr-palette-note');
live = overlay.querySelector('.kr-palette-live');
overlay.addEventListener('mousedown', (e) => {
if (e.target === overlay) close();
});
overlay.querySelector('.kr-palette-close').addEventListener('click', close);
input.addEventListener('input', () => {
if (input.value.trim()) loadAuthors();
render(false);
});
input.addEventListener('keydown', (e) => {
if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
else if (e.key === 'Tab') {
e.preventDefault();
setActive(active + (e.shiftKey ? -1 : 1));
} else if (e.key === 'Enter') {
e.preventDefault();
const row = items[active] && items[active].entry;
if (row && row.run) row.run();
else if (row) window.location.href = row.href;
} else if (e.key === 'Escape') {
e.preventDefault();
close();
}
});
list.addEventListener('click', (e) => {
const el = e.target.closest('.kr-palette-item');
const row = el && items.find((r) => r.entry.id === el.id);
if (row && row.entry.run) {
e.preventDefault();
row.entry.run();
}
});
list.addEventListener('mousemove', (e) => {
const el = e.target.closest('.kr-palette-item');
if (!el) return;
const i = Array.prototype.indexOf.call(list.children, el);
if (i !== active) setActive(i);
});
}
function loadIndex() {
if (indexReady) return indexReady;
const settle = (promise, apply) => promise.then((data) => {
apply(data);
entries = null;
if (isOpen()) render(true);
}).catch(() => {});
indexReady = Promise.all([
settle(loadBlogPosts(), (data) => {
posts = Array.isArray(data) ? data : [];
const counts = new Map();
for (const p of posts) {
for (const s of [].concat(p.series || [])) {
if (s && s.name) counts.set(s.name, (counts.get(s.name) || 0) + 1);
}
}
series = [...counts].map(([name, parts]) => ({ name, parts }));
}),
settle(krFetchJson('data/photo-locations.json'), (data) => {
places = (data.regions || []).map((r) => ({ name: r.name, count: (r.photos || []).length }));
})
]).then(() => undefined);
return indexReady;
}
function loadAuthors() {
if (authorsLoading) return authorsLoading;
const read = (path) => krFetchJson(path)
.then((data) => (Array.isArray(data) ? data : []))
.catch(() => []);
authorsLoading = Promise.all([read('data/books.json'), read('data/quotes-all.json')])
.then(([books, quotes]) => {
authors = authorIndex(books, quotes);
entries = null;
if (isOpen()) render(true);
});
return authorsLoading;
}
function loadText() {
if (textLoading) return textLoading;
textLoading = loadIndex().then(() => krFetchJson('data/search-words.json'))
.then((data) => {
const words = data && typeof data === 'object' ? data : {};
const index = new Map();
for (const p of posts || []) {
const slug = slugOf(p.url);
if (!slug || typeof words[slug] !== 'string') continue;
const own = [p.title, p.excerpt, p.category, ...(p.tags || []),
...[].concat(p.series || []).map((s) => s && s.name)];
index.set(slug, ' ' + fold(own.join(' ')) + ' ' + fold(words[slug]) + ' ');
}
textIndex = index;
if (isOpen()) render(true);
})
.catch(() => {
textFailed = true;
if (isOpen()) render(true);
});
return textLoading;
}
const isOpen = () => Boolean(overlay) && overlay.classList.contains('is-open');
function open(query) {
if (!overlay) build();
if (isOpen()) return;
returnFocus = document.activeElement;
if (window.krNavMenu && window.krNavMenu.isOpen()) {
window.krNavMenu.close();
if (!returnFocus || !returnFocus.closest || returnFocus.closest('.classy-menu')) {
returnFocus = document.activeElement;
}
}
loadIndex();
overlay.classList.add('is-open');
document.body.classList.add('kr-palette-open');
input.value = typeof query === 'string' ? query : '';
if (input.value.trim()) loadAuthors();
render(false);
input.focus();
setTimeout(() => { if (isOpen()) input.focus(); }, 30);
}
function close() {
if (!isOpen()) return;
overlay.classList.remove('is-open');
document.body.classList.remove('kr-palette-open');
const back = returnFocus;
returnFocus = null;
if (back && back !== document.body && back.isConnected && typeof back.focus === 'function') {
back.focus({ preventScroll: true });
}
}
document.addEventListener('keydown', (e) => {
if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') {
e.preventDefault();
if (isOpen()) close(); else open();
} else if (e.key === '/' && !isOpen()) {
const t = e.target;
const typing = t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
if (!typing) { e.preventDefault(); open(); }
} else if (e.key === 'Escape' && isOpen()) {
close();
}
});
const SEARCH_ICON = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false">' +
'<path fill="currentColor" d="M15.5 14h-.79l-.28-.27a6.5 6.5 0 1 0-.7.7l.27.28v.79l5 4.99L20.49 19zm-6 0A4.5 4.5 0 1 1 14 9.5 4.5 4.5 0 0 1 9.5 14z"/></svg>';
function insertBarButton() {
const toggle = document.getElementById('theme-toggle');
if (!toggle || document.querySelector('.kr-bar-search')) return;
const button = document.createElement('button');
button.type = 'button';
button.className = 'kr-bar-search';
button.setAttribute('aria-label', 'Search the site');
button.setAttribute('aria-haspopup', 'dialog');
button.innerHTML = SEARCH_ICON;
button.addEventListener('click', () => {
button.focus({ preventScroll: true });
open();
});
toggle.parentNode.insertBefore(button, toggle);
}
function insertNavButton() {
const nav = document.getElementById('nav');
if (!nav || document.querySelector('.kr-palette-hint')) return Boolean(nav);
insertBarButton();
const mac = krIsMac();
const li = document.createElement('li');
li.innerHTML = `<a href="#" class="kr-palette-hint" role="button" aria-label="Search the site" ` +
`aria-haspopup="dialog" aria-keyshortcuts="${mac ? 'Meta+K' : 'Control+K'}">` +
SEARCH_ICON +
'<span class="kr-palette-word">Search</span>' +
`<span class="kr-palette-kbd" aria-hidden="true">${mac ? '⌘K' : 'Ctrl K'}</span></a>`;
const button = li.querySelector('a');
button.addEventListener('click', (e) => {
e.preventDefault();
open();
});
button.addEventListener('keydown', (e) => {
if (e.key === ' ') {
e.preventDefault();
open();
}
});
nav.appendChild(li);
return true;
}
function whenNavExists() {
if (insertNavButton()) return;
const mo = new MutationObserver(() => {
if (insertNavButton()) mo.disconnect();
});
mo.observe(document.body, { childList: true, subtree: true });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', whenNavExists);
else whenNavExists();
window.krPalette = {
open,
close,
isOpen,
ready: loadIndex,
authorsReady: loadAuthors,
textReady: loadText,
search: (query) => search(query).map((r) => ({
kind: r.entry.kind,
title: r.entry.title,
sub: r.entry.sub,
href: r.entry.href,
score: Math.round(r.score),
fuzzy: Boolean(r.fuzzy),
text: Boolean(r.text)
})),
suggest
};
})();
