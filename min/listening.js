/* js/listening.js without its comments (.github/scripts/minify_js.py). Read that one. */
(function () {
'use strict';
var DAY = 86400000;
var MONTH_VIEW = '(max-width: 575.98px)';
var TARGET_MIN = 24;
var MONTH_NAMES = [];
for (var mi = 0; mi < 12; mi++) {
MONTH_NAMES.push(new Date(Date.UTC(2026, mi, 1)).toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' }));
}
function parseDay(s) {
var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN;
}
function isoWeek(ms) {
var thursday = new Date(ms + (4 - (new Date(ms).getUTCDay() || 7)) * DAY);
var yearStart = Date.UTC(thursday.getUTCFullYear(), 0, 1);
return {
year: thursday.getUTCFullYear(),
week: Math.ceil(((thursday - yearStart) / DAY + 1) / 7),
month: thursday.getUTCMonth() + 1
};
}
function weeksIn(year) {
return isoWeek(Date.UTC(year, 11, 28)).week;
}
function cellOf(d) {
var ms = parseDay(d);
return isNaN(ms) ? null : isoWeek(ms + 3 * DAY);
}
function thresholds(counts) {
var s = counts.filter(function (n) { return n > 0; }).sort(function (a, b) { return a - b; });
if (!s.length) return [0, 0];
return [s[Math.floor((s.length - 1) / 3)], s[Math.floor((s.length - 1) * 2 / 3)]];
}
function level(n, steps) {
return !(n > 0) ? 0 : n <= steps[0] ? 1 : n <= steps[1] ? 2 : 3;
}
function leaders(weeks) {
var by = {}, out = [];
weeks.forEach(function (w) {
if (!w.a) return;
var key = ' ' + w.a;
if (!by[key]) out.push(by[key] = { a: w.a, weeks: 0, plays: 0 });
by[key].weeks++;
by[key].plays += w.p;
});
return out.sort(function (x, y) {
return y.weeks - x.weeks || y.plays - x.plays || (x.a < y.a ? -1 : x.a > y.a ? 1 : 0);
});
}
function buildModel(weeks, today) {
var all = [];
(Array.isArray(weeks) ? weeks : []).forEach(function (w) {
var cell = w ? cellOf(w.d) : null, n = w ? Math.floor(+w.n) : NaN;
if (!cell || !(n >= 0)) return;
all.push({
d: w.d, ms: parseDay(w.d), n: n,
a: n > 0 && w.a ? String(w.a) : '',
p: n > 0 ? Math.max(0, Math.floor(+w.p) || 0) : 0,
year: cell.year, week: cell.week, month: cell.month
});
});
all.sort(function (x, y) { return x.ms - y.ms; });
var start = -1;
all.some(function (w, i) { if (w.n > 0) start = i; return w.n > 0; });
if (start < 0) return null;
var list = [], cells = {}, months = {}, byYear = {};
all.slice(start).forEach(function (w) {
var key = w.year + '-' + w.week;
if (cells[key]) return;
cells[key] = w;
list.push(w);
(months[w.year + '-' + w.month] = months[w.year + '-' + w.month] || []).push(w);
byYear[w.year] = (byYear[w.year] || 0) + w.n;
});
var last = list[list.length - 1];
var now = isoWeek(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
var years = [];
for (var y = list[0].year; y <= Math.max(now.year, last.year); y++) years.push(y);
return {
weeks: list, cells: cells, months: months, byYear: byYear, years: years,
steps: thresholds(list.map(function (w) { return w.n; })),
first: list[0], last: last
};
}
function figures(model) {
var weeks = model.weeks;
var played = weeks.filter(function (w) { return w.n > 0; });
var total = played.reduce(function (s, w) { return s + w.n; }, 0);
var years = model.years.map(function (y) {
var inYear = weeks.filter(function (w) { return w.year === y; });
var counts = inYear.filter(function (w) { return w.n > 0; }).map(function (w) { return w.n; });
var top = leaders(inYear)[0] || null;
return { year: y, n: model.byYear[y] || 0, weeks: inYear.length, median: median(counts), leader: top };
});
var busiestYear = years.slice().sort(function (a, b) { return b.n - a.n || b.year - a.year; })[0];
var busiestWeeks = played.slice().sort(function (a, b) { return b.n - a.n || b.ms - a.ms; }).slice(0, 5);
var runs = [], run = null;
weeks.forEach(function (w, i) {
if (!(w.n > 0)) { run = null; return; }
if (run && w.ms - weeks[i - 1].ms === 7 * DAY) { run.weeks++; run.to = w; return; }
runs.push(run = { weeks: 1, from: w, to: w });
});
var current = run && run.to === model.last ? run : null;
runs.sort(function (a, b) { return b.weeks - a.weeks || b.to.ms - a.to.ms; });
return {
total: total,
weeksPlayed: played.length,
weeksSilent: weeks.length - played.length,
years: years,
busiestYear: busiestYear,
busiestWeeks: busiestWeeks,
runs: runs.slice(0, 3),
current: current,
median: median(played.map(function (w) { return w.n; })),
leaders: leaders(played)
};
}
function median(counts) {
var s = counts.slice().sort(function (a, b) { return a - b; });
if (!s.length) return 0;
var mid = Math.floor(s.length / 2);
return s.length % 2 ? s[mid] : Math.round((s[mid - 1] + s[mid]) / 2);
}
window.krListening = {
parseDay: parseDay,
isoWeek: isoWeek,
weeksIn: weeksIn,
cellOf: cellOf,
thresholds: thresholds,
level: level,
leaders: leaders,
model: buildModel,
figures: figures
};
if (typeof document === 'undefined' || !document.addEventListener) return;
function num(n) { return Math.round(n).toLocaleString('en-GB'); }
function count(n, one, many) { return num(n) + ' ' + (n === 1 ? one : many); }
function scrobbles(n) { return count(n, 'scrobble', 'scrobbles'); }
function fmt(ms, opts) {
opts.timeZone = 'UTC';
return new Date(ms).toLocaleDateString('en-GB', opts);
}
function weekName(w) {
return 'Week of ' + fmt(w.ms, { day: 'numeric', month: 'short', year: 'numeric' });
}
function weekInWords(w) {
return 'week of ' + fmt(w.ms, { day: 'numeric', month: 'long', year: 'numeric' });
}
function monthYear(ms) { return fmt(ms, { month: 'long', year: 'numeric' }); }
function tipList(rows) {
return '<ul class="kr-cal__tip-list">' + rows.map(function (r) {
return '<li><span class="kr-cal__tip-title">' + krEscapeHtml(r[0]) + '</span>' +
(r[1] ? '<span class="kr-cal__tip-author">' + krEscapeHtml(r[1]) + '</span>' : '') + '</li>';
}).join('') + '</ul>';
}
function tipRows(rows) {
return '<ul class="kr-tip-bars">' + rows.map(function (r) {
return '<li><span class="kr-tip-bars__k">' + krEscapeHtml(r[0]) + '</span>' +
(typeof r[1] === 'number'
? '<span class="kr-tip-bars__bar"><span style="width:' + Math.round(100 * r[1]) + '%"></span></span>'
: '<span>' + krEscapeHtml(r[1]) + '</span>') +
'<span class="kr-tip-bars__n">' + krEscapeHtml(r[2]) + '</span></li>';
}).join('') + '</ul>';
}
function describe(model, mode, key) {
if (mode === 'week') {
var w = model.cells[key];
if (!w) return null;
return {
n: w.n, per: w.n,
heading: weekName(w),
label: weekName(w) + ': ' + scrobbles(w.n) +
(w.a ? '; most played ' + w.a + ', ' + count(w.p, 'play', 'plays') : ''),
body: w.a ? tipList([[w.a, 'most played that week, ' + count(w.p, 'play', 'plays')]]) : ''
};
}
var list = model.months[key];
if (!list) return null;
var n = list.reduce(function (s, x) { return s + x.n; }, 0);
var top = leaders(list), parts = key.split('-');
var name = MONTH_NAMES[+parts[1] - 1] + ' ' + parts[0];
return {
n: n, per: n / list.length, month: true,
heading: name,
label: name + ': ' + scrobbles(n) + (top.length ? '; most played by week: ' + top.map(function (t) {
return t.a + ' (' + count(t.weeks, 'week', 'weeks') + ')';
}).join(', ') : ''),
body: tipList(top.map(function (t) {
return [t.a, 'most played in ' + count(t.weeks, 'week', 'weeks') + ', ' + count(t.plays, 'play', 'plays')];
}))
};
}
function calendarHtml(model, mode, buttons) {
var totals = model.years.map(function (y) { return model.byYear[y] || 0; });
var maxYear = Math.max.apply(null, totals) || 1;
var name = 'Scrobbles per ' + mode + ' since ' + model.years[0];
var html = '<div class="kr-cal__grid kr-cal__grid--' + mode + '"' + (buttons
? ' role="group" aria-label="' + name + '">'
: ' role="img" aria-label="' + krEscapeHtml(name + ': ' + model.years.map(function (y, i) {
return num(totals[i]) + ' in ' + y;
}).join(', ')) + '">');
if (mode === 'month') {
html += '<div class="kr-cal__monthnames" aria-hidden="true">' + MONTH_NAMES.map(function (m) {
return '<span>' + m.charAt(0) + '</span>';
}).join('') + '</div>';
}
model.years.forEach(function (y, i) {
html += '<div class="kr-cal__row"><span class="kr-cal__year">' + y + '</span>' +
'<span class="' + (mode === 'month' ? 'kr-cal__months' : 'kr-cal__weeks') + '">';
for (var u = 1, units = mode === 'month' ? 12 : weeksIn(y); u <= units; u++) {
var key = y + '-' + u, info = describe(model, mode, key);
if (!info || !info.n) {
html += '<span class="kr-cal__cell' + (info ? '' : ' kr-cal__cell--future') + '" data-l="0"></span>';
continue;
}
var attrs = ' class="kr-cal__cell" data-l="' + level(info.per, model.steps) + '" data-k="' + key + '"';
html += buttons
? '<button type="button"' + attrs + ' aria-label="' + krEscapeHtml(info.label) + '"></button>'
: '<span' + attrs + '></span>';
}
html += '</span><span class="kr-cal__total"><span class="kr-cal__bar" style="width:' +
Math.round(100 * totals[i] / maxYear) + '%"></span><span class="kr-cal__n">' + num(totals[i]) + '</span></span></div>';
});
var byYear = figures(model).years;
html += '</div>' +
'<div class="kr-cal__legend" aria-hidden="true"><span>Fewer</span>' +
'<span class="kr-cal__cell" data-l="0"></span><span class="kr-cal__cell" data-l="1"></span>' +
'<span class="kr-cal__cell" data-l="2"></span><span class="kr-cal__cell" data-l="3"></span><span>More</span></div>' +
'<details class="kr-cal__table"><summary>The same numbers as a table</summary><table><thead><tr>' +
'<th scope="col">Year</th><th scope="col">Scrobbles</th><th scope="col">Most weeks at number one</th></tr></thead><tbody>' +
byYear.map(function (r) {
return '<tr><th scope="row">' + r.year + '</th><td>' + num(r.n) + '</td><td>' +
(r.leader ? krEscapeHtml(r.leader.a) + ', ' + count(r.leader.weeks, 'week', 'weeks') : '') + '</td></tr>';
}).join('') + '</tbody></table></details>';
return html;
}
function initCalendar(host, model) {
var monthQuery = window.matchMedia ? window.matchMedia(MONTH_VIEW) : null;
var drawn = '';
var mode = 'week';
var tip = initTip(host, function (cell) {
return describe(model, mode, cell.getAttribute('data-k'));
}, '.kr-cal__cell[data-k]');
function draw(nextMode, buttons) {
var sig = nextMode + (buttons ? '+buttons' : '');
if (sig === drawn) return;
drawn = sig;
mode = nextMode;
tip.hide(true);
host.innerHTML = calendarHtml(model, mode, buttons);
}
function fit() {
if (monthQuery && monthQuery.matches) { draw('month', true); return; }
if (mode !== 'week' || !drawn) draw('week', false);
var cell = host.querySelector('.kr-cal__weeks .kr-cal__cell');
draw('week', !!cell && cell.getBoundingClientRect().width >= TARGET_MIN);
}
fit();
var queued = false;
window.addEventListener('resize', function () {
if (queued) return;
queued = true;
requestAnimationFrame(function () { queued = false; fit(); });
});
}
var tipCount = 0;
function initTip(host, info, selector) {
var tip = document.createElement('div');
tip.className = 'kr-cal__tip';
tip.id = 'kr-listening-tip-' + (++tipCount);
tip.setAttribute('role', 'tooltip');
document.body.appendChild(tip);
var anchored = !!(window.CSS && CSS.supports && CSS.supports('position-area', 'top'));
var current = null, hideTimer = null;
function show(cell) {
var what = info(cell);
if (!what) return;
tip.classList.toggle('kr-cal__tip--month', !!what.month);
tip.innerHTML = '<div class="kr-cal__tip-head">' + krEscapeHtml(what.heading) +
(what.count || what.n ? '<span>' + krEscapeHtml(what.count || scrobbles(what.n)) + '</span>' : '') +
'</div>' + (what.body || '');
clearTimeout(hideTimer);
if (current && current !== cell) { current.style.anchorName = ''; current.removeAttribute('aria-describedby'); }
current = cell;
cell.setAttribute('aria-describedby', tip.id);
tip.classList.add('is-visible');
place(cell);
}
function place(cell) {
if (anchored) { cell.style.anchorName = '--kr-cal'; tip.style.left = tip.style.top = ''; return; }
var r = cell.getBoundingClientRect(), tr = tip.getBoundingClientRect();
var left = Math.max(8, Math.min(r.left + r.width / 2 - tr.width / 2, window.innerWidth - tr.width - 8));
var above = r.top - 18, below = window.innerHeight - r.bottom - 18;
var up = tr.height <= above || (tr.height > below && above >= below);
tip.style.left = left + 'px';
tip.style.top = (up ? r.top - tr.height - 10 : r.bottom + 10) + 'px';
}
function hide(now) {
clearTimeout(hideTimer);
if (now) { tip.classList.remove('is-visible'); return; }
hideTimer = setTimeout(function () { tip.classList.remove('is-visible'); }, 120);
}
function cellOfEvent(e) { return e.target && e.target.closest ? e.target.closest(selector) : null; }
host.addEventListener('mouseover', function (e) { var c = cellOfEvent(e); if (c) show(c); });
host.addEventListener('mouseout', function (e) { if (cellOfEvent(e)) hide(); });
host.addEventListener('focusin', function (e) { var c = cellOfEvent(e); if (c) show(c); });
host.addEventListener('focusout', function (e) { if (cellOfEvent(e)) hide(); });
document.addEventListener('click', function (e) {
var c = cellOfEvent(e);
if (c && host.contains(c)) show(c); else hide(true);
});
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(true); });
var placing = false;
function onScroll() {
var keyed = false;
if (current && current === document.activeElement && tip.classList.contains('is-visible')) {
try { keyed = current.matches(':focus-visible'); } catch (e) {}
}
if (!keyed) { hide(true); return; }
if (anchored || placing) return;
placing = true;
requestAnimationFrame(function () { placing = false; if (current) place(current); });
}
document.addEventListener('scroll', onScroll, { passive: true, capture: true });
return { hide: hide };
}
function vizBars(values, hi) {
var top = Math.max.apply(null, values) || 1;
return '<span class="kr-figure__viz" aria-hidden="true">' + values.map(function (v, i) {
return '<span class="kr-figure__bar' + (i === hi ? ' kr-figure__bar--hi' : '') +
'" style="height:' + Math.max(6, Math.round(100 * v / top)) + '%"></span>';
}).join('') + '</span>';
}
function vizRows(rows) {
var top = Math.max.apply(null, rows.map(function (r) { return r[1]; })) || 1;
return '<span class="kr-figure__viz kr-figure__viz--rows" aria-hidden="true">' + rows.map(function (r) {
return '<span class="kr-figure__row' + (r[2] ? ' kr-figure__row--hi' : '') + '"><span>' + krEscapeHtml(r[0]) +
'</span><span style="width:' + Math.max(4, Math.round(100 * r[1] / top)) + '%"></span></span>';
}).join('') + '</span>';
}
function figureCards(model) {
var f = figures(model);
var newestFirst = f.years.slice().reverse();
var topYear = Math.max.apply(null, f.years.map(function (y) { return y.n; })) || 1;
var topMedian = Math.max.apply(null, f.years.map(function (y) { return y.median; })) || 1;
var by = f.busiestYear, week = f.busiestWeeks[0], run = f.runs[0], lead = f.leaders[0];
var runWords = function (r) {
var from = monthYear(r.from.ms), to = monthYear(r.to.ms);
return r.from === r.to ? 'the ' + weekInWords(r.from) : from === to ? 'in ' + from : 'from ' + from + ' to ' + to;
};
var cards = [{
f: ['Scrobbles', num(f.total), 'in the weekly charts since ' + monthYear(model.first.ms) +
', across ' + count(f.weeksPlayed, 'week', 'weeks') + ' with something played'],
tip: { heading: 'Scrobbles by year', body: tipRows(newestFirst.map(function (y) {
return [String(y.year), y.n / topYear, num(y.n)];
})) }
}, {
f: ['Busiest year', String(by.year), scrobbles(by.n) + ', about ' + num(by.n / (by.weeks * 7)) + ' a day',
vizBars(f.years.map(function (y) { return y.n; }), f.years.indexOf(by))],
tip: { heading: 'Number one most often in ' + by.year, body: tipList(leaders(model.weeks.filter(function (w) {
return w.year === by.year;
})).slice(0, 5).map(function (t) {
return [t.a, 'most played in ' + count(t.weeks, 'week', 'weeks') + ', ' + count(t.plays, 'play', 'plays')];
})) }
}, {
f: ['Busiest week', num(week.n), 'scrobbles in the ' + weekInWords(week) +
(week.a ? ', ' + num(week.p) + ' of them ' + week.a : '')],
tip: { heading: 'The busiest weeks', body: tipList(f.busiestWeeks.map(function (w) {
return [weekName(w) + ': ' + num(w.n), w.a ? w.a + ', ' + count(w.p, 'play', 'plays') : ''];
})) }
}, {
f: ['Longest streak', count(run.weeks, 'week', 'weeks'), 'in a row with something played, ' + runWords(run) +
(f.current === run ? ', and still going' : f.current ? '; the run I am on is ' + count(f.current.weeks, 'week', 'weeks') : '')],
tip: { heading: 'The longest runs', body: tipList(f.runs.map(function (r) {
return [count(r.weeks, 'week', 'weeks'), runWords(r)];
})) }
}, {
f: ['A usual week', num(f.median), 'scrobbles: half the weeks with music had more, half fewer' +
(f.weeksSilent ? '. ' + count(f.weeksSilent, 'week', 'weeks') + ' had none at all' : '')],
tip: { heading: 'A usual week, by year', body: tipRows(newestFirst.map(function (y) {
return [String(y.year), y.median / topMedian, num(y.median)];
})) }
}];
if (lead) {
cards.push({
f: ['Most weeks at number one', lead.a, 'the most played artist in ' + count(lead.weeks, 'week', 'weeks') +
', of the ' + count(f.leaders.length, 'artist', 'artists') + ' who led one',
f.leaders.length > 1 ? vizRows(f.leaders.slice(0, 3).map(function (t, i) { return [t.a, t.weeks, i === 0]; })) : ''],
tip: { heading: 'Number one most often, by year', count: 'weeks', body: tipRows(newestFirst.filter(function (y) {
return y.leader;
}).map(function (y) { return [String(y.year), y.leader.a, String(y.leader.weeks)]; })) }
});
}
return cards;
}
function renderFigures(host, model) {
var cards = figureCards(model);
host.innerHTML = cards.map(function (c, i) {
var f = c.f;
return '<div class="kr-figure" tabindex="0" data-fig="' + i + '"><dt>' + krEscapeHtml(f[0]) + '</dt><dd><span class="kr-figure__n">' + krEscapeHtml(f[1]) + '</span>' +
'<span class="kr-figure__sub">' + krEscapeHtml(f[2]) + '</span>' + (f[3] || '') + '</dd></div>';
}).join('');
initTip(host, function (fig) { return cards[+fig.getAttribute('data-fig')].tip; }, '.kr-figure[data-fig]');
}
function init() {
var block = document.getElementById('kr-listening');
var calendar = document.getElementById('kr-listening-calendar');
if (!block || !calendar) return;
krFetchJson('data/listening.json').then(function (data) {
var model = buildModel(data && data.weeks, new Date());
if (!model) return;
var since = document.getElementById('kr-listening-since');
if (since) since.textContent = monthYear(model.first.ms);
var asOf = document.getElementById('kr-listening-asof');
if (asOf && data.updated && typeof formatPostDate === 'function') {
asOf.textContent = ', as of ' + formatPostDate(data.updated);
}
block.hidden = false;
try {
initCalendar(calendar, model);
var figs = document.getElementById('kr-listening-figures');
if (figs) renderFigures(figs, model);
} catch (e) {
block.hidden = true;
throw e;
}
}, function () {});
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
}());
