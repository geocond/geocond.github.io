/* Animated elements of the classic page: header schematic, demo dial, parallax chart and explainer, orbit-teacher
   animation, bar charts, counters and scroll reveals. Data: static/js/lively-data.js (tools/export_lively_data.py).
   Everything degrades to the final state without JavaScript or with prefers-reduced-motion. */
(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DATA = window.LIVELY || {};
  var C = { navy: '#10303e', teal: '#0a7074', mint: '#7fe0d0', amber: '#f7b955', coral: '#cb5642',
            blue: '#2f6fa8', grey: '#9aa3ab', ink: '#363636', muted: '#5f6368', rule: '#e3e6e8' };

  // ------------------------------------------------------------ helpers
  function svg(tag, attrs, parent) {
    var el = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    if (parent) { parent.appendChild(el); }
    return el;
  }
  function ease(t) { return 1 - Math.pow(1 - t, 3); }
  function tween(ms, step, done) {
    if (REDUCED || ms <= 0) { step(1); if (done) { done(); } return function () {}; }
    var t0 = null, stopped = false;
    function frame(ts) {
      if (stopped) { return; }
      if (t0 === null) { t0 = ts; }
      var t = Math.min(1, (ts - t0) / ms);
      step(ease(t));
      if (t < 1) { requestAnimationFrame(frame); } else if (done) { done(); }
    }
    requestAnimationFrame(frame);
    return function () { stopped = true; };
  }
  // calls cb(true/false) when el enters or leaves the viewport; once=true fires a single time on entry
  function watch(el, cb, once, margin) {
    if (!el) { return; }
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { cb(true); if (once) { io.disconnect(); } } else if (!once) { cb(false); }
      });
    }, { rootMargin: margin || '0px 0px -8% 0px', threshold: 0.01 });
    io.observe(el);
  }
  function decimals(s) { var m = String(s).match(/\.(\d+)/); return m ? m[1].length : 0; }
  function fmt(v, d) { return v.toFixed(d); }

  // ------------------------------------------------------------ scroll reveals, counters, bars
  function reveals() {
    var els = document.querySelectorAll('.reveal');
    Array.prototype.forEach.call(els, function (el) {
      if (REDUCED) { el.classList.add('is-in'); return; }
      watch(el, function () { el.classList.add('is-in'); }, true);
    });
  }

  function counters() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-count]'), function (el) {
      var target = parseFloat(el.getAttribute('data-count'));
      var d = decimals(el.getAttribute('data-count'));
      var suffix = el.getAttribute('data-suffix') || '';
      var tmp = document.createElement('span'); tmp.innerHTML = suffix; suffix = tmp.textContent;
      if (REDUCED) { return; }
      el.textContent = fmt(0, d) + suffix;
      watch(el, function () {
        tween(1100, function (t) { el.textContent = fmt(target * t, d) + suffix; });
      }, true);
    });
  }

  function bars() {
    Array.prototype.forEach.call(document.querySelectorAll('.hbars'), function (chart) {
      var max = parseFloat(chart.getAttribute('data-max'));
      var tick = chart.getAttribute('data-tick');
      var rows = chart.querySelectorAll('.hbar');
      Array.prototype.forEach.call(rows, function (row) {
        var track = row.querySelector('.hbar-track');
        if (tick) {
          var t = document.createElement('span');
          t.className = 'hbar-tick';
          t.style.left = (100 * parseFloat(tick) / max) + '%';
          track.appendChild(t);
        }
      });
      if (tick && chart.getAttribute('data-tick-label')) {
        var lab = document.createElement('div');
        lab.className = 'hbar-tick-label';
        lab.style.left = (100 * parseFloat(tick) / max) + '%';
        lab.textContent = chart.getAttribute('data-tick-label');
        chart.appendChild(lab);
      }
      var fill = function () {
        Array.prototype.forEach.call(rows, function (row, k) {
          var f = row.querySelector('.hbar-fill');
          f.style.transitionDelay = (REDUCED ? 0 : 0.12 * k) + 's';
          f.style.width = Math.min(100, 100 * parseFloat(row.getAttribute('data-value')) / max) + '%';
        });
      };
      if (REDUCED) { fill(); } else { watch(chart, fill, true); }
    });
  }

  // ------------------------------------------------------------ header schematic (canvas)
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function heroAnim() {
    var canvas = document.getElementById('hero-canvas');
    if (!canvas || !canvas.getContext) { return; }
    var ctx = canvas.getContext('2d');
    var rnd = mulberry32(11);
    var pts = [], i, a, r;
    // a schematic scene: ground disc, a gabled building and a tower
    for (i = 0; i < 260; i++) {
      r = 2.5 * Math.sqrt(rnd()); a = 2 * Math.PI * rnd();
      pts.push({ p: [r * Math.cos(a), 0, r * Math.sin(a)], g: true });
    }
    function wall(n, f) { for (var k = 0; k < n; k++) { pts.push({ p: f(rnd(), rnd()), g: false }); } }
    wall(90, function (u, v) { return [-1.2 + 2.4 * u, 1.0 * v, 0.7]; });
    wall(90, function (u, v) { return [-1.2 + 2.4 * u, 1.0 * v, -0.7]; });
    wall(45, function (u, v) { return [1.2, 1.0 * v, -0.7 + 1.4 * u]; });
    wall(45, function (u, v) { return [-1.2, 1.0 * v, -0.7 + 1.4 * u]; });
    wall(90, function (u, v) { var s = v < 0.5 ? -1 : 1, w = (v < 0.5 ? v : 1 - v) * 2; return [-1.2 + 2.4 * u, 1.0 + 0.45 * w, s * 0.7 * (1 - w)]; });
    wall(110, function (u, v) { var t = 2 * Math.PI * u; return [0.65 + 0.32 * Math.cos(t), 1.0 * v * 1.9, 0.0 + 0.32 * Math.sin(t)]; });
    wall(50, function (u, v) { var t = 2 * Math.PI * u, ph = 0.5 * Math.PI * v; return [0.65 + 0.32 * Math.cos(ph) * Math.cos(t), 1.9 + 0.32 * Math.sin(ph), 0.32 * Math.cos(ph) * Math.sin(t)]; });

    var target = [0, 0.75, 0];
    var cams = [];
    for (i = 0; i < 6; i++) {
      a = i * Math.PI / 3 + 0.35;
      var c = [3.25 * Math.cos(a), 0.75 + 0.4 * Math.sin(1.7 * i), 3.25 * Math.sin(a)];
      var f = norm(sub(target, c)), rr = norm(cross(f, [0, 1, 0])), u = cross(rr, f);
      cams.push({ c: c, f: f, r: rr, u: u });
    }
    // neighbours share the view (keep), every second pair is refined, opposite views are pruned
    var pairs = [];
    for (i = 0; i < 6; i++) { pairs.push({ i: i, j: (i + 1) % 6, kind: 'keep' }); }
    for (i = 0; i < 6; i += 2) { pairs.push({ i: i, j: (i + 2) % 6, kind: 'refine' }); }
    for (i = 0; i < 3; i++) { pairs.push({ i: i, j: i + 3, kind: 'prune' }); }
    var order = [0, 6, 9, 1, 7, 10, 2, 3, 8, 11, 4, 5];
    var COL = { keep: C.mint, refine: C.amber, prune: '#ff8a75' };

    function sub(p, q) { return [p[0] - q[0], p[1] - q[1], p[2] - q[2]]; }
    function add(p, q, s) { return [p[0] + s * q[0], p[1] + s * q[1], p[2] + s * q[2]]; }
    function cross(p, q) { return [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; }
    function norm(p) { var n = Math.hypot(p[0], p[1], p[2]); return [p[0] / n, p[1] / n, p[2] / n]; }

    var W = 0, H = 0, dpr = 1;
    function resize() {
      var rect = canvas.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = rect.width; H = rect.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    }

    var yaw = 0.3, elev = 0.6;
    function project(p) {
      var x = p[0], y = p[1] - 0.75, z = p[2];
      var cy = Math.cos(yaw), sy = Math.sin(yaw);
      var x1 = x * cy - z * sy, z1 = x * sy + z * cy;
      var ce = Math.cos(elev), se = Math.sin(elev);
      var y2 = y * ce - z1 * se, z2 = y * se + z1 * ce;
      var D = 9.2, s = Math.min(W, H * 1.3) * 1.05;
      var k = s / (D - z2);
      return [W / 2 + k * x1, H * 0.54 - k * y2, z2];
    }

    function frame(time) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      var P = pts.map(function (q) { var s = project(q.p); return { s: s, g: q.g }; });
      P.sort(function (m, n) { return m.s[2] - n.s[2]; });
      P.forEach(function (q) {
        var depth = Math.max(0, Math.min(1, (q.s[2] + 3) / 6));
        ctx.fillStyle = q.g ? 'rgba(127,224,208,' + (0.18 + 0.22 * depth) + ')' : 'rgba(222,240,243,' + (0.5 + 0.45 * depth) + ')';
        var rad = q.g ? 1.6 : 1.6 + 1.3 * depth;
        ctx.fillRect(q.s[0] - rad / 2, q.s[1] - rad / 2, rad, rad);
      });
      // links between camera centres; one pair at a time is highlighted with its decision
      var hi = order[Math.floor(time / 1300) % order.length];
      var S = cams.map(function (c) { return project(c.c); });
      pairs.forEach(function (pr, k) {
        var a1 = S[pr.i], b1 = S[pr.j], on = k === hi;
        ctx.save();
        ctx.strokeStyle = COL[pr.kind];
        ctx.globalAlpha = on ? 1 : 0.42;
        ctx.lineWidth = on ? 3.2 : 1.4;
        if (pr.kind === 'prune') { ctx.setLineDash([5, 5]); }
        ctx.beginPath(); ctx.moveTo(a1[0], a1[1]); ctx.lineTo(b1[0], b1[1]); ctx.stroke();
        ctx.restore();
        if (on) {
          var mx = (a1[0] + b1[0]) / 2, my = (a1[1] + b1[1]) / 2;
          ctx.font = '600 12px "Google Sans", "Noto Sans", sans-serif';
          var w = ctx.measureText(pr.kind).width + 14;
          ctx.fillStyle = COL[pr.kind];
          roundRect(mx - w / 2, my - 10, w, 20, 10); ctx.fill();
          ctx.fillStyle = C.navy; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(pr.kind, mx, my + 0.5);
        }
      });
      // camera frustums
      cams.forEach(function (cm) {
        var apex = project(cm.c), corners = [];
        [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(function (s) {
          var q = add(add(add(cm.c, cm.f, 0.55), cm.r, 0.3 * s[0]), cm.u, 0.21 * s[1]);
          corners.push(project(q));
        });
        ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.2;
        ctx.fillStyle = 'rgba(127,224,208,0.16)';
        ctx.beginPath();
        corners.forEach(function (q, k) { if (k) { ctx.lineTo(q[0], q[1]); } else { ctx.moveTo(q[0], q[1]); } });
        ctx.closePath(); ctx.fill(); ctx.stroke();
        corners.forEach(function (q) { ctx.beginPath(); ctx.moveTo(apex[0], apex[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); });
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(apex[0], apex[1], 2.4, 0, 2 * Math.PI); ctx.fill();
      });
    }
    function roundRect(x, y, w, h, rr) {
      ctx.beginPath(); ctx.moveTo(x + rr, y); ctx.arcTo(x + w, y, x + w, y + h, rr); ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr); ctx.arcTo(x, y, x + w, y, rr); ctx.closePath();
    }

    resize();
    window.addEventListener('resize', function () { resize(); if (REDUCED || !running) { frame(0); } });
    var running = false, last = null, clock = 0;
    function loop(ts) {
      if (!running) { return; }
      if (last !== null) { var dt = Math.min(0.05, (ts - last) / 1000); yaw += 0.16 * dt; clock += dt * 1000; }
      last = ts;
      frame(clock);
      requestAnimationFrame(loop);
    }
    if (REDUCED) { frame(0); return; }
    frame(0);
    watch(canvas, function (vis) {
      if (vis && !running) { running = true; last = null; requestAnimationFrame(loop); }
      if (!vis) { running = false; }
    }, false, '0px');
  }

  // ------------------------------------------------------------ demo dial
  function setupDial() {
    var dial = document.getElementById('demo-dial');
    var errEl = document.getElementById('demo-err');
    if (!dial || !errEl) { return; }
    var ticks = dial.querySelector('.dial-ticks');
    for (var k = 0; k < 12; k++) {
      var a = k * Math.PI / 6, r1 = k % 3 === 0 ? 37 : 40;
      svg('line', { x1: r1 * Math.sin(a), y1: -r1 * Math.cos(a), x2: 44 * Math.sin(a), y2: -44 * Math.cos(a) }, ticks);
    }
    var arc = dial.querySelector('.dial-arc'), needle = dial.querySelector('.dial-needle');
    var current = 0, stop = function () {};
    function draw(deg) {
      var t = deg * Math.PI / 180, R = 30;
      arc.setAttribute('d', deg < 0.5 ? 'M0,0' : 'M0,0 L0,' + (-R) + ' A' + R + ',' + R + ' 0 ' + (deg > 180 ? 1 : 0) +
        ' 1 ' + (R * Math.sin(t)).toFixed(2) + ',' + (-R * Math.cos(t)).toFixed(2) + ' Z');
      needle.setAttribute('transform', 'rotate(' + deg.toFixed(2) + ')');
    }
    window.geocondDial = function (err) {
      stop();
      var from = current;
      stop = tween(1200, function (t) {
        current = from + (err - from) * t;
        draw(current);
        errEl.textContent = Math.round(current) + '°';
      });
    };
  }

  // ------------------------------------------------------------ parallax chart + explainer
  function parallax() {
    var P = DATA.parallax, chart = document.getElementById('parallax-chart'), geo = document.getElementById('parallax-geo');
    if (!P || !chart || !geo) { return; }
    var bins = P.bins, n = bins.length;
    // chart geometry
    var L = 46, R = 46, T = 22, B = 56, Wc = 420, Hc = 290, pw = Wc - L - R, ph = Hc - T - B;
    var emax = 20, omax = 8, slot = pw / n, bw = slot * 0.56;
    var gAx = svg('g', { class: 'pc-axes' }, chart);
    [0, 5, 10, 15, 20].forEach(function (v) {
      var y = T + ph * (1 - v / emax);
      svg('line', { x1: L, x2: L + pw, y1: y, y2: y, class: 'pc-grid' }, gAx);
      svg('text', { x: L - 8, y: y + 4, class: 'pc-tick is-error', 'text-anchor': 'end' }, gAx).textContent = v + '°';
    });
    [0, 2, 4, 6, 8].forEach(function (v) {
      var y = T + ph * (1 - v / omax);
      svg('text', { x: L + pw + 8, y: y + 4, class: 'pc-tick is-orbit' }, gAx).textContent = v + '°';
    });
    svg('text', { x: 12, y: T + ph / 2, class: 'pc-axis-title is-error', transform: 'rotate(-90 12 ' + (T + ph / 2) + ')', 'text-anchor': 'middle' }, gAx).textContent = 'median pose error';
    svg('text', { x: Wc - 8, y: T + ph / 2, class: 'pc-axis-title is-orbit', transform: 'rotate(90 ' + (Wc - 8) + ' ' + (T + ph / 2) + ')', 'text-anchor': 'middle' }, gAx).textContent = 'orbit variance';
    svg('text', { x: L + pw / 2, y: Hc - 6, class: 'pc-axis-title', 'text-anchor': 'middle' }, gAx).textContent = 'ground-truth triangulation parallax';

    var barEls = [], valEls = [], groups = [];
    bins.forEach(function (b, k) {
      var x = L + slot * k + (slot - bw) / 2, h = ph * Math.min(1, b.err / emax);
      var g = svg('g', { class: 'pc-bin', tabindex: 0, role: 'button', 'aria-label': 'Parallax ' + b.lo + ' to ' + b.hi + ' degrees' }, chart);
      svg('rect', { x: L + slot * k, y: T, width: slot, height: ph + 40, class: 'pc-hit' }, g);
      var rect = svg('rect', { x: x, y: T + ph - h, width: bw, height: h, rx: 3, class: 'pc-bar' }, g);
      rect.style.transitionDelay = (0.12 * k) + 's';
      var val = svg('text', { x: x + bw / 2, y: T + ph - h - 6, class: 'pc-val', 'text-anchor': 'middle' }, g);
      val.textContent = b.err.toFixed(1) + '°';
      svg('text', { x: x + bw / 2, y: T + ph + 16, class: 'pc-xlab', 'text-anchor': 'middle' }, g).textContent = b.lo + '–' + b.hi + '°';
      svg('text', { x: x + bw / 2, y: T + ph + 30, class: 'pc-n', 'text-anchor': 'middle' }, g).textContent = 'n = ' + b.n;
      barEls.push(rect); valEls.push(val); groups.push(g);
      g.addEventListener('click', function () { user(k); });
      g.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); user(k); } });
    });
    var linePts = bins.map(function (b, k) { return [L + slot * (k + 0.5), T + ph * (1 - b.orbit / omax)]; });
    svg('polyline', { points: linePts.map(function (p) { return p.join(','); }).join(' '), class: 'pc-line', pathLength: 1 }, chart);
    var dots = linePts.map(function (p, k) {
      var c = svg('circle', { cx: p[0], cy: p[1], r: 4.2, class: 'pc-dot' }, chart);
      svg('title', {}, c).textContent = 'orbit variance ' + bins[k].orbit.toFixed(1) + '°';
      return c;
    });

    // grow the bars and draw the line on first view
    if (!REDUCED) {
      chart.classList.add('is-pending');
      watch(chart, function () { chart.classList.remove('is-pending'); chart.classList.add('is-drawn'); }, true);
    }

    // explainer geometry (schematic): point Q above, two cameras on a baseline below
    var Qx = 180, Qy = 46, Y0 = 222, Dd = Y0 - Qy, SIG = 2.2;
    var SHOW = [0.6, 3, 10, 22, 50]; // displayed parallax per bin (deg), one value inside each bin
    var gw = svg('g', {}, geo), gr = svg('g', {}, geo);
    var wedgeA = svg('path', { class: 'pg-wedge' }, gw), wedgeB = svg('path', { class: 'pg-wedge' }, gw);
    var rayA = svg('line', { class: 'pg-ray' }, gr), rayB = svg('line', { class: 'pg-ray' }, gr);
    var ell = svg('ellipse', { cx: Qx, cy: Qy, class: 'pg-ellipse' }, gr);
    var arcEl = svg('path', { class: 'pg-arc' }, gr);
    var alab = svg('text', { class: 'pg-alabel' }, gr);
    svg('circle', { cx: Qx, cy: Qy, r: 3.6, class: 'pg-point' }, gr);
    svg('text', { x: Qx + 10, y: Qy - 22, class: 'pg-label' }, gr).textContent = '3D point';
    var camA = svg('g', { class: 'pg-cam' }, gr), camB = svg('g', { class: 'pg-cam' }, gr);
    [camA, camB].forEach(function (g) {
      svg('rect', { x: -11, y: -7, width: 22, height: 14, rx: 3 }, g);
      svg('path', { d: 'M-6,-7 L-3,-12 L3,-12 L6,-7 Z' }, g);
      svg('circle', { cx: 0, cy: 0, r: 4.2, class: 'pg-lens' }, g);
    });
    var depthLab = svg('text', { class: 'pg-depth', 'text-anchor': 'start' }, gr);

    function drawGeo(alpha) {
      var half = alpha * Math.PI / 360, s = Dd * Math.tan(half);
      var ax = Qx - s, bx = Qx + s;
      function wedge(cx) {
        var ang = Math.atan2(Qx - cx, Dd), len = Dd + 60, sg = SIG * Math.PI / 180;
        var p1 = [cx + len * Math.sin(ang - sg), Y0 - len * Math.cos(ang - sg)];
        var p2 = [cx + len * Math.sin(ang + sg), Y0 - len * Math.cos(ang + sg)];
        return 'M' + cx + ',' + Y0 + ' L' + p1[0].toFixed(1) + ',' + p1[1].toFixed(1) + ' L' + p2[0].toFixed(1) + ',' + p2[1].toFixed(1) + ' Z';
      }
      function ray(el, cx) {
        var ang = Math.atan2(Qx - cx, Dd), len = Dd + 40;
        el.setAttribute('x1', cx); el.setAttribute('y1', Y0);
        el.setAttribute('x2', cx + len * Math.sin(ang)); el.setAttribute('y2', Y0 - len * Math.cos(ang));
      }
      wedgeA.setAttribute('d', wedge(ax)); wedgeB.setAttribute('d', wedge(bx));
      ray(rayA, ax); ray(rayB, bx);
      var w = Dd * Math.tan(SIG * Math.PI / 180) / Math.cos(half);
      var depth = w / Math.max(1e-4, Math.tan(half));
      var clipped = depth > 120;
      ell.setAttribute('rx', Math.min(w, 60).toFixed(1));
      ell.setAttribute('ry', Math.min(depth, 120).toFixed(1));
      ell.classList.toggle('is-clipped', clipped);
      camA.setAttribute('transform', 'translate(' + ax.toFixed(1) + ',' + (Y0 + 8) + ')');
      camB.setAttribute('transform', 'translate(' + bx.toFixed(1) + ',' + (Y0 + 8) + ')');
      // parallax angle arc below the point
      var rA = 30, a1 = Math.PI / 2 + half, a2 = Math.PI / 2 - half;
      arcEl.setAttribute('d', 'M' + (Qx + rA * Math.cos(a1)).toFixed(2) + ',' + (Qy + rA * Math.sin(a1)).toFixed(2) +
        ' A' + rA + ',' + rA + ' 0 0 0 ' + (Qx + rA * Math.cos(a2)).toFixed(2) + ',' + (Qy + rA * Math.sin(a2)).toFixed(2));
      alab.setAttribute('x', Qx + Math.max(8, rA * Math.sin(half)) + 6);
      alab.setAttribute('y', Qy + rA + 6);
      alab.textContent = 'parallax';
      depthLab.setAttribute('x', Qx + Math.min(w, 60) + 10);
      depthLab.setAttribute('y', Qy + 4);
      depthLab.textContent = clipped ? 'depth barely constrained' : 'depth uncertainty';
    }

    // readouts and controls
    var roBin = document.getElementById('geo-bin'), roErr = document.getElementById('geo-err');
    var roOrb = document.getElementById('geo-orbit'), roCat = document.getElementById('geo-cat');
    var binBox = document.getElementById('geo-bins'), playBtn = document.getElementById('geo-play');
    var btns = bins.map(function (b, k) {
      var el = document.createElement('button');
      el.type = 'button'; el.className = 'button is-small'; el.textContent = b.lo + '–' + b.hi + '°';
      el.addEventListener('click', function () { user(k); });
      binBox.appendChild(el);
      return el;
    });

    var cur = n - 1, alphaNow = SHOW[n - 1], errNow = bins[n - 1].err, orbNow = bins[n - 1].orbit, stopT = function () {};
    function select(k, animate) {
      stopT();
      cur = k;
      groups.forEach(function (g, m) { g.classList.toggle('is-current', m === k); });
      dots.forEach(function (d, m) { d.classList.toggle('is-current', m === k); });
      btns.forEach(function (b, m) { b.classList.toggle('is-selected', m === k); b.setAttribute('aria-pressed', m === k ? 'true' : 'false'); });
      var b = bins[k], a0 = alphaNow, e0 = errNow, o0 = orbNow;
      roBin.textContent = b.lo + '–' + b.hi + '° (' + b.n + ' pairs)';
      roCat.textContent = Math.round(100 * b.cat) + '%';
      stopT = tween(animate ? 900 : 0, function (t) {
        alphaNow = Math.exp(Math.log(a0) + (Math.log(SHOW[k]) - Math.log(a0)) * t);
        errNow = e0 + (b.err - e0) * t; orbNow = o0 + (b.orbit - o0) * t;
        drawGeo(alphaNow);
        roErr.textContent = errNow.toFixed(1) + '°';
        roOrb.textContent = orbNow.toFixed(1) + '°';
      });
    }

    var playing = !REDUCED, timer = null, visible = false;
    function setPlayIcon() {
      playBtn.innerHTML = playing ? '<i class="fas fa-pause"></i>' : '<i class="fas fa-play"></i>';
      playBtn.setAttribute('aria-label', playing ? 'Pause the animation' : 'Play the animation');
    }
    function schedule() {
      clearTimeout(timer);
      if (!playing || !visible) { return; }
      timer = setTimeout(function () {
        // from high parallax down to the lowest bin, then start over
        select(cur === 0 ? n - 1 : cur - 1, true);
        schedule();
      }, cur === 0 ? 3200 : 2200);
    }
    function user(k) { playing = false; setPlayIcon(); clearTimeout(timer); select(k, true); }
    playBtn.addEventListener('click', function () {
      playing = !playing; setPlayIcon();
      if (playing) { schedule(); } else { clearTimeout(timer); }
    });
    setPlayIcon();
    select(n - 1, false);
    watch(geo, function (vis) { visible = vis; if (vis) { schedule(); } else { clearTimeout(timer); } }, false);
  }

  // ------------------------------------------------------------ orbit teacher (measured)
  function orbit() {
    var O = DATA.orbit, card = document.getElementById('orbit-card');
    if (!O || !card) { return; }
    var strip = document.getElementById('orbit-strip'), plot = document.getElementById('orbit-plot');
    var orderEl = document.getElementById('orbit-order'), backbone = document.getElementById('orbit-backbone');
    var spreadEl = document.getElementById('orbit-spread'), errEl = document.getElementById('orbit-err');
    var pick = document.getElementById('orbit-pick'), playBtn = document.getElementById('orbit-play');
    var K = O.K, ex = O.exemplars, RMAX = 70, RPX = 96;
    function rad(deg) { return RPX * Math.sqrt(Math.min(deg, RMAX) / RMAX); }

    // static plot furniture: rings with labels
    [1, 10, 30, 60].forEach(function (d) {
      svg('circle', { r: rad(d), class: 'op-ring' }, plot);
      svg('text', { x: 0, y: -rad(d) - 3, class: 'op-ring-label', 'text-anchor': 'middle' }, plot).textContent = d + '°';
    });
    svg('line', { x1: -5, y1: 0, x2: 5, y2: 0, class: 'op-mean' }, plot);
    svg('line', { x1: 0, y1: -5, x2: 0, y2: 5, class: 'op-mean' }, plot);
    var gLines = svg('g', {}, plot), gDots = svg('g', {}, plot);

    var thumbs = [], buttons = [];
    var cur = 0, step = 0, playing = !REDUCED, timer = null, visible = false;

    function layout(order) {
      // order[p] is the original frame at input position p
      var slotW = 100 / 5;
      thumbs.forEach(function (t, f) {
        var p = order.indexOf(f);
        t.style.transform = 'translateX(' + (p * 100) + '%)';
        t.style.left = '0';
        t.style.width = slotW + '%';
      });
    }
    function point(e, k) {
      var d = e.dirs[k], r = Math.hypot(d[0], d[1]), s = r > 1e-9 ? rad(r) / r : 0;
      return [d[0] * s, -d[1] * s];
    }
    function load(i) {
      cur = i; step = 0;
      var e = ex[i];
      strip.innerHTML = ''; thumbs = [];
      e.thumbs.forEach(function (src, f) {
        var fig = document.createElement('div');
        fig.className = 'orbit-thumb' + (e.pair.indexOf(f) >= 0 ? ' is-pair' : '');
        var im = document.createElement('img');
        im.src = src; im.alt = ''; im.width = 256; im.height = 192; im.loading = 'lazy';
        fig.appendChild(im);
        strip.appendChild(fig);
        thumbs.push(fig);
      });
      layout(e.orders[0]);
      gLines.innerHTML = ''; gDots.innerHTML = '';
      spreadEl.textContent = '–'; errEl.textContent = e.err.toFixed(1) + '°';
      orderEl.textContent = 'ordering 1 of ' + K;
      buttons.forEach(function (b, m) { b.classList.toggle('is-selected', m === i); b.setAttribute('aria-pressed', m === i ? 'true' : 'false'); });
    }
    var clusters = [];
    function addDot(k) {
      var e = ex[cur], p = point(e, k);
      if (k === 0) { clusters = []; }
      for (var m = 0; m < k; m++) {
        var q = point(e, m);
        svg('line', { x1: q[0], y1: q[1], x2: p[0], y2: p[1], class: 'op-link' }, gLines);
      }
      var c = svg('circle', { cx: p[0], cy: p[1], r: 5, class: 'op-dot' + (REDUCED ? '' : ' is-new') }, gDots);
      svg('title', {}, c).textContent = 'ordering ' + (k + 1);
      // orderings whose directions coincide on screen share one dot; label it with their number
      var hit = null;
      clusters.forEach(function (cl) { if (!hit && Math.hypot(cl.x - p[0], cl.y - p[1]) < 4) { hit = cl; } });
      if (hit) {
        hit.n += 1;
        if (!hit.label) { hit.label = svg('text', { x: hit.x + 8, y: hit.y - 6, class: 'op-count' }, gDots); }
        hit.label.textContent = '×' + hit.n;
      } else {
        clusters.push({ x: p[0], y: p[1], n: 1, label: null });
      }
    }
    function finish() {
      var e = ex[cur];
      spreadEl.textContent = e.spread.toFixed(2) + '°';
      card.classList.add('is-done');
    }
    function showAll() {
      var e = ex[cur];
      gLines.innerHTML = ''; gDots.innerHTML = '';
      for (var k = 0; k < K; k++) { addDot(k); }
      layout(e.orders[K - 1]);
      orderEl.textContent = K + ' orderings';
      step = K; finish();
    }
    function tick() {
      clearTimeout(timer);
      if (!playing || !visible) { return; }
      var e = ex[cur];
      if (step < K) {
        card.classList.remove('is-done');
        layout(e.orders[step]);
        orderEl.textContent = 'ordering ' + (step + 1) + ' of ' + K;
        backbone.classList.remove('is-pulse'); void backbone.offsetWidth; backbone.classList.add('is-pulse');
        var k = step;
        timer = setTimeout(function () { addDot(k); step = k + 1; if (step === K) { finish(); } tick(); }, 950);
      } else {
        timer = setTimeout(function () { load((cur + 1) % ex.length); tick(); }, 3400);
      }
    }
    ex.forEach(function (e, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'button is-small';
      b.textContent = e.label;
      b.title = e.scene + ', ' + e.percentile + 'th percentile of the spread';
      b.addEventListener('click', function () {
        playing = false; setPlayIcon(); clearTimeout(timer);
        load(i); showAll();
      });
      pick.appendChild(b); buttons.push(b);
    });
    function setPlayIcon() {
      playBtn.innerHTML = playing ? '<i class="fas fa-pause"></i>' : '<i class="fas fa-play"></i>';
      playBtn.setAttribute('aria-label', playing ? 'Pause the animation' : 'Play the animation');
    }
    playBtn.addEventListener('click', function () {
      playing = !playing; setPlayIcon();
      if (playing) { if (step >= K) { load((cur + 1) % ex.length); } tick(); } else { clearTimeout(timer); }
    });
    setPlayIcon();
    load(0);
    if (REDUCED) { showAll(); return; }
    watch(card, function (vis) { visible = vis; if (vis) { tick(); } else { clearTimeout(timer); } }, false);
  }

  // ------------------------------------------------------------ start
  function start() {
    reveals(); counters(); bars();
    heroAnim(); parallax(); orbit();
  }
  setupDial(); // before index.js renders the demo
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', start); } else { start(); }
})();
