/* js/site.js without its comments (.github/scripts/minify_js.py). Read that one. */
(function () {
'use strict';
var NAV_BREAKPOINT = 991;
var DROPDOWN_SPEED = 500;
var SCROLLUP_AT = 300;
var PARALLAX_SPEED = 0.5;
var reduceMotion = !!(window.matchMedia &&
window.matchMedia('(prefers-reduced-motion: reduce)').matches);
var canAnimate = typeof Element !== 'undefined' &&
typeof Element.prototype.animate === 'function';
function ready(fn) {
if (document.readyState === 'loading') {
document.addEventListener('DOMContentLoaded', fn);
} else {
fn();
}
}
function throttled(fn) {
var queued = false;
return function () {
if (queued) return;
queued = true;
window.requestAnimationFrame(function () {
queued = false;
fn();
});
};
}
function isActivationKey(e) {
return e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar';
}
function clickable(el, handler) {
el.addEventListener('click', handler);
if (el.tagName === 'BUTTON') return;
el.setAttribute('role', 'button');
el.setAttribute('tabindex', '0');
el.addEventListener('keydown', function (e) {
if (!isActivationKey(e)) return;
e.preventDefault();
handler(e);
});
}
var subCounter = 0;
function childSubmenu(li) {
for (var c = li.firstElementChild; c; c = c.nextElementSibling) {
if (c.tagName === 'UL' || c.classList.contains('megamenu')) return c;
}
return null;
}
function placeholderLink(li) {
var a = li.firstElementChild;
return a && a.tagName === 'A' && a.getAttribute('href') === '#' ? a : null;
}
function slide(el, open, speed) {
var start = el.getBoundingClientRect().height;
if (el.krAnim) {
el.krAnim.cancel();
el.krAnim = null;
}
if (reduceMotion || !canAnimate) {
el.style.display = open ? 'block' : '';
return;
}
if (open) el.style.display = 'block';
var end = open ? el.scrollHeight : 0;
el.style.overflow = 'hidden';
var anim = el.animate(
[{ height: start + 'px' }, { height: end + 'px' }],
{ duration: speed, easing: 'ease' }
);
el.krAnim = anim;
anim.onfinish = function () {
el.krAnim = null;
el.style.overflow = '';
if (!open) el.style.display = '';
};
anim.oncancel = function () {
el.style.overflow = '';
};
}
function inertAround(keep) {
var changed = [];
for (var node = keep; node && node.parentElement && node !== document.body;
node = node.parentElement) {
var sibling = node.parentElement.firstElementChild;
for (; sibling; sibling = sibling.nextElementSibling) {
if (sibling === node || sibling.hasAttribute('inert') ||
/^(SCRIPT|STYLE|LINK|TEMPLATE|NOSCRIPT)$/.test(sibling.tagName)) continue;
sibling.setAttribute('inert', '');
changed.push(sibling);
}
}
return function () {
for (var i = 0; i < changed.length; i++) changed[i].removeAttribute('inert');
changed = [];
};
}
function initNav() {
var nav = document.getElementById('alimeNav');
if (!nav || nav.getAttribute('data-kr-nav') === '1') return;
var container = nav.closest ? nav.closest('.classy-nav-container') : null;
if (!container) container = document.querySelector('.classy-nav-container');
var menu = nav.querySelector('.classy-menu');
if (!container || !menu) return;
nav.setAttribute('data-kr-nav', '1');
var header = nav.closest('.header-area') || nav;
var bar = nav.closest('.main-header-area');
var toggler = nav.querySelector('.classy-navbar-toggler');
var burger = nav.querySelector('.navbarToggler');
var releaseInert = null;
if (!menu.id) menu.id = 'kr-primary-menu';
var topItems = nav.querySelectorAll('.classynav > ul > li');
var i;
for (i = 0; i < topItems.length; i++) {
if (topItems[i].querySelector('.dropdown')) {
topItems[i].classList.add('cn-dropdown-item');
}
if (topItems[i].querySelector('.megamenu')) {
topItems[i].classList.add('megamenu-item');
}
}
var links = nav.querySelectorAll('.classynav ul li a');
for (i = 0; i < links.length; i++) {
var link = links[i];
var sub = link.nextElementSibling;
var li = link.parentNode;
if (!sub || !li || li.tagName !== 'LI') continue;
if (li.querySelector('.dd-trigger')) continue;
li.classList.add('has-down');
if (!sub.id) sub.id = 'kr-submenu-' + (++subCounter);
var trigger = document.createElement('span');
trigger.className = 'dd-trigger';
if (placeholderLink(li)) {
trigger.setAttribute('aria-hidden', 'true');
} else {
trigger.setAttribute('role', 'button');
trigger.setAttribute('tabindex', '0');
trigger.setAttribute('aria-expanded', 'false');
trigger.setAttribute('aria-controls', sub.id);
trigger.setAttribute('aria-label',
(link.textContent || 'Submenu').trim() + ' submenu');
}
li.appendChild(trigger);
}
var megas = nav.querySelectorAll('.megamenu-item');
for (i = 0; i < megas.length; i++) megas[i].classList.remove('has-down');
var owners = nav.querySelectorAll('.classynav li.has-down');
for (i = 0; i < owners.length; i++) {
owners[i].setAttribute('data-kr-page-active',
owners[i].classList.contains('active') ? '1' : '0');
}
function isDesktop() {
return container.classList.contains('breakpoint-off');
}
function isOpen() {
return menu.classList.contains('menu-on');
}
function toggleSubmenu(li, force) {
var sub = childSubmenu(li);
if (!sub) return;
var open = typeof force === 'boolean'
? force
: !li.classList.contains('kr-sub-open');
li.classList.toggle('kr-sub-open', open);
li.classList.toggle('active',
open || li.getAttribute('data-kr-page-active') === '1');
var trigger = li.querySelector('.dd-trigger');
if (trigger && trigger.hasAttribute('aria-expanded')) {
trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
}
var row = placeholderLink(li);
if (row && row.hasAttribute('aria-expanded')) {
row.setAttribute('aria-expanded', open ? 'true' : 'false');
}
slide(sub, open, DROPDOWN_SPEED);
}
function closeAllSubmenus() {
var open = nav.querySelectorAll('.classynav li.kr-sub-open');
for (var k = 0; k < open.length; k++) toggleSubmenu(open[k], false);
}
function applyRowRoles(desktop) {
var owners = nav.querySelectorAll('.classynav li.has-down');
for (var k = 0; k < owners.length; k++) {
var link = owners[k].firstElementChild;
var row = placeholderLink(owners[k]);
var sub = childSubmenu(owners[k]);
if (!link || link.tagName !== 'A' || !sub) continue;
if (row && !desktop) {
row.setAttribute('role', 'button');
} else {
link.removeAttribute('role');
}
if (desktop ? topItem(owners[k]) === owners[k] : row) {
link.setAttribute('aria-controls', sub.id);
link.setAttribute('aria-expanded',
!desktop && owners[k].classList.contains('kr-sub-open') ? 'true' : 'false');
} else {
link.removeAttribute('aria-controls');
link.removeAttribute('aria-expanded');
}
}
}
function setMenu(open, opts) {
if (open === isOpen()) return;
menu.classList.toggle('menu-on', open);
if (bar) bar.classList.toggle('kr-menu-open', open);
if (burger) burger.classList.toggle('active', open);
if (toggler) {
toggler.setAttribute('aria-expanded', open ? 'true' : 'false');
toggler.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
if (open) {
releaseInert = inertAround(header);
var first = menu.querySelector('.classynav a[href]');
if (first) {
first.focus({ preventScroll: true });
var tries = 0;
var retry = function () {
if (document.activeElement === first || !isOpen() || ++tries > 8) return;
first.focus({ preventScroll: true });
window.requestAnimationFrame(retry);
};
if (document.activeElement !== first) window.requestAnimationFrame(retry);
}
return;
}
if (releaseInert) releaseInert();
releaseInert = null;
var returnFocus = !opts || opts.returnFocus !== false;
if (returnFocus && toggler && !isDesktop()) toggler.focus({ preventScroll: true });
}
if (toggler) {
toggler.setAttribute('aria-controls', menu.id);
toggler.setAttribute('aria-expanded', 'false');
toggler.setAttribute('aria-label', 'Open menu');
clickable(toggler, function () {
setMenu(!isOpen());
});
}
function triggerFrom(target) {
return target && target.closest ? target.closest('.dd-trigger') : null;
}
function rowFrom(target) {
if (isDesktop() || !target || !target.closest) return null;
var a = target.closest('.classynav li.has-down > a[href="#"]');
return a && childSubmenu(a.parentNode) ? a : null;
}
nav.addEventListener('click', function (e) {
var trigger = triggerFrom(e.target);
var row = trigger ? null : rowFrom(e.target);
if (!trigger && !row) return;
e.preventDefault();
toggleSubmenu((trigger || row).parentNode);
});
nav.addEventListener('keydown', function (e) {
if (!isActivationKey(e)) return;
var trigger = triggerFrom(e.target);
if (trigger) {
e.preventDefault();
toggleSubmenu(trigger.parentNode);
return;
}
if (e.key !== 'Enter' && rowFrom(e.target)) {
e.preventDefault();
toggleSubmenu(e.target.parentNode);
}
});
document.addEventListener('keydown', function (e) {
if (e.key !== 'Escape' && e.key !== 'Esc') return;
if (isOpen()) {
setMenu(false);
} else if (isDesktop()) {
escapeDropdowns();
}
});
document.addEventListener('click', function (e) {
if (!isOpen()) return;
var t = e.target;
if (!t || !t.closest) return;
if (t.closest('.classy-menu, .classy-navbar-toggler, #theme-toggle')) return;
setMenu(false);
});
window.addEventListener('pageshow', function (e) {
if (e.persisted && isOpen()) setMenu(false, { returnFocus: false });
});
var focusOpened = null;
function topItem(node) {
return node && node.closest ? node.closest('.classynav > ul > li') : null;
}
function dropdownOf(item) {
var sub = item ? childSubmenu(item) : null;
return sub && sub.classList.contains('dropdown') ? sub : null;
}
function setExpanded(item, open) {
var link = item.firstElementChild;
if (isDesktop() && link && link.hasAttribute('aria-expanded')) {
link.setAttribute('aria-expanded', open ? 'true' : 'false');
}
}
function hoverHolds(item) {
return item.matches(':hover') && !item.classList.contains('kr-dd-dismissed');
}
function hideFocusDropdown() {
if (!focusOpened) return;
var item = focusOpened.parentNode;
focusOpened.style.removeProperty('opacity');
focusOpened.style.removeProperty('visibility');
focusOpened.style.removeProperty('top');
focusOpened.style.removeProperty('transition-property');
focusOpened = null;
setExpanded(item, hoverHolds(item));
}
function showFocusDropdown(sub) {
if (focusOpened === sub) return;
hideFocusDropdown();
sub.style.setProperty('transition-property', 'opacity, top');
sub.style.setProperty('opacity', '1');
sub.style.setProperty('visibility', 'visible');
sub.style.setProperty('top', '100%');
focusOpened = sub;
setExpanded(sub.parentNode, true);
}
nav.addEventListener('focusin', function (e) {
if (focusOpened && !focusOpened.contains(e.target)) hideFocusDropdown();
});
nav.addEventListener('focusout', function (e) {
if (!nav.contains(e.relatedTarget)) hideFocusDropdown();
});
nav.addEventListener('keydown', function (e) {
if (!isDesktop()) return;
var item = topItem(e.target);
var sub = dropdownOf(item);
if (!sub) return;
var down = e.key === 'ArrowDown' || e.key === 'Down';
var up = e.key === 'ArrowUp' || e.key === 'Up';
var links = sub.querySelectorAll('a[href]');
var to = null;
if (e.target === item.firstElementChild) {
if (!down && !(placeholderLink(item) && isActivationKey(e))) return;
showFocusDropdown(sub);
to = links[0];
} else if (down || up) {
var at = Array.prototype.indexOf.call(links, e.target);
if (at === -1) return;
to = links[at + (down ? 1 : -1)] || (up ? item.firstElementChild : null);
} else {
return;
}
e.preventDefault();
if (to) to.focus();
});
nav.addEventListener('mouseover', function (e) {
if (!focusOpened || !isDesktop()) return;
var item = topItem(e.target);
if (item && item !== focusOpened.parentNode) hideFocusDropdown();
});
var ddItems = nav.querySelectorAll('.classynav > ul > li');
for (i = 0; i < ddItems.length; i++) {
if (!dropdownOf(ddItems[i])) continue;
ddItems[i].addEventListener('mouseenter', function () {
setExpanded(this, true);
});
ddItems[i].addEventListener('mouseleave', function () {
this.classList.remove('kr-dd-dismissed');
setExpanded(this, focusOpened === dropdownOf(this));
});
}
function escapeDropdowns() {
if (focusOpened) {
var item = focusOpened.parentNode;
var link = item.firstElementChild;
var inside = focusOpened.contains(document.activeElement);
hideFocusDropdown();
if (link && inside) link.focus();
}
var hovered = nav.querySelector('.classynav > ul > li:hover');
if (hovered && dropdownOf(hovered)) {
hovered.classList.add('kr-dd-dismissed');
setExpanded(hovered, false);
}
}
var wasDesktop = null;
function applyBreakpoint() {
var desktop = window.innerWidth > NAV_BREAKPOINT;
container.classList.toggle('breakpoint-on', !desktop);
container.classList.toggle('breakpoint-off', desktop);
if (wasDesktop === desktop) return;
wasDesktop = desktop;
if (desktop) {
setMenu(false, { returnFocus: false });
closeAllSubmenus();
} else {
hideFocusDropdown();
}
applyRowRoles(desktop);
}
applyBreakpoint();
window.addEventListener('resize', throttled(applyBreakpoint));
window.krNavMenu = {
open: function () { if (!isDesktop()) setMenu(true); },
close: function (opts) { setMenu(false, opts); },
isOpen: isOpen
};
}
window.krInitNav = initNav;
function initSticky() {
var header = null;
function apply() {
if (!header || !header.isConnected) {
header = document.querySelector('.main-header-area');
}
if (!header) return;
header.classList.toggle('sticky', window.pageYOffset > 0);
}
apply();
window.addEventListener('scroll', throttled(apply), { passive: true });
}
function initParallax(root) {
var items = (root || document).querySelectorAll('.jarallax');
if (!items.length || reduceMotion) return;
var layers = [];
for (var i = 0; i < items.length; i++) {
var el = items[i];
if (el.getAttribute('data-kr-parallax') === '1') continue;
var image = window.getComputedStyle(el).backgroundImage;
if (!image || image === 'none') continue;
el.setAttribute('data-kr-parallax', '1');
var clip = document.createElement('div');
clip.className = 'kr-parallax-clip';
clip.setAttribute('aria-hidden', 'true');
clip.style.cssText = 'position:absolute;top:0;left:0;width:100%;' +
'height:100%;overflow:hidden;pointer-events:none;z-index:-100;';
var img = document.createElement('div');
img.style.cssText = 'position:absolute;top:0;left:0;width:100%;' +
'background-position:50% 50%;background-size:cover;' +
'background-repeat:no-repeat;will-change:transform;';
img.style.backgroundImage = image;
clip.appendChild(img);
el.appendChild(clip);
layers.push({ el: el, img: img });
}
if (!layers.length) return;
function apply() {
var wndH = window.innerHeight;
for (var j = 0; j < layers.length; j++) {
var el = layers[j].el;
var img = layers[j].img;
var rect = el.getBoundingClientRect();
if (rect.bottom < 0 || rect.top > wndH) continue;
var height = rect.height + (wndH - rect.height) * (1 - PARALLAX_SPEED);
var top = rect.top * PARALLAX_SPEED;
top = Math.min(top, Math.max(rect.top, 0));
top = Math.max(top, Math.min(rect.bottom, wndH) - height);
img.style.height = height + 'px';
img.style.transform =
'translate3d(0, ' + (top - rect.top) + 'px, 0)';
}
}
apply();
var onChange = throttled(apply);
window.addEventListener('scroll', onChange, { passive: true });
window.addEventListener('resize', onChange);
window.addEventListener('load', apply);
}
var SCROLL_INTENT = 24;
function initScrollUp() {
if (document.getElementById('scrollUp')) return;
var btn = document.createElement('a');
btn.id = 'scrollUp';
btn.className = 'kr-offstage';
btn.href = '#top';
btn.setAttribute('aria-label', 'Scroll to top');
btn.innerHTML = '<i class="arrow_carrot-up" aria-hidden="true"></i>';
document.body.appendChild(btn);
var lastY = window.pageYOffset;
var travel = 0;
function show(want) {
btn.classList.toggle('is-visible', want);
}
function held() {
if (document.activeElement !== btn) return false;
try {
return btn.matches(':focus-visible');
} catch (err) {
return true;
}
}
function apply() {
var y = window.pageYOffset;
var dy = y - lastY;
lastY = y;
if (y <= SCROLLUP_AT) {
travel = 0;
show(false);
return;
}
if (!dy) return;
travel = (dy < 0) === (travel < 0) ? travel + dy : dy;
if (travel <= -SCROLL_INTENT) {
show(true);
} else if (travel >= SCROLL_INTENT && !held()) {
show(false);
}
}
btn.addEventListener('click', function (e) {
e.preventDefault();
try {
window.scrollTo({
top: 0,
behavior: reduceMotion ? 'auto' : 'smooth'
});
} catch (err) {
window.scrollTo(0, 0);
}
});
apply();
window.addEventListener('scroll', throttled(apply), { passive: true });
}
function initHashGuard() {
document.addEventListener('click', function (e) {
var a = e.target && e.target.closest ? e.target.closest('a[href="#"]') : null;
if (a) e.preventDefault();
});
}
initHashGuard();
initSticky();
ready(function () {
initNav();
initParallax();
initScrollUp();
});
}());
