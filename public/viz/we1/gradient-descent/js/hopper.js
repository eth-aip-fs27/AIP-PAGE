/* hopper.js: the grasshopper of parts 4 and 5 (Lecture.Hopper) on the plot of js/plot.js: the grasshopper standing on
   the curve, its jumps and small hops, the arcs and dots they leave, the flag at the bottom, the theta label. After the
   CSCS slides of Part 1, gradient ascent (cscs-hs26/part2-day1/pg-redo/00-gradient-ascent/slides: kit.tex, NOTES.md,
   experiments/ascent_numbers.py), turned to descent.

   API:
     var h = new Lecture.Hopper(plot)
         plot: a Lecture.Plot. The grasshopper is a <use> of the symbol #hopper-glyph (index.html) in the layer "hopper";
         the flag, the arcs, the dots and the dashed line in "marks"; the theta label in "labels". Redrawn with the plot.
         It starts at Lecture.settings.start, flag and label off.
     h.place(theta), h.theta(), h.show(on)
         It stands at theta (a decimal or a Number) at once, its feet on the curve, tilted by the angle of the curve on the
         screen at its feet (at most 40 degrees), facing the way of its next jump: right when theta < y/x, else left
         (mirrored before the tilt). A jump under way is dropped. theta(): where it stands, a decimal; also the attribute
         data-theta of its group (class hopper).
     h.jump(theta, motion, done, ms), h.hop(theta, motion, done)
         jump: along the arc of hop_arc to theta in --motion-jump (or ms); a dot at the landing; the arc stays, thin, with
         an arrowhead, when the jump is 12 px or longer across. hop: a small hop along the same kind of arc in
         --motion-hop; nothing stays. Without motion: at once. done() on landing.
     h.trail(list), h.arc(theta, motion, done)
         trail: the dots and arcs of jumps through the thetas of list (list[0] the start, no dot), at once; trail([]) takes
         them away. arc: the arc of a jump from where it stands to theta, drawn without a jump (with motion: along its
         length, in --motion-jump), with its arrowhead; arc(null) takes it away.
     h.showFlag(on, motion), h.showLabel(on), h.flagBox(), h.arcTop(), h.glyphBox()
         The flag at (y/x, 0): a pole and a triangular pennant, as kit.tex draws it (gaxflag), at the grasshopper's scale.
         The theta label: a dashed line from the feet to the theta axis and the value under the axis, rounded half away
         from zero to 2 decimals ("1.00"); the theta tick labels under it are hidden (plot.mask). flagBox: the flag in px
         { x, top, right, bottom }; arcTop: the highest point of the arc of h.arc in px { x, y }, or null; glyphBox: the
         grasshopper's shapes in px { left, top, right, bottom }.

   Geometry (px of the plot): the glyph is 24 units wide (art/hopper.svg), --w-hopper on the page. hop_arc: a quadratic
   arc between the two feet, its point halfway along it above the higher of the chord's middle and the ground between
   (25 samples) by min(40 px, 0.4 x the jump's length across), as ascent_numbers.py. During a jump the feet follow the
   arc, the tilt goes from the start's to the landing's, the label shows the theta under the feet. The grasshopper is
   clipped to the side of the curve it stands on: on a slope steeper than its tilt, the part of its hind leg under the
   curve is hidden. This file sets geometry, texts and classes; colours, sizes and strokes come from css/theme.css. */
(function (root) {
  "use strict";

  var Lec = root.Lecture, N = Lec.num, doc = root.document, NS = "http://www.w3.org/2000/svg";
  var TILT = 40;            /* degrees, the tilt at most (CSCS NOTES.md: a steeper grasshopper seems to cling to a wall) */
  var LIFT = 40, LIFT_K = 0.4;   /* hop_arc: the lift of an arc, min(LIFT px, LIFT_K x the jump's length across) */
  var ARC_MIN = 12;         /* px across: a jump this long leaves its arc; a shorter one its dot only */
  var UNITS = 24;           /* the width of the glyph in its own units */
  var SAMPLES = 24;         /* the ground between two feet, sampled at SAMPLES + 1 points */
  var HEAD = 0.5, HEAD_W = 0.36;   /* the arrowhead of an arc: length and width, in tick-label sizes */
  /* The flag of kit.tex (gaxflag) at the grasshopper's scale there (0.034 cm per unit): a pole 0.62 cm high, the
     pennant from its top to 0.38 cm right at 0.49 cm high and back to the pole at 0.36 cm; in the glyph's units */
  var POLE = 18.24, PENNANT = [[0, 18.24], [11.18, 14.41], [0, 10.59]];
  /* The outline of the glyph (#hopper-glyph): the ends and bends of its legs and antenna, points around its body and
     head; for glyphBox */
  var OUTLINE = [[-1, -6.5], [-8.5, -16], [-11.5, -0.5], [3, -5.5], [6, -1], [4, 0.5], [9.4, -16.2], [12.6, -23.4]];
  var REACH = 40;           /* glyph units: the clip above the curve spans this far on either side of the feet */
  var COUNT = 0;            /* ids of the clip paths */
  for (var k = 0; k < 24; k++) {
    var w = k * Math.PI / 12;
    OUTLINE.push([9 * Math.cos(w), -8.5 + 5 * Math.sin(w)], [7.2 + 3.9 * Math.cos(w), -13.2 + 3.9 * Math.sin(w)]);
  }

  function make(name, cls, parent) {
    var e = doc.createElementNS(NS, name);
    if (cls) e.setAttribute("class", cls);
    if (parent) parent.appendChild(e);
    return e;
  }
  function f2(v) { return String(Math.round(v * 100) / 100); }
  function f4(v) { return String(Math.round(v * 10000) / 10000); }
  function num(a) { return typeof a === "number" ? a : N.toNumber(a); }
  /* A decimal for the label and the comparisons: a Number through its text, 12 decimals at most */
  function dec(a) {
    if (typeof a !== "number") return a;
    var p = isFinite(a) ? N.parse(a.toFixed(12)) : { ok: false };
    return p.ok ? p.value : N.fromInt(0);
  }
  function show(el, on) { el.setAttribute("visibility", on ? "visible" : "hidden"); }
  /* A fade in (class is-new, css/base.css) that starts again each time */
  function fresh(el, on) {
    el.classList.remove("is-new");
    if (on) { void el.getBoundingClientRect(); el.classList.add("is-new"); }
  }
  /* A quadratic arc { A, Q, B }: its point at t, and its part from 0 to t as a path */
  function at(c, t) {
    var u = 1 - t;
    return { x: u * u * c.A.x + 2 * t * u * c.Q.x + t * t * c.B.x, y: u * u * c.A.y + 2 * t * u * c.Q.y + t * t * c.B.y };
  }
  function part(c, t) {
    var q = { x: c.A.x + t * (c.Q.x - c.A.x), y: c.A.y + t * (c.Q.y - c.A.y) }, p = at(c, t);
    return "M" + f2(c.A.x) + " " + f2(c.A.y) + "Q" + f2(q.x) + " " + f2(q.y) + " " + f2(p.x) + " " + f2(p.y);
  }

  function Hopper(plot) {
    var self = this, S = Lec.settings;
    this.plot = plot;
    this.x = num(S.x);
    this.y = num(S.y);
    this.star = S.star;                       /* y/x, a fraction */
    this.starN = N.fracToNumber(S.star);
    var marks = plot.layer("marks");
    this.flagG = make("g", "hop-flag", marks);
    this.pole = make("line", "hop-pole", this.flagG);
    this.pennant = make("path", "hop-pennant", this.flagG);
    this.trailG = make("g", "hop-trail", marks);
    this.drawnG = make("g", "hop-drawn", marks);
    this.drawnArc = make("path", "hop-arc", this.drawnG);
    this.drawnHead = make("path", "hop-head", this.drawnG);
    this.drop = make("line", "hop-drop", marks);
    this.flyArc = make("path", "hop-arc", marks);   /* the arc of a jump under way, drawn behind the grasshopper */
    this.g = make("g", "hopper", plot.layer("hopper"));
    var clip = make("clipPath", null, plot.svg.querySelector("defs") || make("defs", null, plot.svg)), id = "hopper-ground-" + (++COUNT);
    clip.setAttribute("id", id);
    this.ground = make("path", null, clip);   /* the side of the curve the grasshopper stands on, around it */
    this.g.setAttribute("clip-path", "url(#" + id + ")");
    this.use = make("use", "hopper-glyph", this.g);
    this.use.setAttribute("href", "#hopper-glyph");
    this.text = make("text", "lbl lbl-theta", plot.layer("labels"));
    this.at = 0;
    this.atDec = N.fromInt(0);
    this.face = 1;
    this.flight = null;   /* a jump or a hop under way: { a, b, p, leave, dead } */
    this.trails = [];     /* the jumps made: [{ a, b, arc, head, dot }] */
    this.drawn = null;    /* the arc of h.arc: { a, b, p } */
    this.on = true;
    this.box = null;      /* the grasshopper's shapes in px, after each drawing */
    this.flagOn = false;
    this.labelOn = false;
    plot.onDraw(function () { self.draw(); });
    this.showFlag(false);
    this.showLabel(false);
    this.place(S.start);
  }

  Hopper.prototype.L = function (t) { var r = this.y - t * this.x; return r * r; };
  /* +1: right, -1: left; the way of its next jump */
  Hopper.prototype.facing = function (d) { return N.fracCmp(d, this.star) < 0 ? 1 : -1; };
  /* The tilt at theta t: the angle of the curve on the screen (clockwise, as SVG rotates), at most TILT */
  Hopper.prototype.tilt = function (t) {
    var k = this.plot.k, slope = 2 * this.x * (this.x * t - this.y);   /* L'(t) */
    var a = Math.atan(-slope * k.y / k.x) * 180 / Math.PI;
    return Math.max(-TILT, Math.min(TILT, a));
  };
  /* px per unit of the glyph: its width, --w-hopper (the font size of its group), over UNITS */
  Hopper.prototype.unit = function () {
    return (parseFloat(root.getComputedStyle(this.g).fontSize) || 56) / UNITS;
  };
  Hopper.prototype.theta = function () { return this.atDec; };

  /* hop_arc in px, from theta a to theta b: { A, Q, B, len } */
  Hopper.prototype.arcOf = function (a, b) {
    var p = this.plot, A = p.px(a, this.L(a)), B = p.px(b, this.L(b)), top = Math.min(A.y, B.y);
    for (var i = 1; i < SAMPLES; i++) top = Math.min(top, p.Y(this.L(a + (b - a) * i / SAMPLES)));
    var chord = (A.y + B.y) / 2, len = Math.abs(B.x - A.x), apex = Math.min(chord, top) - Math.min(LIFT, LIFT_K * len);
    return { A: A, Q: { x: (A.x + B.x) / 2, y: 2 * apex - chord }, B: B, len: len };
  };
  /* An arc ending in an arrowhead: the arc stops under the head; the head's tip on the landing */
  Hopper.prototype.headed = function (c, arcEl, headEl) {
    var fs = this.plot.box.fs, h = HEAD * fs, w = HEAD_W * fs / 2;
    var dx = c.B.x - c.Q.x, dy = c.B.y - c.Q.y, d = Math.sqrt(dx * dx + dy * dy);
    if (!(d > 0.01)) { dx = c.B.x - c.A.x; dy = c.B.y - c.A.y; d = Math.sqrt(dx * dx + dy * dy) || 1; }
    var ux = dx / d, uy = dy / d, t = Math.max(0.5, 1 - 0.75 * h / (2 * d));
    arcEl.setAttribute("d", part(c, t));
    var bx = c.B.x - h * ux, by = c.B.y - h * uy;
    headEl.setAttribute("d", "M" + f2(c.B.x) + " " + f2(c.B.y) + "L" + f2(bx - w * uy) + " " + f2(by + w * ux) +
      "L" + f2(bx + w * uy) + " " + f2(by - w * ux) + "Z");
  };

  Hopper.prototype.show = function (on) { this.on = !!on; this.plot.draw(); };
  Hopper.prototype.showFlag = function (on, motion) {
    this.flagOn = !!on;
    fresh(this.flagG, on && motion);
    this.plot.draw();
  };
  Hopper.prototype.showLabel = function (on) { this.labelOn = !!on; this.plot.draw(); };

  /* Drops a jump under way: its tween does nothing more, its done() is never called */
  Hopper.prototype.cancel = function () {
    if (this.flight) this.flight.dead = true;
    this.flight = null;
  };
  Hopper.prototype.place = function (theta) {
    this.cancel();
    this.at = num(theta);
    this.atDec = dec(theta);
    this.face = this.facing(this.atDec);
    this.plot.draw();
  };

  Hopper.prototype.jump = function (theta, motion, done, ms) {
    this.fly(theta, motion, done, ms === undefined ? this.plot.ms("--motion-jump", 650) : ms, true);
  };
  Hopper.prototype.hop = function (theta, motion, done) {
    this.fly(theta, motion, done, this.plot.ms("--motion-hop", 500), false);
  };
  Hopper.prototype.fly = function (theta, motion, done, dur, leave) {
    var self = this, a = this.at, b = num(theta), bDec = dec(theta);
    this.cancel();
    function land() {
      self.flight = null;
      self.at = b;
      self.atDec = bDec;
      self.face = self.facing(bDec);
      if (leave) self.addTrail(a, b);
      self.plot.draw();
      if (done) done();
    }
    if (!motion || !(dur > 0) || !this.plot.box) { land(); return; }
    var f = this.flight = { a: a, b: b, p: 0, leave: leave, dead: false };
    this.plot.tween(dur, function (p) { if (!f.dead) f.p = p; }, function () { if (!f.dead) land(); });
  };

  Hopper.prototype.addTrail = function (a, b) {
    var e = { a: a, b: b, arc: make("path", "hop-arc", this.trailG), head: make("path", "hop-head", this.trailG),
      dot: make("circle", "hop-dot", this.trailG) };
    this.trails.push(e);
  };
  Hopper.prototype.trail = function (list) {
    while (this.trails.length) {
      var e = this.trails.pop();
      [e.arc, e.head, e.dot].forEach(function (el) { el.parentNode.removeChild(el); });
    }
    for (var i = 1; i < (list || []).length; i++) this.addTrail(num(list[i - 1]), num(list[i]));
    this.plot.draw();
  };

  Hopper.prototype.arc = function (theta, motion, done) {
    var self = this;
    if (theta === null || theta === undefined) { this.drawn = null; this.plot.draw(); if (done) done(); return; }
    var d = this.drawn = { a: this.at, b: num(theta), p: motion ? 0 : 1 };
    if (!motion) { this.plot.draw(); if (done) done(); return; }
    this.plot.tween(this.plot.ms("--motion-jump", 650), function (p) { d.p = p; }, function () {
      d.p = 1;
      if (done) done();
    });
  };
  Hopper.prototype.arcTop = function () {
    if (!this.drawn || !this.plot.box) return null;
    var c = this.arcOf(this.drawn.a, this.drawn.b), den = c.A.y - 2 * c.Q.y + c.B.y, t = den ? (c.A.y - c.Q.y) / den : 0.5;
    var best = at(c, Math.max(0, Math.min(1, t)));
    [c.A, c.B].forEach(function (p) { if (p.y < best.y) best = p; });
    return best;
  };
  Hopper.prototype.glyphBox = function () { return this.box; };
  Hopper.prototype.flagBox = function () {
    var p = this.plot, u = this.unit(), x = p.X(this.starN), y = p.Y(0);
    return { x: x, top: y - POLE * u, right: x + PENNANT[1][0] * u, bottom: y };
  };

  /* Everything in px, after each drawing of the plot */
  Hopper.prototype.draw = function () {
    var p = this.plot, b = p.box, self = this;
    if (!b || !p.map) return;
    var u = this.unit(), f = this.flight, pos, tilt, face, now;
    if (f) {
      var c = this.arcOf(f.a, f.b);
      pos = at(c, f.p);
      tilt = this.tilt(f.a) + (this.tilt(f.b) - this.tilt(f.a)) * f.p;
      face = f.b >= f.a ? 1 : -1;
      now = f.a + (f.b - f.a) * f.p;      /* across, the arc is linear in its parameter */
      if (f.leave && c.len >= ARC_MIN && f.p > 0) this.flyArc.setAttribute("d", part(c, f.p));
      else this.flyArc.setAttribute("d", "");
    } else {
      pos = p.px(this.at, this.L(this.at));
      tilt = this.tilt(this.at);
      face = this.face;
      now = this.atDec;
      this.flyArc.setAttribute("d", "");
    }
    /* The grasshopper: its feet at pos; mirrored, then tilted. data-theta: where it stands (the start of a jump under
       way), exact */
    this.use.setAttribute("transform", "translate(" + f2(pos.x) + " " + f2(pos.y) + ") rotate(" + f2(tilt) + ") scale(" +
      f4(face * u) + " " + f4(u) + ")");
    this.g.setAttribute("data-theta", N.toString(this.atDec));
    show(this.g, this.on);
    var ca = Math.cos(tilt * Math.PI / 180), sa = Math.sin(tilt * Math.PI / 180), gb = { left: 1e9, top: 1e9, right: -1e9, bottom: -1e9 };
    OUTLINE.forEach(function (q) {
      var qx = q[0] * face * u, qy = q[1] * u, x = pos.x + qx * ca - qy * sa, y = pos.y + qx * sa + qy * ca;
      gb.left = Math.min(gb.left, x); gb.right = Math.max(gb.right, x); gb.top = Math.min(gb.top, y); gb.bottom = Math.max(gb.bottom, y);
    });
    this.box = gb;
    /* The clip: the region above the curve from REACH units left of the feet to REACH units right of them (the curve
       between as one quadratic Bezier, exact for a parabola), closed above */
    var m = p.map, R = REACH * u, ta = (pos.x - R - m.ox) / m.kx, tc = (pos.x + R - m.ox) / m.kx;
    var la = this.L(ta), lq = la + 2 * this.x * (this.x * ta - this.y) * (tc - ta) / 2;
    var ya = m.oy - la * m.ky, yq = m.oy - lq * m.ky, yc = m.oy - this.L(tc) * m.ky, top = Math.min(ya, yq, yc, pos.y) - 2 * R;
    this.ground.setAttribute("d", "M" + f2(pos.x - R) + " " + f2(ya) + "Q" + f2(pos.x) + " " + f2(yq) + " " + f2(pos.x + R) + " " +
      f2(yc) + "V" + f2(top) + "H" + f2(pos.x - R) + "Z");

    /* The flag */
    var fx = p.X(this.starN), fy = p.Y(0);
    this.pole.setAttribute("x1", f2(fx));
    this.pole.setAttribute("x2", f2(fx));
    this.pole.setAttribute("y1", f2(fy));
    this.pole.setAttribute("y2", f2(fy - POLE * u));
    this.pennant.setAttribute("d", PENNANT.map(function (q, i) {
      return (i ? "L" : "M") + f2(fx + q[0] * u) + " " + f2(fy - q[1] * u);
    }).join("") + "Z");
    show(this.flagG, this.flagOn);

    /* The jumps made: a dot at each landing, the arc of each jump 12 px or longer across */
    this.trails.forEach(function (e) {
      var c = self.arcOf(e.a, e.b), long = c.len >= ARC_MIN;
      if (long) self.headed(c, e.arc, e.head);
      show(e.arc, long);
      show(e.head, long);
      e.dot.setAttribute("cx", f2(c.B.x));
      e.dot.setAttribute("cy", f2(c.B.y));
    });

    /* The arc drawn without a jump: along its length while it is drawn, then with its head */
    var d = this.drawn;
    if (d) {
      var dc = this.arcOf(d.a, d.b);
      if (d.p >= 1) this.headed(dc, this.drawnArc, this.drawnHead);
      else { this.drawnArc.setAttribute("d", part(dc, d.p)); this.drawnHead.setAttribute("d", ""); }
    }
    show(this.drawnG, !!d);

    /* The theta label: the dashed line from the feet to the axis, the value under the axis */
    var on = this.labelOn && this.on, ax = p.Y(0);
    this.drop.setAttribute("x1", f2(pos.x));
    this.drop.setAttribute("x2", f2(pos.x));
    this.drop.setAttribute("y1", f2(pos.y));
    this.drop.setAttribute("y2", f2(ax));
    show(this.drop, on && ax - pos.y > 1);
    this.text.textContent = N.minus(N.toFixed(dec(now), 2));
    var w = this.text.getComputedTextLength(), x = Math.max(w / 2 + 2, Math.min(b.SW - w / 2 - 2, pos.x));
    this.text.setAttribute("x", f2(x));
    this.text.setAttribute("y", f2(p.labelY()));
    show(this.text, on);
    p.mask("hopper", on ? [[x - w / 2, x + w / 2]] : null);
  };

  Lec.Hopper = Hopper;
}(window));
