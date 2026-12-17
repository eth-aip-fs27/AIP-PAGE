/* board.js: the drawing of scene 1 (Babylon.Board). One SVG: the square of area y, a guess square of side theta
   from the same corner, the band between the two, the two strips, their labels, the zoom into the corner.

   The SVG's markup is in index.html (template tpl-guess). This file sets only geometry, texts and the classes
   is-off (hidden), is-muted, is-below and is-above; colours, fonts, strokes and the durations of the motion
   come from css/theme.css.

   Data coordinates: x to the right, y up; the squares share the corner (0, 0). A view maps them to pixels,
   px = ox + x k and py = oy - y k. The viewBox is the SVG's own size in CSS pixels, so words keep their CSS size.
   Every shape is clamped to the plot here before it reaches the SVG: Chrome draws SVG geometry in single
   precision, and a zoom of x 1000000 would otherwise blur the edges.

   The spec of a beat, from the scene:
     { beat: "start" | "ask" | "square" | "diff" | "strips" | "answer",
       s: the side of the square of area y (a float, for drawing only),
       areaSym: "y", areaText: "47", sideText: "?" or the answer, desc: words for screen readers,
       guess: null or { theta, t: |theta - s|, w: the width of one strip, sign: -1 below y, 0 equal, 1 above,
                        sym, text, bandText: "area 2", stripLines: ["length 7", "area 1"] } } */
(function (root) {
  "use strict";

  var B = root.Babylon = root.Babylon || {};
  var doc = root.document;
  var SVGNS = "http://www.w3.org/2000/svg";

  var CORNER = 0.78;      /* zoomed: the corner of the larger square sits at 78% of the plot, from its lower left */
  var ZOOM_AT = 0.012;    /* zoom when the band is thinner than 1.2% of the larger square's side */
  var ZOOM_FILL = 0.05;   /* the zoom is a power of 10 that makes the band fill 5% to 50% of the plot */
  var ZOOM_MAX = 1e9;
  var STRIP_SPAN = 2;     /* strips added outside widen the view up to twice the larger square; beyond, they are cut */
  var PAD = 6;            /* room around a label inside a region, px */
  var GAP = 8;            /* between a callout and its region, px */
  var GUESS_BEATS = { square: true, diff: true, strips: true };

  function zoomFor(t, M) {
    if (!(t > 0) || !(M > 0)) return 1;
    var f = t / M;
    if (f >= ZOOM_AT) return 1;
    return Math.min(ZOOM_MAX, Math.max(10, Math.pow(10, Math.ceil(Math.log10(ZOOM_FILL / f) - 1e-9))));
  }
  function zoomText(z) {
    var s = String(Math.round(z));
    if (s.length > 4) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
    return "x " + s;
  }
  function f2(v) { return String(Math.round(v * 100) / 100); }
  function ms(v, dflt) {
    var m = /^\s*([\d.]+)\s*(ms|s)\s*$/.exec(String(v || ""));
    return m ? parseFloat(m[1]) * (m[2] === "s" ? 1000 : 1) : dflt;
  }
  function ease(p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
  function on(el, yes) { el.classList.toggle("is-off", !yes); }
  function attrs(el, a) { Object.keys(a).forEach(function (k) { el.setAttribute(k, typeof a[k] === "number" ? f2(a[k]) : a[k]); }); }
  function setRect(el, x, y, w, h) { attrs(el, { x: x, y: y, width: Math.max(0, w), height: Math.max(0, h) }); }
  function setLine(el, x1, y1, x2, y2) { attrs(el, { x1: x1, y1: y1, x2: x2, y2: y2 }); }
  function bbox(el) {
    var b = el.getBBox();
    return { x: b.x - 2, y: b.y - 2, w: b.width + 4, h: b.height + 4 };
  }
  /* Moves el so that the centre of its box m lands on (x, y); returns the box where it now stands. */
  function put(el, m, x, y) {
    el.setAttribute("transform", "translate(" + f2(x - m.x - m.w / 2) + " " + f2(y - m.y - m.h / 2) + ")");
    return { x: x - m.w / 2, y: y - m.h / 2, w: m.w, h: m.h };
  }
  function fits(m, r) { return !!r && r.w >= m.w + 2 * PAD && r.h >= m.h + 2 * PAD; }
  function inside(b, r) { return !!r && b.x >= r.x + PAD && b.y >= r.y + PAD && b.x + b.w <= r.x + r.w - PAD && b.y + b.h <= r.y + r.h - PAD; }
  function hits(b, list) {
    return list.some(function (o) { return b.x < o.x + o.w && o.x < b.x + b.w && b.y < o.y + o.h && o.y < b.y + b.h; });
  }
  function mid(r) { return { x: r.x + r.w / 2, y: r.y + r.h / 2 }; }
  /* A <text> or <tspan>: the symbol in italics (class sym), then the rest. */
  function symText(el, sym, rest) {
    while (el.firstChild) el.removeChild(el.firstChild);
    if (sym) {
      var t = doc.createElementNS(SVGNS, "tspan");
      t.setAttribute("class", "sym");
      t.textContent = sym;
      el.appendChild(t);
    }
    el.appendChild(doc.createTextNode(rest));
  }

  /* A view: px = ox + x k, py = oy - y k; z the zoom, M the corner of the larger square. Between two views the
     scale changes geometrically; the point F keeps a straight path: the shared corner (0, 0) when neither view
     is zoomed, else the corner zoomed into or out of. */
  function lerpView(a, b, p) {
    var F = a.z === 1 && b.z === 1 ? 0 : (a.z > b.z ? a.M : b.M);
    var k = Math.exp(Math.log(a.k) + (Math.log(b.k) - Math.log(a.k)) * p);
    var ax = a.ox + F * a.k, bx = b.ox + F * b.k, ay = a.oy - F * a.k, by = b.oy - F * b.k;
    var fx = ax + (bx - ax) * p, fy = ay + (by - ay) * p;
    return { k: k, ox: fx - F * k, oy: fy + F * k, z: p < 1 ? Math.max(a.z, b.z) : b.z, M: b.M };
  }
  function sameView(a, b) {
    return Math.abs(a.k - b.k) <= 1e-9 * b.k && Math.abs(a.ox - b.ox) < 0.01 && Math.abs(a.oy - b.oy) < 0.01;
  }

  function Board(svg) {
    var self = this;
    function q(sel) { return svg.querySelector(sel); }
    function dim(g) {
      return { g: g, line: g.querySelector(".dim-line"), a: g.querySelector(".dim-tick-a"),
        b: g.querySelector(".dim-tick-b"), text: g.querySelector(".dim-text") };
    }
    function callout(g) { return { g: g, leader: g.querySelector(".leader"), text: g.querySelector(".lbl") }; }
    this.svg = svg;
    this.e = {
      clip: q(".clip-rect"), frame: q(".zoom-frame"), zoom: q(".lbl-zoom"), desc: q("desc"),
      target: q(".sq-target"), guess: q(".sq-guess"), band: q(".band"),
      stripR: q(".strip-r"), stripT: q(".strip-t"), angle: q(".right-angle"),
      area: q(".lbl-area"), areaValue: q(".lbl-area-value"), areaLeader: q(".leader-area"),
      dimT: dim(q(".dim-target")), dimG: dim(q(".dim-guess")),
      cBand: callout(q(".callout-band")), cR: callout(q(".callout-strip-r")), cT: callout(q(".callout-strip-t"))
    };
    var cs = root.getComputedStyle(svg);
    this.dur = {
      grow: ms(cs.getPropertyValue("--motion-grow"), 900),
      zoom: ms(cs.getPropertyValue("--motion-zoom"), 1400),
      glide: ms(cs.getPropertyValue("--motion-glide"), 1100)
    };
    this.jobs = [];
    this.spec = null;
    this.last = null;      /* the last guess drawn: its parts fade out with it while the next beat comes in */
    this.view = null;
    this.grow = 1;
    this.clipPad = PAD;
    if (root.ResizeObserver) new root.ResizeObserver(function () { self.resize(); }).observe(svg);
    else root.addEventListener("resize", function () { self.resize(); });
  }

  /* The plot: the square where the data is drawn, with room below it for two rows of side lengths. */
  Board.prototype.layout = function () {
    var W = this.svg.clientWidth, H = this.svg.clientHeight;
    if (!(W > 0 && H > 0)) return false;
    if (W !== this.W || H !== this.H) {
      this.svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      this.W = W;
      this.H = H;
    }
    var row = Math.max(18, bbox(this.e.dimT.text).h * 1.3);
    var side = Math.max(10, row * 0.45), top = Math.max(10, row * 0.45), bottom = row * 2.3;
    var S = Math.max(40, Math.min(W - 2 * side, H - top - bottom));
    var L = (W - S) / 2, T = top + Math.max(0, (H - top - bottom - S) / 2);
    this.P = { W: W, H: H, S: S, L: L, T: T, B: T + S, row: row };
    return true;
  };

  Board.prototype.viewFor = function (spec, flat) {
    var P = this.P, s = spec.s, g = GUESS_BEATS[spec.beat] ? spec.guess : null;
    var M = s, Mx = s, z = 1;
    if (g) {
      M = Math.max(s, g.theta);
      Mx = M;
      if (spec.beat === "strips" && g.sign < 0) Mx = Math.max(M, Math.min(g.theta + g.w, STRIP_SPAN * M));
      z = flat ? 1 : zoomFor(g.t, M);
    }
    if (z === 1) return { k: P.S / Mx, ox: P.L, oy: P.B, z: 1, M: M };
    var k = z * P.S / M;
    return { k: k, ox: P.L + CORNER * P.S - M * k, oy: P.B - CORNER * P.S + M * k, z: z, M: M };
  };

  /* show(spec, motion): the drawing of a beat. Its state is set at once; with motion (a step forward) the change
     is animated, and finish() ends any animation at once before the next beat. */
  Board.prototype.show = function (spec, motion) {
    this.finish();
    var prev = this.spec, self = this;
    this.spec = spec;
    if (spec.guess) this.last = spec.guess;
    this.texts(spec);
    if (!this.layout()) { this.view = null; this.classes(spec, false, false); return; }
    var to = this.viewFor(spec, false), zoomed = to.z > 1, from = this.view;
    this.zoomLabel(spec, to);
    if (!motion || !prev || !from) {
      this.grow = 1;
      this.view = to;
      this.clipPad = zoomed ? 0 : PAD;
      this.classes(spec, zoomed, false);
      this.draw();
      return;
    }
    if (spec.beat === "square" && prev.beat === "ask") {
      /* the guess square grows from the corner at the scale of both squares; then the view zooms into the corner */
      var flat = this.viewFor(spec, true);
      this.grow = 0;
      this.clipPad = PAD;
      this.classes(spec, false, true);
      this.tween(this.dur.grow, function (p) { self.grow = p; self.view = lerpView(from, flat, p); }, function () {
        if (!zoomed) return;
        self.clipPad = 0;
        self.classes(spec, true, true);
        self.tween(self.dur.zoom, function (p) { self.view = lerpView(flat, to, p); });
      });
      return;
    }
    this.clipPad = zoomed || from.z > 1 ? 0 : PAD;
    this.classes(spec, zoomed, true);
    if (sameView(from, to)) { this.view = to; this.draw(); return; }
    this.tween(this.dur.glide, function (p) { self.view = lerpView(from, to, p); }, function () {
      self.clipPad = zoomed ? 0 : PAD;
    });
  };

  Board.prototype.resize = function () {
    this.finish();
    if (this.spec && this.layout()) {
      this.view = this.viewFor(this.spec, false);
      this.grow = 1;
      this.zoomLabel(this.spec, this.view);
      this.classes(this.spec, this.view.z > 1, false);
      this.draw();
    }
  };

  Board.prototype.tween = function (dur, tick, done) {
    var self = this, t0 = null, job = { tick: tick, done: done, raf: 0, dead: false };
    function frame(ts) {
      if (job.dead) return;
      if (t0 === null) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur);
      tick(ease(p));
      self.draw();
      if (p < 1) { job.raf = root.requestAnimationFrame(frame); return; }
      job.dead = true;
      self.jobs.splice(self.jobs.indexOf(job), 1);
      if (done) done();
    }
    this.jobs.push(job);
    job.raf = root.requestAnimationFrame(frame);
  };

  /* Ends every running animation at its end state (a done() may start the next one: it ends as well). */
  Board.prototype.finish = function () {
    var any = false;
    while (this.jobs.length) {
      var job = this.jobs.shift();
      if (job.dead) continue;
      job.dead = true;
      any = true;
      root.cancelAnimationFrame(job.raf);
      job.tick(1);
      if (job.done) job.done();
    }
    if (any) this.draw();
  };

  Board.prototype.texts = function (spec) {
    var e = this.e, g = spec.guess || this.last;
    symText(e.areaValue, spec.areaSym, " = " + spec.areaText);
    e.dimT.text.textContent = spec.sideText;
    if (g) {
      symText(e.dimG.text, g.sym, " = " + g.text);
      e.cBand.text.textContent = g.bandText;
      [e.cR.text, e.cT.text].forEach(function (t) {
        t.querySelector(".lbl-strip-length").textContent = g.stripLines[0];
        t.querySelector(".lbl-strip-area").textContent = g.stripLines[1];
      });
    }
  };

  Board.prototype.zoomLabel = function (spec, view) {
    this.e.zoom.textContent = view.z > 1 ? zoomText(view.z) : "";
    this.e.desc.textContent = spec.desc + (view.z > 1 ? " Shown " + zoomText(view.z) + " around the corner." : "");
  };

  /* Which parts show on a beat. Without motion the classes change with no transition. */
  Board.prototype.classes = function (spec, zoomed, motion) {
    var e = this.e, beat = spec.beat, g = spec.guess || this.last;
    var guessOn = !!(GUESS_BEATS[beat] && spec.guess);
    var bandOn = guessOn && (beat === "diff" || beat === "strips"), stripsOn = guessOn && beat === "strips";
    if (!motion) this.svg.classList.add("is-still");
    on(e.angle, !zoomed);
    on(e.dimT.g, !zoomed);
    on(e.guess, guessOn);
    on(e.dimG.g, guessOn && !zoomed);
    on(e.band, bandOn);
    e.band.classList.toggle("is-muted", stripsOn);
    on(e.cBand.g, guessOn && beat === "diff");
    [e.stripR, e.stripT, e.cR.g, e.cT.g].forEach(function (el) { on(el, stripsOn); });
    on(e.frame, guessOn && zoomed);
    on(e.zoom, guessOn && zoomed);
    if (g) {
      [e.band, e.stripR, e.stripT, e.guess].forEach(function (el) {
        el.classList.toggle("is-below", g.sign < 0);
        el.classList.toggle("is-above", g.sign > 0);
      });
    }
    if (!motion) {
      this.svg.getBoundingClientRect();
      root.getComputedStyle(e.band).opacity;
      this.svg.classList.remove("is-still");
    }
  };

  Board.prototype.draw = function () {
    var spec = this.spec, v = this.view, P = this.P, e = this.e;
    if (!spec || !v || !P) return;
    var s = spec.s, g = spec.guess || this.last, beat = spec.beat, pad = this.clipPad;
    var guessOn = !!(GUESS_BEATS[beat] && spec.guess);
    var lo = { x: P.L - pad - 12, y: P.T - pad - 12 }, hi = { x: P.L + P.S + pad + 12, y: P.B + pad + 12 };
    function X(x) { return Math.min(hi.x, Math.max(lo.x, v.ox + x * v.k)); }
    function Y(y) { return Math.min(hi.y, Math.max(lo.y, v.oy - y * v.k)); }
    function rect(el, x0, y0, x1, y1) {
      var a = X(x0), b = X(x1), c = Y(y1), d = Y(y0);
      setRect(el, Math.min(a, b), Math.min(c, d), Math.abs(b - a), Math.abs(d - c));
    }
    /* the part of a data rectangle inside the plot, in px (it may be thinner than a pixel), or null */
    function vis(x0, y0, x1, y1) {
      var a = Math.max(v.ox + x0 * v.k, P.L), b = Math.min(v.ox + x1 * v.k, P.L + P.S);
      var c = Math.max(v.oy - y1 * v.k, P.T), d = Math.min(v.oy - y0 * v.k, P.B);
      return b >= a && d >= c ? { x: a, y: c, w: b - a, h: d - c } : null;
    }
    function cx(x, m) { return Math.min(P.L + P.S - m.w / 2 - 2, Math.max(P.L + m.w / 2 + 2, x)); }
    function cy(y, m) { return Math.min(P.B - m.h / 2 - 2, Math.max(P.T + m.h / 2 + 2, y)); }
    var placed = [], FR = [0.5, 0.36, 0.64, 0.24, 0.76], SPOTS = [];
    FR.forEach(function (fx) { FR.forEach(function (fy) { SPOTS.push([fx, fy, Math.abs(fx - 0.5) + Math.abs(fy - 0.5)]); }); });
    SPOTS.sort(function (p, q) { return p[2] - q[2]; });
    /* a place for a box of size m inside r, nearest its centre, clear of the labels placed before; or null */
    function freeSpot(m, r) {
      if (!fits(m, r)) return null;
      for (var i = 0; i < SPOTS.length; i++) {
        var px = r.x + r.w * SPOTS[i][0], py = r.y + r.h * SPOTS[i][1];
        var b = { x: px - m.w / 2, y: py - m.h / 2, w: m.w, h: m.h };
        if (inside(b, r) && !hits(b, placed)) return { x: px, y: py };
      }
      return null;
    }
    /* A label for a region: inside it when it fits, else beside it, on the side with more room, joined by a
       leader and moved along the region until it stands clear of the labels placed before it. */
    function label(el, leader, r) {
      var m = bbox(el);
      if (!r) { el.setAttribute("transform", "translate(-9999 -9999)"); if (leader) setLine(leader, 0, 0, 0, 0); return; }
      var c = mid(r), x, y, across = r.w >= r.h - 1, step = 0, b, free = freeSpot(m, r);
      if (free) {
        placed.push(put(el, m, free.x, free.y));
        if (leader) setLine(leader, 0, 0, 0, 0);
        return;
      }
      if (across) {
        x = c.x;
        y = P.B - (r.y + r.h) >= r.y - P.T ? r.y + r.h + GAP + m.h / 2 : r.y - GAP - m.h / 2;
      } else {
        y = c.y;
        x = r.x - P.L >= P.L + P.S - (r.x + r.w) ? r.x - GAP - m.w / 2 : r.x + r.w + GAP + m.w / 2;
      }
      for (var k = 0; k < 9; k++) {
        step = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (across ? m.w + GAP : m.h + GAP);
        var tx = cx(across ? x + step : x, m), ty = cy(across ? y : y + step, m);
        b = { x: tx - m.w / 2, y: ty - m.h / 2, w: m.w, h: m.h };
        if (!hits(b, placed)) break;
      }
      placed.push(put(el, m, b.x + m.w / 2, b.y + m.h / 2));
      if (leader) {
        /* from inside the region, clear of its edges, to the nearest point of the label */
        var ix = Math.min(4, r.w / 2), iy = Math.min(4, r.h / 2);
        var sx = across ? Math.min(r.x + r.w - ix, Math.max(r.x + ix, b.x + b.w / 2)) : r.x + r.w / 2;
        var sy = across ? r.y + r.h / 2 : Math.min(r.y + r.h - iy, Math.max(r.y + iy, b.y + b.h / 2));
        setLine(leader, sx, sy, Math.max(b.x + 2, Math.min(sx, b.x + b.w - 2)), Math.max(b.y + 2, Math.min(sy, b.y + b.h - 2)));
      }
    }

    setRect(e.clip, P.L - pad, P.T - pad, P.S + 2 * pad, P.S + 2 * pad);
    setRect(e.frame, P.L, P.T, P.S, P.S);
    rect(e.target, 0, 0, s, s);
    var x0 = X(0), y0 = Y(0), a = Math.min(P.S * 0.06, P.row * 0.8, (X(s) - x0) * 0.3);
    e.angle.setAttribute("d", "M" + f2(x0) + " " + f2(y0 - a) + "H" + f2(x0 + a) + "V" + f2(y0));
    this.dim(e.dimT, X(0), X(s), P.B + P.row * 0.9);

    /* the zoom factor at the top left of the plot, before every other label */
    if (v.z > 1) {
      var mz = bbox(e.zoom);
      placed.push(put(e.zoom, mz, P.L + 10 + mz.w / 2, P.T + 8 + mz.h / 2));
    }

    var m = s;
    if (g) {
      var th = g.theta, below = g.sign < 0, w = g.w;
      var lo2 = Math.min(s, th), hi2 = Math.max(s, th);
      rect(e.guess, 0, 0, th * this.grow, th * this.grow);
      this.dim(e.dimG, X(0), X(th * this.grow), P.B + P.row * 1.85);
      var pts = [[lo2, 0], [hi2, 0], [hi2, hi2], [0, hi2], [0, lo2], [lo2, lo2]];
      e.band.setAttribute("d", "M" + pts.map(function (p) { return f2(X(p[0])) + " " + f2(Y(p[1])); }).join("L") + "Z");
      /* the strips: along the right and the top side of the guess square, added outside or cut away inside */
      var inner = below ? th : th - w, outer = below ? th + w : th;
      rect(e.stripR, inner, 0, outer, th);
      rect(e.stripT, 0, inner, th, outer);
      if (guessOn) m = lo2;
    }

    /* The area of the square of area y first: inside the square both squares share; else inside the square of
       area y; else beside it with a leader. The labels of the band and the strips then stand clear of it. */
    var ma = bbox(e.area), spot = freeSpot(ma, vis(0, 0, m, m));
    if (spot) { placed.push(put(e.area, ma, spot.x, spot.y)); setLine(e.areaLeader, 0, 0, 0, 0); }
    else label(e.area, e.areaLeader, vis(0, 0, s, s));

    if (g && guessOn && beat === "diff") {
      /* the band: its top arm, its right arm or its corner, the first that holds the label */
      var arms = [vis(0, lo2, lo2, hi2), vis(lo2, 0, hi2, lo2), vis(lo2, lo2, hi2, hi2)], mb = bbox(e.cBand.text);
      var arm = arms.filter(function (r) { return fits(mb, r); })[0] || arms[0] || arms[2] || arms[1];
      label(e.cBand.text, e.cBand.leader, arm);
    }
    if (g && guessOn && beat === "strips") {
      /* each strip without the corner it shares with the other (cut away) */
      label(e.cT.text, e.cT.leader, below ? vis(0, th, th, th + w) : vis(0, th - w, th - w, th));
      label(e.cR.text, e.cR.leader, below ? vis(th, 0, th + w, th) : vis(th - w, 0, th, th - w));
    }

  };

  /* A side length under the plot: a line from xa to xb with a tick at each end and its words on the line, or
     beside the right tick when the line is shorter than the words. */
  Board.prototype.dim = function (d, xa, xb, yy) {
    var t = this.P.row * 0.28, m = bbox(d.text), path = "", tx;
    if (xb - xa >= m.w + 12) tx = (xa + xb) / 2;
    else tx = xb + 6 + m.w / 2;
    tx = Math.min(this.P.W - m.w / 2 - 2, Math.max(m.w / 2 + 2, tx));
    var g0 = tx - m.w / 2 - 4, g1 = tx + m.w / 2 + 4;   /* the line leaves a gap for its words */
    if (g0 > xa) path += "M" + f2(xa) + " " + f2(yy) + "H" + f2(Math.min(g0, xb));
    if (g1 < xb) path += "M" + f2(Math.max(g1, xa)) + " " + f2(yy) + "H" + f2(xb);
    d.line.setAttribute("d", path || "M0 0");
    setLine(d.a, xa, yy - t, xa, yy + t);
    setLine(d.b, xb, yy - t, xb, yy + t);
    put(d.text, m, tx, yy);
  };

  B.Board = Board;
  B.Board.zoomFor = zoomFor;
}(window));
