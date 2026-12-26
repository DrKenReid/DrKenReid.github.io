/**
 * prism-loader.js
 *
 * Lazy-loads Prism.js (tomorrow theme) plus any requested language plugins,
 * then calls Prism.highlightAll().
 *
 * Usage:
 *   loadPrism(['python']);          // highlight Python blocks
 *   loadPrism(['python', 'bash']);  // multiple languages
 *   loadPrism();                    // core only (markup / CSS / JS)
 *
 * Safe to call multiple times: loads once, re-highlights on repeat calls.
 *
 * Every file carries the integrity hash of the release named in CDN, so a
 * browser refuses a copy that is not that release. A language with no hash
 * here is left plain: add its line to INTEGRITY to highlight it
 * (tests/test_third_party.py fails for a published post that needs one).
 */
(function (global) {
  var state = 0; // 0 = idle, 1 = loading, 2 = ready
  var CDN = 'https://cdn.jsdelivr.net/npm/prismjs@1.29.0/';
  var INTEGRITY = {
    'themes/prism-tomorrow.css': 'sha384-RCpAEDK2BSI4uVvV9kefzLdwlNUNZkCZJdOE2LkEa3jtLRcv2YrEVSbM4vwbCCW2',
    'prism.min.js': 'sha384-BGaNxfftg+9+TtC098wxawPFVEUpKYvaiCgbB0iqAMjK/4jDdmUY+oGxrPNvnXEf',
    'components/prism-bash.min.js': 'sha384-9WmlN8ABpoFSSHvBGGjhvB3E/D8UkNB9HpLJjBQFC2VSQsM1odiQDv4NbEo+7l15',
    'components/prism-c.min.js': 'sha384-gaD4ncierlmWk42Z3BmTp37/z+Dqt8V4Wf74UjTvFeo+M+SgnEI6Ysd98pWhksQv',
    'components/prism-java.min.js': 'sha384-DioAMZB4yk91W6LuFit5wJDh8c5Ov09f/MBvja94y0PodMqTpTZeBeejqpRUru7D',
    'components/prism-json.min.js': 'sha384-RhrmFFMb0ZCHImjFMpR/UE3VEtIVTCtNrtKQqXCzqXZNJala02N3UbVhi+qzw3CY',
    'components/prism-latex.min.js': 'sha384-0nsIVNQ4g9RGWsgDQrcaGu8y08audiWEfgtByjEnR6SqWp9MnaG28GHu7IB3xNQO',
    'components/prism-python.min.js': 'sha384-WJdEkJKrbsqw0evQ4GB6mlsKe5cGTxBOw4KAEIa52ZLB7DDpliGkwdme/HMa5n1m',
    'components/prism-r.min.js': 'sha384-a0dW6ZXBBtsBzzpPHKLx+AdpKmRJXfTGeCGNpzDA83/BoZoTUknyIAwMDuOTBfkS',
    'components/prism-sql.min.js': 'sha384-/MKWdycCDliku23mP5sYXbZNuXrzgmQO/jsVxwPFn99dVOaXRyKsqDjarqpueGAp',
    'components/prism-typescript.min.js': 'sha384-PeOqKNW/piETaCg8rqKFy+Pm6KEk7e36/5YZE5XO/OaFdO+/Aw3O8qZ9qDPKVUgx',
    'components/prism-yaml.min.js': 'sha384-AKAiycghK0jDCjD+aavMHzDkLzRR7Yzcwh3+xL/295cvyVMe+cxQfyQC8xxGGcI8'
  };

  // Gives a <link> or <script> its address, and its hash with it.
  function point(el, file) {
    el.integrity = INTEGRITY[file];
    el.crossOrigin = 'anonymous';
    el[el.tagName === 'LINK' ? 'href' : 'src'] = CDN + file;
  }

  // Inject a one-time style so Prism's pre sits flush inside a
  // <details class="code-example">, where the summary bar above it supplies
  // the frame. Scoped to that wrapper on purpose: unscoped, the !important
  // reached every highlighted block on the page, so a standalone listing
  // lost the rounded corners and spacing .blog-post pre gives it.
  (function () {
    var s = document.createElement('style');
    s.textContent = '.code-example pre[class*="language-"]{margin:0!important;border-radius:0!important;}';
    document.head.appendChild(s);
  }());

  global.loadPrism = function (languages) {
    if (state === 2) {
      window.Prism && Prism.highlightAll();
      return;
    }
    if (state === 1) return;
    state = 1;

    var css = document.createElement('link');
    css.rel = 'stylesheet';
    point(css, 'themes/prism-tomorrow.css');
    document.head.appendChild(css);

    var core = document.createElement('script');
    core.setAttribute('data-manual', ''); // prevent auto-run before plugins load
    point(core, 'prism.min.js');
    core.onload = function () {
      var queue = (languages || []).slice();
      function next() {
        if (!queue.length) {
          state = 2;
          Prism.highlightAll();
          return;
        }
        var file = 'components/prism-' + queue.shift() + '.min.js';
        if (!INTEGRITY[file]) { next(); return; }
        var s = document.createElement('script');
        point(s, file);
        s.onload = next;
        s.onerror = next; // skip unknown languages gracefully
        document.head.appendChild(s);
      }
      next();
    };
    document.head.appendChild(core);
  };
}(window));
