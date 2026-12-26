/**
 * hero-evolve.js: the homepage hero's headline paints itself.
 *
 * A (1+1) evolution strategy: hold one candidate picture made of
 * translucent triangles, mutate a copy, keep the copy only if it matches
 * the target better, repeat. The target is the words "Hi, I'm Ken."
 * (or a season's own, such as "Boo.") rendered offscreen, so the
 * headline emerges out of noise rather than being drawn. Same family of algorithm as the Evolution, Live post, cut
 * down to something that belongs in a hero: no controls, no population
 * grid, no chart.
 *
 * Four things keep it cheap enough to sit on the homepage:
 *   - fitness is scored on a 176x48 grid of brightness, never on the
 *     display canvas, and a mutation moves one triangle, so only the patch
 *     that triangle covered or covers now is worked out again (makeSearch).
 *     Drawing all 78 and reading every pixel back for each mutation held a
 *     slow phone's main thread for about twenty-five seconds.
 *   - a frame spends at most FRAME_MS on the search, whatever the machine,
 *     so a tap or a scroll never waits for it. A fast one is held to
 *     EVALS_PER_MS, so there is still something to watch.
 *   - the display canvas is only repainted when a mutation is accepted
 *   - the loop does no work at all while the canvas is off screen, and
 *     idles once it stops improving, restarting only when the canvas
 *     comes back into view
 *
 * Accessibility: the real heading is in the DOM as visually-hidden text,
 * the canvas is aria-hidden decoration, and prefers-reduced-motion skips
 * the search entirely and draws the words as type instead. The homepage
 * caption says so in its reduced-motion wording (.kr-for-still), chosen
 * by the same media query in CSS, so it never calls type triangles.
 *
 * The caption's triangle count is written from SHAPES into every
 * [data-kr-evolve-shapes], so the page cannot state a number the canvas
 * does not draw (it once said a hundred and ten while this drew 78).
 *
 * Where the words end. A canvas inside a .kr-hero-title gets that
 * element's --kr-evolve-end and --kr-evolve-top (percentages of the
 * canvas) set to the right edge and the top of the drawn words, so the
 * homepage's small "?" link (.kr-hero-help) sits at the end of the
 * headline whatever the words are ("Hi, I'm Ken.", or a season's).
 */
(function () {
    'use strict';

    var SHAPES = 78;
    var FIT_W = 176;              // fitness resolution, not display resolution
    var FIT_H = 48;
    var FRAME_MS = 4;             // of each frame, at most, spent searching
    var EVALS_PER_MS = 12;        // of time passed, at most: the pace on a fast machine
    var CLOCK_EVERY = 8;          // evaluations between looks at the clock
    var STALL_LIMIT = 1800;       // evaluations with no improvement = converged
    var MAX_EVALS = 80000;        // a run ends here: what is left to gain cannot be seen
    var TRANSPLANTS = 0.1;        // share of mutations that replant a triangle
    var REPLAY_DELAY = 420;       // ms on screen before restarting
    // A season (krSeason() in shared-components.js) can swap the words
    // and the ramp: "Boo." in pumpkin and violet at Halloween. The hidden
    // heading keeps the greeting either way.
    var SEASON = typeof krSeason === 'function' ? krSeason() : null;
    var TEXT = (SEASON && SEASON.heroText) || "Hi, I'm Ken.";

    // Endpoints of --kr-photo-gradient. Colour is not evolved, only mixed
    // along this ramp, which keeps the result on-palette and drops three
    // dimensions out of the search.
    var RAMP = (SEASON && SEASON.heroRamp) || [[255, 150, 150], [255, 232, 158]];

    function mix(t) {
        return [
            Math.round(RAMP[0][0] + (RAMP[1][0] - RAMP[0][0]) * t),
            Math.round(RAMP[0][1] + (RAMP[1][1] - RAMP[0][1]) * t),
            Math.round(RAMP[0][2] + (RAMP[1][2] - RAMP[0][2]) * t)
        ];
    }

    function rand(a, b) { return a + Math.random() * (b - a); }

    function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }

    /** Target luminance, plus the coordinates of the ink in it. */
    function buildTarget() {
        var c = document.createElement('canvas');
        c.width = FIT_W;
        c.height = FIT_H;
        var x = c.getContext('2d', { willReadFrequently: true });
        x.fillStyle = '#000';
        x.fillRect(0, 0, FIT_W, FIT_H);
        x.fillStyle = '#fff';
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        // Shrink to fit rather than trusting one size across font stacks.
        var size = 40;
        do {
            x.font = '700 ' + size + 'px Poppins, sans-serif';
            if (x.measureText(TEXT).width <= FIT_W - 10) break;
            size -= 1;
        } while (size > 8);
        x.fillText(TEXT, FIT_W / 2, FIT_H / 2 + 1);
        var m = x.measureText(TEXT);

        var d = x.getImageData(0, 0, FIT_W, FIT_H).data;
        var target = new Float32Array(FIT_W * FIT_H);
        var ink = [];
        for (var i = 0, px = 0; i < d.length; i += 4, px++) {
            var v = (d[i] * 0.2126 + d[i + 1] * 0.7152 + d[i + 2] * 0.0722) / 255;
            target[px] = v;
            if (v > 0.5) ink.push([(px % FIT_W) / FIT_W, Math.floor(px / FIT_W) / FIT_H]);
        }
        return {
            lum: target,
            ink: ink,
            // The words' right edge and top, as fractions of the canvas.
            end: (FIT_W / 2 + (m.actualBoundingBoxRight || m.width / 2)) / FIT_W,
            top: (FIT_H / 2 + 1 - (m.actualBoundingBoxAscent || size * 0.36)) / FIT_H
        };
    }

    /** Tells a .kr-hero-title around the canvas where the words end. */
    function markWords(canvas, end, top) {
        var holder = canvas.parentElement;
        if (!holder || !holder.classList.contains('kr-hero-title')) return;
        holder.style.setProperty('--kr-evolve-end', (Math.min(1, end) * 100).toFixed(1) + '%');
        holder.style.setProperty('--kr-evolve-top', (Math.max(0, top) * 100).toFixed(1) + '%');
    }

    function randomShape(ink) {
        // Land near a lit pixel of the target, not on it. Seeding exactly on
        // the ink converges so fast that the first painted frame already
        // reads, and the headline appears rather than arriving. The jitter
        // buys back a second of visible sharpening without giving up the
        // speed: the search still starts in the right neighbourhood.
        var seed = ink && ink.length ? ink[(Math.random() * ink.length) | 0] : null;
        var cx = seed ? clamp01(seed[0] + rand(-0.07, 0.07)) : Math.random();
        var cy = seed ? clamp01(seed[1] + rand(-0.18, 0.18)) : Math.random();
        var s = rand(0.03, 0.12);
        return {
            x: [clamp01(cx + rand(-s, s)), clamp01(cx + rand(-s, s)), clamp01(cx + rand(-s, s))],
            y: [clamp01(cy + rand(-s, s)), clamp01(cy + rand(-s, s)), clamp01(cy + rand(-s, s))],
            t: Math.random(),
            a: rand(0.15, 0.5)
        };
    }

    function cloneShape(s) {
        return { x: s.x.slice(), y: s.y.slice(), t: s.t, a: s.a };
    }

    /** The brightness (0 to 1) of the ramp at `t`. */
    function brightness(t) {
        var c = mix(t);
        return (c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722) / 255;
    }

    /**
     * The search's state over a FIT_W x FIT_H grid: what the genome looks
     * like in brightness, and the squared error against `target`. Shapes
     * are composited over black in order, as a canvas does it, with an
     * edge pixel covered in proportion to how far inside the edge it is.
     *
     *   reset(genome)       draw everything, and score it
     *   attempt(i, shape)   the error if shape i became `shape`
     *   keep()              make the last attempt the genome
     *   dimmest()           a pixel where the picture is furthest out
     */
    function makeSearch(target) {
        var N = FIT_W * FIT_H;
        var lum = new Float32Array(N);
        var patch = new Float32Array(N);
        var genome = [], drawn = [], error = 0;
        var tried = null;

        // What compositing needs of a shape: its three edges as
        // a*x + b*y + c (positive inside, in pixels), its box, its paint.
        function prepare(s) {
            var x0 = s.x[0] * FIT_W, y0 = s.y[0] * FIT_H;
            var x1 = s.x[1] * FIT_W, y1 = s.y[1] * FIT_H;
            var x2 = s.x[2] * FIT_W, y2 = s.y[2] * FIT_H;
            if ((x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0) < 0) {
                var t = x1; x1 = x2; x2 = t;
                t = y1; y1 = y2; y2 = t;
            }
            function edge(ax, ay, bx, by) {
                var a = ay - by, b = bx - ax, len = Math.sqrt(a * a + b * b) || 1;
                return [a / len, b / len, -(a * ax + b * ay) / len];
            }
            return {
                e: edge(x0, y0, x1, y1).concat(edge(x1, y1, x2, y2), edge(x2, y2, x0, y0)),
                l: Math.max(0, Math.floor(Math.min(x0, x1, x2) - 0.5)),
                r: Math.min(FIT_W - 1, Math.ceil(Math.max(x0, x1, x2) + 0.5)),
                t: Math.max(0, Math.floor(Math.min(y0, y1, y2) - 0.5)),
                b: Math.min(FIT_H - 1, Math.ceil(Math.max(y0, y1, y2) + 0.5)),
                a: s.a,
                v: brightness(s.t)
            };
        }

        /** Composites shape `d` into `buf`, inside the box l..r, t..b. */
        function lay(d, buf, l, r, t, b) {
            if (d.l > l) l = d.l;
            if (d.r < r) r = d.r;
            if (d.t > t) t = d.t;
            if (d.b < b) b = d.b;
            if (l > r || t > b) return;
            var e = d.e, a = d.a, v = d.v;
            for (var y = t; y <= b; y++) {
                var py = y + 0.5;
                var k0 = e[1] * py + e[2] + 0.5, k1 = e[4] * py + e[5] + 0.5, k2 = e[7] * py + e[8] + 0.5;
                var row = y * FIT_W;
                for (var x = l; x <= r; x++) {
                    var px = x + 0.5;
                    var c = e[0] * px + k0, d1 = e[3] * px + k1, d2 = e[6] * px + k2;
                    if (d1 < c) c = d1;
                    if (d2 < c) c = d2;
                    if (c <= 0) continue;
                    c = c < 1 ? c * a : a;
                    buf[row + x] += (v - buf[row + x]) * c;
                }
            }
        }

        function reset(g) {
            genome = g;
            drawn = g.map(prepare);
            lum.fill(0);
            drawn.forEach(function (d) { lay(d, lum, 0, FIT_W - 1, 0, FIT_H - 1); });
            error = 0;
            for (var i = 0; i < N; i++) error += (lum[i] - target[i]) * (lum[i] - target[i]);
            return error;
        }

        function attempt(at, shape) {
            var was = drawn[at], now = prepare(shape);
            var l = Math.min(was.l, now.l), r = Math.max(was.r, now.r);
            var t = Math.min(was.t, now.t), b = Math.max(was.b, now.b);
            var x, y, row;
            for (y = t; y <= b; y++) patch.fill(0, y * FIT_W + l, y * FIT_W + r + 1);
            for (var i = 0; i < drawn.length; i++) lay(i === at ? now : drawn[i], patch, l, r, t, b);
            var change = 0;
            for (y = t; y <= b; y++) {
                row = y * FIT_W;
                for (x = row + l; x <= row + r; x++) {
                    var p = patch[x] - target[x], q = lum[x] - target[x];
                    change += p * p - q * q;
                }
            }
            tried = { at: at, shape: shape, drawn: now, l: l, r: r, t: t, b: b, error: error + change };
            return tried.error;
        }

        function keep() {
            for (var y = tried.t; y <= tried.b; y++) {
                var from = y * FIT_W + tried.l, to = y * FIT_W + tried.r + 1;
                lum.set(patch.subarray(from, to), from);
            }
            genome[tried.at] = tried.shape;
            drawn[tried.at] = tried.drawn;
            error = tried.error;
        }

        /** Of a few pixels at random, the one that most needs light, as
            fractions of the grid. */
        function dimmest() {
            var best = -2, at = 0;
            for (var i = 0; i < 24; i++) {
                var p = (Math.random() * N) | 0;
                if (target[p] - lum[p] > best) { best = target[p] - lum[p]; at = p; }
            }
            return [(at % FIT_W) / FIT_W, Math.floor(at / FIT_W) / FIT_H];
        }

        return { reset: reset, attempt: attempt, keep: keep, dimmest: dimmest };
    }

    function paint(genome, ctx, w, h) {
        ctx.clearRect(0, 0, w, h);
        for (var i = 0; i < genome.length; i++) {
            var s = genome[i];
            var c = mix(s.t);
            ctx.fillStyle = 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + s.a + ')';
            ctx.beginPath();
            ctx.moveTo(s.x[0] * w, s.y[0] * h);
            ctx.lineTo(s.x[1] * w, s.y[1] * h);
            ctx.lineTo(s.x[2] * w, s.y[2] * h);
            ctx.closePath();
            ctx.fill();
        }
    }

    /** A changed copy of one shape: a corner moved, or its opacity or its
        place on the ramp nudged. */
    function mutate(shape, scale) {
        var s = cloneShape(shape);
        var roll = Math.random();
        if (roll < 0.6) {
            var v = (Math.random() * 3) | 0;
            s.x[v] = clamp01(s.x[v] + rand(-0.09, 0.09) * scale);
            s.y[v] = clamp01(s.y[v] + rand(-0.16, 0.16) * scale);
        } else if (roll < 0.85) {
            s.a = Math.min(0.72, Math.max(0.02, s.a + rand(-0.09, 0.09) * scale));
        } else {
            s.t = clamp01(s.t + rand(-0.25, 0.25) * scale);
        }
        return s;
    }

    /** A small new shape where the picture most needs one. A triangle that
        settled somewhere useless could only creep away from it, and left a
        letter short: now and then one is offered a fresh start instead. */
    function transplant(spot) {
        var s = randomShape([spot]);
        s.a = rand(0.4, 0.7);
        return s;
    }

    /* Coarse moves while progress is easy, fine ones once it is not. */
    function stepScale(stalled) {
        var t = stalled / STALL_LIMIT;
        return Math.max(0.16, 1 - t * 0.92);
    }

    function start(canvas) {
        if (canvas.dataset.krEvolving === '1') return;
        canvas.dataset.krEvolving = '1';

        var view = canvas.getContext('2d');
        var built = buildTarget();
        var search = makeSearch(built.lum);
        markWords(canvas, built.end, built.top);
        var genome = [];

        function seedGenome() {
            var g = [];
            for (var i = 0; i < SHAPES; i++) g.push(randomShape(built.ink));
            return g;
        }
        genome = seedGenome();

        function sizeView() {
            var dpr = Math.min(window.devicePixelRatio || 1, 2);
            var rect = canvas.getBoundingClientRect();
            if (!rect.width) return false;
            canvas.width = Math.round(rect.width * dpr);
            canvas.height = Math.round(rect.height * dpr);
            return true;
        }

        function repaint() {
            if (canvas.width) paint(genome, view, canvas.width, canvas.height);
        }

        /** The words as type, in the same gradient the triangles mix from. */
        function paintStatic() {
            if (!canvas.width) return;
            var w = canvas.width, h = canvas.height;
            view.clearRect(0, 0, w, h);
            var g = view.createLinearGradient(0, 0, w, 0);
            g.addColorStop(0, 'rgb(' + RAMP[0].join(',') + ')');
            g.addColorStop(1, 'rgb(' + RAMP[1].join(',') + ')');
            view.fillStyle = g;
            view.textAlign = 'center';
            view.textBaseline = 'middle';
            var size = Math.round(h * 0.55);
            do {
                view.font = '700 ' + size + 'px Poppins, sans-serif';
                if (view.measureText(TEXT).width <= w * 0.96) break;
                size -= 2;
            } while (size > 10);
            view.fillText(TEXT, w / 2, h / 2);
            var m = view.measureText(TEXT);
            markWords(canvas, (w / 2 + (m.actualBoundingBoxRight || m.width / 2)) / w,
                (h / 2 - (m.actualBoundingBoxAscent || size * 0.36)) / h);
        }

        sizeView();
        var best = search.reset(genome);
        repaint();

        var reduced = window.matchMedia &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reduced) {
            // Draw the destination and stop. Running the search to
            // convergence here instead would mean tens of thousands of
            // evaluations on the main thread before first paint, which is
            // a frozen tab, not a considerate one.
            paintStatic();
            return;
        }

        var stalled = 0;
        var dirty = false;
        var wasActive = false;
        var replayAt = 0;
        var lastFrame = 0;
        var spent = 0;            // evaluations in this run

        function restart() {
            genome = seedGenome();
            best = search.reset(genome);
            stalled = 0;
            spent = 0;
            lastFrame = 0;
            repaint();
        }

        // Run only while the canvas is on screen (the homepage hero, and
        // the post about this script), so arriving at it builds the
        // headline in front of the reader.
        var onScreen = true;
        if ('IntersectionObserver' in window) {
            onScreen = false;
            new IntersectionObserver(function (entries) {
                onScreen = entries[entries.length - 1].isIntersecting;
            }, { threshold: 0.5 }).observe(canvas);
        }

        function active() {
            return onScreen;
        }

        function step() {
            var on = active();

            // Arriving at it restarts the search, so the headline is
            // built in front of whoever is looking at it rather than being
            // already finished from a previous pass.
            if (on && !wasActive) replayAt = performance.now() + REPLAY_DELAY;
            wasActive = on;

            if (!on) {
                requestAnimationFrame(step);  // off screen: spend nothing
                return;
            }
            if (replayAt) {
                if (performance.now() < replayAt) {
                    requestAnimationFrame(step);
                    return;
                }
                replayAt = 0;
                restart();
            }
            if (stalled > STALL_LIMIT || spent > MAX_EVALS) {
                requestAnimationFrame(step);  // settled: wait for the next visit
                return;
            }
            var scale = stepScale(stalled);
            var began = performance.now();
            var allowed = Math.min(50, lastFrame ? began - lastFrame : 16) * EVALS_PER_MS;
            lastFrame = began;
            for (var e = 0; e < allowed; e++) {
                if (e % CLOCK_EVERY === 0 && performance.now() - began > FRAME_MS) break;
                var at = (Math.random() * SHAPES) | 0;
                var shape = Math.random() < TRANSPLANTS ? transplant(search.dimmest()) : mutate(genome[at], scale);
                var err = search.attempt(at, shape);
                spent++;
                if (err < best) {
                    best = err;
                    search.keep();
                    stalled = 0;
                    dirty = true;
                } else {
                    stalled++;
                }
            }
            if (dirty) { repaint(); dirty = false; }
            requestAnimationFrame(step);
        }

        var resizeTimer;
        window.addEventListener('resize', function () {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(function () {
                if (sizeView()) repaint();
            }, 200);
        });

        requestAnimationFrame(step);
    }

    /* The count in the caption, straight away: it does not wait on the
       font, and the markup already holds the same number for a reader
       without script. */
    Array.prototype.forEach.call(document.querySelectorAll('[data-kr-evolve-shapes]'), function (el) {
        el.textContent = String(SHAPES);
    });

    function init() {
        var canvases = document.querySelectorAll('.kr-hero-evolve');
        if (!canvases.length) return;
        // Every canvas on the page gets its own run.
        Array.prototype.forEach.call(canvases, function (c) { start(c); });
    }

    // Poppins decides the target's shape, so wait for it where we can.
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(init).catch(init);
    } else if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
}());
