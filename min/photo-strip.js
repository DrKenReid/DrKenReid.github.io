/* js/photo-strip.js without its comments (.github/scripts/minify_js.py). Read that one. */
function addCarouselPauseControl(track, container, label, interval) {
if (!track || !container) return;
var userPaused = false;
var focusHeld = false;
var hoverHeld = false;
var touchHeld = false;
var inView = !('IntersectionObserver' in window);
var timer = null;
var btn = document.createElement('button');
btn.type = 'button';
btn.className = 'carousel-pause-btn';
function running() {
return !userPaused && !focusHeld && !hoverHeld && !touchHeld && inView && !document.hidden;
}
function step() {
var first = track.firstElementChild;
if (!first || track.scrollWidth <= track.clientWidth + 1) return;
var width = first.getBoundingClientRect().width;
var atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
var target = atEnd ? 0 : (Math.round(track.scrollLeft / width) + 1) * width;
track.scrollTo({ left: target, behavior: 'smooth' });
}
function sync() {
clearTimeout(timer);
timer = null;
if (!running()) return;
timer = setTimeout(function () {
step();
sync();
}, interval);
}
function render() {
var action = (userPaused ? 'Play ' : 'Pause ') + label;
btn.setAttribute('aria-label', action);
btn.setAttribute('title', action);
btn.innerHTML = userPaused
? '<i class="ti-control-play" aria-hidden="true"></i>'
: '<i class="ti-control-pause" aria-hidden="true"></i>';
}
function setPaused(paused) {
userPaused = paused;
sync();
render();
}
btn.addEventListener('click', function () { setPaused(!userPaused); });
track.addEventListener('focusin', function () { focusHeld = true; sync(); });
track.addEventListener('focusout', function (e) {
if (e.relatedTarget && track.contains(e.relatedTarget)) return;
focusHeld = false;
sync();
});
track.addEventListener('pointerenter', function (e) {
if (e.pointerType === 'mouse') { hoverHeld = true; sync(); }
});
track.addEventListener('pointerleave', function (e) {
if (e.pointerType === 'mouse') { hoverHeld = false; sync(); }
});
track.addEventListener('pointerdown', function (e) {
if (e.pointerType !== 'mouse') { touchHeld = true; sync(); }
});
['pointerup', 'pointercancel'].forEach(function (name) {
track.addEventListener(name, function () { touchHeld = false; sync(); });
});
track.addEventListener('wheel', sync, { passive: true });
track.addEventListener('keydown', sync);
if ('IntersectionObserver' in window) {
new IntersectionObserver(function (entries) {
inView = entries[entries.length - 1].isIntersecting;
sync();
}).observe(track);
}
document.addEventListener('visibilitychange', sync);
var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
if (reduce && reduce.matches) {
setPaused(true);
} else {
render();
sync();
}
if (reduce && reduce.addEventListener) {
reduce.addEventListener('change', function (e) {
if (e.matches && !userPaused) setPaused(true);
});
}
container.appendChild(btn);
}
function krFillPhotoStrip(el) {
var root = siteRootPrefix();
function shuffleCopy(items) {
var copy = items.slice();
for (var i = copy.length - 1; i > 0; i--) {
var j = Math.floor(Math.random() * (i + 1));
var temp = copy[i];
copy[i] = copy[j];
copy[j] = temp;
}
return copy;
}
function shownAlready() {
var shown = {};
Array.prototype.forEach.call(document.images, function(img) {
var found = /(?:^|\/)img\/photography\/thumb\/(\d+)(?:@2x)?\.webp/.exec(img.getAttribute('src') || '');
if (found) shown[found[1]] = true;
});
return shown;
}
krPhotoPool().then(function(files) {
var all = Array.isArray(files) ? files : [];
var shown = shownAlready();
var others = all.filter(function(filename) {
return !shown[String(filename).replace(/\.[^.]+$/, '')];
});
var sample = shuffleCopy(others.length >= 10 ? others : all).slice(0, 10);
var feed = el.querySelector('.kr-photo-strip');
if (!feed) return;
feed.innerHTML = sample.map(function(filename) {
var stem = krEscapeHtml(String(filename).replace(/\.[^.]+$/, ''));
return '<a class="single-instagram-item" href="' + root + 'gallery.html?photo=' + stem + '"' +
' aria-label="Photograph ' + stem + ', open it in the gallery">' +
'<img src="' + root + 'img/photography/thumb/' + stem + '.webp" alt="" loading="lazy">' +
'<span class="instagram-hover-content d-flex flex-column align-items-center justify-content-center" aria-hidden="true">' +
'<i class="ti-camera"></i><span>View in the gallery</span></span></a>';
}).join('');
addCarouselPauseControl(feed, el.querySelector('.follow-area'), 'photo carousel', 3000);
}).catch(function() {
var feed = el.querySelector('.kr-photo-strip');
if (feed) feed.remove();
});
}
