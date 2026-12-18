/* plot.js: the plot of parts 3 to 5 (Lecture.Plot): theta across, L up; the curve L(theta) = (y - theta x)^2 of the
   settings; the points of part 3; the zoom of part 5.

   API:
     var plot = new Lecture.Plot(svg)
         svg: the empty <svg class="plot"> of a part's template. The plot builds its layers in it, bottom to top: axes,
         curve, marks, points, arrows (a lane under the theta tick labels), hopper, labels.
     plot.setView(v, motion, done)
         The view: v as Lecture.num.view gives it ({ lo, hi, top, ticks, lTicks }, exact decimals; L from 0). Ends a
         zoom. With motion the change glides (--motion-glide); done() at its end.
     plot.zoom(z, at, motion, place, done)
         The view z times larger (z a power of 10, a Number) about the data point at = { theta, L }; that point lands
         at place = { fx, fy } (fractions of the plot from its top left; left out: where it stands). "x 1000" at the top
         left, the axes gone, the plot framed. z = 1: back to the view of setView. --motion-zoom.
     plot.showAxes(on, motion)
         The axes, their ticks and tick labels, the names theta (right end) and L (top). With motion they fade in.
     plot.showCurve(on, motion, done)
         The curve over the visible theta interval; with motion drawn along its length (--motion-draw).
     plot.setPoints(kind, list, motion), plot.fadePoints(kind, motion, done), plot.count(kind)
         The points of a kind: "room" (red ochre discs), "page" (ink rings), "fill" (ink dots), at list =
         [{ theta, L }] (decimals or Numbers), kept by their index; with motion a point added appears (--motion-point).
         fadePoints: they fade (--motion-fade) and go.
     plot.layer(name)
         The <g> of a layer, "marks", "arrows", "hopper" or "labels": the place of what a part adds. "marks" and
         "points" are clipped to the plot, "arrows" to the lane.
     plot.onDraw(fn)
         fn(plot) after each drawing: a change of view, each frame of a glide or a zoom, a resize, a font loaded. There a
         part sets the px of what it added.
     plot.px(theta, L), plot.X(theta), plot.Y(L)
         The px of a data point in the svg, clamped to the plot and a margin around it. plot.k: { x, y }, px per unit
         of theta and of L. plot.view: the view drawn, { lo, hi, bot, top, z } (Numbers).
     plot.box
         The plot in px: L, T, R, B, W, H (the axes along L and B), SW and SH (the svg); lane: { top, y, bottom }, the
         lane of the arrows under the theta tick labels, y the line of an arrow; fs: the px of a tick label.
     plot.label(text, cls), plot.put(el, x, y)
         A label with a halo in the labels layer; put centres the box of el at (x, y), inside the svg.
     plot.labelY(), plot.mask(key, list)
         labelY: the baseline of the theta tick labels in px. mask: the stretches [[x0, x1], ...] (px) of that row that a
         part's own words take (key: whose; list empty or null: none); a theta tick label there is hidden.
     plot.tween(ms, tick, done, linear), plot.finish(), plot.busy(), plot.ms(name)
         An animation on the plot's frames: tick(p, t), p from 0 to 1 (eased unless linear), t in ms; done() at its
         end. finish() ends every animation at once, at its end state (a done() that starts another ends it as well);
         busy() while one runs. ms("--motion-jump"): a duration of css/theme.css in ms.
     plot.describe(text)
         The aria-label of the svg (role img).
   Without motion (motion=0, reduced motion, Back) every change shows its end at once.

   Geometry: px = ox + theta kx, py = oy - L ky; the viewBox is the svg's own size in CSS px, so words keep their CSS
   size; redrawn on resize. Every coordinate is clamped near the plot before it reaches the SVG (Chrome draws SVG in
   single precision); what lies outside is hidden by the clip of its layer. Tick labels of theta that would touch:
   every 2nd, 5th, 10th (...) shown, 0 among them. The curve: one quadratic Bezier per visible stretch of theta (a
   parabola is one; the control point where the two end tangents meet). A glide or a zoom changes the ranges
   geometrically; a focus point moves on a straight line in px (the zoom: the point zoomed about; a glide: the point at
   the same place in both views). This file sets geometry, texts and classes; colours, fonts, sizes of words, radii,
   strokes and durations come from css/theme.css. */
(function (root) {
  "use strict";

  var Lec = root.Lecture, N = Lec.num, doc = root.document, NS = "http://www.w3.org/2000/svg";
  var KINDS = ["fill", "page", "room"];   /* the groups of the points, bottom to top */
  var CLIP = 14;     /* px around the plot where the curve and the points still show: a point on the edge shows whole */
  var FAR = 30;      /* px beyond that where a coordinate outside is clamped, out of sight */
  var TICK = 0.32, GAP = 0.28;   /* tick length and the gap to its label, in tick-label sizes */
  var COUNT = 0;

  function make(name, cls, parent) {
    var e = doc.createElementNS(NS, name);
    if (cls) e.setAttribute("class", cls);
    if (parent) parent.appendChild(e);
    return e;
  }
  function f2(v) { return String(Math.round(v * 100) / 100); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function num(a) { return typeof a === "number" ? a : N.toNumber(a); }
  function ms(v, dflt) {
    var m = /^\s*([\d.]+)\s*(ms|s)\s*$/.exec(String(v || ""));
    return m ? parseFloat(m[1]) * (m[2] === "s" ? 1000 : 1) : dflt;
  }
  function ease(p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
  function attrs(el, a) { Object.keys(a).forEach(function (k) { el.setAttribute(k, typeof a[k] === "number" ? f2(a[k]) : a[k]); }); }
  /* "x 1000" with the times sign, from five digits on in groups of three (thin spaces), as the Babylonian page */
  function zoomText(z) {
    var s = String(Math.round(z));
    if (s.length > 4) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, "\u2009");
    return "\u00D7\u2009" + s;
  }

  /* A view in Numbers: theta from lo to hi, L from bot to top, z the zoom; its ticks [{ v, text }] on each axis. */
  function tickOf(a) { return { v: num(a), text: N.toGroupedText(a) }; }
  function toView(v) {
    return { lo: num(v.lo), hi: num(v.hi), bot: 0, top: num(v.top), z: 1, ticks: v.ticks.map(tickOf), lTicks: v.lTicks.map(tickOf) };
  }
  function sameView(a, b) {
    function near(p, q, r) { return Math.abs(p - q) <= 1e-9 * r; }
    var rx = Math.abs(b.hi - b.lo), ry = Math.abs(b.top - b.bot);
    return a.z === b.z && near(a.lo, b.lo, rx) && near(a.hi, b.hi, rx) && near(a.bot, b.bot, ry) && near(a.top, b.top, ry);
  }
  /* One axis of a glide or a zoom, from [a0, a1] to [b0, b1] at p: the range changes geometrically; the focus F (a
     data value) moves from its fraction of the first range to its fraction of the second, on a straight line. Without
     a focus: the value at the same fraction of both ranges (it stays put), or a pan when the ranges are equal. */
  function axisAt(a0, a1, b0, b1, p, F) {
    var ra = a1 - a0, rb = b1 - b0, r = ra * Math.pow(rb / ra, p), fa, fb;
    if (F === undefined || F === null || !isFinite(F)) {
      if (Math.abs(rb / ra - 1) < 1e-6) { var l = a0 + (b0 - a0) * p; return [l, l + ra + (rb - ra) * p]; }
      F = (a0 * rb - b0 * ra) / (rb - ra);
    }
    fa = (F - a0) / ra;
    fb = (F - b0) / rb;
    var lo = F - (fa + (fb - fa) * p) * r;
    return [lo, lo + r];
  }
  function lerpBox(a, b, p) {
    if (p >= 1) return b;
    var out = {};
    ["SW", "SH", "L", "T", "R", "B", "fs", "fn"].forEach(function (k) { out[k] = a[k] + (b[k] - a[k]) * p; });
    out.W = out.R - out.L;
    out.H = out.B - out.T;
    out.lane = {};
    ["top", "y", "bottom"].forEach(function (k) { out.lane[k] = a.lane[k] + (b.lane[k] - a.lane[k]) * p; });
    return out;
  }
  /* The parts of theta from t0 to t1 where l0 <= (y - theta x)^2 <= l1, x > 0: none, one or two intervals. */
  function visible(x, y, t0, t1, l0, l1) {
    if (!(l1 >= 0) || !(t1 > t0)) return [];
    if (Math.abs(l0) < 1e-9 * Math.abs(l1 - l0)) l0 = 0;   /* the axis at L = 0, up to rounding */
    var s1 = Math.sqrt(l1), lo = Math.max(t0, (y - s1) / x), hi = Math.min(t1, (y + s1) / x);
    if (!(hi > lo)) return [];
    if (!(l0 > 0)) return [[lo, hi]];
    var s0 = Math.sqrt(l0), c = (y - s0) / x, d = (y + s0) / x, out = [];
    if (Math.min(hi, c) > lo) out.push([lo, Math.min(hi, c)]);
    if (hi > Math.max(lo, d)) out.push([Math.max(lo, d), hi]);
    return out;
  }

  function Plot(svg) {
    var self = this, id = "plot" + (++COUNT);
    this.svg = svg;
    this.x = num(Lec.settings.x);
    this.y = num(Lec.settings.y);
    var defs = make("defs", null, svg);
    function clip(name) {
      var c = make("clipPath", null, defs);
      c.setAttribute("id", id + "-" + name);
      return { rect: make("rect", null, c), url: "url(#" + id + "-" + name + ")" };
    }
    this.clipArea = clip("area");
    this.clipLane = clip("lane");
    var g = {};
    g.axes = make("g", "layer layer-axes is-off", svg);
    this.frame = make("rect", "zoom-frame is-off", svg);
    ["curve", "marks", "points", "arrows", "hopper", "labels"].forEach(function (name) { g[name] = make("g", "layer layer-" + name, svg); });
    ["curve", "marks", "points"].forEach(function (name) { g[name].setAttribute("clip-path", self.clipArea.url); });
    g.arrows.setAttribute("clip-path", this.clipLane.url);
    this.layers = g;
    this.axisPath = make("path", "axis", g.axes);
    this.tickMarks = make("g", "ticks", g.axes);
    this.tickLabels = make("g", "tick-labels", g.axes);
    this.nameTheta = make("text", "lbl axis-name axis-name-theta", g.axes);
    this.nameTheta.textContent = "\uD835\uDF03";   /* theta, U+1D703 */
    this.nameL = make("text", "lbl axis-name axis-name-L", g.axes);
    this.nameL.textContent = "\u2112";             /* the script L, U+2112 */
    this.probe = make("text", "lbl tick-label", g.axes);   /* measures tick labels */
    this.probe.setAttribute("visibility", "hidden");
    this.probe.setAttribute("x", "-999");
    this.probe.setAttribute("y", "-999");
    this.curveEl = make("path", "curve", g.curve);
    this.groups = {};
    this.pts = {};
    KINDS.forEach(function (k) { self.groups[k] = make("g", "pts pts-" + k, g.points); self.pts[k] = []; });
    this.zoomLabel = make("text", "lbl lbl-zoom is-off", g.labels);
    this.ticks = {};       /* the tick elements by axis and text */
    this.widths = {};      /* measured tick labels by text */
    this.masks = {};       /* stretches of the theta tick-label row taken by a part's words, by key (mask) */
    this.jobs = [];
    this.hooks = [];
    this.axesOn = false;
    this.curveOn = false;
    this.drawP = 1;
    this.base = null;      /* the view of setView */
    this.view = null;      /* the view drawn */
    this.from = null;      /* during a glide: the view it started from (its ticks fade out) */
    this.tickP = 1;
    this.zooming = false;
    this.box = null;
    this.k = { x: 1, y: 1 };
    this.map = null;
    var cs = root.getComputedStyle(svg);
    this.style = cs;
    if (root.ResizeObserver) new root.ResizeObserver(function () { self.resize(false); }).observe(svg);
    else root.addEventListener("resize", function () { self.resize(false); });
    /* The labels are measured: once a font has loaded, measured again (after a running animation) */
    function relayout() { if (self.jobs.length) root.setTimeout(relayout, 200); else { self.widths = {}; self.resize(true); } }
    if (doc.fonts && doc.fonts.addEventListener) doc.fonts.addEventListener("loadingdone", relayout);
  }

  Plot.prototype.ms = function (name, dflt) {
    return ms(this.style.getPropertyValue(name), dflt === undefined ? 700 : dflt);
  };
  Plot.prototype.layer = function (name) { return this.layers[name]; };
  Plot.prototype.onDraw = function (fn) { this.hooks.push(fn); };
  Plot.prototype.describe = function (text) { this.svg.setAttribute("aria-label", text); };
  Plot.prototype.busy = function () { return this.jobs.length > 0; };
  Plot.prototype.count = function (kind) { return this.pts[kind].length; };

  /* The width of a tick label in px (measured once per text and font) */
  Plot.prototype.width = function (text) {
    if (!(text in this.widths)) {
      this.probe.textContent = text;
      this.widths[text] = this.probe.getComputedTextLength();
    }
    return this.widths[text];
  };

  /* The plot for a view: margins for the tick labels of L on the left (at least three digits wide), the name theta on
     the right, the name L on top, and under the theta axis its tick labels and the lane of the arrows; the first and
     the last tick label of theta, centred on the ends of the axis, inside the svg. */
  Plot.prototype.layoutFor = function (v) {
    var SW = this.svg.clientWidth, SH = this.svg.clientHeight;
    if (!(SW > 0 && SH > 0)) return null;
    var fs = parseFloat(root.getComputedStyle(this.probe).fontSize) || 16;
    var fn = parseFloat(root.getComputedStyle(this.nameL).fontSize) || 20;
    var self = this, lw = this.width("000"), n = v.ticks.length;
    v.lTicks.forEach(function (t) { lw = Math.max(lw, self.width(t.text)); });
    var thetaW = this.nameTheta.getComputedTextLength() || 0.5 * fn;
    var left = Math.max((TICK + GAP + 0.15) * fs + lw, n ? this.width(v.ticks[0].text) / 2 + 2 : 0);
    var right = Math.max(GAP * fs + thetaW + 0.2 * fs, n ? this.width(v.ticks[n - 1].text) / 2 + 2 : 0);
    var top = 0.8 * fs + 0.78 * fn;
    var laneTop = (TICK + GAP + 0.75 + 0.4) * fs, laneH = 2.1 * fs;
    var bottom = laneTop + laneH;
    var W = Math.max(40, SW - left - right), H = Math.max(40, SH - top - bottom);
    var B = top + H;
    return {
      SW: SW, SH: SH, L: left, T: top, R: left + W, B: B, W: W, H: H, fs: fs, fn: fn,
      lane: { top: B + laneTop, y: B + laneTop + 0.45 * fs, bottom: B + laneTop + laneH }
    };
  };

  Plot.prototype.layout = function () {
    if (!this.view) return false;
    var b = this.layoutFor(this.base || this.view);
    if (!b) { this.box = null; return false; }
    this.box = b;
    this.svg.setAttribute("viewBox", "0 0 " + b.SW + " " + b.SH);
    return true;
  };

  Plot.prototype.resize = function (force) {
    var SW = this.svg.clientWidth, SH = this.svg.clientHeight;
    if (!force && this.box && SW === this.box.SW && SH === this.box.SH) return;
    if (!(SW > 0 && SH > 0)) return;
    this.finish();
    if (this.layout()) this.draw();
  };

  Plot.prototype.tween = function (dur, tick, done, linear) {
    var self = this, t0 = null, job = { tick: tick, done: done, raf: 0, dead: false, dur: dur, linear: !!linear };
    function frame(ts) {
      if (job.dead) return;
      if (t0 === null) t0 = ts;
      var q = dur > 0 ? Math.min(1, (ts - t0) / dur) : 1;
      tick(linear ? q : ease(q), q * dur);
      self.draw();
      if (q < 1) { job.raf = root.requestAnimationFrame(frame); return; }
      job.dead = true;
      self.jobs.splice(self.jobs.indexOf(job), 1);
      if (done) done();
    }
    this.jobs.push(job);
    job.raf = root.requestAnimationFrame(frame);
    return job;
  };

  /* Ends every running animation at its end state; a done() may start the next one: it ends as well. The points that
     were appearing stand at once. */
  Plot.prototype.finish = function () {
    var any = false;
    while (this.jobs.length) {
      var job = this.jobs.shift();
      if (job.dead) continue;
      job.dead = true;
      any = true;
      root.cancelAnimationFrame(job.raf);
      job.tick(1, job.dur);
      if (job.done) job.done();
    }
    Array.prototype.forEach.call(this.svg.querySelectorAll(".is-new"), function (e) { e.classList.remove("is-new"); });
    if (any) this.draw();
  };

  /* A class change without its transition (no motion) */
  Plot.prototype.still = function (fn) {
    this.svg.classList.add("is-still");
    fn();
    this.svg.getBoundingClientRect();
    root.getComputedStyle(this.layers.axes).opacity;
    this.svg.classList.remove("is-still");
  };

  Plot.prototype.setView = function (v, motion, done) {
    var to = toView(v), was = this.view;
    this.base = to;
    if (!was || !motion || !this.box || sameView(was, to)) {
      this.view = to;
      this.from = null;
      this.zoomClasses(false, false);
      this.layout();
      this.draw();
      if (done) done();
      return;
    }
    this.move(to, this.ms("--motion-glide", 1100), null, done);
  };

  /* The animation from the view drawn to the view `to`, about the focus (or the fixed point of the two views) */
  Plot.prototype.move = function (to, dur, focus, done) {
    var self = this, a = this.view, boxA = this.box, boxB = this.layoutFor(this.base) || boxA;
    this.from = a;
    this.tickP = 0;
    this.tween(dur, function (p) {
      var xs = axisAt(a.lo, a.hi, to.lo, to.hi, p, focus ? focus.theta : null);
      var ys = axisAt(a.bot, a.top, to.bot, to.top, p, focus ? focus.L : null);
      self.view = { lo: xs[0], hi: xs[1], bot: ys[0], top: ys[1], z: p < 1 ? Math.max(a.z, to.z) : to.z, ticks: to.ticks, lTicks: to.lTicks };
      self.box = lerpBox(boxA, boxB, p);
      self.tickP = p;
    }, function () {
      self.view = to;
      self.from = null;
      self.tickP = 1;
      self.box = boxB;
      self.svg.setAttribute("viewBox", "0 0 " + boxB.SW + " " + boxB.SH);
      self.zooming = false;
      self.zoomClasses(to.z > 1, true);
      if (done) done();
    });
  };

  Plot.prototype.zoom = function (z, at, motion, place, done) {
    var b = this.base, v = this.view, to;
    if (!b || !v) { if (done) done(); return; }
    var focus = { theta: num(at.theta), L: num(at.L) };
    if (!(z > 1)) to = b;
    else {
      this.zoomLabel.textContent = zoomText(z);
      var rx = (b.hi - b.lo) / z, ry = (b.top - b.bot) / z;
      var fx = place ? place.fx : (focus.theta - v.lo) / (v.hi - v.lo);
      var fy = place ? 1 - place.fy : (focus.L - v.bot) / (v.top - v.bot);
      var lo = focus.theta - fx * rx, bot = focus.L - fy * ry;
      to = { lo: lo, hi: lo + rx, bot: bot, top: bot + ry, z: z, ticks: b.ticks, lTicks: b.lTicks };
    }
    if (!motion || !this.box || sameView(v, to)) {
      this.view = to;
      this.from = null;
      this.zoomClasses(to.z > 1, false);
      this.draw();
      if (done) done();
      return;
    }
    this.zooming = true;
    if (to.z > 1) this.zoomClasses(true, true);   /* zooming in: the axes go, the label and the frame come at once */
    else this.zoomLabel.classList.add("is-off");
    this.move(to, this.ms("--motion-zoom", 1400), focus, done);
  };

  Plot.prototype.zoomClasses = function (zoomed, motion) {
    var self = this;
    function set() {
      self.svg.classList.toggle("is-zoomed", zoomed);
      self.zoomLabel.classList.toggle("is-off", !zoomed);
      self.frame.classList.toggle("is-off", !zoomed);
    }
    if (motion) set(); else this.still(set);
  };

  Plot.prototype.showAxes = function (on, motion) {
    var self = this;
    this.axesOn = !!on;
    function set() { self.layers.axes.classList.toggle("is-off", !on); }
    if (motion) set(); else this.still(set);
    this.draw();
  };

  Plot.prototype.showCurve = function (on, motion, done) {
    var self = this;
    this.curveOn = !!on;
    if (on && motion) {
      this.drawP = 0;
      this.tween(this.ms("--motion-draw", 900), function (p) { self.drawP = p; }, function () {
        self.drawP = 1;
        if (done) done();
      });
      return;
    }
    this.drawP = 1;
    this.draw();
    if (done) done();
  };

  Plot.prototype.setPoints = function (kind, list, motion) {
    var g = this.groups[kind], have = this.pts[kind];
    while (have.length > list.length) g.removeChild(have.pop().el);
    for (var i = 0; i < list.length; i++) {
      var e = have[i];
      if (!e) {
        e = { el: make("circle", "pt pt-" + kind, g) };
        if (motion) e.el.classList.add("is-new");
        have.push(e);
      }
      e.theta = num(list[i].theta);
      e.L = num(list[i].L);
    }
    this.drawPoints(kind);
  };

  Plot.prototype.fadePoints = function (kind, motion, done) {
    var self = this, g = this.groups[kind];
    function end() { g.style.opacity = ""; self.setPoints(kind, [], false); if (done) done(); }
    if (!motion || !this.pts[kind].length) { end(); return; }
    this.tween(this.ms("--motion-fade", 700), function (p) { g.style.opacity = String(1 - p); }, end);
  };

  /* Data to px, clamped to the plot and a margin around it */
  Plot.prototype.X = function (t) {
    var b = this.box, m = this.map;
    if (!b || !m) return 0;
    return clamp(m.ox + t * m.kx, b.L - CLIP - FAR, b.R + CLIP + FAR);
  };
  Plot.prototype.Y = function (l) {
    var b = this.box, m = this.map;
    if (!b || !m) return 0;
    return clamp(m.oy - l * m.ky, b.T - CLIP - FAR, b.B + CLIP + FAR);
  };
  Plot.prototype.px = function (t, l) { return { x: this.X(num(t)), y: this.Y(num(l)) }; };

  Plot.prototype.label = function (text, cls) {
    var t = make("text", "lbl" + (cls ? " " + cls : ""), this.layers.labels);
    t.textContent = text;
    return t;
  };
  Plot.prototype.put = function (el, x, y) {
    var b = el.getBBox(), box = this.box, w = b.width, h = b.height;
    if (box) {
      x = clamp(x, w / 2 + 2, box.SW - w / 2 - 2);
      y = clamp(y, h / 2 + 2, box.SH - h / 2 - 2);
    }
    el.setAttribute("transform", "translate(" + f2(x - b.x - w / 2) + " " + f2(y - b.y - h / 2) + ")");
  };

  /* The row of the theta tick labels: its baseline; stretches of it kept for a part's words (a tick label there hidden,
     its tick mark kept) */
  Plot.prototype.labelY = function () {
    var b = this.box;
    return b ? b.B + (TICK + GAP + 0.72) * b.fs : 0;
  };
  Plot.prototype.mask = function (key, list) {
    if (list && list.length) this.masks[key] = list; else delete this.masks[key];
    var self = this;
    Object.keys(this.ticks).forEach(function (k) { if (k.charAt(0) === "t") self.maskTick(self.ticks[k]); });
  };
  Plot.prototype.maskTick = function (e) {
    if (e.vis === undefined) return;
    var half = this.width(e.text.textContent) / 2 + 0.25 * (this.box ? this.box.fs : 16), hit = false, m = this.masks;
    Object.keys(m).forEach(function (k) {
      m[k].forEach(function (s) { if (e.x + half > Math.min(s[0], s[1]) && e.x - half < Math.max(s[0], s[1])) hit = true; });
    });
    e.text.setAttribute("visibility", hit ? "hidden" : e.vis);
  };

  Plot.prototype.draw = function () {
    var b = this.box, v = this.view;
    if (!b || !v) return;
    var kx = b.W / (v.hi - v.lo), ky = b.H / (v.top - v.bot);
    this.map = { kx: kx, ox: b.L - v.lo * kx, ky: ky, oy: b.B + v.bot * ky };
    this.k = { x: kx, y: ky };
    var zoomed = v.z > 1 || this.zooming, pad = zoomed ? 0 : CLIP;
    attrs(this.clipArea.rect, { x: b.L - pad, y: b.T - pad, width: b.W + 2 * pad, height: b.H + 2 * pad });
    attrs(this.clipLane.rect, { x: b.L - pad, y: b.lane.top, width: b.W + 2 * pad, height: Math.max(0, b.lane.bottom - b.lane.top) });
    attrs(this.frame, { x: b.L, y: b.T, width: b.W, height: b.H });
    this.drawAxes();
    this.drawCurve();
    for (var i = 0; i < KINDS.length; i++) this.drawPoints(KINDS[i]);
    attrs(this.zoomLabel, { x: b.L + 0.5 * b.fs, y: b.T + 0.5 * b.fs + 0.72 * b.fs });   /* the top left, inside */
    for (var h = 0; h < this.hooks.length; h++) this.hooks[h](this);
  };

  /* The axes: the L axis along the left of the plot, the theta axis along its bottom (L = 0); ticks outside, their
     labels; during a glide the ticks of both views, those of the view left fading out, those of the view to come in. */
  Plot.prototype.drawAxes = function () {
    var b = this.box, v = this.view, self = this, fs = b.fs, seen = {};
    this.axisPath.setAttribute("d", "M" + f2(b.L) + " " + f2(b.T) + "V" + f2(b.B) + "H" + f2(b.R));
    attrs(this.nameTheta, { x: b.R + GAP * fs, y: b.B + 0.34 * b.fn });
    attrs(this.nameL, { x: b.L, y: b.T - 0.8 * fs });
    var lists = [["t", v.ticks, 1], ["l", v.lTicks, 1]], p = this.tickP, from = this.from;
    if (from && p < 1) {
      lists = [["t", v.ticks, p, from.ticks], ["l", v.lTicks, p, from.lTicks], ["t", from.ticks, 1 - p, v.ticks], ["l", from.lTicks, 1 - p, v.lTicks]];
    }
    lists.forEach(function (li) {
      var axis = li[0], other = li[3] ? li[3].map(function (t) { return t.text; }) : [];
      var on = axis === "t" ? self.labelStep(li[1]) : null;
      li[1].forEach(function (t, i) {
        var key = axis + t.text;
        if (seen[key]) return;
        seen[key] = true;
        var alpha = other.indexOf(t.text) >= 0 ? 1 : li[2];
        self.drawTick(axis, t, alpha, on ? on(i) : true);
      });
    });
    Object.keys(this.ticks).forEach(function (key) {
      if (seen[key]) return;
      var e = self.ticks[key];
      self.tickMarks.removeChild(e.line);
      self.tickLabels.removeChild(e.text);
      delete self.ticks[key];
    });
  };

  /* The labels of the theta ticks shown: every k-th, k the first of 1, 2, 5, 10, 20, 50 with which they keep apart;
     the label of 0 among them. */
  Plot.prototype.labelStep = function (ticks) {
    if (ticks.length < 2 || !this.map) return function () { return true; };
    var self = this, gap = Math.abs((ticks[1].v - ticks[0].v) * this.map.kx), w = 0, z = 0;
    ticks.forEach(function (t, i) { w = Math.max(w, self.width(t.text)); if (t.v === 0) z = i; });
    var need = w + 0.6 * this.box.fs, k = [1, 2, 5, 10, 20, 50].filter(function (s) { return s * gap >= need; })[0] || 100;
    return function (i) { return ((i - z) % k + k) % k === 0; };
  };

  Plot.prototype.drawTick = function (axis, t, alpha, label) {
    var b = this.box, fs = b.fs, key = axis + t.text, e = this.ticks[key];
    if (!e) {
      e = this.ticks[key] = { line: make("line", "tick", this.tickMarks), text: make("text", "lbl tick-label tick-label-" + axis, this.tickLabels) };
      e.text.textContent = t.text;
    }
    var tl = TICK * fs, show;
    if (axis === "t") {
      var x = this.X(t.v);
      show = x >= b.L - 0.5 && x <= b.R + 0.5;
      attrs(e.line, { x1: x, y1: b.B, x2: x, y2: b.B + tl });
      attrs(e.text, { x: x, y: b.B + tl + GAP * fs + 0.72 * fs });
    } else {
      var y = this.Y(t.v);
      show = y >= b.T - 0.5 && y <= b.B + 0.5;
      attrs(e.line, { x1: b.L - tl, y1: y, x2: b.L, y2: y });
      attrs(e.text, { x: b.L - tl - GAP * fs, y: y + 0.34 * fs });
    }
    var vis = show && alpha > 0.001 ? "visible" : "hidden", op = alpha >= 1 ? "" : f2(alpha);
    [e.line, e.text].forEach(function (el) {
      el.setAttribute("visibility", el === e.text && label === false ? "hidden" : vis);
      if (op) el.setAttribute("opacity", op); else el.removeAttribute("opacity");
    });
    if (axis === "t") {   /* a stretch of the row kept for a part's words (mask) */
      e.x = x;
      e.vis = label === false ? "hidden" : vis;
      this.maskTick(e);
    }
  };

  /* The curve over the visible theta interval, inside the plot's edges: one quadratic Bezier per visible stretch; with
     drawP < 1 the part of its length drawn so far. */
  Plot.prototype.drawCurve = function () {
    var el = this.curveEl, b = this.box, m = this.map, x = this.x, y = this.y;
    if (!this.curveOn) { el.setAttribute("d", ""); el.style.strokeDasharray = ""; el.style.strokeDashoffset = ""; return; }
    function th(px) { return (px - m.ox) / m.kx; }
    function ell(py) { return (m.oy - py) / m.ky; }
    function L(t) { var r = y - t * x; return r * r; }
    var parts = visible(x, y, th(b.L), th(b.R), ell(b.B), ell(b.T));
    var big = 3 * Math.max(b.SW, b.SH), self = this;
    function bx(t) { return clamp(m.ox + t * m.kx, -big, b.SW + big); }
    function by(l) { return clamp(m.oy - l * m.ky, -big, b.SH + big); }
    var d = parts.map(function (s) {
      var a = s[0], c = s[1], la = L(a), slope = 2 * x * (x * a - y);   /* L'(a) */
      var qx = (a + c) / 2, ql = la + slope * (c - a) / 2;            /* where the end tangents meet */
      return "M" + f2(self.X(a)) + " " + f2(self.Y(la)) + "Q" + f2(bx(qx)) + " " + f2(by(ql)) + " " + f2(self.X(c)) + " " + f2(self.Y(L(c)));
    }).join("");
    el.setAttribute("d", d);
    if (this.drawP < 1 && d) {
      var len = el.getTotalLength();
      el.style.strokeDasharray = f2(len) + " " + f2(len + 10);
      el.style.strokeDashoffset = f2(len * (1 - this.drawP));
    } else {
      el.style.strokeDasharray = "";
      el.style.strokeDashoffset = "";
    }
  };

  Plot.prototype.drawPoints = function (kind) {
    var have = this.pts[kind];
    if (!this.box || !this.map) return;
    for (var i = 0; i < have.length; i++) attrs(have[i].el, { cx: this.X(have[i].theta), cy: this.Y(have[i].L) });
  };

  Lec.Plot = Plot;
  Lec.Plot.zoomText = zoomText;
}(window));
