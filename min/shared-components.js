/* js/shared-components.js without its comments (.github/scripts/minify_js.py). Read that one. */
document.documentElement.classList.add('kr-js');
var KR_SEASONS = [{
key: 'halloween',
label: 'Halloween',
windows: [[[10, 17], [11, 1]]],
photoTags: ['abandoned', 'silhouette'],
subject: { key: 'spooky', label: 'Spooky' },
treat: { title: 'Trick or treat', sub: 'A random spooky photograph', also: 'boo spooky' },
coffee: 'Buy me a witch\'s brew',
heroText: 'Boo.',
heroRamp: [[255, 165, 82], [201, 162, 255]],
rank: 1
}, {
key: 'fall',
label: 'Fall',
windows: [[[9, 22], [11, 30]]],
photoTags: ['autumn'],
treat: { title: 'An autumn walk', sub: 'A random autumn photograph', also: 'fall leaves autumn walk' },
coffee: 'Buy me an apple cider',
heroText: 'Hello, fall.',
heroRamp: [[255, 179, 92], [232, 205, 110]]
}, {
key: 'winter',
label: 'Winter',
windows: [[[12, 1], [3, 19]]],
photoTags: ['winter'],
treat: { title: 'A winter walk', sub: 'A random winter photograph', also: 'winter snow frost cold walk' },
coffee: 'Buy me a hot chocolate',
heroText: 'Hello, winter.',
heroRamp: [[143, 207, 255], [214, 230, 255]]
}, {
key: 'spring',
label: 'Spring',
windows: [[[3, 20], [6, 20]]],
photoTags: ['spring'],
treat: { title: 'A spring walk', sub: 'A random spring photograph', also: 'spring blossom flowers walk' },
heroText: 'Hello, spring.',
heroRamp: [[255, 170, 200], [190, 235, 160]]
}, {
key: 'summer',
label: 'Summer',
windows: [[[6, 21], [9, 21]]],
photoTags: ['summer'],
treat: { title: 'A summer walk', sub: 'A random summer photograph', also: 'summer sun walk' },
coffee: 'Buy me an iced coffee',
heroText: 'Hello, summer.',
heroRamp: [[255, 210, 90], [120, 215, 230]]
}, {
key: 'burns-night',
label: 'Burns Night',
windows: [[[1, 25], [1, 25]]],
photoPlaces: ['Scotland', 'Fife'],
treat: { title: 'A Scottish view', sub: 'A random photograph from Scotland', also: 'burns night scotland scottish rabbie' },
coffee: 'Buy me a dram',
heroText: "A man's a man.",
heroRamp: [[226, 169, 240], [255, 205, 120]],
rank: 2
}, {
key: 'st-andrews',
label: "St Andrew's Day",
windows: [[[11, 30], [11, 30]]],
photoPlaces: ['Scotland', 'Fife'],
treat: { title: 'A Scottish view', sub: 'A random photograph from Scotland', also: 'st andrews day saltire scotland scottish' },
coffee: 'Buy me an Irn-Bru',
heroText: "St Andrew's Day.",
heroRamp: [[120, 180, 255], [235, 245, 255]],
rank: 2
}, {
key: 'hogmanay',
label: 'Hogmanay',
windows: [[[12, 31], [1, 2]]],
photoPlaces: ['Scotland', 'Fife'],
treat: { title: 'A Scottish view', sub: 'A random photograph from Scotland', also: 'hogmanay new year scotland' },
coffee: 'Buy me a dram for the bells',
heroText: 'Happy Hogmanay.',
heroRamp: [[255, 214, 110], [190, 170, 255]],
rank: 2
}, {
key: 'bonfire-night',
label: 'Bonfire Night',
windows: [[[11, 5], [11, 5]]],
treat: { title: 'A night out', sub: 'A random photograph', also: 'bonfire night guy fawkes fireworks' },
coffee: 'Buy me a toffee apple',
heroText: 'Remember, remember.',
heroRamp: [[255, 140, 60], [255, 220, 120]],
rank: 2
}, {
key: 'may-the-fourth',
label: 'May the Fourth',
windows: [[[5, 4], [5, 4]]],
treat: { title: 'A photograph from far away', sub: 'A random photograph', also: 'may the fourth star wars space' },
heroText: 'May the Fourth.',
heroRamp: [[110, 200, 255], [190, 230, 255]],
rank: 2
}, {
key: 'revenge-of-the-fifth',
label: 'Revenge of the Fifth',
windows: [[[5, 5], [5, 5]]],
art: 'may-the-fourth',
treat: { title: 'A photograph from far away', sub: 'A random photograph', also: 'revenge of the fifth star wars space' },
heroText: 'Revenge of the Fifth.',
heroRamp: [[255, 110, 90], [255, 190, 120]],
rank: 2
}, {
key: 'diwali',
label: 'Diwali',
windows: [],
years: {
2026: [[[11, 6], [11, 10]]],
2027: [[[10, 27], [10, 31]]],
2028: [[[10, 15], [10, 19]]],
2029: [[[11, 3], [11, 7]]],
2030: [[[10, 24], [10, 28]]],
2031: [[[11, 12], [11, 16]]],
2032: [[[10, 31], [11, 4]]],
2033: [[[10, 20], [10, 24]]],
2034: [[[11, 8], [11, 12]]],
2035: [[[10, 28], [11, 1]]]
},
treat: { title: 'Something bright', sub: 'A random photograph', also: 'diwali deepavali festival of lights' },
coffee: 'Buy me some mithai',
heroText: 'Happy Diwali.',
heroRamp: [[255, 196, 80], [255, 120, 170]],
rank: 3
}, {
key: 'holi',
label: 'Holi',
windows: [],
years: {
2026: [[[3, 3], [3, 4]]],
2027: [[[3, 21], [3, 22]]],
2028: [[[3, 10], [3, 11]]],
2029: [[[2, 28], [3, 1]]],
2030: [[[3, 19], [3, 20]]],
2031: [[[3, 8], [3, 9]]]
},
treat: { title: 'Something colourful', sub: 'A random photograph', also: 'holi festival of colours' },
coffee: 'Buy me a thandai',
heroText: 'Happy Holi.',
heroRamp: [[255, 92, 170], [80, 200, 255]],
rank: 3
}, {
key: 'darwin-day',
label: 'Darwin Day',
windows: [[[2, 12], [2, 12]]],
photoTags: ['animals'],
treat: { title: 'A wild one', sub: 'A random animal photograph', also: 'darwin day evolution nature wildlife animals' },
coffee: 'Buy me a coffee, naturally selected',
heroText: 'Endless forms.',
heroRamp: [[120, 210, 160], [230, 205, 120]],
rank: 2
}, {
key: 'pi-day',
label: 'Pi Day',
windows: [[[3, 14], [3, 14]]],
treat: { title: 'A random photograph', sub: 'Picked by Math.random()', also: 'pi day maths math 3.14' },
coffee: 'Buy me a slice of pie',
heroText: 'Happy π Day.',
heroRamp: [[140, 200, 255], [255, 200, 120]],
rank: 2
}, {
key: 'world-book-day',
label: 'World Book Day',
windows: [[[4, 23], [4, 23]]],
treat: { title: 'A photograph to read by', sub: 'A random photograph', also: 'world book day reading books' },
coffee: 'Buy me a book',
heroText: 'Read anything good?',
heroRamp: [[240, 190, 120], [200, 160, 230]],
rank: 2
}, {
key: 'cat-day',
label: 'International Cat Day',
windows: [[[8, 8], [8, 8]]],
treat: { title: 'A random photograph', sub: 'The cats chose it', also: 'cat day cats kitten' },
coffee: 'Buy the cats some treats',
heroText: 'Meow.',
heroRamp: [[255, 190, 120], [200, 210, 255]],
rank: 2
}, {
key: 'star-trek-day',
label: 'Star Trek Day',
windows: [[[9, 8], [9, 8]]],
treat: { title: 'Strange new worlds', sub: 'A random photograph', also: 'star trek day next generation picard enterprise' },
coffee: 'Buy me an Earl Grey, hot',
heroText: 'Make it so.',
heroRamp: [[255, 170, 80], [200, 160, 255]],
rank: 2
}, {
key: 'womens-day',
label: 'International Women\'s Day',
windows: [[[3, 8], [3, 8]]],
treat: { title: 'A random photograph', sub: 'For International Women\'s Day', also: 'international womens day iwd 8 march' },
heroText: 'Happy Women\'s Day.',
heroRamp: [[215, 165, 255], [140, 225, 170]],
rank: 2
}, {
key: 'firefly-day',
label: 'Firefly Day',
windows: [[[9, 20], [9, 20]]],
treat: { title: 'Somewhere in the \'verse', sub: 'A random photograph', also: 'firefly serenity browncoats' },
coffee: 'Buy me a Mudder\'s Milk',
heroText: 'Shiny.',
heroRamp: [[240, 196, 120], [214, 150, 96]],
rank: 2
}, {
key: 'n7-day',
label: 'N7 Day',
windows: [[[11, 7], [11, 7]]],
treat: { title: 'Somewhere past the relay', sub: 'A random photograph', also: 'n7 day mass effect shepard normandy' },
heroText: 'N7 Day.',
heroRamp: [[255, 120, 105], [230, 236, 245]],
rank: 2
}, {
key: 'hobbit-day',
label: 'Hobbit Day',
windows: [[[9, 22], [9, 22]]],
photoTags: ['landscape'],
treat: { title: 'Somewhere green', sub: 'A random landscape', also: 'hobbit day tolkien shire bilbo frodo baggins lord of the rings' },
coffee: 'Buy me a second breakfast',
heroText: 'There and back again.',
heroRamp: [[168, 216, 143], [232, 196, 138]],
rank: 2
}];
var KR_SEASON_PREVIEW = 'kr-season-preview';
var KR_SEASON_OFF = 'kr-season';
var KR_SEASON_DAY = 'kr-season-day';
function krSeasonSheets(season) {
return ['css/season.css', 'css/seasons/' + (season.art || season.key) + '.css'].map(function (path) {
return new URL(siteRootPrefix() + path, document.baseURI).href;
});
}
function krSeasonByKey(key) {
for (var i = 0; i < KR_SEASONS.length; i++) {
if (KR_SEASONS[i].key === key) return KR_SEASONS[i];
}
return null;
}
function krSeasonOnDate(date) {
var day = (date.getMonth() + 1) * 100 + date.getDate();
var best = null;
for (var i = 0; i < KR_SEASONS.length; i++) {
var s = KR_SEASONS[i];
var wins = s.windows.concat((s.years && s.years[date.getFullYear()]) || []);
for (var w = 0; w < wins.length; w++) {
var from = wins[w][0][0] * 100 + wins[w][0][1];
var to = wins[w][1][0] * 100 + wins[w][1][1];
var on = from <= to ? day >= from && day <= to : day >= from || day <= to;
if (on && (!best || (s.rank || 0) > (best.rank || 0))) best = s;
}
}
return best;
}
function krSeasonsOff() {
try { return localStorage.getItem(KR_SEASON_OFF) === 'off'; } catch (e) { return false; }
}
function krSeasonOffTab(season) {
if (document.querySelector('.kr-season-off, #kr-season-off-css')) return;
var link = document.createElement('link');
link.rel = 'stylesheet';
link.id = 'kr-season-off-css';
link.href = siteRootPrefix() + 'css/season-off.css';
link.addEventListener('load', function () { krSeasonOffTabBuild(season); });
document.head.appendChild(link);
}
function krSeasonOffTabBuild(season) {
var el = document.createElement('div');
el.className = 'kr-season-off';
el.innerHTML = '<button type="button" class="kr-season-off__tab" aria-expanded="false" aria-controls="kr-season-off-card"' +
' aria-label="' + krEscapeHtml(season.label) + ' decorations are off"></button>' +
'<div class="kr-season-off__card kr-offstage" id="kr-season-off-card" role="group" aria-label="Seasonal decorations">' +
'<p>The ' + krEscapeHtml(season.label) + ' decorations are off on this device.</p>' +
'<button type="button" class="kr-btn kr-btn--ghost kr-btn--sm">Turn them back on</button></div>';
document.body.appendChild(el);
var tab = el.firstChild, card = el.lastChild;
function show(on) {
card.classList.toggle('is-visible', on);
tab.setAttribute('aria-expanded', on ? 'true' : 'false');
}
tab.addEventListener('click', function () { show(!card.classList.contains('is-visible')); });
card.querySelector('button').addEventListener('click', function () {
var q = new URLSearchParams(location.search);
q.set('season', 'on');
location.href = location.pathname + '?' + q + location.hash;
});
el.addEventListener('keydown', function (e) {
if (e.key !== 'Escape' || !card.classList.contains('is-visible')) return;
show(false);
tab.focus();
});
document.addEventListener('click', function (e) {
if (!el.contains(e.target)) show(false);
});
}
function krMemorialPage() {
return !!(document.body && document.body.hasAttribute && document.body.hasAttribute('data-memorial'));
}
function krSeason() {
if (krMemorialPage()) return null;
var pick = null;
try { pick = sessionStorage.getItem(KR_SEASON_PREVIEW); } catch (e) {}
if (pick === 'none') return null;
if (pick && krSeasonByKey(pick)) return krSeasonByKey(pick);
return krSeasonsOff() ? null : krSeasonOnDate(new Date());
}
(function () {
var params = new URLSearchParams(window.location.search);
var asked = params.get('season');
if (asked !== null) {
try {
if (asked === 'off' || asked === 'on') {
sessionStorage.removeItem(KR_SEASON_PREVIEW);
if (asked === 'off') localStorage.setItem(KR_SEASON_OFF, 'off');
else localStorage.removeItem(KR_SEASON_OFF);
} else if (asked === 'none' || krSeasonByKey(asked)) {
sessionStorage.setItem(KR_SEASON_PREVIEW, asked);
}
} catch (e) {}
params.delete('season');
var rest = params.toString();
try {
history.replaceState(history.state, '',
window.location.pathname + (rest ? '?' + rest : '') + window.location.hash);
} catch (e) {}
}
var season = krSeason();
var sheets = ['kr-season-shared-css', 'kr-season-css'];
var root = document.documentElement;
var now = new Date();
var today = krSeasonOnDate(now);
try {
if (krSeasonsOff()) localStorage.removeItem(KR_SEASON_DAY);
else localStorage.setItem(KR_SEASON_DAY, [today ? today.key : '']
.concat(today ? krSeasonSheets(today) : ['', ''])
.concat(now.getFullYear() + '-' + (now.getMonth() + 1) + '-' + now.getDate()).join('|'));
} catch (e) {}
if (!season) {
root.removeAttribute('data-season');
sheets.forEach(function (id) { var el = document.getElementById(id); if (el) el.remove(); });
if (today && krSeasonsOff()) krSeasonOffTab(today);
return;
}
root.setAttribute('data-season', season.key);
var art = season.art || season.key;
krSeasonSheets(season).forEach(function (href, i) {
var sheet = document.getElementById(sheets[i]);
if (sheet && sheet.href === href) return;
if (!sheet) {
sheet = document.createElement('link');
sheet.rel = 'stylesheet';
sheet.id = sheets[i];
document.head.appendChild(sheet);
}
sheet.href = href;
});
['min/season.js', 'min/seasons/' + art + '.js'].forEach(function (src) {
var script = document.createElement('script');
script.src = siteRootPrefix() + src;
script.async = false;
document.head.appendChild(script);
});
})();
var KR_BIRTHDAY = [10, 12];
var KR_BIRTHDAY_PREVIEW = 'kr-birthday-preview';
var KR_BIRTHDAY_COFFEE = 'Buy me a slice of cake';
function krBirthday(date) {
if (krMemorialPage()) return false;
var pick = null, season = null;
try {
pick = sessionStorage.getItem(KR_BIRTHDAY_PREVIEW);
season = sessionStorage.getItem(KR_SEASON_PREVIEW);
} catch (e) {}
if (pick) return pick === 'on';
if (season === 'none' || krSeasonsOff()) return false;
var now = date || new Date();
return now.getMonth() + 1 === KR_BIRTHDAY[0] && now.getDate() === KR_BIRTHDAY[1];
}
(function () {
var params = new URLSearchParams(window.location.search);
var asked = params.get('birthday');
if (asked === 'on' || asked === 'none') {
try { sessionStorage.setItem(KR_BIRTHDAY_PREVIEW, asked); } catch (e) {}
params.delete('birthday');
var rest = params.toString();
try {
history.replaceState(history.state, '',
window.location.pathname + (rest ? '?' + rest : '') + window.location.hash);
} catch (e) {}
}
if (!krBirthday()) return;
var script = document.createElement('script');
script.src = siteRootPrefix() + 'min/birthday.js';
document.head.appendChild(script);
})();
var BLUESKY_SVG = '<svg class="bluesky-icon" viewBox="0 0 568 501" xmlns="http://www.w3.org/2000/svg"><path d="M123.121 33.664C188.241 82.553 258.281 181.68 284 234.873c25.719-53.192 95.759-152.32 160.879-201.21C491.866-1.611 568-28.906 568 57.947c0 17.346-9.945 145.713-15.778 166.555-20.275 72.453-94.155 90.933-159.875 79.748C507.222 323.8 536.444 388.56 473.333 453.32c-119.86 122.992-172.272-30.859-185.702-70.281-2.462-7.227-3.614-10.608-3.631-7.733-.017-2.875-1.169.506-3.631 7.733-13.43 39.422-65.842 193.273-185.702 70.281-63.111-64.76-33.889-129.52 80.986-149.071-65.72 11.185-139.6-7.295-159.875-79.748C9.945 203.659 0 75.291 0 57.946 0-28.906 76.135-1.612 123.121 33.664z"/></svg>';
var SUBSTACK_SVG = '<svg class="substack-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M22.539 8.242H1.46V5.406h21.08v2.836zM1.46 10.812V24L12 18.11 22.539 24V10.812H1.46zM22.539 0H1.46v2.836h21.08V0z"/></svg>';
var KR_THEME_ICONS =
'<svg class="theme-toggle__icon theme-toggle__icon--moon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
'<path d="M20 14.6A8.2 8.2 0 0 1 9.4 4a8.2 8.2 0 1 0 10.6 10.6z"/></svg>' +
'<svg class="theme-toggle__icon theme-toggle__icon--sun" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
'<circle cx="12" cy="12" r="4.2"/>' +
'<path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.35 5.35l1.55 1.55M17.1 17.1l1.55 1.55M5.35 18.65l1.55-1.55M17.1 6.9l1.55-1.55"/></svg>';
var KR_NAV_LEGACY = {
gallery: ['gallery', ''], map: ['gallery', 'map'],
literature: ['literature', ''], books: ['literature', 'books'], quotes: ['literature', 'quotes'],
music: ['music', ''],
reading: ['literature', 'reading'], writing: ['literature', 'writing']
};
function krNavOptions(options) {
var opts = options || {};
var out = {
basePath: opts.basePath || './',
active: opts.active || '',
child: opts.child || '',
blogChild: opts.blogChild || '',
dark: !!opts.dark
};
if (out.active === 'hobbies') {
var legacy = KR_NAV_LEGACY[opts.hobbiesChild] || ['', ''];
out.active = legacy[0];
out.child = legacy[1];
}
return out;
}
function krThemeLabel(dark) {
return dark ? 'Switch to light mode' : 'Switch to dark mode';
}
function krSkipLinkHtml() {
return '<a class="skip-link" href="#main-content">Skip to main content</a>';
}
function krHeaderHtml(options) {
var o = krNavOptions(options);
var basePath = o.basePath;
var active = o.active;
var child = o.child;
var blogChild = o.blogChild;
function current(on) {
return on ? ' aria-current="page"' : '';
}
function owner(on) {
return (on ? 'active ' : '') + 'cn-dropdown-item has-down';
}
function navItem(key, file, label) {
var on = active === key;
return '<li' + (on ? ' class="active"' : '') + '><a href="' + basePath + file + '"' + current(on) + '>' + label + '</a></li>';
}
function navMenu(key, file, label, kids) {
var on = active === key;
return '<li class="' + owner(on) + '"><a href="' + basePath + file + '"' + current(on && !child) + '>' + label + '</a>' +
'<ul class="dropdown">' + kids.map(function(kid) {
var here = on && child === kid[0];
return '<li' + (here ? ' class="active"' : '') + '><a href="' + basePath + kid[1] + '"' + current(here) + '>' + kid[2] + '</a></li>';
}).join('') + '</ul></li>';
}
var themeLabel = krThemeLabel(o.dark);
return krSkipLinkHtml() +
'<header class="header-area"><div class="main-header-area"><div class="classy-nav-container breakpoint-off"><div class="container">' +
'<nav class="classy-navbar justify-content-between" id="alimeNav" aria-label="Primary">' +
'<a class="nav-brand" href="' + basePath + 'index.html" aria-label="Ken Reid, home">' +
'<span class="kr-wordmark kr-gradient-text" aria-hidden="true">Ken<span class="kr-wordmark__dot">.</span></span></a>' +
'<div class="classy-menu">' +
'<div class="classynav"><ul id="nav">' +
navItem('about', 'about.html', 'About') +
'<li class="' + owner(active === 'blog') + '"><a href="' + basePath + 'blog.html"' + (active === 'blog' && !blogChild ? ' aria-current="page"' : '') + '>Blog</a>' +
'<ul class="dropdown kr-nav-dd-wide">' +
'<li class="kr-nav-group-label kr-nav-label-blogs">Recent <a href="' + basePath + 'blog.html">Blogs</a></li>' +
'<li class="kr-nav-group-label kr-nav-label-series' + (blogChild === 'series-index' ? ' active' : '') + '">Recent <a href="' + basePath + 'series.html"' + (blogChild === 'series-index' ? ' aria-current="page"' : '') + '>Series</a></li>' +
'</ul></li>' +
navMenu('gallery', 'gallery.html', 'Photography', [['map', 'map.html', 'Photo Map'], ['slideshow', 'slideshow.html', 'Slideshow']]) +
navMenu('data_science', 'data_science.html', 'Data Science', [['publications', 'data_science.html#publications', 'Publications'], ['portfolio', 'data_science.html#portfolio', 'Portfolio'], ['lab', 'lab.html', 'Lab']]) +
navMenu('literature', 'literature.html', 'Literature', [['books', 'books.html', 'Every Book'], ['quotes', 'quotes.html', 'Quote Wall']]) +
navItem('music', 'music.html', 'Music') +
navItem('contact', 'contact.html', 'Contact') +
'</ul></div></div>' +
'<button type="button" id="theme-toggle" class="theme-toggle" aria-label="' + themeLabel + '" title="' + themeLabel + '">' +
KR_THEME_ICONS + '</button>' +
'<button type="button" class="classy-navbar-toggler" aria-label="Open menu" aria-expanded="false">' +
'<span class="navbarToggler" aria-hidden="true"><span></span><span></span><span></span></span></button>' +
'</nav>' +
'</div></div></div></header>';
}
function krBindHeader(el, basePath) {
var skip = el.querySelector('.skip-link');
if (skip) skip.addEventListener('click', function(e) {
var main = document.getElementById('main-content');
if (!main) return;
var to = main.querySelector('h1') || main;
var article = to.closest('#main-content-body');
e.preventDefault();
to.setAttribute('tabindex', to === main ? '-1' : '0');
to.addEventListener('blur', function() { to.removeAttribute('tabindex'); }, { once: true });
to.focus({ preventScroll: !!article });
if (article) article.scrollIntoView();
});
var toggle = el.querySelector('#theme-toggle');
if (toggle) {
var label = krThemeLabel(document.documentElement.getAttribute('data-theme') === 'dark');
if (toggle.getAttribute('aria-label') !== label) toggle.setAttribute('aria-label', label);
if (toggle.getAttribute('title') !== label) toggle.setAttribute('title', label);
}
try {
if (typeof window.krInitNav === 'function') window.krInitNav();
} catch (e) {
console.warn('Header nav init failed:', e);
}
loadBlogPosts().then(function(posts) {
if (!Array.isArray(posts) || !posts.length) return;
function slotUnder(labelClass, items, build) {
var anchor = el.querySelector('.kr-nav-dd-wide .' + labelClass);
if (!anchor) return;
items.forEach(function(item) {
var li = build(item);
anchor.parentNode.insertBefore(li, anchor.nextSibling);
anchor = li;
});
}
slotUnder('kr-nav-label-blogs', posts.slice(0, 3), function(p) {
var li = document.createElement('li');
li.className = 'kr-nav-series kr-nav-recent';
var a = document.createElement('a');
a.href = basePath + (p.url || 'blog.html');
var title = document.createElement('span');
title.className = 'kr-nav-recent__title';
title.textContent = p.title;
a.appendChild(title);
li.appendChild(a);
return li;
});
var byDate = posts.slice().sort(function(a, b) {
return (b.date || '') < (a.date || '') ? -1 : ((b.date || '') > (a.date || '') ? 1 : 0);
});
var seen = {}, names = [];
byDate.forEach(function(p) {
postSeriesList(p).forEach(function(entry) {
if (!entry || !entry.name || seen[entry.name]) return;
seen[entry.name] = true;
names.push(entry.name);
});
});
var here = window.location.pathname;
slotUnder('kr-nav-label-series', names.slice(0, 3), function(name) {
var href = seriesPageHref(name);
var li = document.createElement('li');
li.className = 'kr-nav-series';
var a = document.createElement('a');
a.href = basePath + href.replace(/^\//, '');
a.textContent = name;
if (here === href) {
li.className += ' active';
a.setAttribute('aria-current', 'page');
}
li.appendChild(a);
return li;
});
}).catch(function() {});
}
function renderHeader(targetId, options) {
var el = document.getElementById(targetId);
if (!el) return;
var o = krNavOptions(options);
if (!el.querySelector('.header-area')) {
o.dark = document.documentElement.getAttribute('data-theme') === 'dark';
el.innerHTML = krHeaderHtml(o);
}
krBindHeader(el, o.basePath);
}
function siteRootPrefix() {
var declared = document.documentElement.getAttribute('data-kr-root');
if (declared) return declared;
var path = window.location.pathname || '';
var draftsAt = path.indexOf('/blog/drafts/') !== -1 ? '/blog/drafts/' :
(path.indexOf('/writing/drafts/') !== -1 ? '/writing/drafts/' : null);
if (draftsAt) {
var below = path.slice(path.indexOf(draftsAt) + draftsAt.length);
var extra = below.split('/').length - 1;
var prefix = '../../';
while (extra-- > 0) prefix += '../';
return prefix;
}
if (path.indexOf('/writing/') !== -1) return '../';
return document.querySelector('.blog-post, .story-post') ? '../' : '';
}
function krPhotoPool() {
var pool = krFetchJson('data/photography-standard-files.json');
var season = krSeason();
if (!season || !(season.photoTags || season.photoPlaces)) return pool;
var tags = season.photoTags
? krFetchJson('data/photo-tags.json').catch(function() { return {}; }) : null;
var places = season.photoPlaces
? krFetchJson('data/photo-locations.json').catch(function() { return {}; }) : null;
return Promise.all([pool, tags, places]).then(function(found) {
var files = Array.isArray(found[0]) ? found[0] : [];
var here = {};
((found[2] && found[2].regions) || []).forEach(function(region) {
var name = region.name || '';
if (season.photoPlaces.some(function(word) { return name.indexOf(word) !== -1; })) {
(region.photos || []).forEach(function(stem) { here[stem] = true; });
}
});
var picked = files.filter(function(filename) {
var stem = String(filename).replace(/\.[^.]+$/, '');
if (found[2]) return here[stem];
return (found[1][stem] || []).some(function(tag) { return season.photoTags.indexOf(tag) !== -1; });
});
return picked.length >= 10 ? picked : files;
});
}
function renderPhotoStrip(targetId) {
var el = document.getElementById(targetId);
if (!el) return;
var root = siteRootPrefix();
var instagramUrl = 'https://www.instagram.com/drkenreid/';
el.innerHTML = '<section class="follow-area clearfix" aria-label="Photography highlights">' +
'<div class="container"><div class="row"><div class="col-12">' +
'<div class="section-heading text-center">' +
'<a class="section-eyebrow kr-eyebrow-link" href="' + root + 'gallery.html">Photography</a>' +
'<h2>Photo Highlights</h2>' +
'<p><a href="' + instagramUrl + '">Follow @drkenreid on Instagram</a></p>' +
'</div></div></div></div>' +
'<div class="kr-photo-strip" aria-live="off"></div></section>';
krWhenWanted(function() {
krLoadLazy('photo-strip').then(function(ok) {
if (ok && typeof krFillPhotoStrip === 'function') {
krFillPhotoStrip(el);
} else {
var feed = el.querySelector('.kr-photo-strip');
if (feed) feed.remove();
}
});
}, { target: el, margin: 1200, idle: true });
}
var KR_SHARE_ICONS = {
copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 1H4a2 2 0 0 0-2 2v14h2V3h12V1zm3 4H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zm0 16H8V7h11v14z"/></svg>',
copyDone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>'
};
function krShareTargets() {
var canonical = document.querySelector('link[rel="canonical"]');
var pageUrl = canonical && canonical.getAttribute('href')
? canonical.getAttribute('href')
: (window.location.origin + window.location.pathname);
var ogTitle = document.querySelector('meta[property="og:title"]');
var title = ogTitle && ogTitle.getAttribute('content')
? ogTitle.getAttribute('content').trim()
: document.title.replace(' - Ken Reid', '').trim();
var shareText = title + ' by Ken Reid';
var encUrl = encodeURIComponent(pageUrl);
var encText = encodeURIComponent(shareText);
var encTextUrl = encodeURIComponent(shareText + ' ' + pageUrl);
return {
url: pageUrl,
title: title,
networks: [
{ id: 'bluesky', label: 'Share on Bluesky', href: 'https://bsky.app/intent/compose?text=' + encTextUrl },
{ id: 'facebook', label: 'Share on Facebook', href: 'https://www.facebook.com/sharer/sharer.php?u=' + encUrl },
{ id: 'linkedin', label: 'Share on LinkedIn', href: 'https://www.linkedin.com/sharing/share-offsite/?url=' + encUrl },
{ id: 'x', label: 'Share on X', href: 'https://twitter.com/intent/tweet?text=' + encText + '&url=' + encUrl },
{ id: 'threads', label: 'Share on Threads', href: 'https://www.threads.net/intent/post?text=' + encTextUrl },
{ id: 'copy', label: 'Copy link' }
]
};
}
var KR_WIDE_POST = '(min-width: 1360px)';
function krWidePost() {
return window.matchMedia ? window.matchMedia(KR_WIDE_POST) : { matches: false };
}
var KR_SHARE_GLYPH = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true" focusable="false">' +
'<circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/>' +
'<path d="M8.3 10.8l7.4-4.3M8.3 13.2l7.4 4.3" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
function krSharePage(copied) {
var targets = krShareTargets();
if (navigator.share) {
navigator.share({ title: targets.title, url: targets.url }).catch(function() {});
return;
}
krCopyText(targets.url, function(ok) {
if (!ok) return;
krAnnounce('Link copied');
copied();
});
}
var KR_SCROLL_INTENT = 24;
function renderShareButton() {
var post = document.querySelector('.blog-post, .story-post');
if (!post || document.querySelector('.kr-share-tab') || !document.getElementById('footer-section')) return;
var btn = document.createElement('button');
btn.type = 'button';
btn.className = 'kr-share-tab kr-offstage is-visible';
btn.setAttribute('aria-label', 'Share this post');
btn.innerHTML = '<span class="kr-share-tab__mark">' + KR_SHARE_GLYPH + '</span>';
document.body.appendChild(btn);
var mark = btn.firstChild;
btn.addEventListener('click', function() {
krSharePage(function() {
mark.innerHTML = KR_SHARE_ICONS.copyDone;
btn.classList.add('is-copied');
setTimeout(function() {
mark.innerHTML = KR_SHARE_GLYPH;
btn.classList.remove('is-copied');
}, 1800);
});
});
var phone = window.matchMedia('(max-width: 991px)');
var lastY = window.pageYOffset;
var travel = 0;
krOnScroll(function() {
var y = window.pageYOffset;
var dy = y - lastY;
lastY = y;
if (dy) travel = (dy < 0) === (travel < 0) ? travel + dy : dy;
var held = document.activeElement === btn;
try { held = held && btn.matches(':focus-visible'); } catch (e) {}
var show = !phone.matches || held || y <= 0 || travel <= -KR_SCROLL_INTENT || postMainEndPassed(post);
if (!show && travel < KR_SCROLL_INTENT) return;
if (show === btn.classList.contains('is-visible')) return;
return function() { btn.classList.toggle('is-visible', show); };
});
}
var DEFAULT_POST_IMAGE = 'img/photography/hero/97.webp';
function resolveAssetPath(src, prefix) {
return /^(https?:)?\/\//.test(src) || src.charAt(0) === '/' ? src : prefix + src;
}
function krThumbSrcset(src) {
var s = String(src || '');
return /(^|\/)img\/photography\/thumb\/\d+\.webp$/.test(s)
? s + ' 1x, ' + s.replace(/\.webp$/, '@2x.webp') + ' 2x'
: '';
}
function krSrcsetAttr(src) {
var set = krThumbSrcset(src);
return set ? ' srcset="' + krEscapeHtml(set) + '"' : '';
}
function postReadMinutes(post) {
if (typeof post.readMinutes === 'number' && isFinite(post.readMinutes)) {
return Math.max(1, Math.round(post.readMinutes));
}
return null;
}
function createBlogCardElement(post, options) {
var opts = options || {};
var root = siteRootPrefix();
var href = opts.href || root + (post.url || '');
var imageSrc = opts.imageSrc || resolveAssetPath(post.image || DEFAULT_POST_IMAGE, root);
var fallback = opts.fallbackImage || root + DEFAULT_POST_IMAGE;
var dateStr = krEscapeHtml(opts.dateStr || formatPostDate(post.date));
var mins = opts.showReadTime === false ? null : postReadMinutes(post);
var level = opts.headingLevel >= 2 && opts.headingLevel <= 6 ? Math.floor(opts.headingLevel) : 3;
var title = krEscapeHtml(post.title);
var link = krEscapeHtml(href);
var cover = '<img src="' + krEscapeHtml(imageSrc) + '"' + krSrcsetAttr(imageSrc) + ' alt="" loading="lazy">';
var col = document.createElement('div');
if (opts.cardStyle === 'overlay') {
var chip = (post.tags && post.tags[0]) || '';
col.className = opts.colClass || 'col-12 col-sm-6 col-lg-4';
col.innerHTML =
'<div class="single-post-area kr-lit" data-href="' + link + '">' +
'<div class="post-thumbnail">' + cover + '</div>' +
'<span class="kr-lit__ring" aria-hidden="true"></span>' +
'<div class="post-content">' +
'<h' + level + ' class="post-title"><a href="' + link + '">' + title + '</a></h' + level + '>' +
'<div class="post-meta"><span>' + dateStr + '</span>' +
(mins ? '<span>' + mins + ' min read</span>' : '') + '</div>' +
(chip ? '<span class="btn post-catagory">' + krEscapeHtml(chip) + '</span>' : '') +
'</div>' +
'</div>';
} else {
col.className = opts.colClass || 'col-12 col-md-6 col-lg-4 mb-30';
var tags = (post.tags || []).map(function(tag) {
return '<span class="blog-tag">' + krEscapeHtml(tag) + '</span>';
}).join('');
col.innerHTML =
'<a href="' + link + '" class="blog-card kr-lit">' +
'<span class="kr-lit__ring" aria-hidden="true"></span>' +
'<div class="blog-card-img">' + cover + '</div>' +
'<div class="blog-card-body">' +
'<div class="blog-card-date">' + dateStr + (mins ? ' · ' + mins + ' min read' : '') + '</div>' +
'<h' + level + ' class="blog-card-title">' + title + '</h' + level + '>' +
'<p class="blog-card-excerpt">' + krEscapeHtml(post.excerpt || '') + '</p>' +
'<div class="blog-card-tags">' + tags + '</div>' +
'</div>' +
'</a>';
}
krGlowHost(col, imageSrc);
krArmPostPrerender();
krLoadReader();
krMarkReadCards(col);
var img = col.querySelector('img');
img.addEventListener('error', function() {
img.removeAttribute('srcset');
img.src = fallback;
}, { once: true });
return col;
}
var KR_COVERS_VERSION = '20260923a';
var krCoversLoading = null;
function krLoadLiveCovers() {
if (krCoversLoading) return krCoversLoading;
var root = siteRootPrefix();
function load(src) {
return new Promise(function(ok) {
var sc = document.createElement('script');
sc.src = root + 'min/' + src + '.js?v=' + KR_COVERS_VERSION;
sc.onload = ok; sc.onerror = ok;
document.head.appendChild(sc);
});
}
krCoversLoading = (window.krLiveCovers ? Promise.resolve() : load('live-covers'))
.then(function() { return Promise.all([load('covers'), load('covers-site')]); });
return krCoversLoading;
}
var KR_LAZY = {
'reader': '20261130a',
'post-end': '20261201a',
'photo-strip': '20261201b',
'post-extras': '20261201a',
'home-widgets': '20261201a',
'bluesky-replies': '20261110a',
'post-shelf': '20261110a'
};
var krLazyLoads = {};
function krLoadLazy(name) {
if (krLazyLoads[name]) return krLazyLoads[name];
krLazyLoads[name] = new Promise(function(done) {
var sc = document.createElement('script');
sc.src = siteRootPrefix() + 'min/' + name + '.js' + (KR_LAZY[name] ? '?v=' + KR_LAZY[name] : '');
sc.onload = function() { done(true); };
sc.onerror = function() { done(false); };
document.head.appendChild(sc);
});
return krLazyLoads[name];
}
function krLazyCall(name, stub, args, current) {
return krLoadLazy(name).then(function() {
var real = current();
if (real !== stub) return real.apply(null, args);
});
}
function krWhenIdle(fn) {
function idle() {
if (window.requestIdleCallback) {
window.requestIdleCallback(fn, { timeout: 2000 });
} else {
setTimeout(fn, 200);
}
}
if (document.readyState === 'complete') {
idle();
} else {
window.addEventListener('load', idle);
}
}
function krWhenWanted(fn, o) {
var done = false;
var watch = null;
function go() {
if (done) return;
done = true;
if (watch) watch.disconnect();
fn();
}
if (o.now) {
go();
return;
}
if (o.target && 'IntersectionObserver' in window) {
watch = new IntersectionObserver(function(entries) {
if (entries.some(function(e) { return e.isIntersecting; })) go();
}, { rootMargin: o.margin + 'px 0px' });
watch.observe(o.target);
} else {
o.idle = true;
}
if (o.idle) krWhenIdle(go);
}
var krReaderAsked = false;
function krLoadReader() {
if (krReaderAsked) return;
krReaderAsked = true;
krWhenIdle(function() { krLoadLazy('reader'); });
}
var krPostEndAsked = false;
var krPostEndHeadedFor = '';
function krPostEndFrame() {
var blogPost = document.querySelector('.blog-post');
if (!blogPost) return null;
var end = blogPost.querySelector('.kr-post-end');
if (end) return end;
end = document.createElement('footer');
end.className = 'kr-post-end';
var mark = document.createElement('div');
mark.className = 'kr-post-end__slot kr-post-end__mark';
mark.innerHTML = '<div class="kr-fin" aria-hidden="true">\u2042</div>';
end.appendChild(mark);
blogPost.appendChild(end);
var baked = blogPost.querySelector('.related-posts') ||
document.querySelector('main .related-posts:not(.more-stories)');
if (baked) {
var related = document.createElement('div');
related.className = 'kr-post-end__slot kr-post-end__related';
related.appendChild(baked);
end.appendChild(related);
}
return end;
}
function krPostEndLater() {
var post = document.querySelector('.blog-post, .story-post');
if (!post || krPostEndAsked) return;
krPostEndAsked = true;
var id = '';
try { id = decodeURIComponent(window.location.hash.slice(1)); } catch (e) {}
if (id && !document.getElementById(id)) krPostEndHeadedFor = id;
function load() { krLoadLazy('post-end'); }
var rail = window.matchMedia ? window.matchMedia('(min-width: 992px) and (max-width: 1359px)') : null;
krWhenWanted(load, {
target: post.lastElementChild, margin: 2500, idle: !!(rail && rail.matches),
now: !!krPostEndHeadedFor || /[?&]giscus=/.test(window.location.search)
});
if (rail && rail.addEventListener) {
rail.addEventListener('change', function(e) { if (e.matches) load(); });
}
}
function krWhenEngaged(fn) {
var done = false;
var events = ['scroll', 'pointermove', 'pointerdown', 'touchstart', 'keydown'];
function go() {
if (done) return;
done = true;
events.forEach(function(name) { window.removeEventListener(name, go); });
fn();
}
events.forEach(function(name) { window.addEventListener(name, go, { passive: true }); });
krWhenIdle(go);
}
var krPostExtrasAsked = false;
function krPostExtrasLater() {
if (krPostExtrasAsked || !document.querySelector('.blog-post a.cite-ref, .blog-post .kr-dotplot')) return;
krPostExtrasAsked = true;
krWhenEngaged(function() { krLoadLazy('post-extras'); });
}
function renderPostEnd() { return krLazyCall('post-end', renderPostEnd, arguments, function() { return renderPostEnd; }); }
function renderNewsletterPopup() { return krLazyCall('post-end', renderNewsletterPopup, arguments, function() { return renderNewsletterPopup; }); }
function renderFloatingBlogShare() { return krLazyCall('post-end', renderFloatingBlogShare, arguments, function() { return renderFloatingBlogShare; }); }
function renderRelatedPosts() { return krLazyCall('post-end', renderRelatedPosts, arguments, function() { return renderRelatedPosts; }); }
function renderGiscusComments() { return krLazyCall('post-end', renderGiscusComments, arguments, function() { return renderGiscusComments; }); }
function renderBlogThanksCta() { return krLazyCall('post-end', renderBlogThanksCta, arguments, function() { return renderBlogThanksCta; }); }
function renderMoreStories() { return krLazyCall('post-end', renderMoreStories, arguments, function() { return renderMoreStories; }); }
function initCitePreviews() { return krLazyCall('post-extras', initCitePreviews, arguments, function() { return initCitePreviews; }); }
function initDotplots() { return krLazyCall('post-extras', initDotplots, arguments, function() { return initDotplots; }); }
function krQuoteRotator() { return krLazyCall('home-widgets', krQuoteRotator, arguments, function() { return krQuoteRotator; }); }
function renderBlueskyFeed() { return krLazyCall('home-widgets', renderBlueskyFeed, arguments, function() { return renderBlueskyFeed; }); }
function initLiveCovers() {
if (!window.matchMedia) return;
if (window.matchMedia('(hover: none)').matches) return;
if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
var arm = function() {
window.removeEventListener('pointermove', arm);
window.removeEventListener('focusin', arm);
krLoadLiveCovers();
};
window.addEventListener('pointermove', arm, { passive: true });
window.addEventListener('focusin', arm, { passive: true });
}
var KR_PRERENDER_RULES = {
prerender: [{
where: { and: [{ href_matches: '/blog/*' }, { not: { href_matches: '/blog/drafts/*' } }] },
eagerness: 'moderate'
}]
};
var krPrerenderArmed = false;
function krArmPostPrerender() {
if (krPrerenderArmed) return;
if (typeof HTMLScriptElement === 'undefined' || typeof HTMLScriptElement.supports !== 'function' ||
!HTMLScriptElement.supports('speculationrules')) return;
if (!window.matchMedia || !window.matchMedia('(hover: hover)').matches) return;
if (navigator.connection && navigator.connection.saveData) return;
krPrerenderArmed = true;
var rules = document.createElement('script');
rules.type = 'speculationrules';
rules.textContent = JSON.stringify(KR_PRERENDER_RULES);
document.head.appendChild(rules);
}
function krGlowHost(col, imageSrc) {
var url = String(imageSrc);
try { url = new URL(url, document.baseURI).href; } catch (e) {}
col.classList.add('kr-glow-host');
col.style.setProperty('--kr-cover', 'url("' + url.replace(/["\\\n]/g, '') + '")');
}
function initCardLight() {
if (!(window.matchMedia && window.matchMedia('(hover: hover)').matches)) return;
document.addEventListener('pointermove', function(e) {
var card = e.target && e.target.closest ? e.target.closest('.kr-lit') : null;
if (!card) return;
var r = card.getBoundingClientRect();
card.style.setProperty('--kr-mx', (e.clientX - r.left) + 'px');
card.style.setProperty('--kr-my', (e.clientY - r.top) + 'px');
}, { passive: true });
}
function krParsePostDate(dateValue) {
if (typeof dateValue === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
var parts = dateValue.split('-');
return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
}
return new Date(dateValue);
}
var KR_NEW_POST_DAYS = 7;
function krIsNewPost(post) {
var t = krParsePostDate(post && post.date).getTime();
return !isNaN(t) && t >= Date.now() - KR_NEW_POST_DAYS * 864e5;
}
function krMarkNewPost(col, post) {
if (!col || !krIsNewPost(post)) return;
var cover = col.querySelector('.blog-card-img, .post-thumbnail');
if (!cover || cover.querySelector('.kr-new-badge')) return;
cover.insertAdjacentHTML('afterbegin', '<span class="kr-new-badge">New</span>');
}
var KR_READ_KEY = 'kr-read';
function krReadMap() {
try {
var map = JSON.parse(localStorage.getItem(KR_READ_KEY) || '{}');
return map && typeof map === 'object' && !Array.isArray(map) ? map : {};
} catch (e) {
return {};
}
}
function krPostSlug(href) {
var path = String(href || '');
try { path = new URL(path, window.location.href).pathname; } catch (e) {}
var m = /\/blog\/([A-Za-z0-9_-]+)\.html$/.exec(path);
return m ? m[1] : '';
}
function krHasRead(post, map) {
var slug = krPostSlug(post && post.url);
return !!slug && !!(map || krReadMap())[slug];
}
function krNoteRead(slug) {
if (!slug) return;
try {
var map = krReadMap();
if (map[slug]) return;
map[slug] = new Date().toISOString().slice(0, 10);
localStorage.setItem(KR_READ_KEY, JSON.stringify(map));
} catch (e) {}
}
function krForgetRead() {
try { localStorage.removeItem(KR_READ_KEY); } catch (e) {}
}
var KR_READ_MARK = '<span class="kr-read-mark">Read</span>';
function krMarkReadCards(root) {
var map = krReadMap();
if (!root || !Object.keys(map).length) return;
Array.prototype.forEach.call(root.querySelectorAll('a.blog-card, .single-post-area'), function(card) {
if (card.querySelector('.kr-read-mark')) return;
var link = card.matches('a') ? card : card.querySelector('.post-title a');
var slug = link ? krPostSlug(link.getAttribute('href')) : '';
var line = card.querySelector('.blog-card-date, .post-meta');
if (!slug || !map[slug] || !line) return;
line.insertAdjacentHTML('beforeend', KR_READ_MARK);
});
}
function krWatchPostRead() {
var blogPost = document.querySelector('.blog-post');
var slug = krPostSlug(window.location.pathname);
if (!blogPost || !slug || krReadMap()[slug]) return;
var done = false;
krOnScroll(function() {
if (done) return;
var fin = blogPost.querySelector('.kr-post-end .kr-fin');
var viewportHeight = window.innerHeight || document.documentElement.clientHeight;
if (!fin || fin.getBoundingClientRect().bottom > viewportHeight) return;
done = true;
krNoteRead(slug);
});
}
function formatPostDate(dateValue) {
return krParsePostDate(dateValue).toLocaleDateString('en-GB', {
day: 'numeric',
month: 'long',
year: 'numeric'
});
}
function krBuildListSearchBox(opts) {
var o = opts || {};
var input = document.getElementById('blog-search-static');
if (!input) return null;
input.id = 'blog-search';
input.placeholder = 'Search ' + o.total + ' ' + o.noun + '...';
input.type = 'search';
input.setAttribute('aria-label', 'Search ' + o.noun);
input.setAttribute('enterkeyhint', 'search');
krSearchLandmark(input, 'Search ' + o.noun);
if (typeof o.onPresetQuery === 'function') {
var preset = (new URLSearchParams(window.location.search).get('q') || '').trim();
if (preset) {
input.value = preset;
o.onPresetQuery(preset.toLowerCase());
}
}
input.addEventListener('input', function() {
if (o.onInput) o.onInput(this.value.toLowerCase().trim());
});
return input;
}
function krUpdateSearchCounter(filtered, total, noun, unfiltered, ids, detail) {
var names = ids || { input: 'blog-search', counter: 'blog-counter' };
var input = names.input ? document.getElementById(names.input) : null;
if (input) {
input.placeholder = unfiltered
? 'Search ' + total + ' ' + noun + '...'
: filtered + ' of ' + total + ' ' + noun;
}
var counter = document.getElementById(names.counter);
if (!counter) return;
counter.textContent = unfiltered
? ''
: (filtered === 0
? 'No ' + noun + ' match'
: 'Showing ' + filtered + ' of ' + total + ' ' + noun + (detail ? ': ' + detail : ''));
}
var KR_WORD_CHAR = /[a-z0-9\u00c0-\u024f]/;
function krListFold(s) {
return String(s || '').toLowerCase().replace(/[\u2018\u2019]/g, "'");
}
function krListMatches(query, texts) {
var words = krListFold(query).split(/\s+/).filter(Boolean);
if (!words.length) return true;
var folded = (texts || []).map(krListFold);
return words.every(function(w) {
var anywhere = !KR_WORD_CHAR.test(w.charAt(0));
return folded.some(function(t) {
for (var i = t.indexOf(w); i !== -1; i = t.indexOf(w, i + 1)) {
if (anywhere || i === 0 || !KR_WORD_CHAR.test(t.charAt(i - 1))) return true;
}
return false;
});
});
}
var krSearchWords = null;
function krLoadSearchWords() {
return krFetchJson('data/search-words.json').then(function(data) {
krSearchWords = data && typeof data === 'object' && !Array.isArray(data) ? data : null;
return krSearchWords;
}).catch(function() { return null; });
}
function krPostSearchTexts(post) {
var slug = /([^\/]+)\.html$/.exec(String(post.url || ''));
var words = krSearchWords && slug && krSearchWords[slug[1]];
return [post.title, post.excerpt]
.concat(post.tags || [])
.concat(postSeriesList(post).map(function(s) { return s && s.name; }))
.concat(words ? [words] : []);
}
function krListEmpty(grid, opts) {
var o = opts || {};
var col = document.createElement('div');
col.className = 'col-12 kr-list-empty';
var names = o.series || [];
if (names.length) {
var line = document.createElement('p');
line.appendChild(document.createTextNode(names.length === 1 ? 'Try the series page: ' : 'Try the series pages: '));
names.forEach(function(name, i) {
if (i) line.appendChild(document.createTextNode(i === names.length - 1 ? ' and ' : ', '));
var a = document.createElement('a');
a.href = seriesPageHref(name);
a.textContent = name;
line.appendChild(a);
});
line.appendChild(document.createTextNode('.'));
col.appendChild(line);
}
var row = document.createElement('div');
row.className = 'kr-btn-row';
function action(label, onClick) {
var btn = document.createElement('button');
btn.type = 'button';
btn.className = 'kr-btn kr-btn--ghost kr-btn--sm';
btn.textContent = label;
btn.addEventListener('click', onClick);
row.appendChild(btn);
return btn;
}
if (o.query) {
action('Clear search', function() {
var input = document.getElementById('blog-search');
if (!input) return;
input.value = '';
input.dispatchEvent(new Event('input'));
input.focus();
});
}
if (typeof o.clearFilters === 'function') {
action('Clear all filters', function() {
o.clearFilters();
var toggle = document.getElementById('kr-filter-toggle');
if (toggle) toggle.focus();
}).classList.add('kr-list-empty__filters');
}
if (o.query && window.krPalette && typeof window.krPalette.open === 'function') {
action('Search the whole site', function() { window.krPalette.open(o.query); });
}
if (row.children.length) col.appendChild(row);
grid.appendChild(col);
}
function krNoscriptMarkup(el) {
for (var n = el && el.nextElementSibling; n; n = n.nextElementSibling) {
if (n.tagName === 'NOSCRIPT') return n.textContent || '';
}
return '';
}
function krLoadFailed(host, message, fallback) {
if (!host) return;
var again = '<a href="' + krEscapeHtml(window.location.pathname + window.location.search) + '">Try again</a>';
if (host.tagName === 'UL' || host.tagName === 'OL') {
host.innerHTML = '<li class="kr-load-failed"><span>' + krEscapeHtml(message) + '</span>' + again + '</li>';
return;
}
host.innerHTML = '<div class="col-12 kr-load-failed"><p class="kr-muted">' + krEscapeHtml(message) + ' ' +
again + '</p>' + (fallback || '') + '</div>';
host.setAttribute('aria-busy', 'false');
}
var KR_PRESSED_PILL = '.active:not([data-filter-key="*"]), .kr-facet-btn--excluded';
function krRevealPressed(container) {
if (!container) return;
krRevealPressedRows(container);
if (document.fonts && document.fonts.ready && document.fonts.status !== 'loaded') {
document.fonts.ready.then(function() { krRevealPressedRows(container); });
}
}
function krRevealPressedRows(container) {
var rows = container.querySelectorAll('.kr-facet-row__btns');
for (var i = 0; i < rows.length; i++) {
var row = rows[i];
if (row.scrollWidth <= row.clientWidth) continue;
var btn = row.querySelector(KR_PRESSED_PILL);
if (!btn) continue;
var box = row.getBoundingClientRect();
var pill = btn.getBoundingClientRect();
if (pill.left >= box.left && pill.right <= box.right) continue;
row.scrollLeft += pill.left - box.left;
}
}
function krSearchLandmark(input, label) {
if (!input || !input.parentElement || input.closest('search, [role="search"]')) return;
var holder = input.parentElement;
if (holder === document.body || holder.children.length !== 1) {
holder = document.createElement('div');
holder.className = 'kr-search-landmark';
input.parentElement.insertBefore(holder, input);
holder.appendChild(input);
}
holder.setAttribute('role', 'search');
if (label) holder.setAttribute('aria-label', label);
}
function krPageList(current, total) {
var keep = [];
for (var p = 1; p <= total; p++) {
if (total <= 7 || p <= 2 || p > total - 2 || Math.abs(p - current) <= 1) keep.push(p);
}
var out = [];
keep.forEach(function(p, i) {
var prev = keep[i - 1];
if (prev !== undefined && p - prev === 2) out.push(prev + 1);
else if (prev !== undefined && p - prev > 2) out.push('\u2026');
out.push(p);
});
return out;
}
function krRenderListPagination(current, total, onSelect, ids) {
var names = ids || {};
var gridId = names.grid || 'blog-grid';
var counterId = names.counter || 'blog-counter';
var pagerId = names.pager || 'blog-pagination';
var existing = document.getElementById(pagerId);
if (existing) existing.remove();
if (total <= 1) return;
var nav = document.createElement('nav');
nav.id = pagerId;
nav.className = 'kr-pagination';
nav.setAttribute('aria-label', 'Pagination');
function choose(page) {
onSelect(page);
var counter = document.getElementById(counterId);
var target = counter || document.getElementById(gridId);
if (counter) {
var said = counter.textContent.replace(/\s*\u00B7 page \d+ of \d+$/, '');
counter.textContent = said
? said + ' \u00B7 page ' + page + ' of ' + total
: 'Page ' + page + ' of ' + total;
counter.setAttribute('tabindex', '-1');
counter.focus({ preventScroll: true });
}
if (target) {
var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
target.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
}
}
function button(label, page, opts) {
var btn = document.createElement('button');
btn.type = 'button';
btn.className = 'btn gallery-filter-btn kr-pagination__btn' + (opts.cls ? ' ' + opts.cls : '');
btn.textContent = label;
btn.setAttribute('aria-label', opts.name);
if (opts.current) {
btn.classList.add('active');
btn.setAttribute('aria-current', 'page');
}
btn.disabled = !!opts.disabled;
if (!opts.disabled && !opts.current) btn.addEventListener('click', function() { choose(page); });
nav.appendChild(btn);
}
button('\u2039', current - 1, { name: 'Previous page', disabled: current === 1, cls: 'kr-pagination__step' });
krPageList(current, total).forEach(function(p) {
if (typeof p === 'number') {
button(String(p), p, { name: 'Page ' + p, current: p === current });
return;
}
var gap = document.createElement('span');
gap.className = 'kr-pagination__gap';
gap.setAttribute('aria-hidden', 'true');
gap.textContent = p;
nav.appendChild(gap);
});
button('\u203A', current + 1, { name: 'Next page', disabled: current === total, cls: 'kr-pagination__step' });
var grid = document.getElementById(gridId);
if (grid && grid.parentNode) {
grid.parentNode.insertBefore(nav, grid.nextSibling);
}
}
function resolveCurrentPostFileName() {
var path = window.location.pathname || '';
var fileName = path.split('/').pop();
if (fileName) return fileName;
var canonical = document.querySelector('link[rel="canonical"]');
if (!canonical) return '';
var canonicalHref = canonical.getAttribute('href') || '';
return canonicalHref.split('/').pop();
}
function postByFile(posts, fileName) {
for (var i = 0; i < (posts || []).length; i++) {
if ((posts[i].url || '').split('/').pop() === fileName) return posts[i];
}
return null;
}
function krIsLocalhost() {
return /^(localhost|127\.0\.0\.1|\[::1\])$/.test(window.location.hostname);
}
var krJsonCache = {};
function krFetchJson(path) {
var url = /^([a-z][a-z0-9+.-]*:)?\/\//i.test(path) || path.charAt(0) === '/'
? path : siteRootPrefix() + path;
var key = url;
try { key = new URL(url, document.baseURI).href; } catch (e) {}
if (!krJsonCache[key]) {
krJsonCache[key] = fetch(url).then(function(response) {
if (!response.ok) throw new Error('HTTP ' + response.status + ' for ' + url);
return response.json();
}).catch(function(err) {
delete krJsonCache[key];
if (krIsLocalhost()) console.warn('krFetchJson: could not load ' + url, err);
throw err;
});
}
return krJsonCache[key];
}
function loadBlogPosts() {
return krFetchJson('data/posts.json');
}
function krTopicPosts(posts, opts) {
var o = opts || {};
var tags = (o.tags || []).map(function(t) { return String(t).trim().toLowerCase(); }).filter(Boolean);
var limit = o.limit > 0 ? Math.floor(o.limit) : 3;
function norm(url) { return String(url || '').replace(/^(\.\.?\/)+|^\//, ''); }
function tagged(p) {
return (p.tags || []).some(function(t) { return tags.indexOf(String(t).toLowerCase()) !== -1; });
}
var excluded = {};
(o.exclude || []).forEach(function(url) { excluded[norm(url)] = true; });
var newest = (posts || []).slice().sort(function(a, b) {
return krParsePostDate(b.date) - krParsePostDate(a.date);
});
var shown = [];
var seen = {};
function take(p) {
if (!p || seen[p.url] || excluded[norm(p.url)] || shown.length >= limit) return;
seen[p.url] = true;
shown.push(p);
}
(o.urls || []).forEach(function(url) {
take(newest.filter(function(p) { return norm(p.url) === norm(url); })[0]);
});
newest.forEach(function(p) { if (tagged(p)) take(p); });
return {
posts: shown,
matching: newest.filter(tagged).length,
listed: newest.filter(function(p) {
return tagged(p) && (seen[p.url] || excluded[norm(p.url)]);
}).length
};
}
function krLinkedPostUrls(except) {
var urls = [];
document.querySelectorAll('main a[href]').forEach(function(a) {
if (except && except.contains(a)) return;
var path;
try { path = new URL(a.getAttribute('href'), document.baseURI).pathname; } catch (e) { return; }
if (/^\/blog\/[^/]+\.html$/.test(path)) urls.push(path.slice(1));
});
return urls;
}
function renderTopicPosts(el, opts) {
if (!el) return Promise.resolve();
var o = opts || {};
var tags = (o.tags || []).filter(Boolean);
var root = siteRootPrefix();
var about = tags.join(' and ');
return loadBlogPosts().then(function(posts) {
var pick = krTopicPosts(posts, {
tags: tags, urls: o.urls, limit: o.limit, exclude: krLinkedPostUrls(el)
});
if (!pick.posts.length) {
el.hidden = true;
return;
}
var headingId = (el.id || 'topic') + '-title';
var moreHref = o.moreHref || root + 'blog.html?tag=' + tags.map(encodeURIComponent).join(',');
var section = document.createElement('section');
section.className = 'kr-topic-posts';
section.setAttribute('aria-labelledby', headingId);
section.innerHTML = '<div class="container">' +
'<div class="section-heading text-center">' +
'<span class="section-eyebrow">' + krEscapeHtml(o.eyebrow || 'From the blog') + '</span>' +
'<h2 id="' + krEscapeHtml(headingId) + '">' + krEscapeHtml(o.title || 'Writing about ' + about) + '</h2>' +
'</div><div class="row justify-content-center"></div>' +
(pick.matching > pick.listed
? '<div class="kr-btn-row"><a class="kr-btn kr-btn--ghost" href="' + krEscapeHtml(moreHref) + '">' +
(pick.matching === 1 ? 'See the post' : 'See all ' + pick.matching + ' posts') +
' about ' + krEscapeHtml(about) + '</a></div>'
: '') +
'</div>';
var row = section.querySelector('.row');
pick.posts.forEach(function(post) {
row.appendChild(createBlogCardElement(post, { headingLevel: 3 }));
});
el.innerHTML = '';
el.appendChild(section);
el.hidden = false;
}).catch(function() {
el.hidden = true;
});
}
function initTopicPosts() {
function list(host, name) {
return (host.getAttribute(name) || '').split(',').map(function(v) { return v.trim(); }).filter(Boolean);
}
document.querySelectorAll('[data-topic-tags]').forEach(function(host) {
renderTopicPosts(host, {
tags: list(host, 'data-topic-tags'),
urls: list(host, 'data-topic-urls'),
limit: parseInt(host.getAttribute('data-topic-limit'), 10) || 3,
moreHref: host.getAttribute('data-topic-more') || '',
eyebrow: host.getAttribute('data-topic-eyebrow') || '',
title: host.getAttribute('data-topic-title') || ''
});
});
}
var KR_TAGLINE = 'Data scientist, photographer, writer and avid reader. Scottish-built, Michigan-based.';
function renderReadingProgress() {
var blogPost = document.querySelector('.blog-post, .story-post');
if (!blogPost || document.querySelector('.kr-progress-bar')) return;
var bar = document.createElement('div');
bar.className = 'kr-progress-bar';
bar.setAttribute('aria-hidden', 'true');
var look = blogPost.getAttribute('data-progress');
var dress = null;
if (look) {
bar.classList.add('kr-progress-bar--dressed');
dress = document.createElement('div');
dress.className = 'kr-progress-dress kr-progress-dress--' + look;
dress.setAttribute('aria-hidden', 'true');
document.body.appendChild(dress);
}
document.body.appendChild(bar);
krOnScroll(function() {
var viewportHeight = window.innerHeight || document.documentElement.clientHeight;
var top = blogPost.getBoundingClientRect().top;
var endEl = blogPost.querySelector('.kr-fin') || blogPost.querySelector('.post-disclaimer');
var endBottom = endEl ? endEl.getBoundingClientRect().bottom : blogPost.getBoundingClientRect().bottom;
var total = endBottom - viewportHeight - top;
var done = total > 0 ? -top / total : (endBottom <= viewportHeight ? 1 : 0);
done = Math.min(1, Math.max(0, done));
return function() {
bar.style.transform = 'scaleX(' + done + ')';
if (dress) dress.style.clipPath = 'inset(0 ' + ((1 - done) * 100).toFixed(2) + '% 0 0)';
};
});
}
var POST_SECTION_SKIP = '.faq-section, .related-posts, .blog-thanks-cta, .giscus-comments, .plain-english-box, .post-pagination, .kr-post-end';
function collectSectionHeadings(blogPost) {
return Array.prototype.filter.call(blogPost.querySelectorAll('h2'), function(h) {
if (h.closest(POST_SECTION_SKIP)) return false;
var text = (h.textContent || '').trim();
return text && text !== 'Common questions' && text !== 'Related posts';
});
}
function ensureHeadingIds(headings) {
var used = {};
headings.forEach(function(h) {
if (h.id) { used[h.id] = true; return; }
var slug = (h.textContent || '').toLowerCase()
.replace(/['’"“”]/g, '')
.replace(/[^a-z0-9]+/g, '-')
.replace(/^-+|-+$/g, '')
.slice(0, 60) || 'section';
var candidate = slug;
var i = 2;
while (used[candidate] || document.getElementById(candidate)) {
candidate = slug + '-' + i++;
}
used[candidate] = true;
h.id = candidate;
});
}
function renderHeadingAnchors() {
var blogPost = document.querySelector('.blog-post');
if (!blogPost || document.querySelector('.kr-hlink')) return;
var headings = collectSectionHeadings(blogPost);
if (!headings.length) return;
ensureHeadingIds(headings);
headings.forEach(function(h) {
var a = document.createElement('a');
a.className = 'kr-hlink';
a.href = '#' + h.id;
a.textContent = '#';
a.setAttribute('aria-label', 'Link to this section');
a.title = 'Link to this section';
h.appendChild(a);
});
}
function postMainEndPassed(blogPost) {
var viewportHeight = window.innerHeight || document.documentElement.clientHeight;
var boundary = blogPost.querySelector('.kr-post-end, .blog-thanks-cta');
var endReached;
if (boundary) {
endReached = boundary.getBoundingClientRect().top <= viewportHeight * 0.98;
} else {
endReached = blogPost.getBoundingClientRect().bottom < viewportHeight * 0.95;
}
return endReached && (window.scrollY || window.pageYOffset || 0) > 120;
}
function renderPostToc() {
var blogPost = document.querySelector('.blog-post');
if (!blogPost || document.querySelector('.kr-toc, .kr-toc-mobile')) return;
var headings = collectSectionHeadings(blogPost);
if (headings.length < 4) return;
ensureHeadingIds(headings);
var linksHtml = headings.map(function(h) {
return '<a href="#' + krEscapeHtml(h.id) + '">' + krEscapeHtml((h.textContent || '').trim()) + '</a>';
}).join('');
var mobileToc = document.createElement('details');
mobileToc.className = 'kr-toc-mobile';
mobileToc.innerHTML = '<summary>Contents</summary><nav aria-label="Table of contents">' + linksHtml + '</nav>';
var anchorEl = blogPost.querySelector('.kr-series') ||
blogPost.querySelector('.blog-meta');
if (anchorEl && anchorEl.parentNode) {
anchorEl.parentNode.insertBefore(mobileToc, anchorEl.nextSibling);
}
mobileToc.addEventListener('click', function(e) {
var a = e.target.closest && e.target.closest('a');
if (a) mobileToc.removeAttribute('open');
});
if (blogPost.hasAttribute('data-no-toc')) return;
var toc = document.createElement('nav');
toc.className = 'kr-toc';
toc.setAttribute('aria-label', 'Table of contents');
toc.innerHTML = '<div class="kr-toc-label">Contents</div>' + linksHtml +
'<span class="kr-toc__marker" aria-hidden="true"></span>';
document.body.appendChild(toc);
var links = toc.querySelectorAll('a');
var activeId;
function setActive(id) {
Array.prototype.forEach.call(links, function(a) {
var on = id !== null && a.getAttribute('href') === '#' + id;
a.classList.toggle('active', on);
if (on) {
toc.style.setProperty('--kr-toc-top', a.offsetTop + 'px');
toc.style.setProperty('--kr-toc-h', a.offsetHeight + 'px');
}
});
toc.classList.toggle('is-tracking', id !== null);
}
var wideEnough = window.matchMedia('(min-width: 1240px)');
krOnScroll(function() {
var viewportHeight = window.innerHeight || document.documentElement.clientHeight;
var line = viewportHeight * 0.3;
var current = null;
for (var i = 0; i < headings.length; i++) {
var box = headings[i].getBoundingClientRect();
if (!box.height) continue;
if (box.top > line) break;
current = headings[i].id;
}
var rect = blogPost.getBoundingClientRect();
var width = toc.offsetWidth || 200;
var passed = postMainEndPassed(blogPost);
return function() {
if (current !== activeId) {
activeId = current;
setActive(current);
}
var left = rect.left - 28 - width;
if (!wideEnough.matches || left < 8) {
toc.classList.remove('is-visible');
return;
}
toc.style.left = left + 'px';
toc.classList.toggle('is-visible', rect.top < viewportHeight * 0.5 && !passed);
};
});
}
var KR_DIAGRAMS_VERSION = '20261019c';
var KR_DIAGRAMS_SELECTOR = '.kr-diagram, [data-kr-export], table.kr-table--stack';
function initDiagrams() {
if (window.krDiagramsLoading || !document.querySelector(KR_DIAGRAMS_SELECTOR)) return;
window.krDiagramsLoading = true;
var sc = document.createElement('script');
sc.src = siteRootPrefix() + 'min/diagrams.js?v=' + KR_DIAGRAMS_VERSION;
document.head.appendChild(sc);
}
function initReferenceBackLinks() {
var post = document.querySelector('.blog-post');
if (!post || post.querySelector('.kr-ref-back')) return;
Array.prototype.forEach.call(post.querySelectorAll(KR_REFERENCE_LISTS + ' > li[id]'), function(li) {
var cite = post.querySelector('a.cite-ref[href="#' + li.id + '"]');
if (!cite) return;
if (!cite.id) cite.id = 'cite-' + li.id;
var back = document.createElement('a');
back.className = 'kr-ref-back';
back.href = '#' + cite.id;
back.setAttribute('aria-label', 'Back to where this is cited');
back.title = 'Back to where this is cited';
li.appendChild(back);
});
}
function seriesPageHref(name) {
var slug = (name || '').toLowerCase()
.replace(/['’"“”]/g, '')
.replace(/[^a-z0-9]+/g, '-')
.replace(/^-+|-+$/g, '');
return '/series-' + slug + '.html';
}
function postSeriesList(p) {
if (!p || !p.series) return [];
return Array.isArray(p.series) ? p.series : [p.series];
}
function postSeriesEntry(p, name) {
var list = postSeriesList(p);
for (var i = 0; i < list.length; i++) {
if (list[i] && list[i].name === name) return list[i];
}
return null;
}
function seriesParts(posts, name) {
return posts.filter(function(p) {
return postSeriesEntry(p, name);
}).sort(function(a, b) {
return (postSeriesEntry(a, name).part || 0) - (postSeriesEntry(b, name).part || 0);
});
}
function renderSeriesPage() {
var host = document.getElementById('series-page');
var grid = document.getElementById('series-grid');
if (!host || !grid) return;
var name = host.getAttribute('data-series');
loadBlogPosts().then(function(posts) {
var parts = seriesParts(posts, name);
if (!parts.length) return;
grid.innerHTML = '';
parts.forEach(function(p) {
var col = createBlogCardElement(p);
var imgWrap = col.querySelector('.blog-card-img');
if (imgWrap) {
var chip = document.createElement('span');
chip.className = 'kr-series-chip';
chip.textContent = 'Part ' + postSeriesEntry(p, name).part;
imgWrap.appendChild(chip);
}
krMarkNewPost(col, p);
grid.appendChild(col);
});
var count = document.getElementById('series-count');
if (count) {
var mins = parts.reduce(function(s, p) { return s + (p.readMinutes || 0); }, 0);
var readMap = krReadMap();
var unread = parts.filter(function(p) { return !krHasRead(p, readMap); });
var readCount = parts.length - unread.length;
count.textContent = parts.length + (parts.length === 1 ? ' part · ' : ' parts · ') + mins + (mins === 1 ? ' minute all told' : ' minutes all told') +
(readCount ? ' · ' + (unread.length ? readCount + ' read' : 'all read') : '');
var midway = readCount > 0 && unread.length > 0;
var newest = midway ? unread[0] : seriesNewestPart(parts);
if (newest) {
var line = document.createElement('span');
line.className = 'kr-series-count__newest';
line.appendChild(document.createTextNode((midway ? 'Continue: Part ' : 'Latest: Part ') + postSeriesEntry(newest, name).part + ', '));
var a = document.createElement('a');
a.href = siteRootPrefix() + (newest.url || '');
a.textContent = newest.title;
line.appendChild(a);
count.appendChild(line);
}
}
}).catch(function() {
krLoadFailed(grid, 'The parts could not load just now, so here they are as a plain list.',
krNoscriptMarkup(grid));
});
}
function seriesNewestPart(parts) {
var newest = null;
(parts || []).forEach(function(p) {
if (!newest || krParsePostDate(p.date) >= krParsePostDate(newest.date)) newest = p;
});
return newest;
}
function renderSeriesNav() {
var blogPost = document.querySelector('.blog-post');
if (!blogPost || document.querySelector('.kr-series')) return;
var currentFileName = resolveCurrentPostFileName();
var root = siteRootPrefix();
loadBlogPosts().then(function(posts) {
var current = postByFile(posts, currentFileName);
if (!current) return;
var seriesList = postSeriesList(current).filter(function(s) { return s && s.name; });
if (!seriesList.length) return;
var anchor = blogPost.querySelector('.blog-meta');
seriesList.forEach(function(entry) {
var parts = seriesParts(posts, entry.name);
if (!parts.length) return;
var nameLink = '<a class="kr-series__name" href="' + krEscapeHtml(root + seriesPageHref(entry.name).replace(/^\//, '')) + '">' +
krEscapeHtml(entry.name) + '</a>';
var dot = ' <span aria-hidden="true">·</span> ';
var readMap = krReadMap();
var items = parts.map(function(p) {
var isCurrent = p === current;
var label = '<span class="kr-series-part-n">Part ' + postSeriesEntry(p, entry.name).part + '</span> ' +
krEscapeHtml(p.title) + (!isCurrent && krHasRead(p, readMap) ? ' ' + KR_READ_MARK : '');
return isCurrent
? '<li class="current" aria-current="page">' + label + '</li>'
: '<li><a href="' + krEscapeHtml(root + (p.url || '')) + '">' + label + '</a></li>';
});
var line = document.createElement('nav');
line.className = 'kr-series';
line.setAttribute('aria-label', 'Series: ' + entry.name);
line.innerHTML = parts.length === 1
? '<div class="kr-series__line">Part ' + entry.part + dot + nameLink + '</div>'
: '<div class="kr-series__line">Part ' + entry.part + ' of ' + parts.length + dot + nameLink + '</div>' +
'<details class="kr-series__parts">' +
'<summary><span class="kr-series__toggle">All parts</span></summary>' +
'<ol class="kr-series-parts">' + items.join('') + '</ol>' +
'</details>';
if (anchor && anchor.parentNode) {
anchor.parentNode.insertBefore(line, anchor.nextSibling);
} else {
blogPost.insertBefore(line, blogPost.firstChild);
}
anchor = line;
});
}).catch(function() {});
}
function renderTitleRssLink() {
var meta = document.querySelector('.blog-post .blog-meta');
if (!meta || meta.querySelector('.kr-title-rss')) return;
var a = document.createElement('a');
a.className = 'kr-title-rss';
a.href = siteRootPrefix() + 'feed.xml';
a.setAttribute('aria-label', 'RSS feed');
a.title = 'RSS feed';
a.innerHTML = '<i class="ti-rss" aria-hidden="true"></i>';
meta.appendChild(a);
}
function renderPostMeta() {
var meta = document.querySelector('.blog-post .blog-meta');
if (!meta || meta.hasAttribute('data-kr-meta')) return;
meta.setAttribute('data-kr-meta', '');
var written = Array.prototype.map.call(meta.querySelectorAll('.blog-tag'), function(t) {
return (t.textContent || '').trim();
}).filter(Boolean);
if (document.querySelector('.kr-opener')) {
Array.prototype.slice.call(meta.childNodes).forEach(function(node) {
if (node.nodeType === 3) meta.removeChild(node);
});
}
function draw(tags) {
Array.prototype.forEach.call(meta.querySelectorAll('.blog-tag'), function(t) {
if (t.nextSibling && t.nextSibling.nodeType === 3 && !t.nextSibling.nodeValue.trim()) {
meta.removeChild(t.nextSibling);
}
meta.removeChild(t);
});
var before = meta.querySelector('.kr-title-rss');
tags.forEach(function(tag) {
var a = document.createElement('a');
a.className = 'blog-tag';
a.rel = 'tag';
a.href = siteRootPrefix() + 'blog.html?tag=' + encodeURIComponent(tag);
a.textContent = tag;
meta.insertBefore(a, before);
meta.insertBefore(document.createTextNode(' '), before);
});
}
draw(written);
loadBlogPosts().then(function(posts) {
var post = postByFile(posts, resolveCurrentPostFileName());
if (post && post.tags && post.tags.length && post.tags.join('\n') !== written.join('\n')) draw(post.tags);
if (!post || !post.updated || !(post.updated > post.date)) return;
var updated = document.createElement('span');
updated.className = 'kr-post-updated';
updated.innerHTML = 'Updated <time datetime="' + krEscapeHtml(post.updated) + '">' +
krEscapeHtml(krParsePostDate(post.updated).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })) +
'</time>';
var before = meta.querySelector('.blog-tag, .kr-title-rss');
meta.insertBefore(updated, before);
meta.insertBefore(document.createTextNode(' '), before);
}).catch(function() {});
}
function relatedSeriesChipText(post, current) {
var list = postSeriesList(post).filter(function(e) { return e && e.name; });
if (!list.length) return '';
var shared = null;
postSeriesList(current).some(function(e) {
shared = e && e.name ? postSeriesEntry(post, e.name) : null;
return !!shared;
});
return shared ? 'Part ' + shared.part : 'Part ' + list[0].part + ' · ' + list[0].name;
}
function renderBlogPostEssentials() {
var blogPost = document.querySelector('.blog-post');
if (!blogPost) return;
renderTitleRssLink();
renderPostMeta();
krPostEndFrame();
krPostEndLater();
krWatchPostRead();
krMarkReadCards(document);
renderReadingProgress();
renderPostToc();
renderHeadingAnchors();
renderSeriesNav();
initReferenceBackLinks();
krPostExtrasLater();
initDiagrams();
}
function renderStoryPostEssentials() {
var storyPost = document.querySelector('.story-post');
if (!storyPost) return;
renderReadingProgress();
krPostEndLater();
}
function autoCollapseTopJargonBox() {
var blogPost = document.querySelector('.blog-post');
if (!blogPost) return;
function normalizeText(text) {
return (text || '').replace(/\s+/g, ' ').trim();
}
function isJargonBox(box) {
if (!box || !box.classList || !box.classList.contains('plain-english-box')) {
return false;
}
var heading = box.querySelector('h1, h2, h3, h4, h5, h6, summary');
var headingText = normalizeText(heading ? heading.textContent : '').toLowerCase();
return /jargon|glossary|plain english/.test(headingText);
}
var boxes = blogPost.querySelectorAll('.plain-english-box');
var target = null;
Array.prototype.some.call(boxes, function(box) {
if (isJargonBox(box)) {
target = box;
return true;
}
return false;
});
if (!target) return;
if (target.tagName === 'DETAILS') {
target.classList.add('collapsible-jargon-box');
target.removeAttribute('open');
var existingSummary = target.querySelector(':scope > summary');
if (existingSummary) {
existingSummary.classList.add('collapsible-jargon-box__summary');
}
return;
}
var headingEl = target.querySelector('h1, h2, h3, h4, h5, h6');
var titleText = normalizeText(headingEl ? headingEl.textContent : '') || 'Quick jargon guide';
var details = document.createElement('details');
details.className = target.className + ' collapsible-jargon-box';
Array.prototype.forEach.call(target.attributes, function(attr) {
if (attr.name === 'class') return;
details.setAttribute(attr.name, attr.value);
});
var summary = document.createElement('summary');
summary.className = 'collapsible-jargon-box__summary';
var summaryTitle = document.createElement('span');
summaryTitle.className = 'collapsible-jargon-box__title';
summaryTitle.textContent = titleText;
summary.appendChild(summaryTitle);
details.appendChild(summary);
var childNodes = Array.prototype.slice.call(target.childNodes);
childNodes.forEach(function(node) {
if (headingEl && node === headingEl) return;
details.appendChild(node);
});
target.parentNode.replaceChild(details, target);
}
function krJargonAliases(label) {
function clean(text) {
return String(text || '').replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim();
}
var base = clean(label).replace(/[:：]\s*$/, '');
if (!base) return [];
var names = [base];
var paren = base.match(/^(.+?)\s*\(([^)]+)\)$/);
if (paren) names.push(paren[1], paren[2]);
names.slice().forEach(function(name) {
var parts = name.split(/\s*\/\s*|\s+vs\.?\s+/i).filter(Boolean);
if (parts.length > 1) names = names.concat(parts);
});
var seen = {};
return names.map(function(name) { return clean(name).toLowerCase(); })
.filter(function(name) {
if (!name || seen[name]) return false;
seen[name] = true;
return true;
});
}
function applyJargonTooltips() {
var blogPost = document.querySelector('.blog-post');
if (!blogPost) return;
function normalizeText(text) {
return (text || '').replace(/\s+/g, ' ').trim();
}
function addTermAlias(definitions, term, definition) {
var normalizedTerm = normalizeText(term).replace(/[:：]\s*$/, '');
if (!normalizedTerm) return;
definitions[normalizedTerm.toLowerCase()] = definition;
}
function extractPageJargonDefinitions(container) {
var definitions = {};
var sourceBoxes = [];
var boxes = container.querySelectorAll('.plain-english-box');
Array.prototype.forEach.call(boxes, function(box) {
var heading = box.querySelector('h1, h2, h3, h4, h5, h6');
var headingText = normalizeText(heading ? heading.textContent : '').toLowerCase();
var isJargonHeading = /jargon|glossary|plain english/.test(headingText);
var listItems = box.querySelectorAll('li');
var hasDefinitionRows = Array.prototype.some.call(listItems, function(li) {
return !!li.querySelector('strong');
});
if (!isJargonHeading && !hasDefinitionRows) {
return;
}
sourceBoxes.push(box);
Array.prototype.forEach.call(listItems, function(li) {
var strong = li.querySelector('strong');
if (!strong) return;
var rawLabel = normalizeText(strong.textContent).replace(/[:：]\s*$/, '');
if (!rawLabel) return;
var fullLine = normalizeText(li.textContent);
var labelWithPunctuation = normalizeText(strong.textContent);
var definition = fullLine.indexOf(labelWithPunctuation) === 0
? fullLine.slice(labelWithPunctuation.length).trim()
: fullLine;
definition = definition.replace(/^[:\-–—]\s*/, '').trim();
if (!definition) return;
krJargonAliases(rawLabel).forEach(function(name) {
addTermAlias(definitions, name, definition);
});
});
});
return {
definitions: definitions,
sourceBoxes: sourceBoxes
};
}
var GLOBAL_JARGON = {
'ai': 'Artificial Intelligence: computer systems that can perform tasks normally requiring human intelligence, such as reasoning, learning, and problem-solving.',
'ml': 'Machine Learning: a type of AI where systems improve by learning patterns from data rather than following explicit rules.',
'llm': 'Large Language Model: an AI model trained on large amounts of text that can generate, summarise, and reason about language.',
'genai': 'Generative AI: AI systems that can produce original content such as text, code, or images in response to a prompt.',
'open source': 'software whose source code is publicly available and free to use, modify, and distribute.',
'api': 'Application Programming Interface: a defined way for software systems to communicate and exchange data with each other.',
'github': 'a web platform for hosting and sharing code repositories, built on Git version control.',
'python': 'a popular programming language known for its readable syntax, widely used in data science, AI, and automation.',
'json': 'JavaScript Object Notation: a lightweight, human-readable text format for storing and exchanging structured data.'
};
var extracted = extractPageJargonDefinitions(blogPost);
var jargonDefinitions = Object.assign({}, GLOBAL_JARGON, extracted.definitions);
var sourceBoxes = extracted.sourceBoxes;
if (!Object.keys(jargonDefinitions).length) {
return;
}
var sortedTerms = Object.keys(jargonDefinitions).sort(function(a, b) {
return b.length - a.length;
});
function escapeRegex(text) {
return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
var jargonRegex = new RegExp('\\b(' + sortedTerms.map(escapeRegex).join('|') + ')(?:s|es)?\\b', 'gi');
var skipTags = {
A: true, BUTTON: true, CODE: true, PRE: true, SCRIPT: true, STYLE: true, TEXTAREA: true,
H1: true, H3: true, H4: true, H5: true, H6: true
};
var SKIP_SELECTOR = '.blog-meta, summary, ol.references, .kr-sidenote, ' +
'.kr-series, figcaption, .kr-diagram, .post-pagination, .post-disclaimer, .kr-post-end, ' +
'.related-posts, .kr-toc-mobile, .kr-share-rail, .fullres-card, .katex, .katex-display, .math-block';
var events = [];
var FILTER = NodeFilter;
var walker = document.createTreeWalker(blogPost, FILTER.SHOW_ELEMENT | FILTER.SHOW_TEXT, {
acceptNode: function(node) {
if (node.nodeType === 1) {
if (node.tagName === 'H2') { events.push({ reset: true }); return FILTER.FILTER_REJECT; }
if (skipTags[node.tagName] || sourceBoxes.indexOf(node) !== -1 ||
(node.matches && node.matches(SKIP_SELECTOR))) return FILTER.FILTER_REJECT;
if (node.tagName === 'JARGON') { events.push({ marker: node }); return FILTER.FILTER_REJECT; }
if (node.tagName === 'ABBR') { events.push({ existing: node }); return FILTER.FILTER_REJECT; }
return FILTER.FILTER_SKIP;
}
if (!node.nodeValue || !node.nodeValue.trim()) return FILTER.FILTER_REJECT;
if (/\\[([]/.test(node.nodeValue)) return FILTER.FILTER_REJECT;
jargonRegex.lastIndex = 0;
var hit = jargonRegex.test(node.nodeValue);
jargonRegex.lastIndex = 0;
return hit ? FILTER.FILTER_ACCEPT : FILTER.FILTER_REJECT;
}
});
var textNode;
while ((textNode = walker.nextNode())) events.push({ text: textNode });
function definitionFor(word) {
var key = normalizeText(word).toLowerCase();
return jargonDefinitions[key] || jargonDefinitions[key.replace(/es$/, '')] ||
jargonDefinitions[key.replace(/s$/, '')] || '';
}
function makeAbbr(text, definition) {
var abbr = document.createElement('abbr');
abbr.setAttribute('title', definition);
abbr.setAttribute('tabindex', '0');
abbr.textContent = text;
return abbr;
}
var seen = {};
events.forEach(function(ev) {
if (ev.reset) {
seen = {};
} else if (ev.existing) {
var had = ev.existing.getAttribute('title') || definitionFor(ev.existing.textContent);
if (had) seen[had] = true;
if (ev.existing.getAttribute('title') && !ev.existing.hasAttribute('tabindex')) {
ev.existing.setAttribute('tabindex', '0');
}
} else if (ev.marker) {
var node = ev.marker;
var key = normalizeText(node.getAttribute('key') || '').toLowerCase();
var definition = jargonDefinitions[key] || definitionFor(node.textContent);
var words = node.textContent || '';
node.parentNode.replaceChild(definition && !seen[definition]
? makeAbbr(words, definition) : document.createTextNode(words), node);
if (definition) seen[definition] = true;
} else {
var text = ev.text.nodeValue;
var fragment = document.createDocumentFragment();
var lastIndex = 0;
var match;
jargonRegex.lastIndex = 0;
while ((match = jargonRegex.exec(text)) !== null) {
var found = jargonDefinitions[(match[1] || match[0]).toLowerCase()];
if (!found || seen[found]) continue;
seen[found] = true;
if (match.index > lastIndex) {
fragment.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
}
fragment.appendChild(makeAbbr(match[0], found));
lastIndex = match.index + match[0].length;
}
if (!lastIndex) return;
if (lastIndex < text.length) fragment.appendChild(document.createTextNode(text.slice(lastIndex)));
ev.text.parentNode.replaceChild(fragment, ev.text);
}
});
Array.prototype.forEach.call(blogPost.querySelectorAll('jargon'), function(node) {
node.parentNode.replaceChild(document.createTextNode(node.textContent || ''), node);
});
if (!krJargonEscapeBound) {
krJargonEscapeBound = true;
document.addEventListener('keydown', krDismissJargonCard);
}
}
var krJargonEscapeBound = false;
function krDismissJargonCard(e) {
if (e.key !== 'Escape' && e.key !== 'Esc') return;
Array.prototype.forEach.call(document.querySelectorAll('.blog-post abbr[title]'), function(abbr) {
if (abbr.classList.contains('is-dismissed')) return;
if (!abbr.matches(':hover') && abbr !== document.activeElement) return;
abbr.classList.add('is-dismissed');
function restore() {
if (abbr.matches(':hover') || abbr === document.activeElement) return;
abbr.classList.remove('is-dismissed');
abbr.removeEventListener('mouseleave', restore);
abbr.removeEventListener('blur', restore);
}
abbr.addEventListener('mouseleave', restore);
abbr.addEventListener('blur', restore);
});
}
function initCopyQuotes() {
document.querySelectorAll('blockquote').forEach(function(bq) {
if (bq.querySelector('.copy-hint')) return;
var hint = document.createElement('span');
hint.className = 'copy-hint';
hint.setAttribute('aria-hidden', 'true');
hint.textContent = 'Click to copy';
bq.appendChild(hint);
bq.addEventListener('mousemove', function(e) {
hint.style.left = (e.clientX + 14) + 'px';
hint.style.top  = (e.clientY + 14) + 'px';
});
bq.addEventListener('click', function(e) {
if (e.target.closest && e.target.closest('a')) return;
var ps = bq.querySelectorAll('p');
var cite = bq.querySelector('cite, footer');
if (!ps.length) return;
var quoteText = '“' + Array.prototype.map.call(ps, function(p) {
return p.textContent.trim();
}).join(' ') + '”';
var attribution = '';
if (cite) {
var raw = cite.textContent.trim().replace(/^[—–‒\-\s]+/, '').trim();
if (raw) attribution = ' — ' + raw;
}
var fullText = quoteText + attribution;
function showCopied() {
hint.textContent = 'Copied!';
hint.classList.add('copied');
setTimeout(function() {
hint.textContent = 'Click to copy';
hint.classList.remove('copied');
}, 2000);
}
krCopyText(fullText, function(ok) { if (ok) showCopied(); });
});
});
}
var KR_PAGES = [
{ key: 'home', label: 'Home', href: 'index.html', blurb: 'Intro and latest posts', inFooter: false, inPalette: true },
{ key: 'about', label: 'About', href: 'about.html', blurb: 'Who I am', inFooter: 'explore', inPalette: true },
{ key: 'data_science', label: 'Data Science', href: 'data_science.html', blurb: 'Projects & publications', inFooter: 'explore', inPalette: true,
also: 'research papers publications phd thesis scholar orcid cv resume' },
{ key: 'gallery', label: 'Photography', href: 'gallery.html', blurb: 'Every photograph, filterable by subject', inFooter: 'explore', inPalette: true,
also: 'pictures images' },
{ key: 'map', label: 'Photo Map', href: 'map.html', blurb: 'Photographs by place', inFooter: 'explore', inPalette: true, parent: 'gallery' },
{ key: 'slideshow', label: 'Slideshow', href: 'slideshow.html', blurb: 'Photographs, places, quotes, books or albums full screen, with a fire, rain or a river to listen to', inFooter: 'explore', inPalette: true, parent: 'gallery',
also: 'wallpaper screensaver presentation quotes books albums music places tour map' },
{ key: 'music', label: 'Music', href: 'music.html', blurb: 'Guitar & listening stats', inFooter: 'explore', inPalette: true,
also: 'last.fm lastfm scrobbles' },
{ key: 'literature', label: 'Literature', href: 'literature.html', blurb: 'Reading now, calendar, shelf, reviews', inFooter: 'explore', inPalette: true,
also: 'books goodreads' },
{ key: 'books', label: 'Every Book', href: 'books.html', blurb: 'Every cover, searchable by title and author', inFooter: 'explore', inPalette: true, parent: 'literature',
also: 'books' },
{ key: 'quotes', label: 'Quote Wall', href: 'quotes.html', blurb: 'Passages saved while reading', inFooter: 'explore', inPalette: true, parent: 'literature',
also: 'quotations' },
{ key: 'blog', label: 'Blog', href: 'blog.html', blurb: 'All posts', inFooter: 'explore', inPalette: true,
also: 'articles rss feed newsletter substack subscribe' },
{ key: 'series', label: 'Series', href: 'series.html', blurb: 'Posts that run in parts', inFooter: 'explore', inPalette: true },
{ key: 'lab', label: 'Lab', href: 'lab.html', blurb: 'Every post you can run, sketches playing', inFooter: 'explore', inPalette: true, parent: 'data_science',
also: 'interactive demos simulations algorithms live canvas' },
{ key: 'contact', label: 'Contact', href: 'contact.html', blurb: 'Get in touch', inFooter: 'explore', inPalette: true,
also: 'email message linkedin instagram bluesky' },
{ key: 'subscribe', label: 'Subscribe', href: 'subscribe.html', blurb: 'New posts by email, and the RSS feeds', inFooter: 'fine', inPalette: true,
also: 'newsletter substack rss feed follow' },
{ key: 'colophon', label: 'Colophon', href: 'colophon.html', blurb: 'How this site is built, measured', inFooter: 'fine', inPalette: true },
{ key: 'privacy', label: 'Privacy', href: 'privacy.html', blurb: 'What this site collects and the services it uses', inFooter: 'fine', inPalette: true,
also: 'cookies analytics tracking' }
];
function krFooterHtml(opts) {
var o = opts || {};
var prefix = o.prefix || './';
var fine = ['<a href="/feed.xml">RSS</a>'];
if (o.share) {
fine.push('<button type="button" class="kr-footer-share">Share this page</button>');
}
function pageLink(p) {
return '<a href="' + prefix + p.href + '">' + krEscapeHtml(p.label) + '</a>';
}
function pageLinks(where) {
return KR_PAGES.filter(function(p) { return p.inFooter === where; }).map(pageLink);
}
function exploreItems() {
var shown = KR_PAGES.filter(function(p) { return p.inFooter === 'explore'; });
var keys = shown.map(function(p) { return p.key; });
return shown.filter(function(p) {
return !p.parent || keys.indexOf(p.parent) === -1;
}).map(function(p) {
var kids = shown.filter(function(c) { return c.parent === p.key; });
return '<li>' + pageLink(p) + (kids.length ? '<ul>' + kids.map(function(c) {
return '<li>' + pageLink(c) + '</li>';
}).join('') + '</ul>' : '') + '</li>';
}).join('');
}
var socials =
'<a href="https://www.linkedin.com/in/kennethneilreid" aria-label="LinkedIn"><i class="ti-linkedin" aria-hidden="true"></i></a>' +
'<a href="https://github.com/DrKenReid" aria-label="GitHub"><i class="fa fa-github" aria-hidden="true"></i></a>' +
'<a href="https://www.instagram.com/drkenreid/" aria-label="Instagram"><i class="fa fa-instagram" aria-hidden="true"></i></a>' +
'<a href="https://bsky.app/profile/kenreid.co.uk" aria-label="Bluesky">' + BLUESKY_SVG + '</a>' +
'<a href="https://drkenreid.substack.com" aria-label="Substack newsletter">' + SUBSTACK_SVG + '</a>' +
'<a href="https://www.goodreads.com/user/show/42371562-ken-reid" aria-label="Goodreads"><i class="fa fa-book" aria-hidden="true"></i></a>' +
'<a href="https://www.last.fm/user/GoheX" aria-label="Last.fm"><i class="fa fa-lastfm" aria-hidden="true"></i></a>' +
'<a href="/feed.xml" aria-label="RSS Feed"><i class="ti-rss" aria-hidden="true"></i></a>';
return '<footer class="footer-area kr-footer"><div class="container">' +
'<div class="kr-footer-grid">' +
'<div class="kr-footer-col">' +
'<div class="kr-footer-brand">Ken<span>.</span></div>' +
'<p class="kr-footer-tagline">' + krEscapeHtml(KR_TAGLINE) + '</p>' +
'<div class="social-info">' + socials + '</div>' +
'</div>' +
'<div class="kr-footer-col"><div class="kr-footer-heading">Explore</div><ul class="kr-footer-nav">' +
exploreItems() + '</ul></div>' +
'<div class="kr-footer-col"><div class="kr-footer-heading">Latest writing</div>' +
'<ul class="kr-footer-posts" id="kr-footer-posts"><li><a href="' + prefix + 'blog.html">All posts</a></li></ul>' +
'<p class="kr-footer-hint">Press <kbd class="kr-palette-kbd"><kbd class="kr-kbd-mod">Ctrl</kbd> <kbd>K</kbd></kbd> to search everything.</p>' +
'</div>' +
'</div>' +
'<div class="kr-footer-bottom">' +
'<p>Copyright &copy; ' + (o.year || '') + ' Ken Reid. Photographs &copy; Ken Reid, all rights reserved.</p>' +
'<p>' + pageLinks('fine').concat(fine).join(' &middot; ') + '</p>' +
'</div>' +
'</div></footer>';
}
function krBindFooter(el, prefix, year) {
var line = el.querySelector('.kr-footer-bottom p');
var stamp = line && line.firstChild;
if (stamp && stamp.nodeType === 3 && stamp.nodeValue.indexOf('Copyright © ' + year + ' ') !== 0) {
stamp.nodeValue = stamp.nodeValue.replace(/\b(19|20)\d\d\b/, String(year));
}
krLabelModKeys(el);
var share = el.querySelector('.kr-footer-share');
if (share) {
share.addEventListener('click', function() {
krSharePage(function() {
share.textContent = 'Link copied';
setTimeout(function() { share.textContent = 'Share this page'; }, 1800);
});
});
}
loadBlogPosts().then(function(posts) {
var ul = el.querySelector('#kr-footer-posts');
if (!ul || !posts || !posts.length) return;
ul.innerHTML = posts.slice(0, 3).map(function(p) {
var href = krEscapeHtml(prefix + (p.url || ''));
return '<li><a href="' + href + '">' + krEscapeHtml(p.title) + '</a>' +
'<span>' + formatPostDate(p.date) + '</span></li>';
}).join('');
}).catch(function() {
krLoadFailed(el.querySelector('#kr-footer-posts'), 'Could not load this just now.');
});
}
function renderFooter(targetId) {
var el = document.getElementById(targetId);
if (!el) return;
var year = new Date().getFullYear();
var prefix = siteRootPrefix() || './';
if (!el.querySelector('.kr-footer')) {
el.innerHTML = krFooterHtml({
prefix: prefix,
share: !document.querySelector('.blog-post, .story-post'),
year: year
});
}
krBindFooter(el, prefix, year);
}
var DROP_CAP_SKIP = '[style], [role="note"], .kr-content-warning, .kr-muted-note, .post-disclaimer, .figure-note';
var CONTENT_WARNING_TEXT = /^\s*(content|trigger)\s+warning\b/i;
var LEAD_IN_WORDS = 5;
var LEAD_IN_QUOTE_SLACK = 8;
function leadInEnd(text) {
var OPEN = '"“', CLOSE = '"”';
var quoteAt = -1;
var words = 0;
function closingAfter(from) {
var seen = 0;
for (var k = from; k < text.length; k++) {
if (CLOSE.indexOf(text[k]) !== -1) {
var end = k + 1;
while (end < text.length && /[,.;:!?)]/.test(text[end])) end++;
return end;
}
if (/\s/.test(text[k]) && !/\s/.test(text[k - 1]) && ++seen > LEAD_IN_QUOTE_SLACK) return -1;
}
return -1;
}
for (var i = 0; i < text.length; i++) {
var ch = text[i];
if (quoteAt === -1 && OPEN.indexOf(ch) !== -1) { quoteAt = i; continue; }
if (quoteAt !== -1 && CLOSE.indexOf(ch) !== -1) { quoteAt = -1; continue; }
if (quoteAt === -1 && /[.!?]/.test(ch) && /^(\s+[^a-z\s]|\s*$)/.test(text.slice(i + 1, i + 4))) {
var stop = i + 1;
while (stop < text.length && CLOSE.indexOf(text[stop]) !== -1) stop++;
return stop;
}
if (i > 0 && /\s/.test(ch) && !/\s/.test(text[i - 1]) && ++words === LEAD_IN_WORDS) {
if (quoteAt === -1) return i;
var closed = closingAfter(i + 1);
if (closed !== -1) return closed;
var before = text.slice(0, quoteAt).replace(/\s+$/, '');
return before ? before.length : i;
}
}
return -1;
}
function initDropCap() {
var blogPost = document.querySelector('.blog-post');
if (!blogPost) return;
var p = null;
var paragraphs = blogPost.querySelectorAll(':scope > p');
for (var i = 0; i < paragraphs.length; i++) {
var text = (paragraphs[i].textContent || '').trim();
if (!text || paragraphs[i].matches(DROP_CAP_SKIP) || CONTENT_WARNING_TEXT.test(text)) continue;
p = paragraphs[i];
break;
}
if (!p) return;
var node = p.firstChild;
if (node && node.nodeType === 3 && node.textContent.length > 2 && !p.querySelector('.lead-in')) {
var lead = node.textContent.replace(/^\s+/, '');
var end = leadInEnd(lead);
if (end > 0 && end < lead.length) {
var span = document.createElement('span');
span.className = 'lead-in';
span.textContent = lead.slice(0, end);
node.textContent = lead.slice(end);
p.insertBefore(span, node);
}
}
function lineCount() {
var style = getComputedStyle(p);
var lineHeight = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.2;
return Math.round(p.getBoundingClientRect().height / lineHeight);
}
var measuredWidth = -1;
function fit() {
var width = p.clientWidth;
if (width === measuredWidth) return;
measuredWidth = width;
p.classList.remove('drop-cap');
if (lineCount() >= 3) p.classList.add('drop-cap');
}
fit();
var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
ready.then(function() {
measuredWidth = -1;
fit();
var queued = false;
window.addEventListener('resize', function() {
if (queued) return;
queued = true;
window.requestAnimationFrame(function() { queued = false; fit(); });
}, { passive: true });
});
}
function initLightboxFix() {
var blogPost = document.querySelector('.blog-post');
if (!blogPost) return;
var SKIP_SELECTORS = '.blog-card-img, .related-posts, .related-posts-grid, .blog-thanks-cta';
function toFullSrc(src) {
var m = src.match(/\/thumb\/(\d+)\.webp$/);
if (m) {
return 'https://github.com/DrKenReid/DrKenReid.github.io/releases/download/photos-v1/' + m[1] + '.png';
}
return src.replace(/-thumb\.(jpg|jpeg)$/, '.$1');
}
blogPost.querySelectorAll('img').forEach(function(img) {
var src = img.getAttribute('src') || '';
if (!/\/thumb\/\d+\.webp$|-thumb\.(jpg|jpeg)$/.test(src)) return;
if (img.closest(SKIP_SELECTORS)) return;
var fullSrc = toFullSrc(src);
var parent = img.parentElement;
if (parent && parent.tagName === 'A') {
if (!parent.classList.contains('img-lightbox')) return;
var href = parent.getAttribute('href') || '';
if (/\/thumb\/|-thumb\./.test(href)) parent.setAttribute('href', fullSrc);
return;
}
var a = document.createElement('a');
a.setAttribute('href', fullSrc);
a.className = 'img-lightbox portfolio-img';
a.setAttribute('aria-label', 'View full-size photo');
a.style.cssText = 'display:block;cursor:zoom-in';
img.parentNode.insertBefore(a, img);
a.appendChild(img);
});
}
function initFullResMode() {
var post = document.querySelector('.blog-post[data-fullres]');
if (!post || post.querySelector('.fullres-card')) return;
var RELEASE = typeof KR_RELEASE !== 'undefined' ? KR_RELEASE :
'https://github.com/DrKenReid/DrKenReid.github.io/releases/download/photos-v1/';
var imgs = Array.prototype.slice.call(
post.querySelectorAll('figure img[src*="/thumb/"]'));
if (!imgs.length) return;
function stem(img) {
var m = (img.dataset.thumb || img.getAttribute('src') || '').match(/\/thumb\/(\w+)\.webp$/);
return m ? m[1] : null;
}
function restoreThumb(img) {
if (img.dataset.srcset) {
img.setAttribute('srcset', img.dataset.srcset);
delete img.dataset.srcset;
}
img.src = img.dataset.thumb;
}
function setHiRes(img, btn, on) {
if (on === (img.dataset.hires || '0')) return;
if (on === '1') {
img.dataset.thumb = img.dataset.thumb || img.getAttribute('src');
if (img.hasAttribute('srcset')) {
img.dataset.srcset = img.getAttribute('srcset');
img.removeAttribute('srcset');
}
img.style.opacity = '0.4';
btn.textContent = 'loading original...';
var cleanup = function() {
img.removeEventListener('load', done);
img.removeEventListener('error', fail);
img.style.opacity = '';
};
var done = function() {
cleanup();
btn.textContent = 'full resolution ✓ (tap to revert)';
};
var fail = function() {
cleanup();
restoreThumb(img);
btn.textContent = 'could not load original';
delete img.dataset.hires;
};
img.addEventListener('load', done);
img.addEventListener('error', fail);
img.dataset.hires = '1';
img.src = RELEASE + stem(img) + '.png';
} else {
delete img.dataset.hires;
restoreThumb(img);
img.style.opacity = '';
btn.textContent = 'load full resolution';
}
}
var pairs = [];
imgs.forEach(function(img) {
if (!stem(img)) return;
var fig = img.closest('figure');
var cap = img.closest('.photo-grid') ? null : (fig && fig.querySelector('figcaption'));
var btn = document.createElement('button');
btn.type = 'button';
btn.className = 'fullres-link';
btn.textContent = 'load full resolution';
btn.addEventListener('click', function() {
setHiRes(img, btn, img.dataset.hires === '1' ? '0' : '1');
});
if (cap) cap.appendChild(btn);
pairs.push({ img: img, btn: btn });
});
if (!pairs.length) return;
var mb = parseFloat(post.getAttribute('data-fullres-size')) ||
Math.round(pairs.length * 2.7);
var panel = document.createElement('div');
panel.className = 'fullres-card';
panel.innerHTML =
'<div class="fullres-copy">' +
'<strong>Load high resolution versions</strong>' +
'<span>Swaps all ' + pairs.length + ' photos for the original files ' +
'(roughly ' + mb + ' MB), which can take a while on a slow connection. ' +
'Any single photo can also be loaded from the link beneath it.</span>' +
'</div>' +
'<label class="fullres-switch" title="Load high resolution versions">' +
'<input type="checkbox" aria-label="Load high resolution versions">' +
'<span class="fullres-slider"></span>' +
'</label>';
var anchorEl = post.querySelector('.kr-toc-mobile') ||
post.querySelector('.kr-series') ||
post.querySelector('.blog-meta');
if (anchorEl && anchorEl.parentNode) {
anchorEl.parentNode.insertBefore(panel, anchorEl.nextSibling);
} else {
post.insertBefore(panel, post.firstChild);
}
panel.querySelector('input').addEventListener('change', function() {
var on = this.checked ? '1' : '0';
pairs.forEach(function(p) { setHiRes(p.img, p.btn, on); });
});
}
function annotateNewTabLinks() {
document.querySelectorAll('a[target="_blank"]:not([data-new-tab-annotated])').forEach(function(link) {
link.setAttribute('data-new-tab-annotated', '1');
var span = document.createElement('span');
span.className = 'sr-only';
span.textContent = ' (opens in new tab)';
link.appendChild(span);
});
}
function initCountUpStats() {
var els = document.querySelectorAll('.home-stat-value');
if (!els.length || !('IntersectionObserver' in window)) return;
if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
function animateStat(el) {
var text = (el.textContent || '').trim();
var m = text.match(/^(\d+(?:\.\d+)?)(K?)(\+?)$/);
if (!m) return;
var target = parseFloat(m[1]);
var suffix = m[2] + m[3];
var decimals = (m[1].split('.')[1] || '').length;
var start = null;
var DURATION = 1100;
var written = text;
function step(ts) {
if (el.textContent.trim() !== written) return;
if (start === null) start = ts;
var t = Math.min(1, (ts - start) / DURATION);
var eased = 1 - Math.pow(1 - t, 3);
el.textContent = written = (target * eased).toFixed(decimals) + suffix;
if (t < 1) {
requestAnimationFrame(step);
} else {
el.textContent = m[1] + suffix;
}
}
requestAnimationFrame(step);
}
var observer = new IntersectionObserver(function(entries) {
entries.forEach(function(entry) {
if (!entry.isIntersecting) return;
observer.unobserve(entry.target);
animateStat(entry.target);
});
}, { threshold: 0.6 });
els.forEach(function(el) { observer.observe(el); });
}
function initLazyImageFade() {
document.querySelectorAll('img[loading="lazy"]').forEach(function(img) {
if (img.complete) return;
img.classList.add('img-lazy-fade');
function reveal() { img.classList.add('img-loaded'); }
img.addEventListener('load', reveal, { once: true });
img.addEventListener('error', reveal, { once: true });
});
}
var KR_BSKY_ACTOR = 'did:plc:ks2rxbqomt6vsae6tepl6pcm';
var KR_BSKY_PROFILE = 'https://bsky.app/profile/kenreid.co.uk';
function krBlueskyPosts() {
return krFetchJson('https://public.api.bsky.app/xrpc/app.bsky.feed.getAuthorFeed?actor=' +
encodeURIComponent(KR_BSKY_ACTOR) + '&limit=20&filter=posts_no_replies')
.then(function(data) {
return ((data && data.feed) || []).filter(function(item) {
return !item.reason && item.post && item.post.record;
});
});
}
function krBlueskyPermalink(post) {
var handle = (post.author && post.author.handle) || '';
var rkey = String(post.uri || '').split('/').pop();
return handle && rkey
? 'https://bsky.app/profile/' + encodeURIComponent(handle) + '/post/' + encodeURIComponent(rkey)
: KR_BSKY_PROFILE;
}
function renderNowStrip() {
var mount = document.getElementById('now-strip');
if (!mount) return;
var STALE_DAYS = 10;
var root = siteRootPrefix();
var items = [];
mount.innerHTML = '<span class="section-eyebrow">Now</span>' +
'<div class="kr-now">' +
[1, 2, 3].map(function() {
return '<span class="kr-now-item">' +
'<span class="kr-now-icon kr-skeleton"></span>' +
'<span class="kr-now-body" style="flex:1;">' +
'<span class="kr-skel-bar" style="width:40%;"></span>' +
'<span class="kr-skel-bar" style="width:85%;"></span>' +
'<span class="kr-skel-bar" style="width:60%;"></span>' +
'</span></span>';
}).join('') + '</div>';
function addItem(order, icon, label, title, sub, href) {
items.push({ order: order, icon: icon, label: label, title: title, sub: sub, href: href });
}
function local(path) {
return /^https?:/.test(path) ? path : root + path;
}
function draw() {
if (!items.length) { mount.innerHTML = ''; return; }
items.sort(function(a, b) { return a.order - b.order; });
mount.innerHTML = '<span class="section-eyebrow">Now</span>' +
'<div class="kr-now">' + items.map(function(it) {
return '<a class="kr-now-item" href="' + krEscapeHtml(it.href) + '"' +
(/^https?:/.test(it.href) ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' +
'<span class="kr-now-icon" aria-hidden="true">' + it.icon + '</span>' +
'<span class="kr-now-body">' +
'<span class="kr-now-label">' + it.label + '</span>' +
'<span class="kr-now-title">' + krEscapeHtml(it.title) + '</span>' +
(it.sub ? '<span class="kr-now-sub">' + krEscapeHtml(it.sub) + '</span>' : '') +
'</span>' +
'</a>';
}).join('') + '</div>';
}
var nowPart = krFetchJson('data/now.json').then(function(now) {
if (now && now.reading && now.reading.length) {
var book = now.reading[0];
var extra = now.reading.length > 1 ? ' (+' + (now.reading.length - 1) + ' more)' : '';
addItem(1, '<i class="ti-book"></i>', 'Reading', String(book.title || '').replace(/\s*\(.*?\)\s*$/, ''),
(book.author || '') + extra, local(book.link || 'literature.html'));
}
if (now && now.track && now.track.name) {
var age = (Date.now() - Date.parse(now.updated)) / 864e5;
var stale = age > STALE_DAYS;
var playing = now.track.nowPlaying && !stale;
var eq = '<span class="kr-eq' + (playing ? ' is-playing' : '') + '" aria-hidden="true"><span></span><span></span><span></span></span>';
addItem(2, '<i class="ti-headphone-alt"></i>', (playing ? 'Now playing' : 'Last played') + eq,
now.track.name, now.track.artist + (stale ? ', ' + formatPostDate(now.updated) : ''),
local(now.track.url || 'music.html'));
}
});
var blueskyPart = krBlueskyPosts().then(function(posts) {
for (var i = 0; i < posts.length; i++) {
var text = String(posts[i].post.record.text || '').split(/\n+/).map(function(line) {
return line.replace(/\s+/g, ' ').trim();
}).filter(Boolean).join(' / ');
if (!text) continue;
if (text.length > 92) text = text.slice(0, 92).replace(/\s\S*$/, '') + '…';
var handle = (posts[i].post.author && posts[i].post.author.handle) || 'kenreid.co.uk';
addItem(3, BLUESKY_SVG, 'On Bluesky', text, '@' + handle, krBlueskyPermalink(posts[i].post));
return;
}
});
var storyPart = krFetchJson('data/stories.json').then(function(stories) {
if (Array.isArray(stories) && stories.length) {
addItem(4, '<i class="ti-pencil-alt"></i>', 'Latest story', stories[0].title,
formatPostDate(stories[0].date), local(stories[0].url || 'writing.html'));
}
});
function settled(p) { return p.catch(function() {}); }
Promise.all([nowPart, blueskyPart, storyPart].map(settled)).then(draw);
}
function updateLastfmStats() {
var els = document.querySelectorAll('[data-lastfm="scrobbles"]');
if (!els.length) return;
krFetchJson('data/lastfm.json').then(function(data) {
var n = data && data.scrobbles;
if (typeof n !== 'number' || !isFinite(n) || n <= 0) return;
var text = n >= 1000 ? (Math.floor(n / 100) / 10) + 'K+' : String(n);
els.forEach(function(el) { el.textContent = text; });
}).catch(function() {});
}
var KR_RELEASE = 'https://github.com/DrKenReid/DrKenReid.github.io/releases/download/photos-v1/';
var KR_NEW_PHOTOS = { from: 786, place: 'Frankenmuth and Ann Arbor, Michigan' };
function krIsNewPhoto(stem) {
var n = parseInt(stem, 10);
return KR_NEW_PHOTOS.from > 0 && n >= KR_NEW_PHOTOS.from;
}
var KR_PHOTO_CATEGORIES = [
{ key: 'landscape', label: 'Landscape' },
{ key: 'urban', label: 'Urban' },
{ key: 'architecture', label: 'Architecture' },
{ key: 'abandoned', label: 'Abandoned' },
{ key: 'animals', label: 'Animals', also: 'wildlife birds dogs cats pets' },
{ key: 'nature', label: 'Nature' },
{ key: 'portrait', label: 'Portrait' },
{ key: 'bw', label: 'B&W', also: 'black and white monochrome' },
{ key: 'silhouette', label: 'Silhouette' },
{ key: 'spring', label: 'Spring', also: 'blossom flowers new leaves' },
{ key: 'summer', label: 'Summer', also: 'sunny sun lake beach' },
{ key: 'autumn', label: 'Autumn', also: 'fall leaves foliage' },
{ key: 'winter', label: 'Winter' }
];
var KR_PHOTO_TAG_RENAMED = { wildlife: 'animals' };
var renderInstagramSection = renderPhotoStrip;
var estimateReadingMinutes = postReadMinutes;
function krEscapeHtml(s) {
return String(s == null ? '' : s)
.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
var KR_SERIES_BRACKET = /\s*\(([^()]+?),?(?:\s*#\s*|\s+Book\s+)(\d+(?:\.\d+)?(?:\s*[-–]\s*\d+(?:\.\d+)?)?)\)\s*$/i;
function krGoodreadsHref(title, author, id) {
if (id) return 'https://www.goodreads.com/book/show/' + encodeURIComponent(id);
var q = (krBookTitle(title).title + ' ' + (author || '')).trim();
return 'https://www.goodreads.com/search?q=' + encodeURIComponent(q);
}
function krBookTitle(t) {
var raw = String(t == null ? '' : t).trim();
var m = KR_SERIES_BRACKET.exec(raw);
var title = m ? raw.slice(0, m.index).trim() : '';
if (!m || !title) return { title: raw, series: '' };
var fold = function(s) {
return String(s).toLowerCase().replace(/^the\s+/, '').replace(/[^a-z0-9]+/g, ' ').trim();
};
var name = m[1].trim(), n = m[2].replace(/\s+/g, '');
var several = /[-–]/.test(n);
var series = fold(title).indexOf(fold(name)) === 0
? (several ? 'Books ' : 'Book ') + n
: name + ' #' + n;
return { title: title, series: series };
}
function krIsMac() {
var hints = navigator.userAgentData;
var platform = (hints && hints.platform) || navigator.platform || navigator.userAgent || '';
return /mac|iphone|ipad|ipod/i.test(platform);
}
function krLabelModKeys(scope) {
if (!krIsMac()) return;
(scope || document).querySelectorAll('kbd.kr-kbd-mod:not([data-kr-mod])').forEach(function(key) {
key.setAttribute('data-kr-mod', 'mac');
key.innerHTML = '<span aria-hidden="true">⌘</span><span class="sr-only">Command</span>';
});
}
function krCopyText(text, done) {
function fallback() {
var was = document.activeElement;
var ta = document.createElement('textarea');
ta.value = text;
ta.style.position = 'fixed';
ta.style.opacity = '0';
document.body.appendChild(ta);
ta.select();
var ok = false;
try { ok = document.execCommand('copy'); } catch (e) {}
document.body.removeChild(ta);
if (was && was.focus) was.focus({ preventScroll: true });
if (done) done(ok);
}
if (navigator.clipboard && navigator.clipboard.writeText) {
navigator.clipboard.writeText(text).then(function () { if (done) done(true); }, fallback);
} else {
fallback();
}
}
var krAnnouncer = null;
var krAnnounceTimer = null;
function krAnnounce(text) {
if (!krAnnouncer) {
krAnnouncer = document.createElement('div');
krAnnouncer.className = 'kr-sr-only';
krAnnouncer.setAttribute('role', 'status');
document.body.appendChild(krAnnouncer);
}
if (!text) return;
clearTimeout(krAnnounceTimer);
krAnnouncer.textContent = '';
krAnnounceTimer = setTimeout(function() {
krAnnouncer.textContent = text;
krAnnounceTimer = setTimeout(function() { krAnnouncer.textContent = ''; }, 5000);
}, 50);
}
function initCopyButtons() {
document.addEventListener('click', function(e) {
var btn = e.target && e.target.closest ? e.target.closest('button[data-kr-copy]') : null;
if (!btn) return;
krCopyText(btn.getAttribute('data-kr-copy'), function(ok) {
if (!ok) return;
krAnnounce('Copied');
if (btn.krCopied) {
clearTimeout(btn.krCopied.timer);
} else {
btn.krCopied = { label: btn.innerHTML };
btn.textContent = 'Copied';
btn.classList.add('is-copied');
}
btn.krCopied.timer = setTimeout(function() {
btn.innerHTML = btn.krCopied.label;
btn.classList.remove('is-copied');
btn.krCopied = null;
}, 2000);
});
});
}
var krScrollJobs = [];
var krScrollQueued = false;
function krRunScrollJobs() {
krScrollQueued = false;
var writers = [];
function attempt(fn) {
try {
return fn();
} catch (e) {
setTimeout(function() { throw e; });
}
}
krScrollJobs.forEach(function(job) {
var write = attempt(job);
if (typeof write === 'function') writers.push(write);
});
writers.forEach(attempt);
}
function krQueueScrollJobs() {
if (krScrollQueued) return;
krScrollQueued = true;
window.requestAnimationFrame(krRunScrollJobs);
}
function krOnScroll(fn) {
if (!krScrollJobs.length) {
window.addEventListener('scroll', krQueueScrollJobs, { passive: true });
window.addEventListener('resize', krQueueScrollJobs, { passive: true });
if ('ResizeObserver' in window && document.body) {
new ResizeObserver(krQueueScrollJobs).observe(document.body);
} else {
window.addEventListener('load', krQueueScrollJobs);
}
}
krScrollJobs.push(fn);
krQueueScrollJobs();
}
function openKrLightbox(items, index) {
if (!window.krLightbox || !krLightbox.supported) return false;
return !!krLightbox.open(items.map(function(it) {
return { src: it.src, caption: it.title };
}), index || 0, { noun: 'Photograph', preload: [0, 2] });
}
function krInitTogglePanels(pairs) {
var inside = pairs.map(function(p) { return '#' + p[1]; });
function close() {
var toggle = null;
pairs.forEach(function(pair) {
var panel = document.getElementById(pair[1]);
if (!panel || panel.hidden) return;
panel.hidden = true;
var btn = document.getElementById(pair[0]);
if (btn) {
btn.setAttribute('aria-expanded', 'false');
toggle = btn;
}
});
return toggle;
}
pairs.forEach(function(pair) {
var btn = document.getElementById(pair[0]);
var panel = document.getElementById(pair[1]);
if (!btn || !panel) return;
inside.push('#' + pair[0]);
btn.addEventListener('click', function() {
var opening = panel.hidden;
close();
panel.hidden = !opening;
btn.setAttribute('aria-expanded', String(opening));
});
});
var insideSel = inside.join(', ');
document.addEventListener('keydown', function(e) {
if (e.key !== 'Escape' && e.key !== 'Esc') return;
var btn = close();
if (btn) btn.focus();
});
document.addEventListener('click', function(e) {
if (!e.target || !e.target.closest) return;
if (e.target.closest(insideSel)) return;
close();
}, true);
function open(panelId) {
pairs.forEach(function(pair) {
if (pair[1] !== panelId) return;
var panel = document.getElementById(pair[1]);
var btn = document.getElementById(pair[0]);
if (!panel || !btn) return;
close();
panel.hidden = false;
btn.setAttribute('aria-expanded', 'true');
});
}
return { close: close, open: open };
}
function krSetPressed(btn, on) {
btn.classList.toggle('active', !!on);
btn.setAttribute('aria-pressed', on ? 'true' : 'false');
}
function krCountLabel(label, count) {
return krEscapeHtml(label) + ' <span class="filter-count">(' + count + ')</span>';
}
function krFacetRow(container, label, ariaLabel) {
var row = document.createElement('div');
row.className = 'kr-facet-row';
var caption = document.createElement('span');
caption.className = 'kr-facet-row__label';
caption.textContent = label;
row.appendChild(caption);
var btns = document.createElement('div');
btns.className = 'kr-facet-row__btns';
btns.setAttribute('role', 'group');
btns.setAttribute('aria-label', ariaLabel);
row.appendChild(btns);
container.appendChild(row);
return btns;
}
function krFacetButton(holder, html, onClick) {
var btn = document.createElement('button');
btn.type = 'button';
btn.className = 'btn gallery-filter-btn';
btn.innerHTML = html;
btn.addEventListener('click', onClick);
holder.appendChild(btn);
return btn;
}
function krClearRow(container, onClear, focusAfter) {
var row = document.createElement('div');
row.className = 'kr-facet-row kr-facet-row--clear';
var btn = document.createElement('button');
btn.type = 'button';
btn.id = 'kr-clear-filters';
btn.className = 'btn gallery-filter-btn kr-facet-clear';
btn.textContent = 'Clear all filters';
btn.addEventListener('click', function() {
onClear();
var toggle = document.getElementById(focusAfter || 'kr-filter-toggle');
if (toggle) toggle.focus();
});
row.appendChild(btn);
container.appendChild(row);
return { sync: function(activeCount) { row.hidden = !activeCount; } };
}
function krSortPanel(panel, opts) {
var buttons = {};
panel.setAttribute('aria-label', opts.ariaLabel || 'Sort');
panel.innerHTML = '';
opts.options.forEach(function(opt) {
var btn = document.createElement('button');
btn.type = 'button';
btn.className = 'btn gallery-filter-btn';
btn.addEventListener('click', function() {
var now = opts.state();
var dir = now.key === opt.key ? -now.dir : opt.defaultDir;
opts.onChange(opt.key, dir);
sync();
});
buttons[opt.key] = btn;
panel.appendChild(btn);
});
function sync() {
var now = opts.state();
opts.options.forEach(function(opt) {
var btn = buttons[opt.key];
var on = opt.key === now.key;
btn.textContent = opt.label + (on ? ' ' + (now.dir < 0 ? '↓' : '↑') : '');
if (on) btn.setAttribute('aria-label', opt.label + (now.dir < 0 ? ', descending' : ', ascending'));
else btn.removeAttribute('aria-label');
krSetPressed(btn, on);
});
}
sync();
return { sync: sync };
}
function krSortOption(options, key) {
for (var i = 0; i < options.length; i++) {
if (options[i].key === key) return options[i];
}
return options[0];
}
function krSortFromUrl(params, options) {
var opt = krSortOption(options, params.get('sort'));
var dir = params.get('dir');
return { key: opt.key, dir: dir === 'asc' ? 1 : (dir === 'desc' ? -1 : opt.defaultDir) };
}
function krSortToUrl(params, options, key, dir) {
if (key === options[0].key && dir === options[0].defaultDir) return;
params.set('sort', key);
params.set('dir', dir < 0 ? 'desc' : 'asc');
}
function krToolbarLabels(filterCount, sortLabel, dir) {
var f = document.getElementById('kr-filter-toggle');
var s = document.getElementById('kr-sort-toggle');
if (f) f.textContent = 'Filter' + (filterCount ? ' (' + filterCount + ')' : '') + ' ▾';
if (s) s.textContent = 'Sort: ' + sortLabel + ' ' + (dir < 0 ? '↓' : '↑');
}
function krTagFacetRow(holder, records, getTags, opts) {
var counts = {};
records.forEach(function(r) {
(getTags(r) || []).forEach(function(t) { counts[t] = (counts[t] || 0) + 1; });
});
var items = Object.keys(counts).sort(function(a, b) {
return counts[b] - counts[a] || a.localeCompare(b);
}).map(function(tag) {
return { key: tag, label: tag, count: counts[tag] };
});
var bar = renderFilterBar(holder, items, {
multi: true,
allLabel: 'All (' + records.length + ')',
collapseAfter: 3,
onChange: opts.onChange
});
if (opts.active && opts.active.length) bar.setActive(opts.active);
return bar;
}
function krUrlList(params, key) {
return (params.get(key) || '').split(',').map(function(v) {
return v.trim();
}).filter(Boolean);
}
function renderFilterBar(container, items, opts) {
var o = opts || {};
var active = [];
var allLabel = o.allLabel || 'All';
var collapseAfter = o.collapseAfter > 0 ? o.collapseAfter : 0;
var expanded = false;
function emit() { if (o.onChange) o.onChange(active.slice()); }
function refresh(shown) {
var btns = container.querySelectorAll('button[data-filter-key]');
for (var i = 0; i < btns.length; i++) {
var key = btns[i].getAttribute('data-filter-key');
krSetPressed(btns[i], key === '*' ? active.length === 0 : active.indexOf(key) !== -1);
}
syncCollapse();
reveal(shown || container.querySelector('button[aria-pressed="true"]:not([hidden])'));
}
function reveal(btn) {
if (!btn || btn.hidden || container.scrollWidth <= container.clientWidth + 1) return;
var box = container.getBoundingClientRect(), r = btn.getBoundingClientRect();
var pad = 16;
var by = r.left < box.left + pad ? r.left - box.left - pad
: r.right > box.right - pad ? r.right - box.right + pad : 0;
if (by) container.scrollLeft += by;
}
function syncCollapse() {
var more = container.querySelector('button[data-filter-more]');
if (!more) return;
var overflow = container.querySelectorAll('button[data-filter-overflow]');
var stillHidden = 0;
for (var i = 0; i < overflow.length; i++) {
var pinned = active.indexOf(overflow[i].getAttribute('data-filter-key')) !== -1;
overflow[i].hidden = !expanded && !pinned;
if (overflow[i].hidden) stillHidden++;
}
more.hidden = !expanded && stillHidden === 0;
more.textContent = expanded ? 'Show fewer' : '+' + stillHidden + ' more';
more.setAttribute('aria-expanded', expanded ? 'true' : 'false');
more.setAttribute('aria-label', expanded
? 'Show fewer filters'
: 'Show ' + stillHidden + ' more filters');
}
function onClick(e) {
if (e.target.closest('button[data-filter-more]')) {
expanded = !expanded;
syncCollapse();
return;
}
var btn = e.target.closest('button[data-filter-key]');
if (!btn) return;
var key = btn.getAttribute('data-filter-key');
if (key === '*') {
active = [];
} else if (o.multi) {
var at = active.indexOf(key);
if (at === -1) active.push(key); else active.splice(at, 1);
} else {
active = active.length === 1 && active[0] === key ? [] : [key];
}
refresh(btn);
emit();
}
var html = '<button type="button" class="btn gallery-filter-btn active" data-filter-key="*" aria-pressed="true">' +
krEscapeHtml(allLabel) + '</button>';
for (var i = 0; i < items.length; i++) {
var it = items[i];
var overflowed = collapseAfter && i >= collapseAfter;
html += '<button type="button" class="btn gallery-filter-btn" data-filter-key="' + krEscapeHtml(it.key) + '"' +
(overflowed ? ' data-filter-overflow hidden' : '') +
' aria-pressed="false">' +
(it.label || krEscapeHtml(it.key)) +
(it.count != null ? ' <span class="filter-count">(' + it.count + ')</span>' : '') +
'</button>';
}
if (collapseAfter && items.length > collapseAfter) {
html += '<button type="button" class="btn gallery-filter-btn kr-filter-more" data-filter-more aria-expanded="false">' +
'+' + (items.length - collapseAfter) + ' more</button>';
}
container.innerHTML = html;
container.setAttribute('role', 'group');
if (!container.getAttribute('aria-label')) container.setAttribute('aria-label', 'Filters');
container.addEventListener('click', onClick);
container.addEventListener('focusin', function(e) {
var btn = e.target.closest ? e.target.closest('button') : null;
var keyboard = false;
try { keyboard = !!btn && btn.matches(':focus-visible'); } catch (err) {}
if (keyboard) reveal(btn);
});
syncCollapse();
function promote(keys) {
var after = container.querySelector('button[data-filter-key="*"]');
if (!after) return;
keys.forEach(function(key) {
var btn = container.querySelector('button[data-filter-overflow][data-filter-key="' +
String(key).replace(/["\\]/g, '\\$&') + '"]');
if (!btn) return;
btn.removeAttribute('data-filter-overflow');
btn.hidden = false;
after.parentNode.insertBefore(btn, after.nextSibling);
after = btn;
});
}
return {
setActive: function (keys) {
active = (keys || []).slice();
promote(active);
refresh();
emit();
}
};
}
var krSlideshowScript = null;
function krLoadSlideshow() {
if (window.krSlideshow) return Promise.resolve();
if (!krSlideshowScript) {
krSlideshowScript = new Promise(function(resolve, reject) {
var s = document.createElement('script');
s.src = '/min/slideshow.js?v=20260923a';
s.onload = resolve;
s.onerror = function() { krSlideshowScript = null; s.remove(); reject(); };
document.head.appendChild(s);
});
}
return krSlideshowScript;
}
function krOpenSlideshow(link, settings) {
if (document.fullscreenEnabled && !document.fullscreenElement) {
document.documentElement.requestFullscreen().catch(function() {});
}
krLoadSlideshow().then(function() {
window.krSlideshow.open({
settings: settings ? settings() : window.krSlideshow.readSettings(new URL(link.href, window.location.href).search),
returnFocus: link
});
}, function() {
if (document.fullscreenElement) document.exitFullscreen().catch(function() {});
window.location.href = link.href;
});
}
function initPlayLinks() {
Array.prototype.forEach.call(document.querySelectorAll('a[data-kr-play]'), function(link) {
link.addEventListener('click', function(e) {
if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
e.preventDefault();
krOpenSlideshow(link);
});
});
}
function initHeroTransitions() {
if (!window.CSS || !CSS.supports || !CSS.supports('view-transition-name', 'kr-hero')) return;
if (window.matchMedia &&
window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
document.addEventListener('click', function (e) {
if (!e.target || !e.target.closest) return;
if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
var card = e.target.closest('.single-post-area[data-href], a.blog-card');
if (!card) return;
var link = e.target.closest('a[href]');
if (link && link !== card && link.getAttribute('href') !== card.getAttribute('data-href')) return;
var img = card.querySelector('img');
if (!img) return;
var banner = document.querySelector('.breadcrumb-area, .kr-opener__media');
if (banner) banner.style.viewTransitionName = 'none';
img.style.viewTransitionName = 'kr-hero';
}, true);
window.addEventListener('pageshow', function () {
document.querySelectorAll('[style*="view-transition-name"]').forEach(function (el) {
if (!el.classList.contains('breadcrumb-area') && !el.classList.contains('kr-opener__media')) el.style.viewTransitionName = '';
});
var banner = document.querySelector('.breadcrumb-area, .kr-opener__media');
if (banner) banner.style.viewTransitionName = '';
});
}
function initScrollFlourishes() {
if (window.CSS && CSS.supports && CSS.supports('animation-timeline', 'view()')) return;
if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
var els = document.querySelectorAll('.section-eyebrow, .section-eyebrow + h2, .section-heading h2');
if (!els.length) return;
document.documentElement.classList.add('kr-scroll-fallback');
var ticking = false;
function update() {
ticking = false;
var vh = window.innerHeight;
var start = vh, end = vh * 0.62;
for (var i = 0; i < els.length; i++) {
var top = els[i].getBoundingClientRect().top;
var p = (start - top) / (start - end);
els[i].style.setProperty('--kr-p', (p < 0 ? 0 : p > 1 ? 1 : p).toFixed(3));
}
}
function onScroll() {
if (ticking) return;
ticking = true;
requestAnimationFrame(update);
}
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', onScroll);
update();
}
var KR_PRISM_ALIASES = { sh: 'bash', shell: 'bash', py: 'python', yml: 'yaml', ps1: 'powershell', ts: 'typescript', tex: 'latex' };
var KR_PRISM_CORE = ['markup', 'html', 'xml', 'svg', 'mathml', 'css', 'clike', 'javascript', 'js',
'plain', 'plaintext', 'text', 'txt', 'none'];
function initCodeHighlighting() {
var blocks = document.querySelectorAll('.blog-post pre code[class*="language-"]');
if (!blocks.length) return;
var langs = [];
Array.prototype.forEach.call(blocks, function(code) {
var m = /(?:^|\s)language-([\w-]+)/.exec(code.className);
if (!m) return;
var lang = KR_PRISM_ALIASES[m[1]] || m[1];
if (KR_PRISM_CORE.indexOf(lang) === -1 && langs.indexOf(lang) === -1) langs.push(lang);
});
function highlight() {
if (typeof window.loadPrism === 'function') window.loadPrism(langs);
}
if (typeof window.loadPrism === 'function') {
highlight();
return;
}
var script = document.createElement('script');
script.src = siteRootPrefix() + 'min/prism-loader.js';
script.onload = highlight;
document.head.appendChild(script);
}
function initCodeCopy() {
var pres = document.querySelectorAll('.blog-post pre');
Array.prototype.forEach.call(pres, function(pre) {
if (pre.closest('.kr-cite-this, .kr-code')) return;
var wrap = document.createElement('div');
wrap.className = 'kr-code';
var btn = document.createElement('button');
btn.type = 'button';
btn.className = 'kr-code-copy';
function label(done) {
btn.innerHTML = KR_SHARE_ICONS[done ? 'copyDone' : 'copy'] +
'<span>' + (done ? 'Copied' : 'Copy') + '</span><span class="sr-only"> code</span>';
btn.classList.toggle('is-copied', done);
}
label(false);
pre.parentNode.insertBefore(wrap, pre);
wrap.appendChild(btn);
wrap.appendChild(pre);
var timer = null;
btn.addEventListener('click', function() {
var code = pre.querySelector('code') || pre;
krCopyText(code.textContent.replace(/\n$/, ''), function(ok) {
if (!ok) return;
label(true);
krAnnounce('Code copied');
clearTimeout(timer);
timer = setTimeout(function() { label(false); }, 1800);
});
});
});
}
function initPrintExpand() {
if (!document.querySelector('.blog-post')) return;
var opened = [];
window.addEventListener('beforeprint', function() {
document.querySelectorAll('.blog-post details.faq-item:not([open]), .blog-post details.plain-english-box:not([open])').forEach(function(d) {
d.setAttribute('open', '');
opened.push(d);
});
});
window.addEventListener('afterprint', function() {
opened.forEach(function(d) { d.removeAttribute('open'); });
opened = [];
});
}
var KR_VIDEO_EMBED = /^https:\/\/(www\.)?(youtube(-nocookie)?\.com\/embed\/|player\.vimeo\.com\/)/;
function embedHeightOverride(btn) {
if (KR_VIDEO_EMBED.test(btn.getAttribute('data-embed-src') || '')) return 0;
var h = parseInt(btn.getAttribute('data-embed-height'), 10);
return h > 0 ? h : 0;
}
var KR_REDDIT_EMBED = 'https://embed.reddit.com';
function krEmbedSrc(src, dark) {
if (src.indexOf(KR_REDDIT_EMBED + '/') !== 0) return src;
return src + (src.indexOf('?') < 0 ? '?' : '&') + 'theme=' + (dark ? 'dark' : 'light');
}
function krEmbedResize(origin, data) {
if (origin !== KR_REDDIT_EMBED || typeof data !== 'string') return 0;
var msg;
try { msg = JSON.parse(data); } catch (e) { return 0; }
if (!msg || msg.type !== 'resize.embed') return 0;
var h = Math.ceil(parseFloat(msg.data));
return h > 0 ? h : 0;
}
function initEmbedFacades() {
document.querySelectorAll('.kr-embed-facade[data-embed-height]').forEach(function(btn) {
var h = embedHeightOverride(btn);
if (h) {
btn.style.aspectRatio = 'auto';
btn.style.height = h + 'px';
}
});
document.addEventListener('click', function (e) {
var btn = e.target.closest('.kr-embed-facade[data-embed-src]');
if (!btn) return;
var iframe = document.createElement('iframe');
iframe.src = krEmbedSrc(btn.getAttribute('data-embed-src'),
document.documentElement.getAttribute('data-theme') === 'dark');
iframe.title = btn.getAttribute('data-embed-title') || 'Embedded content';
iframe.className = 'kr-embed-frame';
var h = embedHeightOverride(btn);
if (h) {
iframe.style.aspectRatio = 'auto';
iframe.style.height = h + 'px';
}
iframe.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share');
iframe.setAttribute('allowfullscreen', '');
btn.parentNode.replaceChild(iframe, btn);
iframe.focus();
});
window.addEventListener('message', function (e) {
var h = krEmbedResize(e.origin, e.data);
if (!h) return;
document.querySelectorAll('iframe.kr-embed-frame').forEach(function (f) {
if (f.contentWindow !== e.source) return;
f.style.aspectRatio = 'auto';
f.style.height = h + 'px';
});
});
}
if ('serviceWorker' in navigator &&
(location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
window.addEventListener('load', function() {
try { navigator.serviceWorker.register('/sw.js'); } catch (e) {}
});
}
var KR_REFERENCE_LISTS = 'ol.references';
function compactReference(li) {
function squash(s) { return (s || '').replace(/\s+/g, ' ').trim(); }
var text = squash(li.textContent);
var out = { who: '', title: text, href: '', label: '' };
var link = li.querySelector('a[href]');
if (link && link.classList && link.classList.contains('kr-ref-back')) link = null;
if (link) {
out.href = link.getAttribute('href');
if (/doi\.org\//i.test(out.href) || /^doi:/i.test(squash(link.textContent))) {
out.label = 'doi';
} else {
try { out.label = new URL(out.href, document.baseURI).hostname.replace(/^www\./, ''); } catch (e) { out.label = 'link'; }
}
}
var head = /^(.{2,180}?)\s*\((\d{4}[a-z]?|n\.d\.)(?:,[^)]{1,20})?\)\.?\s*/.exec(text);
if (!head) return out;
var authors = head[1].replace(/[\s,]+$/, '');
if ((authors.match(/(^|\s)[a-z]{3,}/g) || []).length > 2) return out;
var surnames = [];
var nameRe = /(?:^|,\s*|&\s*)([^,&]+?),\s*(?:\p{Lu}\.[\s-]*)+(?=,|\s*&|$)/gu;
var m;
while ((m = nameRe.exec(authors)) !== null) surnames.push(m[1].trim());
if (!surnames.length && (/[:?!]/.test(authors) || authors.split(/\s+/).length > 6)) return out;
var etAl = /\bet al\b/.test(authors);
var who = !surnames.length ? authors.replace(/\.$/, '') :
(surnames.length === 1 && !etAl) ? surnames[0] :
(surnames.length === 2 && !etAl) ? surnames[0] + ' & ' + surnames[1] :
surnames[0] + ' et al.';
out.who = who + ', ' + head[2];
var rest = text.slice(head[0].length);
var title = '';
var marks = li.querySelectorAll('em, i, cite, a[href]');
for (var i = 0; i < marks.length; i++) {
var mark = squash(marks[i].textContent);
var at = -1, from = 0;
while (mark && (at = rest.indexOf(mark, from)) >= 0 &&
!/^(\s*[.,:;?!(]|\s*$)/.test(rest.slice(at + mark.length))) from = at + 1;
if (at < 0) continue;
title = at <= 1 ? mark : rest.slice(0, at).replace(/[\s.,:;]*(\bIn)?\s*$/, '');
break;
}
title = title || rest;
var end = /[a-z0-9)\]'"”]\.(?=\s+[A-Z(“"])/.exec(title);
if (end) title = title.slice(0, end.index + 1);
out.title = title.replace(/\.$/, '') || rest;
return out;
}
var SIDENOTE_MAX_DRIFT = 200;
var SIDENOTE_GAP = 14;
function initPostSidenotes() {
var post = document.querySelector('.blog-post');
if (!post || post.querySelector('.kr-sidenote')) return;
var wide = krWidePost();
var seen = {}, notes = [];
Array.prototype.forEach.call(post.querySelectorAll('a.cite-ref[href^="#"]'), function(a) {
var id = a.getAttribute('href').slice(1);
var li = document.getElementById(id);
if (!li || seen[id] || !li.closest(KR_REFERENCE_LISTS)) return;
seen[id] = true;
var ref = compactReference(li);
var aside = document.createElement('aside');
aside.className = 'kr-sidenote' + (ref.who ? '' : ' kr-sidenote--whole');
aside.setAttribute('aria-hidden', 'true');
aside.innerHTML =
'<span class="kr-sidenote__head">' +
'<span class="kr-sidenote__n">' + krEscapeHtml(a.textContent.replace(/[\[\]\s]/g, '')) + '</span>' +
(ref.who ? '<span class="kr-sidenote__who">' + krEscapeHtml(ref.who) + '</span>' : '') +
'</span>' +
'<span class="kr-sidenote__title">' + krEscapeHtml(ref.title) + '</span>' +
(ref.href ? '<a class="kr-sidenote__link" href="' + krEscapeHtml(ref.href) + '" tabindex="-1"' +
' target="_blank" rel="noopener noreferrer">' + krEscapeHtml(ref.label) + '</a>' : '');
post.appendChild(aside);
notes.push({ a: a, el: aside });
function hot(on) { return function() { aside.classList.toggle('is-hot', on); }; }
a.addEventListener('mouseenter', hot(true));
a.addEventListener('mouseleave', hot(false));
a.addEventListener('focus', hot(true));
a.addEventListener('blur', hot(false));
});
if (!notes.length) return;
post.classList.add('kr-has-sidenotes');
function layout() {
if (!wide.matches) {
notes.forEach(function(n) { n.a.removeAttribute('data-kr-note'); });
return;
}
var postTop = post.getBoundingClientRect().top;
var band = post.querySelector('.kr-post-end');
var limit = band ? band.getBoundingClientRect().top - postTop : Infinity;
var floor = 0;
var placed = notes.map(function(n) {
var want = n.a.getBoundingClientRect().top - postTop - 6;
var top = Math.max(want, floor);
var height = n.el.offsetHeight;
var far = top - want > SIDENOTE_MAX_DRIFT || top + height > limit;
if (!far) floor = top + height + SIDENOTE_GAP;
return { top: Math.round(top), far: far };
});
notes.forEach(function(n, i) {
n.el.classList.toggle('is-far', placed[i].far);
n.el.style.top = placed[i].top + 'px';
n.a.setAttribute('data-kr-note', placed[i].far ? 'far' : 'beside');
});
}
var queued = false;
function schedule() {
if (queued) return;
queued = true;
window.requestAnimationFrame(function() { queued = false; layout(); });
}
layout();
window.addEventListener('resize', schedule, { passive: true });
if (wide.addEventListener) wide.addEventListener('change', schedule);
if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(post);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
}
function initShowMore() {
Array.prototype.forEach.call(document.querySelectorAll('[data-kr-more]'), function(row) {
var rest = Array.prototype.slice.call(row.children, +row.getAttribute('data-kr-more'));
if (!rest.length) return;
rest.forEach(function(el) { el.classList.add('kr-more__rest'); });
var foot = document.createElement('p');
foot.className = 'kr-more';
foot.innerHTML = '<button type="button" class="kr-btn kr-btn--ghost kr-btn--sm">Show ' + rest.length + ' more</button>';
foot.firstChild.addEventListener('click', function() {
rest.forEach(function(el) { el.classList.remove('kr-more__rest'); });
foot.remove();
var next = rest[0].querySelector('a, button') || rest[0];
if (next === rest[0]) next.tabIndex = -1;
next.focus({ preventScroll: true });
});
row.parentNode.insertBefore(foot, row.nextSibling);
});
}
document.addEventListener('DOMContentLoaded', function() {
initCardLight();
initPostSidenotes();
initShowMore();
annotateNewTabLinks();
updateLastfmStats();
renderNowStrip();
initCountUpStats();
initLazyImageFade();
initEmbedFacades();
initHeroTransitions();
initPlayLinks();
initScrollFlourishes();
initLiveCovers();
initTopicPosts();
if (document.querySelector('.blog-card, .single-post-area[data-href]')) krArmPostPrerender();
if (document.querySelector('.blog-post, .blog-card, #blog-grid')) krLoadReader();
krAnnounce();
krLabelModKeys();
if ('MutationObserver' in window) {
new MutationObserver(annotateNewTabLinks).observe(document.body, { childList: true, subtree: true });
}
});
renderBlogPostEssentials();
renderStoryPostEssentials();
renderShareButton();
initDropCap();
autoCollapseTopJargonBox();
applyJargonTooltips();
initCopyQuotes();
initLightboxFix();
initFullResMode();
initCodeHighlighting();
initCodeCopy();
initCopyButtons();
initPrintExpand();
