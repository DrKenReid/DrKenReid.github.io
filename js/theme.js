/**
 * theme.js: the site-wide dark/light mode toggle.
 *
 * Responsibilities:
 *   - Read stored preference from localStorage on DOMContentLoaded
 *   - With no stored preference, follow the system: light when the system
 *     says prefers-color-scheme: light, dark otherwise, and keep following
 *     a live change of that setting until the reader picks a theme
 *   - Apply data-theme="dark"|"light" to <html>
 *   - Keep the #theme-toggle button's label on the action it performs
 *   - Persist choice across page loads
 *
 * The button is named by what it does ("Switch to light mode") and has no
 * aria-pressed. A toggle button carries one or the other, never both: a
 * label that changes with the state plus a pressed state is heard as
 * "Switch to light mode, toggle button, pressed", which asks the reader to
 * work out whether pressed means light or dark. Its sun and moon glyphs
 * are inline SVG in the markup (shared-components.js, KR_THEME_ICONS),
 * swapped by CSS on data-theme, so nothing here touches its contents.
 *
 * The switch itself is a circular reveal: the new theme washes across the
 * page from the button that was pressed, using the View Transitions API
 * (document.startViewTransition, same-document form). Where that is not
 * supported, or where the reader has asked for reduced motion, it falls
 * back to the older slow cross-fade driven by the .theme-switching class.
 *
 * Flash-of-wrong-theme (FODT) prevention is handled by a tiny inline
 * script injected into every page's <head> (THEME_BOOT in
 * generate_post_head.py), which makes the same choice: the stored value,
 * else the system's. The toggle stores the reader's choice, and from then
 * on the system setting is ignored.
 *
 * A switch reaches the site's other open tabs through the 'storage'
 * event, and a page restored from the back/forward cache (where the head
 * script does not run again) re-reads the stored choice on 'pageshow'.
 * Both apply it at once, with no reveal: nobody is watching that tab
 * switch.
 */
(function () {
  var STORAGE_KEY = 'kr-theme';
  var LIGHT_QUERY = '(prefers-color-scheme: light)';

  function stored() {
    try { return localStorage.getItem(STORAGE_KEY); } catch (e) { return null; }
  }

  // The system's theme: light when it asks for light, else dark.
  function systemTheme() {
    return window.matchMedia && window.matchMedia(LIGHT_QUERY).matches ? 'light' : 'dark';
  }

  // The reader's choice, else the system's.
  function chosen() {
    return stored() || systemTheme();
  }

  function save(t) {
    try { localStorage.setItem(STORAGE_KEY, t); } catch (e) {}
  }

  function apply(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    var dark = theme === 'dark';

    // Keep the browser UI (mobile address bar etc.) matching the page background.
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#1a1a1a' : '#faf7f2');

    var btn = document.getElementById('theme-toggle');
    if (!btn) return;
    var action = dark ? 'Switch to light mode' : 'Switch to dark mode';
    btn.removeAttribute('aria-pressed');
    btn.setAttribute('aria-label', action);
    btn.setAttribute('title', action);
  }

  function reducedMotion() {
    return window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  // The reader's choice (else the system's), applied only if the page is not
  // already showing it.
  function follow() {
    var t = chosen();
    if (document.documentElement.getAttribute('data-theme') !== t) apply(t);
  }

  // The system setting changed (the phone's evening mode, a laptop's
  // schedule). It only matters while the reader has not chosen.
  if (window.matchMedia) {
    var query = window.matchMedia(LIGHT_QUERY);
    var onSystemChange = function () { if (!stored()) follow(); };
    if (query.addEventListener) query.addEventListener('change', onSystemChange);
    else if (query.addListener) query.addListener(onSystemChange);
  }

  // Another tab switched (or cleared the key, which is the default again).
  window.addEventListener('storage', function (e) {
    if (e.key === STORAGE_KEY || e.key === null) follow();
  });

  window.addEventListener('pageshow', function (e) {
    if (e.persisted) follow();
  });

  /* The circle has to reach the farthest corner of the viewport from the
     button, whichever corner that is. */
  function revealRadius(x, y) {
    var w = window.innerWidth, h = window.innerHeight;
    return Math.hypot(Math.max(x, w - x), Math.max(y, h - y));
  }

  document.addEventListener('DOMContentLoaded', function () {
    apply(chosen());

    // Delegated, so it works although the button is injected after this runs.
    var switchTimer = null;
    document.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('#theme-toggle') : null;
      if (!btn) return;
      var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      save(next);

      var canReveal = typeof document.startViewTransition === 'function' && !reducedMotion();
      if (!canReveal) {
        // Cross-fade the swap (CSS scopes transitions to .theme-switching);
        // kept slow so the full-page luminance change is gentle on
        // photosensitive users
        document.documentElement.classList.add('theme-switching');
        if (switchTimer) clearTimeout(switchTimer);
        switchTimer = setTimeout(function () {
          document.documentElement.classList.remove('theme-switching');
        }, 1100);
        apply(next);
        return;
      }

      // Circle origin: the button's centre, in viewport pixels. Written to
      // custom properties so the CSS clip-path can read them.
      var r = btn.getBoundingClientRect();
      var x = r.left + r.width / 2;
      var y = r.top + r.height / 2;
      var root = document.documentElement;
      root.style.setProperty('--kr-reveal-x', x + 'px');
      root.style.setProperty('--kr-reveal-y', y + 'px');
      root.style.setProperty('--kr-reveal-r', revealRadius(x, y) + 'px');
      root.classList.add('kr-theme-reveal');

      var vt = document.startViewTransition(function () { apply(next); });
      vt.finished.catch(function () {}).then(function () {
        root.classList.remove('kr-theme-reveal');
      });
    });
  });
}());
