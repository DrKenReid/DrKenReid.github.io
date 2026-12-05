/**
 * covers.js — one hover sketch per post.
 *
 * js/live-covers.js runs whatever is registered here over a card's cover
 * while it is hovered. Each sketch is a small picture of what the post is
 * about (a viewfinder hunting a stranger, a dam holding, dates snapping
 * into ISO order), a few dozen lines each, drawn with the shared helpers
 * so they all speak the same palette. The interactive posts' sketches
 * are miniatures of their demos and open the file.
 *
 * .github/scripts/check_live_covers.py fails the build when a post has
 * no sketch, so a new post needs one before it can ship. The helpers, the
 * factory's arguments and how to try a sketch by hand are in
 * .github/docs/COMPONENTS.md, "The hover sketch".
 *
 * Design notes: "Every Card Has a Sketch",
 * https://www.kenreid.co.uk/blog/every-card-has-a-sketch.html
 */
(function () {
    'use strict';
    if (!window.krLiveCovers) return;
    var H = window.krLiveCovers.helpers, def = window.krLiveCovers.define;
    var C = H.C, dot = H.dot, text = H.text, line = H.line, rect = H.rect, ease = H.ease;
    var makeLandscape = H.makeLandscape, TAU = H.TAU, phase = H.phase, alpha = H.alpha, clamp01 = H.clamp01;

    /* ------------------------------------------------ algorithm demos
       Miniatures of the interactive posts' own demos: ants laying
       pheromone, queens on a board, a roster ruined and rebuilt. */

    def('ant-colony-live', function (w, h, rnd) {
        var n = 12, nodes = [[w * 0.06, h * 0.5]];
        for (var i = 1; i < n - 1; i++) nodes.push([w * (0.15 + 0.7 * rnd()), h * (0.12 + 0.76 * rnd())]);
        nodes.push([w * 0.94, h * 0.5]);
        var edges = [], tau = {};
        for (var a = 0; a < n; a++) for (var b = a + 1; b < n; b++) {
            var d = Math.hypot(nodes[a][0] - nodes[b][0], nodes[a][1] - nodes[b][1]);
            if (d < w * 0.34) { edges.push([a, b, d]); tau[a + '-' + b] = 0.2; }
        }
        function adj(i) { return edges.filter(function (e) { return e[0] === i || e[1] === i; }); }
        var ants = [];
        for (var k = 0; k < 14; k++) ants.push({ at: 0, to: null, t: 0, fwd: true, path: [] });
        function key(a, b) { return a < b ? a + '-' + b : b + '-' + a; }
        return {
            step: function () {
                ants.forEach(function (ant) {
                    if (ant.to === null) {
                        var opts = adj(ant.at), sum = 0, ws = [];
                        opts.forEach(function (e) { var o = e[0] === ant.at ? e[1] : e[0];
                            var bias = ant.fwd ? (nodes[o][0] - nodes[ant.at][0]) / w + 0.5 : (nodes[ant.at][0] - nodes[o][0]) / w + 0.5;
                            var wgt = Math.pow(tau[key(ant.at, o)], 1.5) * Math.max(0.05, bias) / e[2]; ws.push([o, wgt]); sum += wgt; });
                        var r = rnd() * sum, pick = ws[ws.length - 1][0];
                        for (var i = 0; i < ws.length; i++) { r -= ws[i][1]; if (r <= 0) { pick = ws[i][0]; break; } }
                        ant.to = pick; ant.t = 0;
                    } else {
                        ant.t += 0.05;
                        if (ant.t >= 1) {
                            tau[key(ant.at, ant.to)] += 0.06;
                            ant.at = ant.to; ant.to = null;
                            if (ant.at === n - 1) ant.fwd = false; else if (ant.at === 0) ant.fwd = true;
                        }
                    }
                });
                Object.keys(tau).forEach(function (k) { tau[k] = Math.max(0.05, tau[k] * 0.992); });
            },
            draw: function (ctx) {
                edges.forEach(function (e) {
                    var t = Math.min(1, tau[key(e[0], e[1])]);
                    ctx.strokeStyle = 'rgba(255,232,158,' + (0.08 + 0.8 * t).toFixed(3) + ')';
                    ctx.lineWidth = 0.6 + 2.4 * t; ctx.beginPath();
                    ctx.moveTo(nodes[e[0]][0], nodes[e[0]][1]); ctx.lineTo(nodes[e[1]][0], nodes[e[1]][1]); ctx.stroke();
                });
                nodes.forEach(function (p, i) { dot(ctx, p[0], p[1], i === 0 || i === n - 1 ? 5 : 2.5, i === 0 ? C.green : i === n - 1 ? C.red : C.ink); });
                ants.forEach(function (ant) {
                    var p = nodes[ant.at], q = ant.to === null ? p : nodes[ant.to];
                    dot(ctx, p[0] + (q[0] - p[0]) * ant.t, p[1] + (q[1] - p[1]) * ant.t, 2, C.a);
                });
            }
        };
    });
    def('cma-es-live', function (w, h, rnd) {
        var L = makeLandscape(rnd), bg = L.shade(w, h);
        var m = [0.12 + rnd() * 0.2, 0.15 + rnd() * 0.7], sig = 0.22, ang = rnd() * 3.14, ratio = 1, samples = [], gen = 0;
        function sample() {
            samples = [];
            for (var i = 0; i < 24; i++) {
                var u = (rnd() + rnd() + rnd() - 1.5) * 1.6, v = (rnd() + rnd() + rnd() - 1.5) * 1.6 * ratio;
                var x = m[0] + sig * (u * Math.cos(ang) - v * Math.sin(ang)), y = m[1] + sig * (u * Math.sin(ang) + v * Math.cos(ang));
                samples.push([x, y, L.f(x, y)]);
            }
            samples.sort(function (a, b) { return a[2] - b[2]; });
        }
        sample();
        return {
            step: function () {
                gen++;
                if (gen % 6) return;
                var best = samples.slice(0, 8), mx = 0, my = 0;
                best.forEach(function (s) { mx += s[0]; my += s[1]; });
                mx /= best.length; my /= best.length;
                var dx = mx - m[0], dy = my - m[1];
                m = [m[0] + dx * 0.9, m[1] + dy * 0.9];
                ang = Math.atan2(dy, dx);
                ratio = Math.max(0.35, ratio * 0.97);
                sig = Math.max(0.025, sig * 0.93);
                if (sig <= 0.026 && rnd() < 0.05) { sig = 0.22; ratio = 1; m = [0.12 + rnd() * 0.2, 0.15 + rnd() * 0.7]; }
                sample();
            },
            draw: function (ctx) {
                ctx.drawImage(bg, 0, 0);
                ctx.save(); ctx.translate(m[0] * w, m[1] * h); ctx.rotate(ang);
                ctx.strokeStyle = C.b; ctx.lineWidth = 1.4; ctx.beginPath();
                ctx.ellipse(0, 0, sig * w * 1.6, sig * w * 1.6 * ratio, 0, 0, TAU); ctx.stroke();
                ctx.restore();
                samples.forEach(function (s, i) { dot(ctx, s[0] * w, s[1] * h, 2, i < 8 ? C.ink : C.blue); });
                dot(ctx, L.opt[0] * w, L.opt[1] * h, 3, C.red);
            }
        };
    });
    def('differential-evolution-live', function (w, h, rnd) {
        var L = makeLandscape(rnd), bg = L.shade(w, h), pop = [], vec = null;
        for (var i = 0; i < 22; i++) { var x = rnd(), y = rnd(); pop.push([x, y, L.f(x, y)]); }
        return {
            step: function () {
                for (var k = 0; k < 2; k++) {
                    var i = (rnd() * pop.length) | 0, a = pop[(rnd() * pop.length) | 0], b = pop[(rnd() * pop.length) | 0], c = pop[(rnd() * pop.length) | 0];
                    var tx = a[0] + 0.7 * (b[0] - c[0]), ty = a[1] + 0.7 * (b[1] - c[1]);
                    tx = Math.min(1, Math.max(0, tx)); ty = Math.min(1, Math.max(0, ty));
                    var tf = L.f(tx, ty);
                    vec = [b, c, [tx, ty]];
                    if (tf < pop[i][2]) pop[i] = [tx, ty, tf];
                }
                if (rnd() < 0.004) for (var j = 0; j < pop.length; j++) { var x = rnd(), y = rnd(); pop[j] = [x, y, L.f(x, y)]; }
            },
            draw: function (ctx) {
                ctx.drawImage(bg, 0, 0);
                if (vec) { ctx.strokeStyle = C.dim; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(vec[0][0] * w, vec[0][1] * h); ctx.lineTo(vec[1][0] * w, vec[1][1] * h); ctx.stroke(); dot(ctx, vec[2][0] * w, vec[2][1] * h, 2.5, C.b); }
                pop.forEach(function (p) { dot(ctx, p[0] * w, p[1] * h, 2.4, C.ink); });
                dot(ctx, L.opt[0] * w, L.opt[1] * h, 3, C.red);
            }
        };
    });
    def('evolution-live', function (w, h, rnd) {
        var FW = 40, FH = 40, fitC = document.createElement('canvas'); fitC.width = FW; fitC.height = FH;
        var fit = fitC.getContext('2d', { willReadFrequently: true });
        fit.fillStyle = '#000'; fit.fillRect(0, 0, FW, FH); fit.fillStyle = '#fff'; fit.font = '700 36px Poppins, sans-serif';
        fit.textAlign = 'center'; fit.textBaseline = 'middle'; fit.fillText('K', FW / 2, FH / 2 + 2);
        var td = fit.getImageData(0, 0, FW, FH).data, target = [];
        for (var i = 0; i < td.length; i += 4) target.push(td[i] / 255);
        function shape() { var cx = rnd(), cy = rnd(), s = 0.05 + rnd() * 0.25;
            return { x: [cx + (rnd() - 0.5) * s, cx + (rnd() - 0.5) * s, cx + (rnd() - 0.5) * s], y: [cy + (rnd() - 0.5) * s, cy + (rnd() - 0.5) * s, cy + (rnd() - 0.5) * s], a: 0.1 + rnd() * 0.4 }; }
        var genome = []; for (var g = 0; g < 26; g++) genome.push(shape());
        function paint(gn, ctx, W, H, fill) {
            ctx.clearRect(0, 0, W, H);
            gn.forEach(function (s) { ctx.fillStyle = fill(s.a); ctx.beginPath(); ctx.moveTo(s.x[0] * W, s.y[0] * H); ctx.lineTo(s.x[1] * W, s.y[1] * H); ctx.lineTo(s.x[2] * W, s.y[2] * H); ctx.closePath(); ctx.fill(); });
        }
        function score(gn) {
            paint(gn, fit, FW, FH, function (a) { return 'rgba(255,255,255,' + a + ')'; });
            var d = fit.getImageData(0, 0, FW, FH).data, e = 0;
            for (var i = 0, p = 0; i < d.length; i += 4, p++) { var v = d[i] / 255 * d[i + 3] / 255 - target[p]; e += v * v; }
            return e;
        }
        var best = score(genome), stalled = 0;
        return {
            step: function () {
                for (var k = 0; k < 14; k++) {
                    var cand = genome.map(function (s) { return { x: s.x.slice(), y: s.y.slice(), a: s.a }; });
                    var s = cand[(rnd() * cand.length) | 0], v = (rnd() * 3) | 0;
                    if (rnd() < 0.7) { s.x[v] += (rnd() - 0.5) * 0.12; s.y[v] += (rnd() - 0.5) * 0.12; } else s.a = Math.min(0.8, Math.max(0.05, s.a + (rnd() - 0.5) * 0.15));
                    var sc = score(cand);
                    if (sc < best) { best = sc; genome = cand; stalled = 0; } else stalled++;
                }
                if (stalled > 1500) { genome = []; for (var g = 0; g < 26; g++) genome.push(shape()); best = score(genome); stalled = 0; }
            },
            draw: function (ctx) {
                var side = Math.min(w, h) * 0.86, ox = (w - side) / 2, oy = (h - side) / 2;
                ctx.save(); ctx.translate(ox, oy);
                paint(genome, ctx, side, side, function (a) { return 'rgba(255,200,160,' + a + ')'; });
                ctx.restore();
            }
        };
    });
    def('factorio-live', function (w, h, rnd) {
        var cols = 22, rows = Math.max(8, Math.round(cols * h / w)), cw = w / cols, ch = h / rows;
        var start = [0, (rows / 2) | 0], goal = [cols - 1, (rows / 2) | 0], walls = {};
        for (var i = 0; i < cols * rows * 0.14; i++) { var x = 2 + ((rnd() * (cols - 4)) | 0), y = (rnd() * rows) | 0; walls[x + ',' + y] = 1; }
        // three walls across the middle row so the straight run is never open
        [5, 11, 17].forEach(function (x) { walls[x + ',' + start[1]] = 1; });
        var path = [start.slice()], done = 0, seen = {}, age = 0;
        function reset() { path = [start.slice()]; seen = {}; done = 0; age = 0; }
        return {
            step: function () {
                if (done) { if (++done > 70) reset(); return; }
                if (++age > 500) { reset(); return; }
                var c = path[path.length - 1], cands = [[1, 0], [0, 1], [0, -1], [-1, 0]].map(function (d) { return [c[0] + d[0], c[1] + d[1]]; })
                    .filter(function (p) { return p[0] >= 0 && p[0] < cols && p[1] >= 0 && p[1] < rows && !walls[p[0] + ',' + p[1]] && !seen[p[0] + ',' + p[1]]; });
                if (!cands.length) {
                    // dead end: rip up the last few belts and try another way from there
                    for (var b = 0; b < 3 && path.length > 1; b++) { var gone = path.pop(); delete seen[gone[0] + ',' + gone[1]]; }
                    seen[c[0] + ',' + c[1]] = 1;
                    return;
                }
                cands.sort(function (p, q) { return (Math.abs(p[0] - goal[0]) + Math.abs(p[1] - goal[1]) + rnd() * 2.5) - (Math.abs(q[0] - goal[0]) + Math.abs(q[1] - goal[1]) + rnd() * 2.5); });
                var n = cands[0]; seen[n[0] + ',' + n[1]] = 1; path.push(n);
                if (n[0] === goal[0] && n[1] === goal[1]) done = 1;
            },
            draw: function (ctx) {
                ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.lineWidth = 1;
                for (var x = 0; x <= cols; x++) { ctx.beginPath(); ctx.moveTo(x * cw, 0); ctx.lineTo(x * cw, h); ctx.stroke(); }
                for (var y = 0; y <= rows; y++) { ctx.beginPath(); ctx.moveTo(0, y * ch); ctx.lineTo(w, y * ch); ctx.stroke(); }
                ctx.fillStyle = 'rgba(255,255,255,0.18)';
                Object.keys(walls).forEach(function (k) { var p = k.split(','); ctx.fillRect(p[0] * cw + 1, p[1] * ch + 1, cw - 2, ch - 2); });
                // items ride the finished belt: a moving bright cell every four
                path.forEach(function (p, i) { var lit = done ? (i + (done >> 1)) % 4 === 0 : i === path.length - 1; ctx.fillStyle = lit ? C.b : 'rgba(255,232,158,0.55)'; ctx.fillRect(p[0] * cw + 2, p[1] * ch + 2, cw - 4, ch - 4); });
                ctx.fillStyle = C.green; ctx.fillRect(start[0] * cw + 1, start[1] * ch + 1, cw - 2, ch - 2);
                ctx.fillStyle = C.red; ctx.fillRect(goal[0] * cw + 1, goal[1] * ch + 1, cw - 2, ch - 2);
            }
        };
    });
    def('genetic-programming-live', function (w, h, rnd) {
        var A = 0.6 + rnd() * 0.5, B = 1.5 + rnd() * 2, P = rnd() * 6.28, Q = (rnd() - 0.5) * 0.6;
        function target(x) { return A * Math.sin(B * x + P) + Q * x; }
        var pts = []; for (var i = 0; i < 16; i++) { var x = -3 + 6 * (i + 0.5) / 16; pts.push([x, target(x)]); }
        var cand = [rnd(), rnd() * 3, rnd() * 6, 0], best = err(cand), stalled = 0;
        function model(c, x) { return c[0] * Math.sin(c[1] * x + c[2]) + c[3] * x; }
        function err(c) { var e = 0; pts.forEach(function (p) { var d = model(c, p[0]) - p[1]; e += d * d; }); return e; }
        function X(x) { return (x + 3) / 6 * w; } function Y(y) { return h / 2 - y * h * 0.22; }
        return {
            step: function () {
                for (var k = 0; k < 6; k++) {
                    var c = cand.slice(), i = (rnd() * 4) | 0; c[i] += (rnd() - 0.5) * (stalled > 300 ? 0.08 : 0.4);
                    var e = err(c); if (e < best) { best = e; cand = c; stalled = 0; } else stalled++;
                }
                if (stalled > 1200) { cand = [rnd(), rnd() * 3, rnd() * 6, 0]; best = err(cand); stalled = 0; }
            },
            draw: function (ctx) {
                ctx.strokeStyle = C.b; ctx.lineWidth = 1.8; ctx.beginPath();
                for (var px = 0; px <= w; px += 3) { var x = -3 + 6 * px / w, y = Y(model(cand, x)); px ? ctx.lineTo(px, y) : ctx.moveTo(px, y); }
                ctx.stroke();
                pts.forEach(function (p) { dot(ctx, X(p[0]), Y(p[1]), 3, C.ink); });
            }
        };
    });
    def('particle-swarm-live', function (w, h, rnd) {
        var L = makeLandscape(rnd), bg = L.shade(w, h), n = 40, ps = [], gb = null, gbf = Infinity, t = 0;
        for (var i = 0; i < n; i++) { var x = rnd(), y = rnd(); ps.push({ x: x, y: y, vx: 0, vy: 0, bx: x, by: y, bf: L.f(x, y) }); }
        return {
            step: function () {
                t++;
                ps.forEach(function (p) { var f = L.f(p.x, p.y); if (f < p.bf) { p.bf = f; p.bx = p.x; p.by = p.y; } if (f < gbf) { gbf = f; gb = [p.x, p.y]; } });
                ps.forEach(function (p) {
                    p.vx = 0.72 * p.vx + 0.9 * rnd() * (p.bx - p.x) * 0.06 + 1.1 * rnd() * (gb[0] - p.x) * 0.06;
                    p.vy = 0.72 * p.vy + 0.9 * rnd() * (p.by - p.y) * 0.06 + 1.1 * rnd() * (gb[1] - p.y) * 0.06;
                    p.x = Math.min(1, Math.max(0, p.x + p.vx)); p.y = Math.min(1, Math.max(0, p.y + p.vy));
                });
                if (t % 900 === 0) { gbf = Infinity; ps.forEach(function (p) { p.x = rnd(); p.y = rnd(); p.vx = p.vy = 0; p.bf = Infinity; }); }
            },
            draw: function (ctx) {
                ctx.drawImage(bg, 0, 0);
                ps.forEach(function (p) { ctx.strokeStyle = C.dim; ctx.beginPath(); ctx.moveTo(p.x * w, p.y * h); ctx.lineTo((p.x - p.vx * 4) * w, (p.y - p.vy * 4) * h); ctx.stroke(); dot(ctx, p.x * w, p.y * h, 2.2, C.ink); });
                if (gb) { ctx.strokeStyle = C.b; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(gb[0] * w, gb[1] * h, 7, 0, TAU); ctx.stroke(); }
                dot(ctx, L.opt[0] * w, L.opt[1] * h, 3, C.red);
            }
        };
    });
    def('ruin-and-recreate-live', function (w, h, rnd) {
        var rows = 12, cols = 14, cw = w / cols, ch = h / rows, SHIFT = ['rgba(255,255,255,0.06)', 'rgba(143,180,230,0.55)', 'rgba(125,211,165,0.55)', 'rgba(255,232,158,0.55)'];
        var grid = [], ruin = null, phase = 0;
        for (var r = 0; r < rows; r++) { grid.push([]); for (var c = 0; c < cols; c++) grid[r].push(rnd() < 0.3 ? 0 : 1 + ((rnd() * 3) | 0)); }
        return {
            step: function () {
                phase++;
                if (phase % 22 === 1) { ruin = { r: (rnd() * (rows - 3)) | 0, c: (rnd() * (cols - 4)) | 0, rs: 2 + ((rnd() * 2) | 0), cs: 3 + ((rnd() * 3) | 0), t: 0 }; }
                if (ruin) {
                    ruin.t++;
                    if (ruin.t < 8) { for (var r = ruin.r; r < ruin.r + ruin.rs; r++) for (var c = ruin.c; c < ruin.c + ruin.cs; c++) grid[r][c] = -1; }
                    else { var rr = ruin.r + ((rnd() * ruin.rs) | 0), cc = ruin.c + ((rnd() * ruin.cs) | 0); if (grid[rr][cc] === -1) grid[rr][cc] = rnd() < 0.3 ? 0 : 1 + ((rnd() * 3) | 0);
                        var left = 0; for (var r2 = ruin.r; r2 < ruin.r + ruin.rs; r2++) for (var c2 = ruin.c; c2 < ruin.c + ruin.cs; c2++) if (grid[r2][c2] === -1) left++;
                        if (!left) ruin = null; }
                }
            },
            draw: function (ctx) {
                for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
                    var v = grid[r][c];
                    ctx.fillStyle = v === -1 ? 'rgba(252,96,96,0.28)' : SHIFT[v];
                    ctx.fillRect(c * cw + 1, r * ch + 1, cw - 2, ch - 2);
                }
                if (ruin) { ctx.strokeStyle = C.red; ctx.lineWidth = 1.5; ctx.strokeRect(ruin.c * cw + 0.5, ruin.r * ch + 0.5, ruin.cs * cw - 1, ruin.rs * ch - 1); }
            }
        };
    });
    def('simulated-annealing-live', function (w, h, rnd) {
        var terms = []; for (var k = 0; k < 6; k++) terms.push([1 + k * 1.9, rnd() * 6.283, 0.6 / (k + 1)]);
        function land(x) { var y = 0; for (var i = 0; i < terms.length; i++) y += Math.sin(x * terms[i][0] + terms[i][1]) * terms[i][2]; return y; }
        var x = rnd() * 6.283, T = 1.2, gx = x, trail = [];
        function Y(v) { return h * 0.55 + land(v) * h * 0.28; }
        return {
            step: function () {
                for (var k = 0; k < 4; k++) {
                    var c = x + (rnd() - 0.5) * 0.8; if (c < 0) c += 6.283; if (c > 6.283) c -= 6.283;
                    var dE = land(x) - land(c);              // lower is better: a marble seeking the floor
                    if (dE > 0 || rnd() < Math.exp(dE / T)) { x = c; trail.push(x); if (trail.length > 50) trail.shift(); }
                    var g = gx + (rnd() - 0.5) * 0.3; if (g >= 0 && g <= 6.283 && land(g) < land(gx)) gx = g;   // greedy never climbs
                }
                T = Math.max(0.03, T * 0.995);
                if (T <= 0.031 && rnd() < 0.004) { T = 1.2; gx = rnd() * 6.283; }
            },
            draw: function (ctx) {
                ctx.strokeStyle = C.dim; ctx.lineWidth = 1.2; ctx.beginPath();
                for (var px = 0; px <= w; px += 2) { var yy = Y(px / w * 6.283); px ? ctx.lineTo(px, yy) : ctx.moveTo(px, yy); }
                ctx.stroke();
                trail.forEach(function (tx) { dot(ctx, tx / 6.283 * w, Y(tx), 1.5, 'rgba(255,150,150,0.35)'); });
                dot(ctx, gx / 6.283 * w, Y(gx) - 4, 4, C.blue);
                dot(ctx, x / 6.283 * w, Y(x) - 4, 4, C.b);
            }
        };
    });
    def('tabu-search-live', function (w, h, rnd) {
        var N = 8, side = Math.min(w, h) * 0.9, sq = side / N, ox = (w - side) / 2, oy = (h - side) / 2;
        var q = []; for (var c = 0; c < N; c++) q.push((rnd() * N) | 0);
        var tabu = {}, tick = 0, moved = null;
        function conflicts(qq) { var n = 0; for (var a = 0; a < N; a++) for (var b = a + 1; b < N; b++) if (qq[a] === qq[b] || Math.abs(qq[a] - qq[b]) === b - a) n++; return n; }
        return {
            step: function () {
                tick++; if (tick % 9) return;
                var cur = conflicts(q), best = null;
                for (var c = 0; c < N; c++) for (var r = 0; r < N; r++) {
                    if (r === q[c] || tabu[c + ',' + r] > tick) continue;
                    var t = q.slice(); t[c] = r; var v = conflicts(t);
                    if (best === null || v < best[2] || (v === best[2] && rnd() < 0.3)) best = [c, r, v];
                }
                if (!best) return;
                tabu[best[0] + ',' + q[best[0]]] = tick + 45;      // the square just left is banned for a while
                q[best[0]] = best[1]; moved = [best[0], tick];
                if (cur === 0 && rnd() < 0.02) { for (var i = 0; i < N; i++) q[i] = (rnd() * N) | 0; tabu = {}; }
            },
            draw: function (ctx) {
                for (var c = 0; c < N; c++) for (var r = 0; r < N; r++) {
                    var frost = tabu[c + ',' + r] > tick ? Math.min(1, (tabu[c + ',' + r] - tick) / 45) : 0;
                    ctx.fillStyle = (c + r) % 2 ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.04)';
                    ctx.fillRect(ox + c * sq, oy + r * sq, sq, sq);
                    if (frost) { ctx.fillStyle = 'rgba(143,180,230,' + (0.35 * frost).toFixed(2) + ')'; ctx.fillRect(ox + c * sq, oy + r * sq, sq, sq); }
                }
                ctx.strokeStyle = 'rgba(252,96,96,0.7)'; ctx.lineWidth = 1;
                for (var a = 0; a < N; a++) for (var b = a + 1; b < N; b++) if (q[a] === q[b] || Math.abs(q[a] - q[b]) === b - a) {
                    ctx.beginPath(); ctx.moveTo(ox + (a + 0.5) * sq, oy + (q[a] + 0.5) * sq); ctx.lineTo(ox + (b + 0.5) * sq, oy + (q[b] + 0.5) * sq); ctx.stroke();
                }
                for (var i = 0; i < N; i++) dot(ctx, ox + (i + 0.5) * sq, oy + (q[i] + 0.5) * sq, sq * 0.3, moved && moved[0] === i && tick - moved[1] < 8 ? C.b : C.ink);
            }
        };
    });
    // Hyper-heuristics: a small exam timetable being shuffled by four
    // workers while the deluge drains. Tiles hop between slot columns,
    // red links mark clashes that thin out, the flood level sinks down
    // the board, and four bars on the right are the manager's changing
    // opinion of its workers, the favourite lit gold.
    def('hyper-heuristics-live', function (w, h, rnd) {
        var S = 7, E = 16, pad = 6, boardW = w * 0.68, colW = (boardW - pad * 2) / S;
        var top = h * 0.1, rowH = Math.min(14, (h * 0.78) / 4), tileH = rowH - 3, tileW = colW - 4;
        var slot = [], x = [], y = [], i, tick = 0, CYCLE = 420;
        for (i = 0; i < E; i++) slot.push((rnd() * S) | 0);
        var pairs = []; for (i = 0; i < E; i++) for (var j = i + 1; j < E; j++) if (rnd() < 0.16) pairs.push([i, j]);
        var score = [1, 1, 1, 1], shown = [0.25, 0.25, 0.25, 0.25], fav = 2, moved = -1, movedAt = -99;
        function targets() {
            var stack = []; for (var s = 0; s < S; s++) stack.push(0);
            var t = [];
            for (var e = 0; e < E; e++) { var s2 = slot[e]; t.push([pad + s2 * colW + 2, top + stack[s2] * rowH]); stack[s2]++; }
            return t;
        }
        var tg = targets(); for (i = 0; i < E; i++) { x.push(tg[i][0]); y.push(tg[i][1]); }
        function clashes() { var n = 0; for (var p = 0; p < pairs.length; p++) if (slot[pairs[p][0]] === slot[pairs[p][1]]) n++; return n; }
        return {
            step: function () {
                tick++;
                var p0 = phase(tick, CYCLE);
                if (tick % CYCLE === 0) { for (i = 0; i < E; i++) slot[i] = (rnd() * S) | 0; score = [1, 1, 1, 1]; }
                // a move every few frames, rarer as the tide falls; the greedy
                // repair (H3) earns most credit early, disruption later
                var rate = 0.45 * (1 - p0) + 0.04;
                if (rnd() < rate) {
                    var h = rnd() < (p0 < 0.4 ? 0.55 : 0.3) ? 2 : (rnd() * 4) | 0;
                    var e = (rnd() * E) | 0, before = clashes();
                    if (h === 2) {   // move a clashing exam to a quieter slot
                        for (var p = 0; p < pairs.length; p++) if (slot[pairs[p][0]] === slot[pairs[p][1]]) { e = pairs[p][rnd() < 0.5 ? 0 : 1]; break; }
                    }
                    var was = slot[e];
                    slot[e] = (rnd() * S) | 0;
                    // kept if it helps; a worsening move only passes while the
                    // water is high, which is the deluge in miniature
                    if (clashes() <= before) { score[h] += 1 + (before - clashes()); moved = e; movedAt = tick; }
                    else if (rnd() < 0.6 * (1 - p0)) { moved = e; movedAt = tick; }
                    else slot[e] = was;
                }
                for (i = 0; i < 4; i++) score[i] *= 0.985;
                var sum = 0; for (i = 0; i < 4; i++) sum += score[i] + 0.15;
                fav = 0;
                for (i = 0; i < 4; i++) { var pr = (score[i] + 0.15) / sum; shown[i] += (pr - shown[i]) * 0.08; if (shown[i] > shown[fav]) fav = i; }
                tg = targets();
                for (i = 0; i < E; i++) { x[i] += (tg[i][0] - x[i]) * 0.18; y[i] += (tg[i][1] - y[i]) * 0.18; }
            },
            draw: function (ctx) {
                var p0 = phase(tick, CYCLE), s;
                for (s = 0; s < S; s++) rect(ctx, pad + s * colW + 1, top - 3, colW - 2, rowH * 4 + 6, alpha('#ffffff', 0.05));
                // the deluge: a flood that drains down the board over the cycle
                var level = top - 4 + (rowH * 4 + 10) * ease(p0 * 1.1);
                rect(ctx, pad, level, boardW - pad * 2, top + rowH * 4 + 6 - level, alpha(C.blue, 0.16));
                line(ctx, pad, level, boardW - pad, level, C.blue, 1.5);
                ctx.strokeStyle = alpha(C.red, 0.75); ctx.lineWidth = 1;
                for (var p = 0; p < pairs.length; p++) {
                    var a = pairs[p][0], b = pairs[p][1];
                    if (slot[a] !== slot[b]) continue;
                    ctx.beginPath(); ctx.moveTo(x[a] + tileW / 2, y[a] + tileH / 2); ctx.lineTo(x[b] + tileW / 2, y[b] + tileH / 2); ctx.stroke();
                }
                for (var e = 0; e < E; e++) {
                    var hot = tick - movedAt < 14 && e === moved;
                    rect(ctx, x[e], y[e], tileW, tileH, hot ? C.b : alpha('#ffffff', 0.28));
                }
                // the manager's opinion: four bars, the favourite lit
                var bx = boardW + 8, bw = w - bx - pad, by = top + 2, bh = Math.max(5, rowH * 0.55), gap = (rowH * 4) / 4;
                for (i = 0; i < 4; i++) {
                    rect(ctx, bx, by + i * gap, bw, bh, alpha('#ffffff', 0.10));
                    rect(ctx, bx, by + i * gap, bw * Math.min(1, shown[i] * 1.6), bh, i === fav ? C.b : C.dim);
                }
                text(ctx, 'H1', bx, by + 4 * gap + 2, 8, C.dim, 600, 'left');
                text(ctx, 'H4', bx + bw, by + 4 * gap + 2, 8, C.dim, 600, 'right');
            }
        };
    });
    def('variable-neighbourhood-search-live', function (w, h, rnd) {
        var n = 26, pts = [], order = [], hot = [], tick = 0;
        for (var i = 0; i < n; i++) { pts.push([w * (0.06 + 0.88 * rnd()), h * (0.1 + 0.8 * rnd())]); order.push(i); }
        function d(i, j) { var a = pts[order[i]], b = pts[order[j]]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }
        return {
            step: function () {
                tick++;
                for (var k = 0; k < 6; k++) {
                    var i = 1 + Math.floor(rnd() * (n - 2)), j = 1 + Math.floor(rnd() * (n - 2));
                    if (i > j) { var t = i; i = j; j = t; }
                    if (j - i < 1) continue;
                    if (d(i - 1, j) + d(i, (j + 1) % n) < d(i - 1, i) + d(j, (j + 1) % n)) {
                        var seg = order.slice(i, j + 1).reverse(); for (var s = 0; s < seg.length; s++) order[i + s] = seg[s];
                        hot = [[order[i - 1], order[i]], [order[j], order[(j + 1) % n]], tick];
                    }
                }
                if (rnd() < 0.003) { var a = 1 + ((rnd() * (n - 2)) | 0), b = 1 + ((rnd() * (n - 2)) | 0); var tmp = order[a]; order[a] = order[b]; order[b] = tmp; }  // a shake: a bigger neighbourhood
            },
            draw: function (ctx) {
                ctx.strokeStyle = C.b; ctx.lineWidth = 1.5; ctx.beginPath();
                for (var i = 0; i <= n; i++) { var p = pts[order[i % n]]; i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }
                ctx.stroke();
                if (hot.length && tick - hot[2] < 30) { ctx.strokeStyle = C.red; ctx.lineWidth = 2.5; for (var e = 0; e < 2; e++) { ctx.beginPath(); ctx.moveTo(pts[hot[e][0]][0], pts[hot[e][0]][1]); ctx.lineTo(pts[hot[e][1]][0], pts[hot[e][1]][1]); ctx.stroke(); } }
                pts.forEach(function (p) { dot(ctx, p[0], p[1], 2.2, C.ink); });
            }
        };
    });
    // The wedding seating plan: thirty guests in five groups at six round
    // tables, two swapping seats at a time under annealing. Red links are
    // feuds sharing a table; the complaints bar falls as the plan settles.
    def('wedding-seating-plan-live', function (w, h, rnd) {
        var T = 6, P = 5, G = T * P, CYCLE = 540, tick = 0, i;
        var groupOf = [], sizes = [7, 6, 6, 6, 5], cols = [C.a, C.green, C.blue, C.b, C.ink];
        sizes.forEach(function (n, g) { for (var k = 0; k < n; k++) groupOf.push(g); });
        var feuds = [];
        while (feuds.length < 5) { var a = (rnd() * G) | 0, b = (rnd() * G) | 0; if (groupOf[a] !== groupOf[b]) feuds.push([a, b]); }
        var R = Math.min(w * 0.065, h * 0.09), ring = R * 1.7, gr = Math.max(2.5, R * 0.34);
        function centre(t) { return [w * (0.2 + 0.3 * (t % 3)), h * (0.26 + 0.4 * ((t / 3) | 0))]; }
        function spot(s) { var c = centre((s / P) | 0), ang = -1.5708 + (s % P) * TAU / P; return [c[0] + ring * Math.cos(ang), c[1] + ring * Math.sin(ang)]; }
        var seat = [], x = [], y = [], moved = [-1, -1], movedAt = -99, top = 1;
        function shuffle() { seat = []; for (i = 0; i < G; i++) seat.push(i); for (i = G - 1; i > 0; i--) { var j = (rnd() * (i + 1)) | 0, t = seat[i]; seat[i] = seat[j]; seat[j] = t; } }
        function complaints() {
            var n = 0, tab = [], f, g;
            for (g = 0; g < G; g++) tab.push((seat[g] / P) | 0);
            for (f = 0; f < feuds.length; f++) if (tab[feuds[f][0]] === tab[feuds[f][1]]) n += 3;
            for (g = 0; g < G; g++) { var friend = false; for (var o = 0; o < G; o++) if (o !== g && tab[o] === tab[g] && groupOf[o] === groupOf[g]) { friend = true; break; } if (!friend) n++; }
            return n;
        }
        shuffle(); top = Math.max(1, complaints());
        for (i = 0; i < G; i++) { var s0 = spot(seat[i]); x.push(s0[0]); y.push(s0[1]); }
        return {
            step: function () {
                tick++;
                if (tick % CYCLE === 0) { shuffle(); top = Math.max(1, complaints()); }
                if (tick % 5) return;
                var a = (rnd() * G) | 0, b = (rnd() * G) | 0;
                if (((seat[a] / P) | 0) === ((seat[b] / P) | 0)) return;
                var before = complaints(), t = seat[a]; seat[a] = seat[b]; seat[b] = t;
                var temp = 3 * Math.pow(1 - phase(tick, CYCLE), 2) + 0.05, d = complaints() - before;
                if (d <= 0 || rnd() < Math.exp(-d / temp)) { moved = [a, b]; movedAt = tick; }
                else { seat[b] = seat[a]; seat[a] = t; }
            },
            draw: function (ctx) {
                for (i = 0; i < G; i++) { var s = spot(seat[i]); x[i] += (s[0] - x[i]) * 0.2; y[i] += (s[1] - y[i]) * 0.2; }
                for (var t = 0; t < T; t++) {
                    var c = centre(t);
                    dot(ctx, c[0], c[1], R, alpha('#ffffff', 0.07));
                    ctx.strokeStyle = C.dim; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(c[0], c[1], R, 0, TAU); ctx.stroke();
                }
                feuds.forEach(function (f) {
                    if (((seat[f[0]] / P) | 0) === ((seat[f[1]] / P) | 0)) line(ctx, x[f[0]], y[f[0]], x[f[1]], y[f[1]], alpha(C.red, 0.85), 1.6);
                });
                for (i = 0; i < G; i++) {
                    if ((i === moved[0] || i === moved[1]) && tick - movedAt < 12) dot(ctx, x[i], y[i], gr + 2.5, alpha(C.b, 0.5));
                    dot(ctx, x[i], y[i], gr, cols[groupOf[i]]);
                }
                var bx = w * 0.08, by = h * 0.9, bw = w * 0.84, frac = clamp01(complaints() / top);
                rect(ctx, bx, by, bw, 4, alpha('#ffffff', 0.12));
                rect(ctx, bx, by, bw * frac, 4, frac > 0.4 ? C.red : C.green);
                text(ctx, 'COMPLAINTS', bx, by - 8, Math.max(8, h * 0.05), C.dim, 600);
            }
        };
    });
    /* The feedback post's widget is a budget, not an algorithm: three
       checks pass one by one, a budget of attempts drains, a date arrives,
       and it starts over. */
    def('leading-a-horse-to-water', function (w, h, rnd) {
        var t = 0, cycle = 420;
        return {
            step: function () { t = (t + 1) % cycle; },
            draw: function (ctx) {
                var pad = w * 0.12, y0 = h * 0.28, rowH = h * 0.14;
                ['Did they understand it?', 'Can they do it?', 'Do they want to?'].forEach(function (label, i) {
                    var on = t > 40 + i * 50; var y = y0 + i * rowH;
                    ctx.strokeStyle = on ? C.green : C.dim; ctx.lineWidth = 1.5; ctx.strokeRect(pad, y - 6, 12, 12);
                    if (on) { ctx.strokeStyle = C.green; ctx.beginPath(); ctx.moveTo(pad + 2, y); ctx.lineTo(pad + 5, y + 4); ctx.lineTo(pad + 10, y - 4); ctx.stroke(); }
                    ctx.fillStyle = on ? C.ink : C.dim; ctx.font = '500 ' + Math.max(9, Math.min(h * 0.075, w * 0.045)) + 'px Poppins, sans-serif'; ctx.textBaseline = 'middle'; ctx.fillText(label, pad + 22, y);
                });
                var by = h * 0.78, bw = w - pad * 2, frac = Math.max(0, 1 - Math.max(0, t - 200) / 200);
                ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(pad, by, bw, 6);
                ctx.fillStyle = frac > 0.3 ? C.b : C.red; ctx.fillRect(pad, by, bw * frac, 6);
                ctx.fillStyle = C.dim; ctx.font = '600 ' + Math.max(9, h * 0.06) + 'px Poppins, sans-serif'; ctx.fillText('BUDGET', pad, by - 10);
            }
        };
    });

    /* ---------------------------------------------------- photography */

    // A viewfinder wanders a street of passers-by, locks on one, and the
    // shutter fires.
    def('photographing-strangers', function (w, h, rnd) {
        var people = [], t = 0, lock = -1, flash = 0;
        for (var i = 0; i < 9; i++) people.push({ x: rnd() * w, v: (rnd() < 0.5 ? -1 : 1) * (0.3 + rnd() * 0.5), s: 0.8 + rnd() * 0.4 });
        var vf = { x: w / 2, y: h * 0.55 };
        return {
            step: function () {
                t++;
                people.forEach(function (p) { p.x += p.v; if (p.x < -20) p.x = w + 20; if (p.x > w + 20) p.x = -20; });
                if (flash > 0) flash--;
                if (t % 150 === 40) lock = (rnd() * people.length) | 0;
                if (t % 150 === 110) { flash = 12; }
                if (t % 150 === 130) lock = -1;
                var target = lock >= 0 ? people[lock] : null;
                var tx = target ? target.x : w / 2 + Math.sin(t / 60) * w * 0.3;
                vf.x += (tx - vf.x) * 0.12;
            },
            draw: function (ctx) {
                line(ctx, 0, h * 0.78, w, h * 0.78, C.dim, 1);
                people.forEach(function (p, i) {
                    var hh = 44 * p.s, y = h * 0.78;
                    ctx.fillStyle = i === lock ? C.a : 'rgba(255,255,255,0.55)';
                    ctx.beginPath(); ctx.arc(p.x, y - hh, 5 * p.s, 0, TAU); ctx.fill();
                    ctx.fillRect(p.x - 5 * p.s, y - hh + 6, 10 * p.s, hh - 6);
                });
                var s = 64;
                ctx.strokeStyle = lock >= 0 ? C.b : C.ink; ctx.lineWidth = 2;
                [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) {
                    ctx.beginPath(); ctx.moveTo(vf.x + c[0] * s / 2, vf.y + c[1] * (s / 2 - 14)); ctx.lineTo(vf.x + c[0] * s / 2, vf.y + c[1] * s / 2); ctx.lineTo(vf.x + c[0] * (s / 2 - 14), vf.y + c[1] * s / 2); ctx.stroke();
                });
                if (flash) rect(ctx, 0, 0, w, h, 'rgba(255,255,255,' + (flash / 12 * 0.7).toFixed(2) + ')');
            }
        };
    });

    // A derelict facade: windows go dark one by one and ivy climbs.
    def('abandoned-places-i-photograph', function (w, h, rnd) {
        var cols = 6, rows = 3, lit = [], t = 0, vines = [];
        for (var i = 0; i < cols * rows; i++) lit.push(1);
        for (var v = 0; v < 4; v++) vines.push({ x: w * (0.1 + 0.8 * rnd()), pts: [], k: rnd() * 10 });
        return {
            step: function () {
                t++;
                if (t % 26 === 0) { var on = lit.map(function (l, i) { return l ? i : -1; }).filter(function (i) { return i >= 0; }); if (on.length) lit[on[(rnd() * on.length) | 0]] = 0; else if (t % 260 === 0) lit = lit.map(function () { return 1; }); }
                vines.forEach(function (v) { if (v.pts.length < 60 && t % 3 === 0) v.pts.push([v.x + Math.sin((v.pts.length + v.k) * 0.4) * 10, h - v.pts.length * 3]); });
            },
            draw: function (ctx) {
                rect(ctx, w * 0.12, h * 0.18, w * 0.76, h * 0.82, 'rgba(255,255,255,0.08)');
                for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
                    var x = w * 0.16 + c * (w * 0.68 / cols), y = h * 0.26 + r * (h * 0.22);
                    rect(ctx, x, y, w * 0.68 / cols - 10, h * 0.15, lit[r * cols + c] ? 'rgba(255,232,158,0.75)' : 'rgba(0,0,0,0.5)');
                }
                vines.forEach(function (v) { ctx.strokeStyle = C.green; ctx.lineWidth = 2; ctx.beginPath(); v.pts.forEach(function (p, i) { i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); ctx.stroke(); });
            }
        };
    });

    // Tags spray onto a brick wall; a viewfinder locks on one, and the credit flips between us.
    def('photographing-other-peoples-art', function (w, h, rnd) {
        var t = 0, tags = [], cols = [C.a, C.b, C.red, C.green, C.blue];
        for (var i = 0; i < 9; i++) tags.push({ x: w * (0.1 + 0.8 * rnd()), y: h * (0.18 + 0.55 * rnd()), r: 10 + rnd() * 16, c: cols[i % cols.length], at: i * 14 });
        return {
            step: function () { t = (t + 1) % 420; },
            draw: function (ctx) {
                for (var y = h * 0.1, row = 0; y < h * 0.88; y += h * 0.08, row++) {
                    line(ctx, w * 0.05, y, w * 0.95, y, 'rgba(255,255,255,0.08)', 1);
                    for (var x = w * 0.05 + (row % 2) * w * 0.05; x < w * 0.95; x += w * 0.1) line(ctx, x, y, x, y + h * 0.08, 'rgba(255,255,255,0.06)', 1);
                }
                tags.forEach(function (g) { var p = clamp01((t - g.at) / 20); if (p > 0) dot(ctx, g.x, g.y, g.r * ease(p), alpha(g.c, 0.75)); });
                var s = ease(clamp01((t - 140) / 90)), tg = tags[4];
                var fx = w * 0.15 + (tg.x - w * 0.15) * s, fy = h * 0.2 + (tg.y - h * 0.2) * s, fr = 38 - 8 * s;
                [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) {
                    line(ctx, fx + c[0] * fr, fy + c[1] * fr, fx + c[0] * (fr - 10), fy + c[1] * fr, C.ink, 2);
                    line(ctx, fx + c[0] * fr, fy + c[1] * fr, fx + c[0] * fr, fy + c[1] * (fr - 10), C.ink, 2);
                });
                if (t > 240) text(ctx, Math.floor(t / 45) % 2 ? 'wall: them' : 'photo: me', w * 0.5, h * 0.94, 10, Math.floor(t / 45) % 2 ? C.b : C.ink, 700, 'center');
            }
        };
    });

    // Photographs plotted onto a sketch of two continents, count badges popping.
    def('putting-my-photos-on-a-map', function (w, h, rnd) {
        var land = [];
        for (var i = 0; i < 90; i++) land.push([w * (0.05 + rnd() * 0.32), h * (0.18 + rnd() * 0.6)]);
        for (var j = 0; j < 90; j++) land.push([w * (0.55 + rnd() * 0.4), h * (0.12 + rnd() * 0.5)]);
        var pins = [], t = 0;
        return {
            step: function () { t++; if (t % 22 === 0 && pins.length < 14) { var p = land[(rnd() * land.length) | 0]; pins.push({ x: p[0], y: p[1], n: 1 + ((rnd() * 28) | 0), a: 0 }); } pins.forEach(function (p) { p.a = Math.min(1, p.a + 0.08); }); if (t % 400 === 0) pins = []; },
            draw: function (ctx) {
                land.forEach(function (p) { dot(ctx, p[0], p[1], 2.2, 'rgba(255,255,255,0.14)'); });
                pins.forEach(function (p) { var r = 9 * ease(p.a); dot(ctx, p.x, p.y, r + 2, C.ink); dot(ctx, p.x, p.y, r, C.red); if (p.a > 0.9) text(ctx, p.n, p.x, p.y + 1, 9, '#fff', 700, 'center'); });
            }
        };
    });

    // A repository gauge fills to its 1 GB cap while originals drift off to a release.
    def('hosting-photography-on-github-for-free', function (w, h, rnd) {
        var t = 0, frames = [];
        return {
            step: function () { t++; if (t % 14 === 0) frames.push({ x: w * 0.3, y: h * 0.3 + rnd() * h * 0.4, big: rnd() < 0.5 }); frames.forEach(function (f) { if (f.big) { f.x += 2.2; } else { f.x -= 1.6; } }); frames = frames.filter(function (f) { return f.x > 10 && f.x < w - 10; }); },
            draw: function (ctx) {
                var cap = 0.42 + 0.02 * Math.sin(t / 30);
                rect(ctx, w * 0.06, h * 0.2, w * 0.14, h * 0.6, 'rgba(255,255,255,0.1)');
                rect(ctx, w * 0.06, h * 0.8 - h * 0.6 * cap, w * 0.14, h * 0.6 * cap, C.b);
                text(ctx, 'repo', w * 0.13, h * 0.9, 10, C.dim, 600, 'center');
                text(ctx, '1 GB', w * 0.13, h * 0.14, 9, C.ink, 600, 'center');
                rect(ctx, w * 0.78, h * 0.2, w * 0.16, h * 0.6, 'rgba(255,255,255,0.1)');
                text(ctx, 'release', w * 0.86, h * 0.9, 10, C.dim, 600, 'center');
                frames.forEach(function (f) { var s = f.big ? 22 : 9; rect(ctx, f.x - s / 2, f.y - s * 0.33, s, s * 0.66, f.big ? C.a : C.ink); });
            }
        };
    });

    // Thumbnails fly into ten category buckets.
    def('photo-tagging-with-clip', function (w, h, rnd) {
        var buckets = 10, items = [], t = 0;
        return {
            step: function () { t++; if (t % 9 === 0) items.push({ x: w / 2, y: -10, k: (rnd() * buckets) | 0, p: 0 }); items.forEach(function (it) { it.p = Math.min(1, it.p + 0.035); }); items = items.filter(function (it) { return it.p < 1 || t % 300 < 150; }); if (items.length > 40) items.shift(); },
            draw: function (ctx) {
                for (var b = 0; b < buckets; b++) { var bx = w * (0.06 + b * 0.88 / (buckets - 1)); rect(ctx, bx - 10, h * 0.84, 20, 3, C.dim); }
                items.forEach(function (it) { var e = ease(it.p), bx = w * (0.06 + it.k * 0.88 / (buckets - 1)); var x = it.x + (bx - it.x) * e, y = -10 + (h * 0.8 + 10) * e; rect(ctx, x - 7, y - 5, 14, 10, e > 0.95 ? C.b : C.a); });
                text(ctx, 'CLIP', w / 2, h * 0.14, 12, C.dim, 700, 'center');
            }
        };
    });

    // One email, two Kens: a plane threads from Scotland to the Italian Alps.
    def('mistaken-identity-italy', function (w, h, rnd) {
        var t = 0, peaks = []; for (var i = 0; i < 7; i++) peaks.push([w * (0.62 + i * 0.055), h * (0.5 + rnd() * 0.25)]);
        return {
            step: function () { t = (t + 1) % 360; },
            draw: function (ctx) {
                ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(w * 0.6, h * 0.82); peaks.forEach(function (p) { ctx.lineTo(p[0], p[1]); }); ctx.lineTo(w * 0.98, h * 0.82); ctx.stroke();
                rect(ctx, w * 0.08, h * 0.3, 40, 26, 'rgba(255,255,255,0.15)'); text(ctx, '@', w * 0.08 + 20, h * 0.3 + 13, 14, C.a, 700, 'center');
                var p = ease(Math.min(1, t / 240)), x = w * 0.12 + (w * 0.74 - w * 0.12) * p, y = h * 0.42 - Math.sin(p * 3.1416) * h * 0.25;
                ctx.strokeStyle = C.dim; ctx.setLineDash([3, 5]); ctx.beginPath(); for (var q = 0; q <= p; q += 0.04) ctx.lineTo(w * 0.12 + (w * 0.74 - w * 0.12) * q, h * 0.42 - Math.sin(q * 3.1416) * h * 0.25); ctx.stroke(); ctx.setLineDash([]);
                dot(ctx, x, y, 4, C.b);
            }
        };
    });

    // A 2010 camera's price tag falls from $1,099 to $97 while it keeps
    // firing and the pile of photographs grows.
    def('the-inaccessibility-of-photography', function (w, h, rnd) {
        var t = 0, flash = 0, shots = [];
        return {
            step: function () {
                t++;
                if (flash > 0) flash--;
                if (t % 45 === 20) { flash = 8; shots.push({ x: w * (0.6 + rnd() * 0.3), y: h * (0.3 + rnd() * 0.4), r: (rnd() - 0.5) * 0.5, a: 0 }); }
                shots.forEach(function (s) { s.a = Math.min(1, s.a + 0.06); });
                if (t % 540 === 0) shots = [];
            },
            draw: function (ctx) {
                var p = ease(clamp01(phase(t, 540) * 1.4)), price = Math.round(1099 - (1099 - 97) * p);
                var bx = w * 0.1, by = h * 0.36, bw = w * 0.36, bh = h * 0.34;
                rect(ctx, bx, by, bw, bh, 'rgba(255,255,255,0.18)');
                rect(ctx, bx + bw * 0.12, by - h * 0.07, bw * 0.3, h * 0.07, 'rgba(255,255,255,0.18)');
                dot(ctx, bx + bw * 0.55, by + bh * 0.52, bh * 0.36, C.ink);
                dot(ctx, bx + bw * 0.55, by + bh * 0.52, bh * 0.22, flash ? C.b : 'rgba(0,0,0,0.6)');
                text(ctx, '60D', bx + bw * 0.14, by + bh * 0.2, 10, C.dim, 700, 'left');
                text(ctx, '$' + price.toLocaleString('en-US'), bx + bw / 2, h * 0.86, 16, p > 0.99 ? C.b : C.a, 700, 'center');
                shots.forEach(function (s) {
                    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.r); ctx.globalAlpha = s.a;
                    rect(ctx, -17, -12, 34, 24, C.ink); rect(ctx, -14, -9, 28, 16, C.green);
                    ctx.restore();
                });
                if (flash) rect(ctx, 0, 0, w, h, 'rgba(255,255,255,' + (flash / 8 * 0.35).toFixed(2) + ')');
            }
        };
    });

    // Frames 500 to 524 fill a contact sheet in order: Ypsilanti first,
    // then leaves, a tomato, the two skies, the car and the rain.
    def('ann-arbor-and-ypsilanti', function (w, h, rnd) {
        // Y portrait, K camera, L leaves, T tomato, F flowers, B teal sky,
        // O orange sky, C car, R rain.
        var plan = 'YKLLTLLFFBOLLLCRRLFRRLLLL', t = 0, frames = [];
        var gx = w * 0.08, gy = h * 0.08, cw = w * 0.84 / 5, ch = h * 0.74 / 5;
        for (var i = 0; i < 25; i++) {
            var pts = [];
            for (var k = 0; k < 6; k++) pts.push([0.15 + rnd() * 0.7, 0.2 + rnd() * 0.6]);
            frames.push({ kind: plan.charAt(i), x: gx + (i % 5) * cw, y: gy + Math.floor(i / 5) * ch, pts: pts });
        }
        function paint(ctx, f, fw, fh) {
            var k = f.kind, at = function (j) { return [f.x + f.pts[j][0] * fw, f.y + f.pts[j][1] * fh]; };
            if (k === 'B' || k === 'O') {
                var bx = f.x + fw * 0.5, ink = 'rgba(0,0,0,0.75)';
                rect(ctx, f.x, f.y, fw, fh, k === 'B' ? alpha(C.blue, 0.6) : alpha(C.red, 0.75));
                line(ctx, bx, f.y + fh, bx, f.y + fh * 0.3, ink, 1.5);
                line(ctx, bx, f.y + fh * 0.6, f.x + fw * 0.2, f.y + fh * 0.2, ink, 1);
                line(ctx, bx, f.y + fh * 0.45, f.x + fw * 0.82, f.y + fh * 0.15, ink, 1);
                return;
            }
            rect(ctx, f.x, f.y, fw, fh, 'rgba(255,255,255,0.08)');
            if (k === 'Y') { dot(ctx, f.x + fw * 0.5, f.y + fh * 0.55, fh * 0.26, alpha(C.blue, 0.8)); return; }
            if (k === 'K') { rect(ctx, f.x + fw * 0.3, f.y + fh * 0.35, fw * 0.4, fh * 0.4, 'rgba(255,255,255,0.4)'); dot(ctx, f.x + fw * 0.5, f.y + fh * 0.55, fh * 0.13, C.ink); return; }
            if (k === 'C') {
                rect(ctx, f.x + fw * 0.2, f.y + fh * 0.4, fw * 0.6, fh * 0.32, C.red);
                dot(ctx, f.x + fw * 0.32, f.y + fh * 0.74, fh * 0.09, C.ink);
                dot(ctx, f.x + fw * 0.68, f.y + fh * 0.74, fh * 0.09, C.ink);
                return;
            }
            if (k === 'R') { for (var r = 0; r < 6; r++) { var q = at(r); dot(ctx, q[0], q[1], 1.6, 'rgba(255,255,255,0.6)'); } return; }
            for (var j = 0; j < 4; j++) { var p = at(j); dot(ctx, p[0], p[1], fh * 0.16, alpha(C.green, 0.65)); }
            if (k === 'T') { var tp = at(4); dot(ctx, tp[0], tp[1], fh * 0.11, C.red); }
            if (k === 'F') { var fp = at(5); dot(ctx, fp[0], fp[1], fh * 0.09, C.b); }
        }
        return {
            step: function () { t = (t + 1) % 420; },
            draw: function (ctx) {
                var fw = cw - 4, fh = ch - 4, shown = Math.min(25, Math.floor((t - 10) / 9) + 1);
                frames.forEach(function (f, i) {
                    rect(ctx, f.x, f.y, fw, fh, 'rgba(255,255,255,0.04)');
                    if (i >= shown) return;
                    ctx.globalAlpha = clamp01((t - 10 - i * 9) / 12);
                    paint(ctx, f, fw, fh);
                    ctx.globalAlpha = 1;
                });
                if (shown > 0) text(ctx, (499 + shown) + ', ' + (shown <= 2 ? 'Ypsilanti' : 'Ann Arbor'), w * 0.5, h * 0.92, 10, C.dim, 600, 'center');
            }
        };
    });

    // A pixel landscape: a mask brightens a few sky pixels, then a sweep redraws every pixel.
    def('ai-in-photography', function (w, h, rnd) {
        var cols = 20, rows = 12, t = 0, cells = [], alt = [C.a, C.b, C.blue, C.green, C.red];
        var gx = w * 0.06, gy = h * 0.08, cw = w * 0.88 / cols, ch = h * 0.72 / rows;
        var mx = w * 0.3, my = h * 0.28, mr = Math.min(w, h) * 0.2;
        for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
            var x = gx + (c + 0.5) * cw, y = gy + (r + 0.5) * ch;
            var hill = h * (0.5 + 0.1 * Math.sin(c / cols * TAU * 0.8 + 1));
            cells.push({ x: x, y: y, land: y > hill, a: 0.25 + rnd() * 0.3, alt: alt[(rnd() * alt.length) | 0], m: Math.hypot(x - mx, y - my) < mr });
        }
        return {
            step: function () { t = (t + 1) % 480; },
            draw: function (ctx) {
                var lift = ease(clamp01((t - 40) / 60)) * (t < 230 ? 1 : 0);
                var sweep = t < 240 ? -1 : gx + (cols + 2) * cw * ease(clamp01((t - 250) / 160));
                cells.forEach(function (p) {
                    var fill = p.land ? alpha(C.green, p.a) : alpha(C.blue, p.a);
                    if (p.m && !p.land && lift > 0) fill = alpha(C.b, p.a + 0.45 * lift);
                    if (p.x < sweep) fill = alpha(p.alt, 0.35 + p.a);
                    rect(ctx, p.x - cw * 0.45, p.y - ch * 0.45, cw * 0.9, ch * 0.9, fill);
                });
                if (t > 20 && t < 230) {
                    ctx.setLineDash([4, 4]);
                    ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5;
                    ctx.beginPath(); ctx.arc(mx, my, mr * ease(clamp01((t - 20) / 30)), 0, TAU); ctx.stroke();
                    ctx.setLineDash([]);
                }
                if (sweep > 0 && sweep < gx + cols * cw) line(ctx, sweep, gy, sweep, gy + rows * ch, C.ink, 2);
                var label = t < 240 ? 'mask: a few pixels' : 'generator: every pixel';
                text(ctx, label, w * 0.5, h * 0.92, 10, t < 240 ? C.b : C.a, 700, 'center');
            }
        };
    });

    /* ----------------------------------------------------- site building */

    // A focus ring tabs through controls; the skip link is the first stop.
    def('making-this-website-accessible', function (w, h, rnd) {
        var stops = [[w * 0.5, h * 0.14, 90, 18, 'skip to content'], [w * 0.2, h * 0.4, 50, 16, ''], [w * 0.45, h * 0.4, 50, 16, ''], [w * 0.7, h * 0.4, 50, 16, ''], [w * 0.3, h * 0.7, 120, 16, ''], [w * 0.7, h * 0.7, 60, 16, '']];
        var i = 0, t = 0, ring = { x: stops[0][0], y: stops[0][1], w: stops[0][2] };
        return {
            step: function () { t++; if (t % 45 === 0) i = (i + 1) % stops.length; var s = stops[i]; ring.x += (s[0] - ring.x) * 0.25; ring.y += (s[1] - ring.y) * 0.25; ring.w += (s[2] - ring.w) * 0.25; },
            draw: function (ctx) {
                stops.forEach(function (s, k) { rect(ctx, s[0] - s[2] / 2, s[1] - s[3] / 2, s[2], s[3], k === i ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.1)'); if (s[4]) text(ctx, s[4], s[0], s[1], 9, C.ink, 600, 'center'); });
                ctx.strokeStyle = C.b; ctx.lineWidth = 2.5; ctx.strokeRect(ring.x - ring.w / 2 - 4, ring.y - 12, ring.w + 8, 24);
                text(ctx, 'Tab', w * 0.9, h * 0.9, 10, C.dim, 600, 'center');
            }
        };
    });

    // Sliders push a wave around: the chassis under the interactive posts.
    def('how-the-interactive-posts-work', function (w, h, rnd) {
        var t = 0, amp = 0.5, freq = 2, ta = amp, tf = freq;
        return {
            step: function () { t++; if (t % 90 === 0) { ta = 0.2 + rnd() * 0.8; tf = 1 + rnd() * 4; } amp += (ta - amp) * 0.05; freq += (tf - freq) * 0.05; },
            draw: function (ctx) {
                ctx.strokeStyle = C.a; ctx.lineWidth = 2; ctx.beginPath();
                for (var x = 0; x <= w; x += 3) { var y = h * 0.42 + Math.sin(x / w * freq * TAU + t * 0.06) * h * 0.22 * amp; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
                ctx.stroke();
                [['amp', amp], ['freq', (freq - 1) / 4]].forEach(function (s, i) { var y = h * (0.78 + i * 0.12); line(ctx, w * 0.2, y, w * 0.8, y, C.dim, 2); dot(ctx, w * 0.2 + w * 0.6 * s[1], y, 5, C.b); text(ctx, s[0], w * 0.12, y, 9, C.dim, 600, 'center'); });
            }
        };
    });

    // A calendar's Mondays light up and the scrobble count ticks upward.
    def('letting-robots-update-your-homepage', function (w, h, rnd) {
        var t = 0, n = 49712, week = 0;
        return {
            step: function () { t++; if (t % 40 === 0) { week = (week + 1) % 5; n += 30 + ((rnd() * 40) | 0); } },
            draw: function (ctx) {
                for (var r = 0; r < 5; r++) for (var c = 0; c < 7; c++) { var on = c === 0 && r === week; rect(ctx, w * 0.08 + c * w * 0.07, h * 0.2 + r * h * 0.14, w * 0.06, h * 0.11, on ? C.b : (c === 0 ? 'rgba(255,232,158,0.3)' : 'rgba(255,255,255,0.1)')); }
                text(ctx, 'Mon 06:00 UTC', w * 0.3, h * 0.12, 9, C.dim, 600, 'center');
                text(ctx, n.toLocaleString(), w * 0.78, h * 0.42, 22, C.ink, 700, 'center');
                text(ctx, 'scrobbles', w * 0.78, h * 0.6, 10, C.dim, 600, 'center');
                var k = (t % 40) / 40; if (k < 0.3) text(ctx, 'commit', w * 0.78, h * 0.8, 9, C.green, 700, 'center');
            }
        };
    });

    // Fifty bars grow, one per post, the way the infographic drew itself.
    def('50-blogs-an-infographic', function (w, h, rnd) {
        var bars = []; for (var i = 0; i < 50; i++) bars.push(0.2 + rnd() * 0.8);
        var t = 0;
        return {
            step: function () { t = (t + 1) % 260; },
            draw: function (ctx) {
                var shown = Math.min(50, (t / 3) | 0), bw = (w * 0.86) / 50;
                for (var i = 0; i < shown; i++) { var bh = h * 0.6 * bars[i]; rect(ctx, w * 0.07 + i * bw, h * 0.82 - bh, bw - 1.5, bh, i % 10 === 9 ? C.a : C.b); }
                text(ctx, shown + ' posts', w * 0.5, h * 0.12, 12, C.ink, 700, 'center');
            }
        };
    });

    // A page mock flips theme with a circular wipe and never a white flash.
    def('dark-mode-that-doesnt-flash', function (w, h, rnd) {
        var t = 0, r = 0, dark = true;
        return {
            step: function () { t++; if (t % 120 === 0) { r = 0; dark = !dark; } r = Math.min(1, r + 0.03); },
            draw: function (ctx) {
                var bgFrom = dark ? '#f5f0e8' : '#1a1a1a', bgTo = dark ? '#1a1a1a' : '#f5f0e8', ink = dark ? '#1a1a1a' : '#f5f0e8', inkTo = dark ? '#f5f0e8' : '#1a1a1a';
                rect(ctx, w * 0.1, h * 0.1, w * 0.8, h * 0.8, bgFrom);
                ctx.save(); ctx.beginPath(); ctx.arc(w * 0.86, h * 0.16, ease(r) * w * 0.95, 0, TAU); ctx.clip();
                rect(ctx, w * 0.1, h * 0.1, w * 0.8, h * 0.8, bgTo); ctx.restore();
                for (var i = 0; i < 5; i++) { ctx.save(); ctx.beginPath(); ctx.arc(w * 0.86, h * 0.16, ease(r) * w * 0.95, 0, TAU); ctx.clip(); rect(ctx, w * 0.18, h * (0.3 + i * 0.11), w * (0.3 + 0.3 * ((i * 7) % 3) / 2), 5, inkTo); ctx.restore(); }
                for (var j = 0; j < 5; j++) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.arc(w * 0.86, h * 0.16, ease(r) * w * 0.95, 0, TAU, true); ctx.clip(); rect(ctx, w * 0.18, h * (0.3 + j * 0.11), w * (0.3 + 0.3 * ((j * 7) % 3) / 2), 5, ink); ctx.restore(); }
                dot(ctx, w * 0.86, h * 0.16, 6, C.b);
            }
        };
    });

    // An iceberg: a post above the waterline, its metadata scrolling beneath.
    def('invisible-half-of-a-blog-post', function (w, h, rnd) {
        var tags = ['og:title', 'og:image', 'twitter:card', 'canonical', 'JSON-LD', 'description', 'og:url', 'article:published', 'feed', 'sitemap'], t = 0;
        return {
            step: function () { t++; },
            draw: function (ctx) {
                var wl = h * 0.36;
                rect(ctx, w * 0.3, h * 0.12, w * 0.4, wl - h * 0.12, 'rgba(255,255,255,0.18)');
                text(ctx, 'the post', w * 0.5, h * 0.24, 11, C.ink, 700, 'center');
                ctx.strokeStyle = C.blue; ctx.lineWidth = 1.5; ctx.beginPath(); for (var x = 0; x <= w; x += 4) { var y = wl + Math.sin(x / 18 + t / 9) * 2; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
                ctx.save(); ctx.beginPath(); ctx.rect(0, wl, w, h - wl); ctx.clip();
                rect(ctx, w * 0.2, wl, w * 0.6, h * 0.62, 'rgba(143,180,230,0.14)');
                tags.forEach(function (tg, i) { var y = wl + 16 + ((i * 20 + t * 0.4) % (h * 0.62)); text(ctx, tg, w * 0.5, y, 9, 'rgba(255,255,255,0.7)', 500, 'center', 'ui-monospace, monospace'); });
                ctx.restore();
            }
        };
    });

    // The palette types a query and the results filter down.
    def('ctrl-k-for-a-static-site', function (w, h, rnd) {
        var items = ['Ant Colony, Live', 'About', 'Gallery: animals', 'Photo map', 'Simulated Annealing, Live', 'Contact', 'Colophon', 'Tabu Search, Live'], q = 'live', t = 0;
        return {
            step: function () { t = (t + 1) % 220; },
            draw: function (ctx) {
                var typed = q.slice(0, Math.min(q.length, (t / 16) | 0));
                rect(ctx, w * 0.1, h * 0.08, w * 0.8, h * 0.84, 'rgba(255,255,255,0.08)');
                rect(ctx, w * 0.14, h * 0.13, w * 0.72, 24, 'rgba(0,0,0,0.35)');
                text(ctx, typed + (t % 30 < 15 ? '|' : ''), w * 0.17, h * 0.13 + 12, 12, C.ink, 500);
                text(ctx, 'Ctrl K', w * 0.82, h * 0.13 + 12, 9, C.dim, 700, 'center');
                var shown = items.filter(function (s) { return !typed || s.toLowerCase().indexOf(typed) !== -1; });
                shown.slice(0, 5).forEach(function (s, i) { text(ctx, s, w * 0.17, h * 0.36 + i * 20, 10, i === 0 ? C.b : C.ink, i === 0 ? 700 : 500); });
            }
        };
    });

    // Braces around JSON rows; the rows fan out into cards.
    def('blog-engine-in-one-json-file', function (w, h, rnd) {
        var t = 0, rows = ['"title"', '"date"', '"tags"', '"excerpt"', '"url"'];
        return {
            step: function () { t = (t + 1) % 240; },
            draw: function (ctx) {
                text(ctx, '{', w * 0.12, h * 0.5, 44, C.dim, 300, 'center', 'ui-monospace, monospace');
                rows.forEach(function (r, i) { text(ctx, r + ':', w * 0.2, h * (0.22 + i * 0.14), 10, C.a, 500, 'left', 'ui-monospace, monospace'); });
                text(ctx, '}', w * 0.44, h * 0.5, 44, C.dim, 300, 'center', 'ui-monospace, monospace');
                var p = ease(Math.min(1, t / 120));
                for (var k = 0; k < 3; k++) { var x = w * 0.42 + (w * 0.56 + k * w * 0.16 - w * 0.42) * p, y = h * (0.2 + k * 0.26); rect(ctx, x, y, w * 0.14, h * 0.2, 'rgba(255,255,255,' + (0.1 + 0.25 * p).toFixed(2) + ')'); rect(ctx, x + 4, y + h * 0.13, w * 0.09, 3, C.b); }
                text(ctx, 'posts.json', w * 0.28, h * 0.92, 9, C.dim, 600, 'center');
            }
        };
    });

    // A checklist of tests turns green, one goes red and is fixed.
    def('my-website-has-a-test-suite', function (w, h, rnd) {
        var names = ['links resolve', 'og:image exists', 'json-ld parses', 'css build current', 'demos render', 'feed valid', 'a11y basics'], t = 0, bad = 4;
        return {
            step: function () { t = (t + 1) % 320; if (t === 0) bad = (rnd() * names.length) | 0; },
            draw: function (ctx) {
                names.forEach(function (n, i) {
                    var y = h * (0.14 + i * 0.12), done = t > 20 + i * 22, fixed = t > 230;
                    var state = !done ? 0 : (i === bad && !fixed ? 2 : 1);
                    dot(ctx, w * 0.12, y, 6, state === 0 ? 'rgba(255,255,255,0.15)' : state === 1 ? C.green : C.red);
                    if (state === 1) { ctx.strokeStyle = '#111'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(w * 0.12 - 3, y); ctx.lineTo(w * 0.12 - 1, y + 3); ctx.lineTo(w * 0.12 + 4, y - 3); ctx.stroke(); }
                    text(ctx, n, w * 0.18, y, 10, state === 2 ? C.red : C.ink, state === 2 ? 700 : 500);
                });
                text(ctx, t > 230 ? 'all green' : (t > 20 + bad * 22 ? '1 failure' : 'running'), w * 0.85, h * 0.14, 10, t > 230 ? C.green : C.dim, 700, 'center');
            }
        };
    });

    // A thread of speech bubbles fills in, no database anywhere.
    def('free-comments-via-github-discussions', function (w, h, rnd) {
        var bubbles = [], t = 0;
        return {
            step: function () { t++; if (t % 36 === 0 && bubbles.length < 6) bubbles.push({ side: bubbles.length % 2, len: 0.4 + rnd() * 0.5, a: 0 }); bubbles.forEach(function (b) { b.a = Math.min(1, b.a + 0.08); }); if (t % 400 === 0) bubbles = []; },
            draw: function (ctx) {
                bubbles.forEach(function (b, i) { var y = h * 0.1 + i * h * 0.14, bw = w * 0.5 * b.len, x = b.side ? w * 0.9 - bw : w * 0.1; ctx.globalAlpha = ease(b.a); rect(ctx, x, y, bw, h * 0.1, b.side ? 'rgba(255,150,150,0.55)' : 'rgba(255,255,255,0.2)'); rect(ctx, x + 8, y + h * 0.045, bw * 0.7, 3, C.ink); ctx.globalAlpha = 1; });
                text(ctx, 'giscus', w * 0.5, h * 0.94, 9, C.dim, 700, 'center');
            }
        };
    });

    // Two glyphs: the outside request is struck through and the file shrinks 75 KB to 1.5 KB.
    def('self-hosting-your-fonts', function (w, h, rnd) {
        var t = 0;
        return {
            step: function () { t = (t + 1) % 260; },
            draw: function (ctx) {
                text(ctx, 'Aa', w * 0.22, h * 0.42, 44, C.ink, 600, 'center', 'Lora, Georgia, serif');
                text(ctx, 'Aa', w * 0.5, h * 0.42, 44, C.a, 600, 'center');
                var p = ease(Math.min(1, t / 160));
                var kb = 75 - 73.5 * p;
                rect(ctx, w * 0.7, h * 0.3, w * 0.22 * (kb / 75), 14, C.b);
                text(ctx, kb.toFixed(kb < 5 ? 1 : 0) + ' KB', w * 0.81, h * 0.55, 11, C.ink, 700, 'center');
                text(ctx, 'icons', w * 0.81, h * 0.7, 9, C.dim, 600, 'center');
                text(ctx, 'fonts.googleapis.com', w * 0.5, h * 0.86, 9, C.dim, 500, 'center');
                if (t > 40) line(ctx, w * 0.22, h * 0.86, w * 0.78, h * 0.86, C.red, 2);
            }
        };
    });

    // A domain name is looked up: a query hops to DNS, fans out to four
    // server addresses, and a padlock closes over the name.
    def('what-a-custom-domain-actually-involves', function (w, h, rnd) {
        var t = 0, cycle = 360;
        var name = { x: w * 0.2, y: h * 0.5 }, dns = { x: w * 0.5, y: h * 0.5 };
        var ips = [0, 1, 2, 3].map(function (i) { return { x: w * 0.82, y: h * (0.2 + i * 0.2) }; });
        return {
            step: function () { t++; },
            draw: function (ctx) {
                var p = phase(t, cycle);
                text(ctx, 'kenreid.co.uk', name.x, name.y - 16, 11, C.ink, 700, 'center');
                rect(ctx, name.x - 28, name.y - 4, 56, 8, 'rgba(255,255,255,0.18)');
                dot(ctx, dns.x, dns.y, 13, 'rgba(255,255,255,0.14)');
                text(ctx, 'DNS', dns.x, dns.y + 1, 9, C.dim, 700, 'center');
                ips.forEach(function (ip) {
                    rect(ctx, ip.x - 22, ip.y - 6, 44, 12, 'rgba(255,255,255,0.12)');
                    line(ctx, dns.x, dns.y, ip.x - 22, ip.y, C.dim, 1);
                });
                var a = clamp01(p / 0.3);
                if (p < 0.3) dot(ctx, name.x + 28 + (dns.x - 13 - name.x - 28) * ease(a), name.y, 4, C.b);
                var b = clamp01((p - 0.3) / 0.3);
                if (p >= 0.3) ips.forEach(function (ip) {
                    var e = ease(b);
                    if (b < 1) dot(ctx, dns.x + (ip.x - 22 - dns.x) * e, dns.y + (ip.y - dns.y) * e, 3.5, C.a);
                    else rect(ctx, ip.x - 22, ip.y - 6, 44, 12, alpha(C.green, 0.55));
                });
                var c = clamp01((p - 0.62) / 0.15);
                if (c > 0) {
                    ctx.globalAlpha = c;
                    ctx.strokeStyle = C.b; ctx.lineWidth = 2.5;
                    ctx.beginPath(); ctx.arc(name.x, name.y + 22, 6, Math.PI, 0); ctx.stroke();
                    rect(ctx, name.x - 9, name.y + 22, 18, 13, C.b);
                    ctx.globalAlpha = 1;
                }
            }
        };
    });

    // A ?photo= link builds the gallery a batch at a time, scrolls to its
    // frame, and the frame grows out of its tile into the lightbox.
    def('deep-links-into-a-photo-gallery', function (w, h, rnd) {
        var t = 0, CYCLE = 480, COLS = 6, ROWS = 14, TR = 12, TC = 2;
        var pad = w * 0.06, gap = 4, tw = (w - pad * 2 - gap * (COLS - 1)) / COLS, th = tw * 0.66, pitch = th + gap;
        var top = h * 0.22, view = h * 0.74, shade = [];
        for (var i = 0; i < ROWS * COLS; i++) shade.push(0.08 + rnd() * 0.14);
        return {
            step: function () { t++; },
            draw: function (ctx) {
                var p = phase(t, CYCLE);
                var rows = 2 + 2 * Math.floor(clamp01(p / 0.4) * (ROWS / 2 - 1));
                var loading = Math.max(0, rows * pitch - view), aim = TR * pitch + th / 2 - view / 2;
                var scroll = loading + (aim - loading) * ease(clamp01((p - 0.4) / 0.08));
                ctx.save(); ctx.beginPath(); ctx.rect(0, top, w, view); ctx.clip();
                for (var r = 0; r < rows; r++) {
                    var y = top + r * pitch - scroll;
                    if (y + th < top || y > top + view) continue;
                    for (var c = 0; c < COLS; c++) rect(ctx, pad + c * (tw + gap), y, tw, th, alpha('#ffffff', shade[r * COLS + c]));
                }
                var tx = pad + TC * (tw + gap), ty = top + TR * pitch - scroll, found = p > 0.42;
                if (found) { ctx.strokeStyle = C.b; ctx.lineWidth = 2; ctx.strokeRect(tx - 1, ty - 1, tw + 2, th + 2); }
                ctx.restore();
                var g = p < 0.52 ? 0 : p < 0.64 ? ease((p - 0.52) / 0.12) : p < 0.86 ? 1 : 1 - ease(clamp01((p - 0.86) / 0.1));
                if (g > 0) {
                    var bw = w * 0.62, bh = bw * 0.62, bx = (w - bw) / 2, by = top + (view - bh) / 2;
                    var x = tx + (bx - tx) * g, y2 = ty + (by - ty) * g, fw = tw + (bw - tw) * g, fh = th + (bh - th) * g;
                    rect(ctx, 0, 0, w, h, alpha('#000000', 0.55 * g));
                    rect(ctx, x, y2, fw, fh, C.ink);
                    rect(ctx, x + fw * 0.04, y2 + fh * 0.06, fw * 0.92, fh * 0.88, alpha(C.a, 0.75));
                    dot(ctx, x + fw * 0.72, y2 + fh * 0.32, fh * 0.12, C.b);
                }
                rect(ctx, pad, h * 0.05, w - pad * 2, h * 0.11, alpha('#ffffff', 0.16));
                text(ctx, p < 0.96 ? 'gallery.html?photo=318' : 'gallery.html', w / 2, h * 0.105, 10, C.ink, 600, 'center');
            }
        };
    });

    // A pointer drifts onto the dotted words in a paragraph, and each one
    // opens a card with its definition.
    def('the-tooltip-factory', function (w, h, rnd) {
        var t = 0, STEP = 200, pad = w * 0.08, rows = [], terms = [];
        for (var r = 0; r < 5; r++) rows.push({ y: h * (0.4 + r * 0.11), len: (w - pad * 2) * (r === 4 ? 0.55 : 0.85 + rnd() * 0.15) });
        [[1, 0.18], [2, 0.55], [4, 0.1]].forEach(function (k) {
            terms.push({ x: pad + (w - pad * 2) * k[1], y: rows[k[0]].y, len: (w - pad * 2) * (0.16 + rnd() * 0.08), lines: 2 + ((rnd() * 2) | 0) });
        });
        var pointer = { x: w * 0.9, y: h * 0.95 };
        return {
            step: function () {
                t++;
                var term = terms[Math.floor(t / STEP) % terms.length];
                pointer.x += (term.x + term.len * 0.5 - pointer.x) * 0.08;
                pointer.y += (term.y + 2 - pointer.y) * 0.08;
            },
            draw: function (ctx) {
                var p = phase(t, STEP), on = Math.floor(t / STEP) % terms.length;
                rows.forEach(function (row) { rect(ctx, pad, row.y - 3, row.len, 6, alpha('#ffffff', 0.16)); });
                terms.forEach(function (term, i) {
                    rect(ctx, term.x, term.y - 3, term.len, 6, i === on && p > 0.3 ? C.ink : alpha('#ffffff', 0.45));
                    for (var d = term.x; d < term.x + term.len; d += 4) dot(ctx, d + 1, term.y + 7, 0.9, C.b);
                });
                var term = terms[on], a = clamp01((p - 0.3) / 0.1) * (1 - clamp01((p - 0.88) / 0.1));
                if (a > 0) {
                    var cw = w * 0.52, ch = h * (0.08 + term.lines * 0.055);
                    var cx = Math.min(w - pad * 0.5 - cw, Math.max(pad * 0.5, term.x + term.len / 2 - cw / 2)), cy = term.y - 14 - ch;
                    ctx.globalAlpha = a;
                    rect(ctx, cx, cy, cw, ch, alpha('#000000', 0.8));
                    dot(ctx, cx + 12, cy + 14, 4, C.blue);
                    for (var l = 0; l < term.lines; l++) rect(ctx, cx + 22, cy + 11 + l * h * 0.055, (cw - 34) * (l === term.lines - 1 ? 0.6 : 1), 4, C.ink);
                    ctx.globalAlpha = 1;
                }
                ctx.fillStyle = C.ink; ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 1;
                ctx.beginPath(); ctx.moveTo(pointer.x, pointer.y); ctx.lineTo(pointer.x, pointer.y + 13); ctx.lineTo(pointer.x + 3.5, pointer.y + 10); ctx.lineTo(pointer.x + 9, pointer.y + 9); ctx.closePath(); ctx.fill(); ctx.stroke();
            }
        };
    });

    // Photographs crossfade on a television while a fire's sound bars
    // flicker underneath it.
    def('turning-my-gallery-into-a-wallpaper', function (w, h, rnd) {
        var t = 0, STEP = 200, tv = { x: w * 0.12, y: h * 0.1, w: w * 0.76, h: h * 0.6 }, shots = [], bars = [];
        var skies = [C.blue, C.a, C.b, C.green];
        for (var i = 0; i < 4; i++) {
            var hills = [];
            for (var k = 0; k <= 6; k++) hills.push(0.45 + rnd() * 0.35);
            shots.push({ sky: skies[i], hills: hills, sun: [0.15 + rnd() * 0.7, 0.18 + rnd() * 0.2] });
        }
        for (var b = 0; b < 14; b++) bars.push(rnd());
        function paint(ctx, shot, a) {
            ctx.globalAlpha = a;
            rect(ctx, tv.x, tv.y, tv.w, tv.h, alpha(shot.sky, 0.35));
            dot(ctx, tv.x + tv.w * shot.sun[0], tv.y + tv.h * shot.sun[1], tv.h * 0.09, alpha(C.b, 0.9));
            ctx.fillStyle = alpha('#000000', 0.55);
            ctx.beginPath(); ctx.moveTo(tv.x, tv.y + tv.h);
            shot.hills.forEach(function (v, k) { ctx.lineTo(tv.x + tv.w * k / 6, tv.y + tv.h * v); });
            ctx.lineTo(tv.x + tv.w, tv.y + tv.h); ctx.closePath(); ctx.fill();
            ctx.globalAlpha = 1;
        }
        return {
            step: function () { t++; },
            draw: function (ctx) {
                var n = Math.floor(t / STEP), p = phase(t, STEP), fade = clamp01((p - 0.8) / 0.2);
                paint(ctx, shots[n % shots.length], 1);
                if (fade > 0) paint(ctx, shots[(n + 1) % shots.length], ease(fade));
                ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.strokeRect(tv.x, tv.y, tv.w, tv.h);
                rect(ctx, w * 0.44, tv.y + tv.h + 2, w * 0.12, 5, C.ink);
                rect(ctx, tv.x, tv.y + tv.h - 4, tv.w * p, 3, alpha('#ffffff', 0.6));
                var bw = w * 0.4 / bars.length;
                bars.forEach(function (v, i) {
                    var bh = h * (0.04 + 0.1 * Math.abs(Math.sin(t * (0.05 + v * 0.08) + v * 9)));
                    rect(ctx, w * 0.3 + i * bw, h * 0.95 - bh, bw * 0.6, bh, i % 3 ? C.b : C.red);
                });
            }
        };
    });

    // A share card builds itself: a photograph, a darkening scrim, the
    // title, then the site's name, and starts over on a new photograph.
    def('share-cards-drawn-by-a-script', function (w, h, rnd) {
        var t = 0, STEP = 300, cw = w * 0.8, ch = cw * 630 / 1200, cx = (w - cw) / 2, cy = (h - ch) / 2, cards = [];
        if (ch > h * 0.86) { ch = h * 0.86; cw = ch * 1200 / 630; cx = (w - cw) / 2; cy = (h - ch) / 2; }
        var skies = [C.blue, C.a, C.green, C.b];
        for (var i = 0; i < 4; i++) {
            var hills = [];
            for (var k = 0; k <= 5; k++) hills.push(0.35 + rnd() * 0.4);
            cards.push({ sky: skies[i], hills: hills, title: 0.5 + rnd() * 0.35 });
        }
        return {
            step: function () { t++; },
            draw: function (ctx) {
                var c = cards[Math.floor(t / STEP) % cards.length], p = phase(t, STEP);
                var photo = ease(p / 0.15), scrim = ease((p - 0.18) / 0.15), title = clamp01((p - 0.36) / 0.25), name = ease((p - 0.64) / 0.1);
                ctx.globalAlpha = photo;
                rect(ctx, cx, cy, cw, ch, alpha(c.sky, 0.4));
                ctx.fillStyle = alpha('#000000', 0.45);
                ctx.beginPath(); ctx.moveTo(cx, cy + ch);
                c.hills.forEach(function (v, k) { ctx.lineTo(cx + cw * k / 5, cy + ch * v); });
                ctx.lineTo(cx + cw, cy + ch); ctx.closePath(); ctx.fill();
                ctx.globalAlpha = 1;
                for (var s = 0; s < 6; s++) rect(ctx, cx, cy + ch * (0.4 + s * 0.1), cw, ch * 0.1, alpha('#000000', scrim * 0.12 * (s + 1)));
                for (var s2 = 0; s2 < 4; s2++) rect(ctx, cx + cw * s2 * 0.1, cy, cw * 0.1, ch, alpha('#000000', scrim * 0.1 * (4 - s2)));
                var tw = cw * c.title;
                if (title > 0) rect(ctx, cx + cw * 0.06, cy + ch * 0.58, Math.min(1, title * 2) * tw, ch * 0.09, C.ink);
                if (title > 0.5) rect(ctx, cx + cw * 0.06, cy + ch * 0.71, (title - 0.5) * 2 * tw * 0.6, ch * 0.09, C.ink);
                if (name > 0) {
                    ctx.globalAlpha = name;
                    text(ctx, 'kenreid.co.uk', cx + cw * 0.06, cy + ch * 0.9, Math.max(9, ch * 0.08), C.b, 700);
                    ctx.globalAlpha = 1;
                }
                ctx.strokeStyle = alpha('#ffffff', 0.5); ctx.lineWidth = 1; ctx.strokeRect(cx, cy, cw, ch);
            }
        };
    });

    // Translucent triangles, nudged one at a time, settle into "Hi" while
    // a fitness bar fills underneath.
    def('a-headline-that-evolves-itself', function (w, h, rnd) {
        var strokes = [[0.30, 0.2, 0.30, 0.72], [0.30, 0.46, 0.46, 0.46], [0.46, 0.2, 0.46, 0.72], [0.60, 0.36, 0.60, 0.72], [0.60, 0.2, 0.60, 0.25]];
        var n = 40, tris = [], t = 0;
        function reset() {
            tris = [];
            for (var i = 0; i < n; i++) {
                var s = strokes[i % strokes.length], k = rnd();
                tris.push({ x: rnd() * w, y: rnd() * h * 0.8, tx: (s[0] + (s[2] - s[0]) * k) * w, ty: (s[1] + (s[3] - s[1]) * k) * h, r: rnd() * TAU, c: rnd() < 0.5 ? C.a : C.b });
            }
        }
        reset();
        return {
            step: function () {
                t++;
                if (t % 600 === 0) reset();
                for (var j = 0; j < 4; j++) {
                    var p = tris[(rnd() * n) | 0];
                    p.x += (p.tx - p.x) * 0.25 + (rnd() - 0.5) * 4;
                    p.y += (p.ty - p.y) * 0.25 + (rnd() - 0.5) * 4;
                }
            },
            draw: function (ctx) {
                var err = 0;
                tris.forEach(function (p) {
                    err += Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y);
                    var s = h * 0.07;
                    ctx.fillStyle = alpha(p.c, 0.45);
                    ctx.beginPath();
                    for (var v = 0; v < 3; v++) { var a = p.r + v * TAU / 3; ctx[v ? 'lineTo' : 'moveTo'](p.x + Math.cos(a) * s, p.y + Math.sin(a) * s); }
                    ctx.fill();
                });
                var fit = clamp01(1 - err / (n * w * 0.35));
                rect(ctx, w * 0.2, h * 0.86, w * 0.6, 4, 'rgba(255,255,255,0.12)');
                rect(ctx, w * 0.2, h * 0.86, w * 0.6 * fit, 4, C.green);
            }
        };
    });

    // The signal drops; the page keeps coming out of the cache.
    // A row of three cards; a pointer glides onto one and its cover wakes
    // (dots drifting, a small chart climbing) until the pointer moves on.
    def('every-card-has-a-sketch', function (w, h, rnd) {
        var t = 0, CYCLE = 240, cw = w * 0.26, ch = h * 0.62, gap = (w - cw * 3) / 4, top = h * 0.19;
        var dots = [], pointer = { x: -20, y: h + 20 };
        for (var i = 0; i < 14; i++) dots.push([rnd(), rnd(), 0.2 + rnd() * 0.6]);
        return {
            step: function () {
                t++;
                var p0 = phase(t, CYCLE), which = Math.floor(t / CYCLE) % 3;
                var cx = gap + which * (cw + gap) + cw * 0.5, cy = top + ch * 0.45;
                var tx = p0 < 0.25 ? cx + (0.25 - p0) * 4 * w * 0.3 : cx, ty = p0 < 0.25 ? cy + (0.25 - p0) * 4 * h * 0.5 : cy;
                pointer.x += (tx - pointer.x) * 0.15; pointer.y += (ty - pointer.y) * 0.15;
            },
            draw: function (ctx) {
                var p0 = phase(t, CYCLE), which = Math.floor(t / CYCLE) % 3, live = p0 > 0.22;
                for (var c = 0; c < 3; c++) {
                    var x = gap + c * (cw + gap), on = live && c === which;
                    rect(ctx, x, top, cw, ch, on ? alpha('#ffffff', 0.06) : alpha('#ffffff', 0.12));
                    rect(ctx, x, top + ch * 0.62, cw, ch * 0.38, alpha('#000000', 0.25));
                    rect(ctx, x + cw * 0.1, top + ch * 0.72, cw * 0.6, 3, C.dim);
                    rect(ctx, x + cw * 0.1, top + ch * 0.82, cw * 0.4, 3, C.dim);
                    if (!on) continue;
                    for (var d = 0; d < dots.length; d++) {
                        var k = dots[d], dx = x + cw * ((k[0] + t * 0.004 * k[2]) % 1), dy = top + ch * 0.6 * ((k[1] + Math.sin(t / 30 + d) * 0.02 + 1) % 1);
                        dot(ctx, dx, dy, 2, d % 3 ? C.ink : C.a);
                    }
                    var bars = 5;
                    for (var b = 0; b < bars; b++) {
                        var bh = ch * 0.3 * clamp01((p0 - 0.22) * 3 - b * 0.15) * (0.4 + 0.6 * ((b * 7) % 5) / 4);
                        rect(ctx, x + cw * 0.15 + b * cw * 0.14, top + ch * 0.58 - bh, cw * 0.09, bh, C.b);
                    }
                }
                // the pointer
                ctx.fillStyle = C.ink; ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 1;
                ctx.beginPath(); ctx.moveTo(pointer.x, pointer.y); ctx.lineTo(pointer.x, pointer.y + 13); ctx.lineTo(pointer.x + 3.5, pointer.y + 10); ctx.lineTo(pointer.x + 9, pointer.y + 9); ctx.closePath(); ctx.fill(); ctx.stroke();
            }
        };
    });

    def('reading-this-site-offline', function (w, h, rnd) {
        var t = 0;
        return {
            step: function () { t = (t + 1) % 300; },
            draw: function (ctx) {
                var off = t > 90;
                for (var i = 0; i < 3; i++) { ctx.strokeStyle = off ? 'rgba(255,255,255,0.15)' : C.ink; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(w * 0.2, h * 0.5, 10 + i * 10, 3.6, 5.8); ctx.stroke(); }
                dot(ctx, w * 0.2, h * 0.5, 3, off ? C.red : C.ink);
                if (off) line(ctx, w * 0.1, h * 0.7, w * 0.3, h * 0.28, C.red, 2.5);
                rect(ctx, w * 0.45, h * 0.3, w * 0.16, h * 0.4, 'rgba(255,255,255,0.12)'); text(ctx, 'cache', w * 0.53, h * 0.5, 9, C.dim, 700, 'center');
                var k = ((t * 1.5) % 100) / 100;
                rect(ctx, w * 0.62 + w * 0.22 * k, h * 0.42, 14, 18, C.b);
                rect(ctx, w * 0.86, h * 0.26, w * 0.1, h * 0.48, 'rgba(255,255,255,0.18)');
                text(ctx, off ? 'offline, still reading' : 'online', w * 0.5, h * 0.9, 9, off ? C.b : C.dim, 700, 'center');
            }
        };
    });

    // Markup on the left types itself; the page on the right sets each
    // line as it lands: a heading, justified rules, a proper sum.
    def('why-i-love-latex', function (w, h, rnd) {
        var src = ['\\section{Why}', 'Because', '$\\sum_{i=1}^{n} x_i$', 'is beautiful.'], t = 0, PER = 26, HOLD = 150;
        return {
            step: function () { t = (t + 1) % (src.length * PER + HOLD); },
            draw: function (ctx) {
                var done = Math.min(src.length, (t / PER) | 0), partial = (t % PER) / PER;
                var mono = 'ui-monospace, Menlo, Consolas, monospace', fs = Math.max(8, Math.min(11, w * 0.028));
                for (var i = 0; i < src.length; i++) {
                    if (i > done) break;
                    var str = i < done ? src[i] : src[i].slice(0, Math.ceil(src[i].length * partial));
                    text(ctx, str, w * 0.06, h * (0.2 + i * 0.16), fs, C.a, 500, 'left', mono);
                    if (i === done && (t % 20) < 10) text(ctx, '|', w * 0.06 + ctx.measureText(str).width + 2, h * (0.2 + i * 0.16), fs, C.ink, 500, 'left', mono);
                }
                // the page
                var px = w * 0.56, py = h * 0.1, pw = w * 0.38, ph = h * 0.8;
                rect(ctx, px, py, pw, ph, '#f5f0e8');
                rect(ctx, px + 3, py + 3, pw, ph, 'rgba(0,0,0,0.25)'); rect(ctx, px, py, pw, ph, '#f5f0e8');
                var set = done + (partial > 0.99 ? 1 : 0), inner = px + pw * 0.12, iw = pw * 0.76, y = py + ph * 0.16;
                if (set >= 1) { text(ctx, 'Why', inner, y, Math.max(9, pw * 0.11), '#1f1b17', 700, 'left', 'Lora, Georgia, serif'); y += ph * 0.16; }
                if (set >= 2) { [1, 0.92, 1][0]; for (var l = 0; l < 3; l++) { rect(ctx, inner, y, iw * (l === 2 ? 0.55 : 1), 1.5, '#4a443c'); y += ph * 0.07; } y += ph * 0.03; }
                if (set >= 3) { text(ctx, '\u2211', inner + iw * 0.5 - pw * 0.12, y + ph * 0.05, Math.max(12, pw * 0.16), '#1f1b17', 400, 'center', 'Lora, Georgia, serif'); text(ctx, 'x', inner + iw * 0.5 + pw * 0.06, y + ph * 0.05, Math.max(8, pw * 0.09), '#1f1b17', 400, 'center', 'Lora, Georgia, serif'); text(ctx, 'i', inner + iw * 0.5 + pw * 0.12, y + ph * 0.09, Math.max(6, pw * 0.06), '#1f1b17', 400, 'center', 'Lora, Georgia, serif'); y += ph * 0.2; }
                if (set >= 4) { for (var m = 0; m < 3; m++) { rect(ctx, inner, y, iw * (m === 2 ? 0.4 : 1), 1.5, '#4a443c'); y += ph * 0.07; } }
                if (t > src.length * PER + 10) text(ctx, 'pdflatex: ok', w * 0.06, h * 0.08, fs, C.green, 700, 'left', mono);
            }
        };
    });

    // An equaliser plays and the counter climbs to fifty thousand.
    def('what-50000-scrobbles-say-about-me', function (w, h, rnd) {
        var bars = [], t = 0; for (var i = 0; i < 24; i++) bars.push(rnd());
        return {
            step: function () { t++; bars = bars.map(function (b) { return Math.max(0.05, Math.min(1, b + (rnd() - 0.5) * 0.25)); }); },
            draw: function (ctx) {
                var bw = w * 0.8 / 24;
                bars.forEach(function (b, i) { var bh = h * 0.42 * b; rect(ctx, w * 0.1 + i * bw, h * 0.72 - bh, bw - 2, bh, i % 3 ? C.b : C.a); });
                var n = Math.min(50000, (t * 137) % 60000);
                text(ctx, n.toLocaleString(), w * 0.5, h * 0.2, 20, C.ink, 700, 'center');
                text(ctx, 'plays', w * 0.5, h * 0.88, 9, C.dim, 600, 'center');
            }
        };
    });

    // Four "learner types" fill; the test scores come out level.
    def('why-you-arent-a-visual-learner', function (w, h, rnd) {
        var labels = ['V', 'A', 'R', 'K'], t = 0;
        return {
            step: function () { t = (t + 1) % 300; },
            draw: function (ctx) {
                labels.forEach(function (l, i) {
                    var x = w * (0.2 + i * 0.2), quiz = [0.9, 0.4, 0.55, 0.3][i], score = 0.62;
                    var p = ease(Math.min(1, t / 80)), q = ease(Math.max(0, (t - 120) / 80));
                    var v = quiz * p + (score - quiz * p) * q;
                    rect(ctx, x - 16, h * 0.78 - h * 0.55 * v, 32, h * 0.55 * v, q > 0.5 ? C.b : C.a);
                    text(ctx, l, x, h * 0.88, 11, C.ink, 700, 'center');
                });
                text(ctx, t < 120 ? 'the quiz says' : 'the tests say', w * 0.5, h * 0.1, 10, C.dim, 600, 'center');
            }
        };
    });

    // A dial-up bar creeps, windows pop, and the whole thing fades to static.
    def('life-and-death-of-the-early-internet', function (w, h, rnd) {
        var t = 0, wins = [];
        return {
            step: function () { t = (t + 1) % 360; if (t === 0) wins = []; if (t > 100 && t % 30 === 0 && wins.length < 5) wins.push({ x: w * (0.1 + rnd() * 0.5), y: h * (0.1 + rnd() * 0.5) }); },
            draw: function (ctx) {
                for (var y = 0; y < h; y += 4) rect(ctx, 0, y, w, 1, 'rgba(255,255,255,0.05)');
                var p = Math.min(1, t / 100);
                rect(ctx, w * 0.2, h * 0.5, w * 0.6, 12, 'rgba(255,255,255,0.15)'); rect(ctx, w * 0.2, h * 0.5, w * 0.6 * p, 12, C.b);
                text(ctx, p < 1 ? 'Connecting at 56 kbps' + '.'.repeat((t / 10) % 4 | 0) : 'Connected', w * 0.5, h * 0.4, 10, C.ink, 600, 'center');
                wins.forEach(function (win) { rect(ctx, win.x, win.y, w * 0.3, h * 0.28, 'rgba(255,255,255,0.18)'); rect(ctx, win.x, win.y, w * 0.3, 8, C.blue); });
                if (t > 300) rect(ctx, 0, 0, w, h, 'rgba(0,0,0,' + ((t - 300) / 60).toFixed(2) + ')');
            }
        };
    });

    // Dates in every format scramble, then snap into one sortable column.
    def('iso-8601-date-cult', function (w, h, rnd) {
        var messy = ['12/05/2026', '05/12/2026', 'May 12, 2026', '12.5.26', '5-12-2026', '12 May 2026'], t = 0;
        return {
            step: function () { t = (t + 1) % 300; },
            draw: function (ctx) {
                var p = ease(Math.max(0, (t - 100) / 100));
                messy.forEach(function (d, i) {
                    var x0 = w * (0.1 + rnd() * 0), y0 = h * (0.12 + i * 0.14), x = w * 0.12 + (w * 0.55 - w * 0.12) * p;
                    var jit = (1 - p) * Math.sin(t / 7 + i) * 3;
                    text(ctx, p > 0.9 ? '2026-05-12' : d, x + jit, y0, 11, p > 0.9 ? C.b : C.ink, p > 0.9 ? 700 : 500, 'left', 'ui-monospace, monospace');
                });
                text(ctx, p > 0.9 ? 'sortable' : 'ambiguous', w * 0.5, h * 0.94, 9, p > 0.9 ? C.green : C.red, 700, 'center');
            }
        };
    });

    // A rainbow chart becomes an accessible one: fewer hues, patterns, labels.
    def('accessibility-first-product-design-data-science', function (w, h, rnd) {
        var vals = [0.5, 0.8, 0.35, 0.65, 0.9], t = 0, rainbow = ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5'];
        return {
            step: function () { t = (t + 1) % 280; },
            draw: function (ctx) {
                var fixed = t > 140, bw = w * 0.12, grow = ease(Math.min(1, (t % 140) / 40));
                vals.forEach(function (v, i) {
                    var x = w * 0.14 + i * w * 0.16, bh = h * 0.55 * v * grow;
                    rect(ctx, x, h * 0.8 - bh, bw, bh, fixed ? (i % 2 ? C.b : C.a) : rainbow[i]);
                    if (fixed && i % 2) { ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1; for (var s = 0; s < bh; s += 6) line(ctx, x, h * 0.8 - bh + s, x + bw, h * 0.8 - bh + s, 'rgba(0,0,0,0.45)', 1); }
                    if (fixed) text(ctx, Math.round(v * 100), x + bw / 2, h * 0.8 - bh - 8, 8, C.ink, 700, 'center');
                });
                text(ctx, fixed ? 'labels, pattern, contrast' : 'colour alone', w * 0.5, h * 0.1, 9, fixed ? C.green : C.red, 700, 'center');
            }
        };
    });

    /* ------------------------------------------------- thinking and society */

    // A night's sleep drawn as a hypnogram: four or five cycles down into
    // deep sleep and back up to REM, while a moon crosses the sky.
    def('sleep-science', function (w, h, rnd) {
        var t = 0, cycle = 480;
        // Stage per step: 0 awake, 1 REM, 2 light, 3 deep. Deep sleep comes
        // early in the night and REM grows toward morning.
        var stages = [0, 2, 3, 3, 2, 1, 2, 3, 3, 2, 1, 2, 3, 2, 1, 1, 2, 2, 1, 1, 2, 1, 1, 0]
            .map(function (s) { return s / 3; });
        return {
            step: function () { t++; },
            draw: function (ctx) {
                var p = clamp01(phase(t, cycle) * 1.15), x0 = w * 0.17, x1 = w * 0.94, top = h * 0.4, bot = h * 0.86;
                ['awake', 'REM', 'light', 'deep'].forEach(function (l, i) {
                    var y = top + (bot - top) * i / 3;
                    line(ctx, x0, y, x1, y, 'rgba(255,255,255,0.07)', 1);
                    text(ctx, l, x0 - 4, y, 8, C.dim, 600, 'right');
                });
                ctx.strokeStyle = C.blue; ctx.lineWidth = 2; ctx.beginPath();
                var n = stages.length, shown = Math.max(1, Math.floor(p * n));
                for (var i = 0; i < shown; i++) {
                    var xa = x0 + (x1 - x0) * i / n, xb = x0 + (x1 - x0) * (i + 1) / n, y = top + (bot - top) * stages[i];
                    if (i === 0) ctx.moveTo(xa, y); else ctx.lineTo(xa, y);
                    ctx.lineTo(xb, y);
                }
                ctx.stroke();
                var m = phase(t, cycle);
                dot(ctx, w * (0.12 + 0.76 * m), h * (0.3 - Math.sin(m * Math.PI) * 0.16), 9, C.b);
                dot(ctx, w * (0.12 + 0.76 * m) + 4, h * (0.3 - Math.sin(m * Math.PI) * 0.16) - 3, 8, C.veil);
            }
        };
    });

    // A fear meter driven by headlines: the rare and vivid beat the common.
    def('the-availability-heuristic-runs-the-news', function (w, h, rnd) {
        var t = 0, fear = 0.2, items = [];
        for (var i = 0; i < 4; i++) items.push({ vivid: i % 2 === 1, x: w * (0.2 + i * 0.3), y: h * (0.2 + rnd() * 0.3) });
        return {
            step: function () { t++; if (t % 50 === 0) items.push({ vivid: rnd() < 0.5, x: w, y: h * (0.2 + rnd() * 0.3) }); items.forEach(function (it) { it.x -= 2.4; }); items = items.filter(function (it) { return it.x > -80; }); var want = items.some(function (it) { return it.vivid && it.x < w * 0.6; }) ? 0.9 : 0.2; fear += (want - fear) * 0.05; },
            draw: function (ctx) {
                items.forEach(function (it) { rect(ctx, it.x, it.y - 7, 70, 14, it.vivid ? C.red : 'rgba(255,255,255,0.2)'); if (it.vivid) text(ctx, 'BREAKING', it.x + 35, it.y, 7, '#fff', 700, 'center'); });
                rect(ctx, w * 0.1, h * 0.78, w * 0.8, 10, 'rgba(255,255,255,0.12)'); rect(ctx, w * 0.1, h * 0.78, w * 0.8 * fear, 10, fear > 0.5 ? C.red : C.green);
                text(ctx, 'felt risk', w * 0.5, h * 0.92, 9, C.dim, 600, 'center');
                text(ctx, 'actual', w * 0.1 + w * 0.8 * 0.2, h * 0.7, 8, C.dim, 600, 'center'); line(ctx, w * 0.1 + w * 0.8 * 0.2, h * 0.74, w * 0.1 + w * 0.8 * 0.2, h * 0.9, C.dim, 1);
            }
        };
    });

    // A lens sweeps a scatter and only the agreeing points light up.
    def('confirmation-bias-is-the-mother-bias', function (w, h, rnd) {
        var pts = [], t = 0; for (var i = 0; i < 60; i++) pts.push([w * (0.08 + rnd() * 0.84), h * (0.12 + rnd() * 0.7)]);
        return {
            step: function () { t++; },
            draw: function (ctx) {
                var lx = w * 0.5 + Math.sin(t / 50) * w * 0.3, ly = h * 0.45 + Math.cos(t / 70) * h * 0.2;
                line(ctx, w * 0.08, h * 0.7, w * 0.92, h * 0.2, C.b, 1.5);
                pts.forEach(function (p) { var near = Math.hypot(p[0] - lx, p[1] - ly) < 48; var above = p[1] < h * 0.7 - (p[0] - w * 0.08) / (w * 0.84) * h * 0.5 + 12 && p[1] > h * 0.7 - (p[0] - w * 0.08) / (w * 0.84) * h * 0.5 - 12; dot(ctx, p[0], p[1], near && above ? 3.5 : 2, near ? (above ? C.b : 'rgba(255,255,255,0.12)') : 'rgba(255,255,255,0.35)'); });
                ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(lx, ly, 48, 0, TAU); ctx.stroke();
                text(ctx, 'confidence ' + Math.min(99, 60 + ((t / 8) % 40) | 0) + '%', w * 0.5, h * 0.92, 9, C.dim, 600, 'center');
            }
        };
    });

    // Words stream past; once one is learned it lights up every time, at the same rate as before.
    def('baader-meinhof-and-friends', function (w, h, rnd) {
        var words = ['the', 'podcast', 'novel', 'meeting', 'said', 'window', 'news', 'and', 'today', 'book', 'of', 'word'],
            target = 'defenestration', size = Math.max(7, Math.min(10, h * 0.045)),
            rows = [], t = 0, n = 0, cycle = 720, learnAt = 150;
        function chip(x) {
            var tg = rnd() < 0.09, s = tg ? target : words[(rnd() * words.length) | 0];
            return { x: x, s: s, tg: tg, wd: s.length * size * 0.6 + 14, seen: false };
        }
        for (var r = 0; r < 4; r++) {
            var row = { y: h * (0.16 + r * 0.17), v: 0.6 + r * 0.18, list: [] }, x = -rnd() * 40;
            while (x < w + 80) { var c = chip(x); row.list.push(c); x += c.wd; }
            rows.push(row);
        }
        return {
            step: function () {
                t++;
                if (t % cycle === 0) n = 0;
                var learned = t % cycle > learnAt;
                rows.forEach(function (row) {
                    row.list.forEach(function (c) {
                        c.x -= row.v;
                        if (learned && c.tg && !c.seen && c.x < w * 0.5) { c.seen = true; n++; }
                    });
                    row.list = row.list.filter(function (c) { return c.x + c.wd > -10; });
                    var last = row.list[row.list.length - 1];
                    if (last.x + last.wd < w + 40) row.list.push(chip(last.x + last.wd));
                });
            },
            draw: function (ctx) {
                var learned = t % cycle > learnAt;
                rows.forEach(function (row) {
                    row.list.forEach(function (c) {
                        var lit = learned && c.tg;
                        text(ctx, c.s, c.x, row.y, size, lit ? C.b : 'rgba(255,255,255,0.3)', lit ? 700 : 400, 'left');
                        if (lit) line(ctx, c.x, row.y + size * 0.7, c.x + ctx.measureText(c.s).width, row.y + size * 0.7, C.b, 1.5);
                    });
                });
                text(ctx, learned ? 'spotted it ' + n + (n === 1 ? ' time' : ' times') : 'defenestration? never heard of it',
                    w * 0.5, h * 0.85, 9, learned ? C.ink : C.dim, 600, 'center');
                if (learned) text(ctx, 'it was always there this often', w * 0.5, h * 0.94, 8, C.dim, 600, 'center');
            }
        };
    });

    // The tolerant circle holds only while it pushes back.
    def('the-paradox-of-tolerance', function (w, h, rnd) {
        var t = 0, intr = [], r = h * 0.3;
        for (var i = 0; i < 8; i++) intr.push({ a: rnd() * TAU, d: h * 0.55 });
        return {
            step: function () { t++; intr.forEach(function (o) { o.d -= 0.5; if (o.d < r + 6) { o.d = r + 6; } }); if (t % 200 > 120) { intr.forEach(function (o) { if (o.d < r + 30) o.d += 3; }); } },
            draw: function (ctx) {
                var cx = w / 2, cy = h / 2;
                ctx.strokeStyle = t % 200 > 120 ? C.b : C.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
                for (var i = 0; i < 12; i++) dot(ctx, cx + Math.cos(i / 12 * TAU) * r * 0.55, cy + Math.sin(i / 12 * TAU) * r * 0.55, 3, 'rgba(255,255,255,0.6)');
                intr.forEach(function (o) { dot(ctx, cx + Math.cos(o.a) * o.d, cy + Math.sin(o.a) * o.d, 5, C.red); });
                text(ctx, t % 200 > 120 ? 'the circle pushes back' : 'the circle is patient', w / 2, h * 0.93, 9, C.dim, 600, 'center');
            }
        };
    });

    // A galaxy of stars, a pulse sent out, and nothing comes back.
    def('the-fermi-paradox-and-the-great-silence', function (w, h, rnd) {
        var stars = [], t = 0; for (var i = 0; i < 140; i++) stars.push([rnd() * w, rnd() * h, 0.5 + rnd() * 1.4]);
        return {
            step: function () { t = (t + 1) % 260; },
            draw: function (ctx) {
                stars.forEach(function (s) { dot(ctx, s[0], s[1], s[2], 'rgba(255,255,255,' + (0.3 + 0.5 * Math.abs(Math.sin(t / 40 + s[0]))).toFixed(2) + ')'); });
                var r = t * 2.2; ctx.strokeStyle = 'rgba(255,232,158,' + Math.max(0, 1 - t / 220).toFixed(2) + ')'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(w * 0.5, h * 0.5, r, 0, TAU); ctx.stroke();
                dot(ctx, w * 0.5, h * 0.5, 3, C.b);
                if (t > 200) text(ctx, '...', w * 0.5, h * 0.5 - 16, 14, C.dim, 700, 'center');
            }
        };
    });

    // A command leaves Earth, takes a day to reach Voyager 1, and the reply takes a day to come back.
    def('voyager-is-still-talking', function (w, h, rnd) {
        var stars = [], t = 0, cycle = 480, half = cycle / 2;
        for (var i = 0; i < 80; i++) stars.push([rnd() * w, rnd() * h, 0.4 + rnd()]);
        return {
            step: function () { t = (t + 1) % cycle; },
            draw: function (ctx) {
                stars.forEach(function (s) { dot(ctx, s[0], s[1], s[2], 'rgba(255,255,255,0.35)'); });
                var ex = w * 0.1, vx = w * 0.84, y = h * 0.52, out = t < half, p = (t % half) / half;
                for (var d = ex + 14; d < vx - 14; d += 9) dot(ctx, d, y, 0.9, C.dim);
                dot(ctx, ex, y, 9, C.blue);
                ctx.save(); ctx.translate(vx, y); ctx.strokeStyle = C.ink; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(-8, 0, 13, -1.1, 1.1); ctx.stroke(); ctx.restore();
                line(ctx, vx + 4, y, vx + w * 0.09, y, C.ink, 2);
                line(ctx, vx + w * 0.04, y, vx + w * 0.07, y - h * 0.1, C.dim, 1.5);
                var x = out ? ex + (vx - ex) * p : vx - (vx - ex) * p, dir = out ? 0 : Math.PI;
                for (var k = 0; k < 3; k++) {
                    ctx.strokeStyle = alpha(out ? C.b : C.a, 0.9 - k * 0.25); ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.arc(x - (out ? k : -k) * 7, y, 9 + k * 5, dir - 0.7, dir + 0.7); ctx.stroke();
                }
                text(ctx, (out ? 'to Voyager 1: ' : 'back to Earth: ') + Math.floor(p * 24) + ' h', w * 0.5, h * 0.22, 10, C.ink, 700, 'center');
                text(ctx, 'one light-day', w * 0.5, h * 0.86, 9, C.dim, 600, 'center');
            }
        };
    });

    // A dam holds. Nothing happens. A counter of nothing-happening climbs.
    def('prevention-of-failure-is-unseen', function (w, h, rnd) {
        var t = 0, level = 0.7;
        return {
            step: function () { t++; level = 0.68 + Math.sin(t / 40) * 0.04; },
            draw: function (ctx) {
                ctx.fillStyle = 'rgba(143,180,230,0.5)'; ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(0, h * (1 - level)); for (var x = 0; x <= w * 0.5; x += 5) ctx.lineTo(x, h * (1 - level) + Math.sin(x / 14 + t / 8) * 2); ctx.lineTo(w * 0.5, h); ctx.closePath(); ctx.fill();
                rect(ctx, w * 0.5, h * 0.2, w * 0.08, h * 0.8, C.ink);
                for (var i = 0; i < 3; i++) rect(ctx, w * 0.66 + i * w * 0.1, h * 0.72, w * 0.06, h * 0.28, 'rgba(255,255,255,0.35)');
                text(ctx, 'disasters: 0', w * 0.78, h * 0.3, 10, C.ink, 700, 'center');
                text(ctx, 'days quiet: ' + (3650 + (t / 30 | 0)), w * 0.78, h * 0.45, 9, C.dim, 600, 'center');
            }
        };
    });

    // A factory's stack against one person's tote bag, to scale.
    def('individualization-of-responsibility', function (w, h, rnd) {
        var puffs = [], t = 0;
        return {
            step: function () { t++; if (t % 6 === 0) puffs.push({ x: w * 0.24, y: h * 0.28, r: 4, a: 0.6 }); puffs.forEach(function (p) { p.y -= 0.8; p.x += 0.6; p.r += 0.25; p.a -= 0.01; }); puffs = puffs.filter(function (p) { return p.a > 0; }); },
            draw: function (ctx) {
                rect(ctx, w * 0.08, h * 0.5, w * 0.3, h * 0.5, 'rgba(255,255,255,0.18)'); rect(ctx, w * 0.2, h * 0.28, w * 0.07, h * 0.24, 'rgba(255,255,255,0.25)');
                puffs.forEach(function (p) { dot(ctx, p.x, p.y, p.r, 'rgba(255,255,255,' + p.a.toFixed(2) + ')'); });
                dot(ctx, w * 0.78, h * 0.66, 5, C.ink); rect(ctx, w * 0.78 - 4, h * 0.7, 8, h * 0.18, C.ink); rect(ctx, w * 0.78 + 6, h * 0.78, 8, 10, C.b);
                rect(ctx, w * 0.55, h * 0.12, w * 0.3 * 0.71, 6, C.red); text(ctx, '71%', w * 0.9, h * 0.15, 9, C.ink, 700, 'center');
                rect(ctx, w * 0.55, h * 0.22, 2, 6, C.b); text(ctx, 'you', w * 0.62, h * 0.25, 9, C.dim, 600, 'left');
            }
        };
    });

    // Ore comes out of the ground; a battery above it fills.
    def('hidden-cost-of-cobalt-congo', function (w, h, rnd) {
        var t = 0, ore = [];
        return {
            step: function () { t++; if (t % 12 === 0) ore.push({ x: w * (0.3 + rnd() * 0.4), y: h * 0.95, p: 0 }); ore.forEach(function (o) { o.p += 0.012; }); ore = ore.filter(function (o) { return o.p < 1; }); },
            draw: function (ctx) {
                rect(ctx, 0, h * 0.6, w, h * 0.4, 'rgba(120,90,60,0.35)');
                for (var i = 0; i < 4; i++) rect(ctx, w * (0.15 + i * 0.22), h * 0.62, 3, h * 0.36, 'rgba(0,0,0,0.5)');
                ore.forEach(function (o) { var e = ease(o.p); dot(ctx, o.x + (w * 0.5 - o.x) * e, o.y + (h * 0.3 - o.y) * e, 4, '#8fb4e6'); });
                var fill = 0.4 + 0.5 * Math.abs(Math.sin(t / 90));
                ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.strokeRect(w * 0.35, h * 0.18, w * 0.3, h * 0.22); rect(ctx, w * 0.65, h * 0.25, 5, h * 0.08, C.ink);
                rect(ctx, w * 0.36, h * 0.19, w * 0.28 * fill, h * 0.2, fill > 0.8 ? C.green : C.b);
                text(ctx, 'Co', w * 0.5, h * 0.52, 10, C.ink, 700, 'center');
            }
        };
    });

    // The fee for one open access paper, bar by bar, from JOSS's $0 to Nature's $12,850.
    def('open-access-charges-the-wrong-people', function (w, h, rnd) {
        var fees = [['JOSS', 0], ['ACM 2026', 350], ['ACM 2027', 750], ['NeuroImage', 3450],
            ['HBM', 3850], ['Lancet Neuro', 6300], ['Nature Neuro', 11690], ['Nature', 12850]], t = 0;
        return {
            step: function () { t = (t + 1) % 360; },
            draw: function (ctx) {
                var rowH = h * 0.8 / fees.length, x0 = w * 0.32, span = w * 0.5;
                text(ctx, 'to publish one paper', w * 0.5, h * 0.07, 9, C.dim, 700, 'center');
                fees.forEach(function (f, i) {
                    var y = h * 0.14 + i * rowH, g = ease((t - i * 16) / 30), last = i === fees.length - 1;
                    text(ctx, f[0], x0 - 6, y + rowH * 0.5, 9, C.ink, 500, 'right');
                    rect(ctx, x0, y + rowH * 0.2, Math.max(1, span * f[1] / 14500 * g), rowH * 0.6, last ? C.b : (f[1] ? C.dim : C.green));
                    if (g > 0.95) text(ctx, '$' + f[1].toLocaleString('en-US'), x0 + span * f[1] / 14500 + 5, y + rowH * 0.5, 9, last ? C.b : (f[1] ? C.ink : C.green), 700, 'left');
                });
            }
        };
    });

    // A token stream against a kettle: the numbers, side by side.
    def('ethics-of-llm-use-not-llms', function (w, h, rnd) {
        var t = 0, toks = [];
        return {
            step: function () { t++; if (t % 4 === 0) toks.push({ x: w * 0.1, y: h * 0.28, w: 6 + rnd() * 14 }); toks.forEach(function (k) { k.x += 2.6; }); toks = toks.filter(function (k) { return k.x < w * 0.9; }); },
            draw: function (ctx) {
                toks.forEach(function (k) { rect(ctx, k.x, k.y - 4, k.w, 8, C.a); });
                text(ctx, 'one answer', w * 0.5, h * 0.14, 9, C.dim, 600, 'center');
                var bars = [['answer', 0.03], ['search x10', 0.08], ['kettle', 0.6], ['drive 1 km', 1]];
                bars.forEach(function (b, i) { var y = h * (0.46 + i * 0.13); rect(ctx, w * 0.36, y - 4, w * 0.56 * b[1], 8, i === 0 ? C.a : 'rgba(255,255,255,0.3)'); text(ctx, b[0], w * 0.33, y, 8, C.ink, 500, 'right'); });
            }
        };
    });

    // Code lines type, a suggestion ghosts in, and the problem is split into blocks.
    def('why-learn-to-code-age-of-ai', function (w, h, rnd) {
        var t = 0;
        return {
            step: function () { t = (t + 1) % 300; },
            draw: function (ctx) {
                var p = ease(Math.min(1, t / 120));
                rect(ctx, w * 0.1, h * 0.14, w * 0.8, h * 0.18, 'rgba(255,255,255,0.14)'); text(ctx, 'the problem', w * 0.5, h * 0.23, 10, C.ink, 700, 'center');
                for (var i = 0; i < 3; i++) { var x = w * (0.1 + i * 0.28), y = h * 0.14 + (h * 0.42 - h * 0.14) * p; rect(ctx, x, y, w * 0.24, h * 0.14, 'rgba(255,232,158,' + (0.2 + 0.4 * p).toFixed(2) + ')'); }
                for (var j = 0; j < 4; j++) rect(ctx, w * 0.12, h * (0.66 + j * 0.07), w * (0.2 + 0.25 * ((j * 5) % 3) / 2) * Math.min(1, Math.max(0, (t - 150 - j * 25) / 25)), 4, C.ink);
                if (t > 260) text(ctx, 'ghost: accept?', w * 0.72, h * 0.72, 8, C.dim, 500, 'center');
            }
        };
    });

    // A knowledge graph grows, node by node, all on one machine.
    def('second-brain-local-llm-professional', function (w, h, rnd) {
        var nodes = [[w / 2, h / 2]], edges = [], t = 0;
        return {
            step: function () { t++; if (t % 20 === 0 && nodes.length < 22) { var p = nodes[(rnd() * nodes.length) | 0], a = rnd() * TAU, d = 30 + rnd() * 40; var n = [Math.min(w - 10, Math.max(10, p[0] + Math.cos(a) * d)), Math.min(h - 10, Math.max(10, p[1] + Math.sin(a) * d))]; nodes.push(n); edges.push([p, n]); } if (t % 600 === 0) { nodes = [[w / 2, h / 2]]; edges = []; } },
            draw: function (ctx) {
                edges.forEach(function (e) { line(ctx, e[0][0], e[0][1], e[1][0], e[1][1], C.dim, 1); });
                nodes.forEach(function (n, i) { dot(ctx, n[0], n[1], i ? 3 : 6, i ? C.ink : C.b); });
                ctx.strokeStyle = C.dim; ctx.setLineDash([4, 4]); ctx.strokeRect(6, 6, w - 12, h - 12); ctx.setLineDash([]);
                text(ctx, 'local', w - 26, h - 14, 8, C.dim, 700, 'center');
            }
        };
    });

    // A population of dots huddles while a single big arrow takes the spotlight.
    def('evolutionary-computation-identity-crisis', function (w, h, rnd) {
        var pop = [], t = 0; for (var i = 0; i < 30; i++) pop.push({ x: w * (0.1 + rnd() * 0.35), y: h * (0.2 + rnd() * 0.6), vx: 0, vy: 0 });
        return {
            step: function () { t++; pop.forEach(function (p) { p.vx += (rnd() - 0.5) * 0.3; p.vy += (rnd() - 0.5) * 0.3; p.vx *= 0.9; p.vy *= 0.9; p.x = Math.min(w * 0.45, Math.max(w * 0.08, p.x + p.vx)); p.y = Math.min(h * 0.85, Math.max(h * 0.15, p.y + p.vy)); }); },
            draw: function (ctx) {
                var glow = 0.5 + 0.5 * Math.sin(t / 30);
                ctx.fillStyle = 'rgba(255,232,158,' + (0.08 + 0.1 * glow).toFixed(2) + ')'; ctx.beginPath(); ctx.moveTo(w * 0.75, 0); ctx.lineTo(w * 0.55, h); ctx.lineTo(w * 0.95, h); ctx.closePath(); ctx.fill();
                ctx.strokeStyle = C.b; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(w * 0.75, h * 0.25); ctx.lineTo(w * 0.75, h * 0.72); ctx.moveTo(w * 0.66, h * 0.62); ctx.lineTo(w * 0.75, h * 0.72); ctx.lineTo(w * 0.84, h * 0.62); ctx.stroke();
                text(ctx, 'GenAI', w * 0.75, h * 0.86, 9, C.b, 700, 'center');
                pop.forEach(function (p) { dot(ctx, p.x, p.y, 2.5, C.ink); });
                text(ctx, 'EC', w * 0.26, h * 0.93, 9, C.dim, 700, 'center');
            }
        };
    });

    /* ------------------------------------------------------- personal */

    // A staircase up; the line labelled otherwise is crossed out.
    def('my-teacher-said-i-shouldnt-go-to-university', function (w, h, rnd) {
        var t = 0;
        return {
            step: function () { t = (t + 1) % 260; },
            draw: function (ctx) {
                var steps = 7, p = Math.min(1, t / 200);
                for (var i = 0; i < steps; i++) rect(ctx, w * 0.12 + i * w * 0.11, h * 0.85 - i * h * 0.1, w * 0.11, 4, 'rgba(255,255,255,0.35)');
                var k = p * (steps - 1), x = w * 0.12 + k * w * 0.11 + w * 0.05, y = h * 0.85 - Math.floor(k) * h * 0.1 - 10;
                dot(ctx, x, y - 8, 4, C.b); rect(ctx, x - 3, y - 4, 6, 12, C.b);
                text(ctx, 'manual labour', w * 0.32, h * 0.2, 9, C.dim, 600, 'center'); line(ctx, w * 0.14, h * 0.2, w * 0.5, h * 0.2, C.red, 2);
                if (p > 0.95) text(ctx, 'PhD', w * 0.86, h * 0.2, 12, C.ink, 700, 'center');
            }
        };
    });

    // Two dots climb the mountain together; near the top one carries the other.
    def('frodo-sam-and-love', function (w, h, rnd) {
        var t = 0;
        return {
            step: function () { t = (t + 1) % 330; },
            draw: function (ctx) {
                ctx.strokeStyle = C.dim; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, h * 0.9); ctx.quadraticCurveTo(w * 0.5, h * 0.9, w * 0.82, h * 0.2); ctx.lineTo(w, h * 0.35); ctx.stroke();
                var p = Math.min(1, t / 280), x = w * 0.82 * p, y = h * 0.9 - (h * 0.7) * p * p;
                var carry = p > 0.7;
                dot(ctx, x - (carry ? 0 : 9), y - (carry ? 16 : 6), 4, C.a);
                dot(ctx, x + (carry ? 0 : 7), y - 6, 4.5, C.b);
                if (p > 0.97) dot(ctx, w * 0.84, h * 0.16, 3, C.red);
            }
        };
    });

    // A week grid gets filled; the score under it keeps falling.
    def('optimizing-your-schedule', function (w, h, rnd) {
        var cells = [], t = 0, score = 40; for (var i = 0; i < 35; i++) cells.push(rnd() < 0.5 ? (1 + (rnd() * 3 | 0)) : 0);
        return {
            step: function () { t++; if (t % 6 === 0) { var a = (rnd() * 35) | 0, b = (rnd() * 35) | 0; var tmp = cells[a]; cells[a] = cells[b]; cells[b] = tmp; score = Math.max(3, score - (rnd() < 0.7 ? 1 : 0)); } if (t % 500 === 0) score = 40; },
            draw: function (ctx) {
                var cw = w * 0.8 / 7, ch = h * 0.55 / 5;
                cells.forEach(function (c, i) { rect(ctx, w * 0.1 + (i % 7) * cw + 1, h * 0.14 + Math.floor(i / 7) * ch + 1, cw - 2, ch - 2, c === 0 ? 'rgba(255,255,255,0.08)' : [0, C.b, C.blue, C.green][c]); });
                text(ctx, 'conflicts: ' + score, w * 0.5, h * 0.86, 10, score < 6 ? C.green : C.ink, 700, 'center');
            }
        };
    });

    // An energy bar drains and refills across a day of blocks.
    def('optimizing-your-schedule-ii', function (w, h, rnd) {
        var blocks = [[0.05, 0.2, -0.4, 'deep work'], [0.28, 0.1, 0.3, 'walk'], [0.42, 0.22, -0.5, 'meetings'], [0.68, 0.1, 0.5, 'nap'], [0.8, 0.15, -0.2, 'admin']], t = 0;
        return {
            step: function () { t = (t + 1) % 320; },
            draw: function (ctx) {
                var p = t / 300, energy = 0.9;
                blocks.forEach(function (b) { var done = Math.min(1, Math.max(0, (p - b[0]) / b[1])); energy += b[2] * done; rect(ctx, w * (0.05 + b[0] * 0.9), h * 0.3, w * b[1] * 0.9 - 2, h * 0.16, b[2] < 0 ? 'rgba(255,150,150,0.5)' : 'rgba(125,211,165,0.5)'); text(ctx, b[3], w * (0.05 + (b[0] + b[1] / 2) * 0.9), h * 0.38, 7, C.ink, 600, 'center'); });
                energy = Math.max(0.05, Math.min(1, energy));
                line(ctx, w * (0.05 + Math.min(1, p) * 0.9), h * 0.26, w * (0.05 + Math.min(1, p) * 0.9), h * 0.5, C.b, 2);
                rect(ctx, w * 0.1, h * 0.7, w * 0.8, 10, 'rgba(255,255,255,0.12)'); rect(ctx, w * 0.1, h * 0.7, w * 0.8 * energy, 10, energy < 0.3 ? C.red : C.green);
                text(ctx, 'energy', w * 0.5, h * 0.88, 9, C.dim, 600, 'center');
            }
        };
    });

    // A golden record drifts out among the stars, leaving a fading trail.
    def('what-we-leave-behind', function (w, h, rnd) {
        var stars = [], t = 0; for (var i = 0; i < 70; i++) stars.push([rnd() * w, rnd() * h, 0.5 + rnd()]);
        return {
            step: function () { t = (t + 1) % 400; },
            draw: function (ctx) {
                stars.forEach(function (s) { dot(ctx, s[0], s[1], s[2], 'rgba(255,255,255,0.45)'); });
                var x = w * 0.1 + (w * 0.8) * (t / 400), y = h * 0.55 - Math.sin(t / 400 * 3.14) * h * 0.2;
                for (var k = 1; k < 30; k++) { var tx = x - k * 3.5; if (tx > 0) dot(ctx, tx, y + Math.sin(k / 3) * 1.5, 1.2, 'rgba(255,232,158,' + (0.5 - k / 60).toFixed(2) + ')'); }
                ctx.save(); ctx.translate(x, y); ctx.rotate(t / 20); dot(ctx, 0, 0, 12, C.b); dot(ctx, 0, 0, 3, '#1a1a1a'); ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1; for (var r = 5; r < 12; r += 2) { ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke(); } ctx.restore();
            }
        };
    });

    // An hourglass runs while a list of "one day" items either get a date or fade.
    def('what-was-i-made-for', function (w, h, rnd) {
        var items = ['learn piano', 'write the book', 'run a marathon', 'see Japan', 'plant a garden'], t = 0, fate = [1, 0, 1, 1, 0];
        return {
            step: function () { t = (t + 1) % 340; },
            draw: function (ctx) {
                var p = t / 340;
                ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(w * 0.12, h * 0.2); ctx.lineTo(w * 0.28, h * 0.2); ctx.lineTo(w * 0.15, h * 0.5); ctx.lineTo(w * 0.28, h * 0.8); ctx.lineTo(w * 0.12, h * 0.8); ctx.lineTo(w * 0.25, h * 0.5); ctx.closePath(); ctx.stroke();
                rect(ctx, w * 0.155, h * 0.5 - h * 0.28 * (1 - p), w * 0.09, h * 0.28 * (1 - p), C.b);
                rect(ctx, w * 0.14, h * 0.8 - h * 0.26 * p, w * 0.12, h * 0.26 * p, C.b);
                items.forEach(function (it, i) { var y = h * (0.18 + i * 0.16), reached = p > 0.15 + i * 0.16; var fade = reached && !fate[i]; ctx.globalAlpha = fade ? Math.max(0.15, 1 - (p - 0.15 - i * 0.16) * 4) : 1; text(ctx, it, w * 0.4, y, 10, reached && fate[i] ? C.ink : C.dim, reached && fate[i] ? 700 : 500); if (reached && fate[i]) text(ctx, 'Sat 10am', w * 0.92, y, 8, C.green, 700, 'right'); ctx.globalAlpha = 1; });
            }
        };
    });

    // A chopper comes in over the tents, rotor turning.
    def('mash-modern-perspective', function (w, h, rnd) {
        var t = 0;
        return {
            step: function () { t = (t + 1) % 360; },
            draw: function (ctx) {
                for (var i = 0; i < 4; i++) { ctx.fillStyle = 'rgba(125,211,165,0.45)'; ctx.beginPath(); ctx.moveTo(w * (0.08 + i * 0.24), h * 0.88); ctx.lineTo(w * (0.18 + i * 0.24), h * 0.66); ctx.lineTo(w * (0.28 + i * 0.24), h * 0.88); ctx.closePath(); ctx.fill(); }
                text(ctx, '4077', w * 0.5, h * 0.95, 9, C.dim, 700, 'center');
                var p = ease(Math.min(1, t / 240)), x = w * 0.1 + w * 0.5 * p, y = h * 0.1 + h * 0.42 * p;
                rect(ctx, x - 14, y, 28, 10, C.ink); rect(ctx, x + 12, y + 2, 22, 3, C.ink); rect(ctx, x - 8, y - 6, 3, 6, C.ink);
                ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2; ctx.beginPath(); var a = t * 0.9; ctx.moveTo(x + Math.cos(a) * 26, y - 6 + Math.sin(a) * 3); ctx.lineTo(x - Math.cos(a) * 26, y - 6 - Math.sin(a) * 3); ctx.stroke();
                if (t > 250) rect(ctx, x - 22, y + 12, 44, 2, C.red);
            }
        };
    });

    // An Orbital turns slowly while a Mind's ship slides past.
    def('the-culture-series', function (w, h, rnd) {
        var t = 0;
        return {
            step: function () { t++; },
            draw: function (ctx) {
                var cx = w * 0.5, cy = h * 0.5;
                ctx.save(); ctx.translate(cx, cy); ctx.scale(1, 0.35); ctx.rotate(t / 200);
                ctx.strokeStyle = C.b; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, h * 0.42, 0, TAU); ctx.stroke();
                ctx.strokeStyle = 'rgba(125,211,165,0.8)'; ctx.lineWidth = 2; for (var i = 0; i < 8; i++) { ctx.beginPath(); ctx.arc(0, 0, h * 0.42, i / 8 * TAU, i / 8 * TAU + 0.35); ctx.stroke(); }
                ctx.restore();
                var sx = (t * 1.3) % (w + 60) - 30; rect(ctx, sx, h * 0.18, 34, 5, C.ink); text(ctx, 'GSV', sx + 17, h * 0.1, 7, C.dim, 700, 'center');
            }
        };
    });

    // Fifty notes travel back along a timeline to a younger dot.
    def('advice-to-my-younger-self', function (w, h, rnd) {
        var notes = [], t = 0;
        return {
            step: function () { t++; if (t % 16 === 0) notes.push({ p: 0, y: h * (0.25 + rnd() * 0.3) }); notes.forEach(function (n) { n.p += 0.012; }); notes = notes.filter(function (n) { return n.p < 1; }); },
            draw: function (ctx) {
                line(ctx, w * 0.1, h * 0.75, w * 0.9, h * 0.75, C.dim, 2);
                dot(ctx, w * 0.12, h * 0.75, 5, C.a); text(ctx, '18', w * 0.12, h * 0.88, 9, C.dim, 600, 'center');
                dot(ctx, w * 0.88, h * 0.75, 7, C.b); text(ctx, 'now', w * 0.88, h * 0.88, 9, C.dim, 600, 'center');
                notes.forEach(function (n) { var e = ease(n.p), x = w * 0.88 - (w * 0.76) * e, y = n.y - Math.sin(e * 3.14) * 10; rect(ctx, x - 8, y - 5, 16, 10, 'rgba(255,255,255,0.8)'); });
                text(ctx, Math.min(50, (t / 16) | 0) + ' / 50', w * 0.5, h * 0.12, 10, C.ink, 700, 'center');
            }
        };
    });

    // A stack of thirteen books; one at a time flies to the friend it suits.
    def('books-i-recommend-to-friends', function (w, h, rnd) {
        var t = 0, flights = [], friends = 4;
        return {
            step: function () { t++; if (t % 40 === 0) flights.push({ k: (rnd() * friends) | 0, p: 0, c: rnd() < 0.5 ? C.a : C.b }); flights.forEach(function (f) { f.p += 0.03; }); flights = flights.filter(function (f) { return f.p < 1; }); },
            draw: function (ctx) {
                for (var i = 0; i < 13; i++) rect(ctx, w * 0.12, h * 0.86 - i * 6, w * 0.16 - (i % 3) * 6, 5, i % 2 ? C.a : C.b);
                for (var f = 0; f < friends; f++) { var fx = w * (0.5 + f * 0.14); dot(ctx, fx, h * 0.5, 6, C.ink); rect(ctx, fx - 4, h * 0.54, 8, 14, C.ink); }
                flights.forEach(function (fl) { var e = ease(fl.p), fx = w * (0.5 + fl.k * 0.14); var x = w * 0.2 + (fx - w * 0.2) * e, y = h * 0.8 - Math.sin(e * 3.14) * h * 0.4 - (h * 0.8 - h * 0.62) * e; rect(ctx, x - 7, y - 4, 14, 8, fl.c); });
            }
        };
    });

    // A cursor writes, deletes, writes; the word count climbs anyway.
    def('how-to-write-a-blog', function (w, h, rnd) {
        var t = 0, lines = [], cur = 0;
        return {
            step: function () { t++; if (rnd() < 0.08) cur = Math.max(0, cur - 8); else cur += 1.4; if (cur > w * 0.7) { lines.push(cur); cur = 0; if (lines.length > 6) lines.shift(); } },
            draw: function (ctx) {
                lines.forEach(function (l, i) { rect(ctx, w * 0.12, h * (0.16 + i * 0.1), l, 3, 'rgba(255,255,255,0.55)'); });
                var y = h * (0.16 + lines.length * 0.1);
                rect(ctx, w * 0.12, y, cur, 3, C.ink); if (t % 40 < 20) rect(ctx, w * 0.12 + cur + 2, y - 6, 2, 14, C.b);
                text(ctx, (Math.round((lines.reduce(function (a, b) { return a + b; }, 0) + cur) / 3) + t / 5 | 0) + ' words', w * 0.85, h * 0.92, 9, C.dim, 600, 'right');
            }
        };
    });

    // The Atlantic crossed, a dot from Stirling to Lansing, and the snow arrives.
    def('from-scotland-to-michigan', function (w, h, rnd) {
        var t = 0, flakes = []; for (var i = 0; i < 30; i++) flakes.push([rnd() * w, rnd() * h, 0.3 + rnd() * 0.7]);
        return {
            step: function () { t = (t + 1) % 400; flakes.forEach(function (f) { f[1] += f[2]; f[0] += Math.sin(t / 20 + f[1]) * 0.3; if (f[1] > h) f[1] = -4; }); },
            draw: function (ctx) {
                var p = ease(Math.min(1, t / 260));
                dot(ctx, w * 0.82, h * 0.32, 8, 'rgba(255,255,255,0.2)'); text(ctx, 'Stirling', w * 0.82, h * 0.18, 8, C.dim, 600, 'center');
                dot(ctx, w * 0.2, h * 0.4, 8, 'rgba(255,255,255,0.2)'); text(ctx, 'Lansing', w * 0.2, h * 0.26, 8, C.dim, 600, 'center');
                ctx.strokeStyle = C.b; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(w * 0.82, h * 0.32); ctx.quadraticCurveTo(w * 0.5, h * 0.05, w * 0.82 + (w * 0.2 - w * 0.82) * p, h * 0.32 + (h * 0.4 - h * 0.32) * p); ctx.stroke(); ctx.setLineDash([]);
                dot(ctx, w * 0.82 + (w * 0.2 - w * 0.82) * p, h * 0.32 + (h * 0.4 - h * 0.32) * p, 4, C.a);
                if (p > 0.9) flakes.forEach(function (f) { dot(ctx, f[0], f[1], 1.5, 'rgba(255,255,255,0.8)'); });
            }
        };
    });

    /* ---------------------------------------------------- books and media */

    // In memory of Sir Patrick Stewart: the Enterprise draws away into the stars, a faint blue wake fading behind it, and the years fade in.
    def('learning-leadership-from-star-trek-and-picard', function (w, h, rnd) {
        var t = 0, cycle = 660, stars = [], trail = [];
        for (var i = 0; i < 46; i++) stars.push([rnd() * w, rnd() * h * 0.8, 0.5 + rnd() * 1.1, rnd() * TAU]);
        function ship(ctx, x, y, s, a) {
            ctx.fillStyle = alpha(C.ink, 0.55 * a);
            ctx.beginPath(); ctx.ellipse(x, y + 10 * s, 8 * s, 5 * s, 0, 0, TAU); ctx.fill();
            rect(ctx, x - 2 * s, y + 2 * s, 4 * s, 7 * s, alpha(C.ink, 0.55 * a));
            rect(ctx, x - 25 * s, y + 7 * s, 12 * s, 3.5 * s, alpha(C.blue, a));
            rect(ctx, x + 13 * s, y + 7 * s, 12 * s, 3.5 * s, alpha(C.blue, a));
            ctx.fillStyle = alpha(C.ink, 0.85 * a);
            ctx.beginPath(); ctx.ellipse(x, y - 2 * s, 26 * s, 7 * s, 0, 0, TAU); ctx.fill();
            dot(ctx, x, y + 2 * s, Math.max(0.8, 1.8 * s), alpha(C.red, a));
        }
        function where(p) {
            var e = ease(Math.min(1, p * 1.1));
            return [w * (0.34 + 0.36 * e), h * (0.56 - 0.22 * e), 2.4 - 2.2 * e];
        }
        return {
            step: function () {
                t++;
                if (t % cycle === 0) trail = [];
                trail.push(where(phase(t, cycle)));
                if (trail.length > 200) trail.shift();
            },
            draw: function (ctx) {
                var p = phase(t, cycle), pos = where(p);
                stars.forEach(function (st) {
                    dot(ctx, st[0], st[1], st[2], alpha(C.ink, 0.25 + 0.3 * (0.5 + 0.5 * Math.sin(t / 50 + st[3]))));
                });
                var fade = Math.min(1, p / 0.08) * Math.min(1, (1 - p) / 0.1);
                for (var k = 1; k < trail.length; k++) {
                    var a = trail[k - 1], b = trail[k];
                    line(ctx, a[0], a[1] + 8 * a[2], b[0], b[1] + 8 * b[2],
                        alpha(C.blue, 0.55 * fade * k / trail.length), Math.max(0.6, 2.2 * b[2]));
                }
                ship(ctx, pos[0], pos[1], pos[2], fade);
                var years = clamp01((p - 0.35) / 0.25) * Math.min(1, (1 - p) / 0.1);
                text(ctx, '1940 – 2026', w * 0.5, h * 0.88, 10, alpha(C.ink, 0.8 * years), 500, 'center', 'Lora, Georgia, serif');
            }
        };
    });

    // A MOBA map: two creep waves march down all three lanes and meet in the middle.
    def('warcraft-iii-most-influential-game', function (w, h, rnd) {
        var t = 0, cycle = 300, s = Math.min(w, h) * 0.82, x0 = (w - s) / 2, y0 = (h - s) / 2;
        var lanes = [[[0.1, 0.9], [0.1, 0.1], [0.9, 0.1]], [[0.1, 0.9], [0.9, 0.1]], [[0.1, 0.9], [0.9, 0.9], [0.9, 0.1]]];
        var meet = lanes.map(function () { return 0.46 + rnd() * 0.08; });
        function at(lane, u) {
            var segs = [], total = 0, i;
            for (i = 1; i < lane.length; i++) {
                var len = Math.hypot(lane[i][0] - lane[i - 1][0], lane[i][1] - lane[i - 1][1]);
                segs.push(len); total += len;
            }
            var d = clamp01(u) * total;
            for (i = 0; i < segs.length; i++) {
                if (d <= segs[i] || i === segs.length - 1) {
                    var f = segs[i] ? d / segs[i] : 0, a = lane[i], b = lane[i + 1];
                    return [x0 + s * (a[0] + (b[0] - a[0]) * f), y0 + s * (a[1] + (b[1] - a[1]) * f)];
                }
                d -= segs[i];
            }
        }
        return {
            step: function () { t = (t + 1) % cycle; },
            draw: function (ctx) {
                line(ctx, x0 + s * 0.04, y0 + s * 0.04, x0 + s * 0.96, y0 + s * 0.96, alpha(C.blue, 0.35), s * 0.06);
                lanes.forEach(function (lane) {
                    for (var i = 1; i < lane.length; i++) {
                        line(ctx, x0 + s * lane[i - 1][0], y0 + s * lane[i - 1][1], x0 + s * lane[i][0], y0 + s * lane[i][1], C.dim, s * 0.035);
                    }
                });
                dot(ctx, x0 + s * 0.1, y0 + s * 0.9, s * 0.07, C.green);
                dot(ctx, x0 + s * 0.9, y0 + s * 0.1, s * 0.07, C.red);
                var march = ease(Math.min(1, t / 150)), fight = clamp01((t - 150) / 90), fade = 1 - clamp01((t - 250) / 50);
                lanes.forEach(function (lane, k) {
                    for (var j = 0; j < 3; j++) {
                        var gap = j * 0.035, alive = fight < (j + 1) / 3.2, wob = fight > 0 ? Math.sin(t / 3 + j + k) * s * 0.008 : 0;
                        var g = at(lane, 0.08 + (meet[k] - 0.1) * march - gap), r = at(lane, 0.92 - (0.9 - meet[k]) * march + gap);
                        if (alive || k === 1) dot(ctx, g[0] + wob, g[1], s * 0.022, alpha(C.green, fade));
                        if (alive || k !== 1) dot(ctx, r[0] - wob, r[1], s * 0.022, alpha(C.red, fade));
                    }
                    if (fight > 0 && fight < 1) {
                        var m = at(lane, meet[k]);
                        dot(ctx, m[0], m[1], s * (0.03 + 0.03 * Math.abs(Math.sin(t / 5 + k))), alpha(C.b, 0.6 * fade));
                    }
                });
            }
        };
    });

    // A dungeon grid, a crawler and a cat, and the XP bar that will not stop filling.
    def('dungeon-crawler-carl-litrpg-dignity', function (w, h, rnd) {
        var t = 0, xp = 0, lvl = 1, px = 2, py = 2;
        return {
            step: function () { t++; if (t % 12 === 0) { px = Math.max(0, Math.min(9, px + ((rnd() * 3) | 0) - 1)); py = Math.max(0, Math.min(4, py + ((rnd() * 3) | 0) - 1)); xp += 0.09; if (xp >= 1) { xp = 0; lvl++; } } },
            draw: function (ctx) {
                var cw = w * 0.8 / 10, ch = h * 0.5 / 5;
                for (var y = 0; y < 5; y++) for (var x = 0; x < 10; x++) rect(ctx, w * 0.1 + x * cw + 1, h * 0.12 + y * ch + 1, cw - 2, ch - 2, (x + y) % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.1)');
                dot(ctx, w * 0.1 + (px + 0.5) * cw, h * 0.12 + (py + 0.5) * ch, 6, C.b);
                dot(ctx, w * 0.1 + (px + 1.2) * cw, h * 0.12 + (py + 0.6) * ch, 4, C.a);
                rect(ctx, w * 0.1, h * 0.74, w * 0.8, 8, 'rgba(255,255,255,0.12)'); rect(ctx, w * 0.1, h * 0.74, w * 0.8 * xp, 8, C.green);
                text(ctx, 'Level ' + lvl + (xp < 0.1 && lvl > 1 ? '  LEVEL UP' : ''), w * 0.5, h * 0.9, 10, xp < 0.1 && lvl > 1 ? C.b : C.ink, 700, 'center');
            }
        };
    });

    // Fifteen years of calendar pages, all blank, and a quill that hovers.
    def('fifteen-years-of-silence-rothfuss-doors-of-stone', function (w, h, rnd) {
        var t = 0;
        return {
            step: function () { t++; },
            draw: function (ctx) {
                for (var i = 0; i < 15; i++) { var x = w * 0.08 + (i % 8) * w * 0.11, y = h * (i < 8 ? 0.16 : 0.44); rect(ctx, x, y, w * 0.09, h * 0.2, 'rgba(255,255,255,0.12)'); text(ctx, 2011 + i, x + w * 0.045, y + h * 0.1, 7, C.dim, 600, 'center'); }
                var qx = w * 0.5 + Math.sin(t / 40) * w * 0.25, qy = h * 0.78 + Math.sin(t / 17) * 3;
                line(ctx, qx, qy, qx + 22, qy - 30, C.b, 2.5); dot(ctx, qx, qy, 2, C.ink);
                text(ctx, 'Book 3', w * 0.5, h * 0.93, 9, C.dim, 700, 'center');
            }
        };
    });

    // Ten King books slide onto a star scale: my rating in gold, Goodreads in pink, It the gap.
    def('stephen-king-ranked', function (w, h, rnd) {
        var rows = [['Shining', 5, 4.28], ['Pet Sematary', 4, 4.21], ['Gunslinger', 4, 3.94], ['Apt Pupil', 4, 3.92], ['Left Behind', 4, 3.80],
                    ['The Jaunt', 4, 4.16], ['Maple St', 3, 3.60], ['Carrie', 3, 4.00], ['Cujo', 3, 3.80], ['It', 2, 4.27]];
        var t = 0;
        return {
            step: function () { t++; },
            draw: function (ctx) {
                var p = phase(t, 480) * 480, x0 = w * 0.34, x1 = w * 0.9;
                var sx = function (r) { return x0 + (x1 - x0) * (r - 1) / 4; };
                for (var s = 1; s <= 5; s++) text(ctx, s + '', sx(s), h * 0.08, 7, C.dim, 600, 'center');
                rows.forEach(function (r, i) {
                    var y = h * (0.16 + i * 0.081), k = ease((p - i * 8) / 70), gap = i === 9;
                    text(ctx, r[0], x0 - 8, y + 3, 7, gap ? C.red : C.ink, 500, 'right');
                    line(ctx, x0, y, x1, y, alpha(C.dim, 0.35), 1);
                    var me = x0 + (sx(r[1]) - x0) * k, gr = x0 + (sx(r[2]) - x0) * k;
                    if (k > 0.6) line(ctx, me, y, gr, y, gap ? C.red : alpha(C.ink, 0.5), gap ? 2 : 1);
                    dot(ctx, gr, y, 3, C.a);
                    dot(ctx, me, y, 3.5, C.b);
                });
            }
        };
    });

    // Every rating piles onto four stars; the bars say what the stars cannot.
    def('rating-systems', function (w, h, rnd) {
        var counts = [0, 0, 0, 0, 0], t = 0;
        return {
            step: function () { t++; if (t % 3 === 0) { var r = rnd(); counts[r < 0.02 ? 0 : r < 0.08 ? 1 : r < 0.3 ? 2 : r < 0.78 ? 3 : 4]++; } if (t % 700 === 0) counts = [0, 0, 0, 0, 0]; },
            draw: function (ctx) {
                var mx = Math.max.apply(null, counts) || 1;
                counts.forEach(function (c, i) { var bh = h * 0.6 * c / mx, x = w * (0.14 + i * 0.17); rect(ctx, x, h * 0.8 - bh, w * 0.12, bh, i === 3 ? C.b : 'rgba(255,255,255,0.35)'); text(ctx, '★'.repeat(i + 1), x + w * 0.06, h * 0.9, 7, C.ink, 500, 'center'); });
                text(ctx, counts.reduce(function (a, b) { return a + b; }, 0) + ' rated', w * 0.5, h * 0.1, 10, C.dim, 600, 'center');
            }
        };
    });

    // One book inflates to 300 pages; the other grows footnotes instead.
    def('self-help-books', function (w, h, rnd) {
        var t = 0;
        return {
            step: function () { t = (t + 1) % 300; },
            draw: function (ctx) {
                var p = ease(Math.min(1, t / 200));
                var th = 10 + 60 * p; rect(ctx, w * 0.2, h * 0.7 - th, w * 0.2, th, C.a); text(ctx, Math.round(20 + 280 * p) + ' pages', w * 0.3, h * 0.82, 9, C.ink, 600, 'center'); text(ctx, 'one idea', w * 0.3, h * 0.92, 8, C.dim, 500, 'center');
                rect(ctx, w * 0.6, h * 0.7 - 34, w * 0.2, 34, C.b); text(ctx, 'sources', w * 0.7, h * 0.82, 9, C.ink, 600, 'center');
                var n = (p * 14) | 0; for (var i = 0; i < n; i++) text(ctx, '[' + (i + 1) + ']', w * 0.61 + (i % 5) * 14, h * 0.7 - 34 - 8 - Math.floor(i / 5) * 10, 6, C.green, 700);
            }
        };
    });

    // A waveform reads a book aloud: the text comes through as sound.
    def('in-defense-of-audiobooks', function (w, h, rnd) {
        var t = 0;
        return {
            step: function () { t++; },
            draw: function (ctx) {
                rect(ctx, w * 0.1, h * 0.3, w * 0.18, h * 0.42, 'rgba(255,255,255,0.18)'); rect(ctx, w * 0.1, h * 0.3, 4, h * 0.42, C.b);
                for (var l = 0; l < 5; l++) rect(ctx, w * 0.14, h * (0.36 + l * 0.07), w * 0.1, 2, C.dim);
                ctx.strokeStyle = C.a; ctx.lineWidth = 2; ctx.beginPath();
                for (var x = w * 0.34; x <= w * 0.92; x += 2) { var k = (x - w * 0.34) / (w * 0.58); var env = Math.sin(k * 3.14) * (0.5 + 0.5 * Math.sin(t / 9 + k * 12)); var y = h * 0.5 + Math.sin(x / 3 + t / 2) * h * 0.22 * env; x === w * 0.34 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
                ctx.stroke();
                text(ctx, 'still reading', w * 0.63, h * 0.9, 9, C.dim, 600, 'center');
            }
        };
    });

    // Two debt piles shrink in different orders; a snowball rolls and grows.
    def('snowball-vs-avalanche', function (w, h, rnd) {
        var t = 0;
        return {
            step: function () { t = (t + 1) % 320; },
            draw: function (ctx) {
                var p = t / 300, debts = [0.3, 0.5, 0.9];
                [['snowball', [0, 1, 2]], ['avalanche', [2, 1, 0]]].forEach(function (m, k) {
                    var paid = p * 1.7, y0 = h * (0.28 + k * 0.38);
                    text(ctx, m[0], w * 0.06, y0 - 14, 8, C.dim, 700, 'left');
                    m[1].forEach(function (di, order) { var d = debts[di], left = d; var before = m[1].slice(0, order).reduce(function (a, j) { return a + debts[j]; }, 0); left = Math.max(0, Math.min(d, d - (paid - before))); rect(ctx, w * (0.06 + di * 0.24), y0, w * 0.2 * left, 10, left < d ? C.b : 'rgba(255,255,255,0.3)'); });
                });
                var bx = w * 0.12 + w * 0.7 * p; dot(ctx, bx, h * 0.5 - 6 - 8 * p, 4 + 8 * p, 'rgba(255,255,255,0.85)');
            }
        };
    });

    // Project cards fill the empty portfolio, one stage at a time.
    def('no-idea-no-problem-data-science-portfolio', function (w, h, rnd) {
        var t = 0, stages = ['data', 'clean', 'model', 'chart', 'write-up'];
        return {
            step: function () { t = (t + 1) % 330; },
            draw: function (ctx) {
                for (var i = 0; i < 6; i++) { var x = w * (0.08 + (i % 3) * 0.3), y = h * (0.12 + Math.floor(i / 3) * 0.4), on = t > 30 + i * 45; rect(ctx, x, y, w * 0.26, h * 0.32, on ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.06)'); if (on) { rect(ctx, x + 6, y + 8, w * 0.14, 4, C.b); for (var s = 0; s < 3; s++) rect(ctx, x + 6 + s * 12, y + h * 0.2, 8, 8, C.a); } }
                text(ctx, stages[Math.min(4, (t / 66) | 0)], w * 0.5, h * 0.94, 9, C.dim, 700, 'center');
            }
        };
    });
}());
