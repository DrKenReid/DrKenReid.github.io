/* js/analytics.js without its comments (.github/scripts/minify_js.py). Read that one. */
(function () {
'use strict';
var GA_ID = 'G-PQK9NRXC9D';
var IDLE_MS = 2000;
var GTAG_SRC = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
function inject() {
if (document.querySelector('script[src="' + GTAG_SRC + '"]')) return;
var script = document.createElement('script');
script.async = true;
script.src = GTAG_SRC;
document.head.appendChild(script);
}
function whenIdle() {
if ('requestIdleCallback' in window) {
window.requestIdleCallback(inject, { timeout: IDLE_MS });
} else {
window.setTimeout(inject, IDLE_MS);
}
}
function krAnalytics() {
if (typeof window.gtag === 'function') return;
window.dataLayer = window.dataLayer || [];
window.gtag = function () { window.dataLayer.push(arguments); };
window.gtag('js', new Date());
window.gtag('config', GA_ID);
if (document.readyState === 'complete') whenIdle();
else window.addEventListener('load', whenIdle, { once: true });
}
window.krAnalytics = krAnalytics;
krAnalytics();
}());
