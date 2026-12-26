/* js/kr-map.js without its comments (.github/scripts/minify_js.py). Read that one. */
var KR_MAP_TILES = {
light: {
url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
attribution: 'Tiles &copy; <a href="https://www.esri.com/">Esri</a> &mdash; Esri, HERE, Garmin, &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
},
dark: {
url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
attribution: 'Tiles &copy; <a href="https://www.esri.com/">Esri</a> &mdash; Esri, HERE, Garmin, &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
}
};
function krMapTiles(map) {
var current = null;
function apply() {
var theme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
if (current) map.removeLayer(current);
current = L.tileLayer(KR_MAP_TILES[theme].url, {
attribution: KR_MAP_TILES[theme].attribution,
maxZoom: 16
}).addTo(map);
}
apply();
document.addEventListener('click', function (e) {
if (e.target.closest && e.target.closest('#theme-toggle')) setTimeout(apply, 60);
});
if ('MutationObserver' in window) {
var last = document.documentElement.getAttribute('data-theme');
new MutationObserver(function () {
var now = document.documentElement.getAttribute('data-theme');
if (now !== last) { last = now; apply(); }
}).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}
return { refresh: apply };
}
