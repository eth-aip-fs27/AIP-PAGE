/* 50-gradient.js: part 5, "The gradient" (key gradient, order 50).

   The plot and the panel of part 4 (the template tpl-gradient): the curve, the flag at (y/x, 0), the grasshopper at
   theta = start (1). After the CSCS slides of Part 1 (slides 10 to 12: the change over a small step, Delta / eps, its
   arrow) and "From tilt to step" (the step against the tilt), turned to descent. Beats, one new part per Next:
     zoom       plot: the view zooms x 1000 (Lecture.settings.zoom) about the grasshopper's feet (--motion-zoom), the
                triangle of the next beat in the middle of the plot; "x 1000" at the top left; the curve straight
     probe      plot: the small hop (--motion-hop) to theta + eps, lower on the curve; the triangle: its horizontal leg
                from the start, its vertical leg to the landing, eps under the one, Delta beside the other; panel:
                eps = 0.001
     delta      panel: L(1) = 25, L(1.001) = 24.980004, Delta = -0.019996
     ratio      plot: the segment between the two points, thick; panel: gradient ~ Delta/eps
     value      panel: = -0.019996/0.001 = -19.996
     back       plot: the triangle and the segment go; the small hop back to 1; the zoom out
     arrow      the lane under the theta tick labels: the gradient's arrow from 1 to 0.0002, "-19.996"
     other1     at the first place (3): a short mark along the curve's tangent; the arrow from 3 to 2.8002, "-3.996"
     other2     at the second place (5.5): the mark; the arrow from 5.5 to 6.3002, "+16.004"
     against    the update's arrow from 1 to 1.9998, "update"; panel: update = -alpha x gradient, alpha = 0.05
     jump       panel: update = -0.05 x (-19.996) = 0.9998, theta = 1 + 0.9998 = 1.9998; plot: the arrows and the marks
                go, the grasshopper jumps along its arc to 1.9998 (--motion-jump), the label 2.00
     run        plot: jumps 2 to 15 by themselves (--motion-jump, half of it from jump 6 on; --motion-rest between), a
                dot at each landing, the arc of each jump 12 px or longer across; the end at 3.4983, label 3.50
     algorithm  panel: the card "Gradient descent" in the place of the calculations; the plot keeps the run
   Arrows: alpha units of theta per unit of gradient, so that the gradient's arrow is as long as the jump it gives and
   the update's arrow is the gradient's turned round; + lapis, - red ochre (css/theme.css), the sign written; a dashed
   line from each mark to the theta axis, as from the grasshopper's feet. Every number: js/numbers.js, descent. The
   theta label is off while the view is zoomed. Next during the zoom, a hop or an arrow ends it at once and shows the
   next beat; Next during the run ends the run at once. Back and an address show a beat at once (Back from run: jump;
   from algorithm: the end of the run).
   Address: beat=zoom|probe|delta|ratio|value|back|arrow|other1|other2|against|jump|run|algorithm; left out or unknown,
   zoom. */
(function (root) {
  "use strict";

  var Lec = root.Lecture, N = Lec.num, S = Lec.settings, doc = root.document, NS = "http://www.w3.org/2000/svg";
  var BEATS = ["zoom", "probe", "delta", "ratio", "value", "back", "arrow", "other1", "other2", "against", "jump", "run",
    "algorithm"];
  var JUMPS = 15;       /* the run */
  var HALF = 6;         /* from this jump on, each in half of --motion-jump */
  var MARK = 1.6;       /* the mark along the tangent at a place, in rem */
  var GAP = 0.3;        /* between a word and its mark, in tick-label sizes */
  var HEAD = 0.5, HEAD_W = 0.42;   /* an arrowhead: length and width, in tick-label sizes */
  var BELOW = 0.95;     /* the middle of an arrow's label under the arrow, in tick-label sizes */
  var EPS = "\uD835\uDF00", DELTA = "\u0394";   /* U+1D700, U+0394 */

  var D = N.descent(S, JUMPS);
  var Z = N.toNumber(S.zoom);
  var FEET = { theta: D.theta, L: D.at };
  var ARROWS = [   /* the gradient's arrows at the start and at the two places, then the update's */
    { from: D.arrows[0].theta, to: D.arrows[0].tip, sign: N.sign(D.arrows[0].gradient), text: N.toSignedText(D.arrows[0].gradient), beat: "arrow" },
    { from: D.arrows[1].theta, to: D.arrows[1].tip, sign: N.sign(D.arrows[1].gradient), text: N.toSignedText(D.arrows[1].gradient), beat: "other1" },
    { from: D.arrows[2].theta, to: D.arrows[2].tip, sign: N.sign(D.arrows[2].gradient), text: N.toSignedText(D.arrows[2].gradient), beat: "other2" },
    { from: D.theta, to: D.next, sign: N.sign(D.update), text: "update", beat: "against" }
  ];
  var MARKS = [
    { theta: D.arrows[1].theta, L: D.arrows[1].L, gradient: D.arrows[1].gradient, beat: "other1" },
    { theta: D.arrows[2].theta, L: D.arrows[2].L, gradient: D.arrows[2].gradient, beat: "other2" }
  ];

  var k = 0, sec = null, plot = null, hop = null, ui = {}, vis = { tri: false, seg: false };

  function at(name) { return BEATS.indexOf(name); }
  function f2(v) { return String(Math.round(v * 100) / 100); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function num(a) { return typeof a === "number" ? a : N.toNumber(a); }
  function signClass(s) { return s > 0 ? "is-plus" : (s < 0 ? "is-minus" : "is-zero"); }
  function make(name, cls, parent) {
    var e = doc.createElementNS(NS, name);
    e.setAttribute("class", cls);
    parent.appendChild(e);
    return e;
  }
  function show(el, on) { el.setAttribute("visibility", on ? "visible" : "hidden"); }
  /* A fade in (class is-new, css/base.css) that starts again each time */
  function fresh(el, on) {
    el.classList.remove("is-new");
    if (on) { void el.getBoundingClientRect(); el.classList.add("is-new"); }
  }
  /* A number in a formula: the minus U+2212; in parentheses when negative, after a sign */
  function paren(a) { return N.sign(a) < 0 ? "(" + N.toText(a) + ")" : N.toText(a); }

  /* The zoom: the feet placed so that the triangle of the probe (eps across, Delta up or down) has its middle in the
     middle of the plot */
  var V = S.view, VW = num(V.hi) - num(V.lo), VH = num(V.top);
  var PLACE = {
    fx: clamp(0.5 - num(S.eps) / 2 * Z / VW, 0.05, 0.95),
    fy: clamp(0.5 + num(D.delta) / 2 * Z / VH, 0.05, 0.95)
  };

  /* Labels of the lane that would touch move apart, as little as they can, inside lo to hi */
  function spread(items, lo, hi, pad) {
    items.sort(function (a, b) { return a.x - b.x; });
    for (var round = 0; round < 24; round++) {
      var moved = false;
      for (var i = 1; i < items.length; i++) {
        var a = items[i - 1], b = items[i], over = a.x + a.w / 2 + pad - (b.x - b.w / 2);
        if (over > 0.01) { a.x -= over / 2; b.x += over / 2; moved = true; }
      }
      items.forEach(function (o) { o.x = clamp(o.x, lo + o.w / 2, hi - o.w / 2); });
      if (!moved) break;
    }
  }

  /* An arrow in the lane from x0 to x1 at y: a shaft and a head, its tip at x1 */
  function arrowPath(A, x0, x1, y, fs) {
    var len = Math.abs(x1 - x0), d = x1 >= x0 ? 1 : -1, h = Math.min(HEAD * fs, len), w = HEAD_W * fs / 2, base = x1 - d * h;
    if (len < 0.5) { A.shaft.setAttribute("d", ""); A.head.setAttribute("d", ""); return; }
    var end = x1 - d * 0.6 * h;   /* the shaft ends under the head */
    A.shaft.setAttribute("d", (end - x0) * d > 0 ? "M" + f2(x0) + " " + f2(y) + "H" + f2(end) : "");
    A.head.setAttribute("d", "M" + f2(x1) + " " + f2(y) + "L" + f2(base) + " " + f2(y - w) + "L" + f2(base) + " " + f2(y + w) + "Z");
  }

  /* The marks of the part in px, after each drawing of the plot (after the grasshopper's) */
  function layout() {
    var b = plot.box;
    if (!b || !plot.map) return;
    var fs = b.fs, fn = b.fn;
    /* The triangle of the probe: from the start across to theta + eps, then up or down to the landing */
    var a = plot.px(D.theta, D.at), c = plot.px(D.thetaEps, D.at), e = plot.px(D.thetaEps, D.after);
    ui.tri.setAttribute("d", "M" + f2(a.x) + " " + f2(a.y) + "H" + f2(c.x) + "V" + f2(e.y));
    ui.eps.setAttribute("x", f2((a.x + c.x) / 2));
    ui.eps.setAttribute("y", f2(a.y + GAP * fs + 0.47 * fn));        /* under the horizontal leg */
    ui.delta.setAttribute("x", f2(c.x + GAP * fs));
    ui.delta.setAttribute("y", f2((c.y + e.y) / 2 + 0.34 * fn));     /* beside the vertical leg, at its middle */
    [ui.tri, ui.eps, ui.delta].forEach(function (el) { show(el, vis.tri); });
    ui.seg.setAttribute("x1", f2(a.x));
    ui.seg.setAttribute("y1", f2(a.y));
    ui.seg.setAttribute("x2", f2(e.x));
    ui.seg.setAttribute("y2", f2(e.y));
    show(ui.seg, vis.seg);

    /* The marks at the places: along the tangent, its tilt the gradient's; a dashed line down to the theta axis */
    var rem = parseFloat(root.getComputedStyle(doc.documentElement).fontSize) || 16, ax = plot.Y(0);
    MARKS.forEach(function (M) {
      var P = plot.px(M.theta, M.L), dx = plot.k.x, dy = -num(M.gradient) * plot.k.y, n = Math.sqrt(dx * dx + dy * dy) || 1;
      var hx = dx / n * MARK * rem / 2, hy = dy / n * MARK * rem / 2;
      M.line.setAttribute("x1", f2(P.x - hx));
      M.line.setAttribute("y1", f2(P.y - hy));
      M.line.setAttribute("x2", f2(P.x + hx));
      M.line.setAttribute("y2", f2(P.y + hy));
      M.drop.setAttribute("x1", f2(P.x));
      M.drop.setAttribute("x2", f2(P.x));
      M.drop.setAttribute("y1", f2(P.y));
      M.drop.setAttribute("y2", f2(ax));
      show(M.line, M.on);
      show(M.drop, M.on && ax - P.y > 1);
    });

    /* The arrows in the lane; their labels under them, apart from each other */
    var y = b.lane.y, items = [];
    ARROWS.forEach(function (A) {
      var on = A.p >= 0;
      show(A.g, on);
      show(A.label, on && A.lab);
      if (!on) return;
      var x0 = plot.X(num(A.from)), x1 = plot.X(num(A.to));
      arrowPath(A, x0, x0 + (x1 - x0) * A.p, y, fs);
      if (A.lab) {
        var lo = clamp(Math.min(x0, x1), b.L, b.R), hi = clamp(Math.max(x0, x1), b.L, b.R);
        items.push({ A: A, x: (lo + hi) / 2, w: A.label.getComputedTextLength() });
      }
    });
    spread(items, 2, b.SW - 2, 0.6 * fs);
    items.forEach(function (o) {
      o.A.label.setAttribute("x", f2(o.x));
      o.A.label.setAttribute("y", f2(y + (BELOW + 0.34) * fs));
    });
  }

  /* The plot at the end of beat j, at once; j = -1: as the part opens, before the zoom */
  function apply(j) {
    var zoomed = j >= 0 && j < at("back");
    plot.zoom(zoomed ? Z : 1, FEET, false, PLACE);
    if (j >= at("run")) { hop.trail(D.run); hop.place(D.run[JUMPS]); }
    else if (j >= at("jump")) { hop.trail(D.run.slice(0, 2)); hop.place(D.run[1]); }
    else { hop.trail([]); hop.place(zoomed && j >= at("probe") ? D.thetaEps : D.theta); }
    hop.showFlag(true, false);
    hop.showLabel(!zoomed);
    vis.tri = zoomed && j >= at("probe");
    vis.seg = zoomed && j >= at("ratio");
    ARROWS.forEach(function (A) { var on = j >= at(A.beat) && j < at("jump"); A.p = on ? 1 : -1; A.lab = on; });
    MARKS.forEach(function (M) { M.on = j >= at(M.beat) && j < at("jump"); });
    plot.draw();
  }

  /* An arrow drawn from its start to its tip (--motion-draw), then its label */
  function grow(A) {
    A.p = 0;
    A.lab = false;
    plot.tween(plot.ms("--motion-draw", 900), function (p) { A.p = p; }, function () {
      A.p = 1;
      A.lab = true;
      fresh(A.label, true);
      plot.draw();
    });
  }
  function mark(M) {
    M.on = true;
    fresh(M.line, true);
    fresh(M.drop, true);
  }
  /* The run: jump i, a rest, jump i + 1, ..., jump 15; tweens of the plot, so that plot.finish() ends them all */
  function runFrom(i) {
    var ms = plot.ms("--motion-jump", 650) * (i >= HALF ? 0.5 : 1);
    hop.jump(D.run[i], true, function () {
      if (i < JUMPS) plot.tween(plot.ms("--motion-rest", 250), function () {}, function () { runFrom(i + 1); }, true);
    }, ms);
  }

  /* With the plot at the end of beat j - 1: what is new on beat j comes in */
  function animate(j) {
    switch (BEATS[j]) {
      case "zoom":
        hop.showLabel(false);
        plot.zoom(Z, FEET, true, PLACE);
        break;
      case "probe":
        vis.tri = false;
        hop.hop(D.thetaEps, true, function () {
          vis.tri = true;
          [ui.tri, ui.eps, ui.delta].forEach(function (el) { fresh(el, true); });
          plot.draw();
        });
        break;
      case "ratio":
        vis.seg = true;
        fresh(ui.seg, true);
        break;
      case "back":
        vis.tri = false;
        vis.seg = false;
        hop.hop(D.theta, true, function () {
          plot.zoom(1, FEET, true, null, function () { hop.showLabel(true); });
        });
        break;
      case "arrow":
        grow(ARROWS[0]);
        break;
      case "other1":
        mark(MARKS[0]);
        grow(ARROWS[1]);
        break;
      case "other2":
        mark(MARKS[1]);
        grow(ARROWS[2]);
        break;
      case "against":
        grow(ARROWS[3]);
        break;
      case "jump":
        ARROWS.forEach(function (A) { A.p = -1; A.lab = false; });
        MARKS.forEach(function (M) { M.on = false; });
        hop.jump(D.run[1], true);
        break;
      case "run":
        runFrom(2);
        break;
    }
    plot.draw();
  }

  function describe() {
    var t0 = N.toText(D.theta), te = N.toText(D.thetaEps), v = S.view;
    if (k < at("back")) {
      var s = "The curve near theta = " + t0 + ", magnified " + S.zoom.text + " times: there it is straight.";
      if (k === at("zoom")) return s + " The grasshopper stands on it at theta = " + t0 + ".";
      s += " The grasshopper made a small step eps = " + N.toText(S.eps) + " to theta = " + te + "; L changed by Delta = " +
        N.toText(D.delta) + ". A triangle shows eps across and Delta up or down.";
      if (k >= at("ratio")) s += " A thick segment joins the two points.";
      return s;
    }
    s = "The curve of L against theta, theta from " + N.toText(v.lo) + " to " + N.toText(v.hi) + ", L from 0 to " +
      N.toText(v.top) + "; the flag at the lowest L.";
    if (k >= at("run")) return s + " The grasshopper jumped " + JUMPS + " times, from theta = " + t0 + " to " +
      N.toFixed(D.run[JUMPS], 2) + ", by the flag; a dot at each landing.";
    if (k >= at("jump")) return s + " The grasshopper jumped from theta = " + t0 + " to " + N.toText(D.next) + ".";
    s += " The grasshopper at theta = " + t0 + ".";
    var arrows = ARROWS.filter(function (A) { return k >= at(A.beat); }).map(function (A) {
      return "from " + N.toText(A.from) + " to " + N.toText(A.to) + " (" + A.text.replace("\u2212", "minus ") + ")";
    });
    if (arrows.length) s += " Arrows under the theta axis: " + arrows.join(", ") + ".";
    return s;
  }

  /* render(motion): the panel and the plot of beat k; with motion (a step forward) what is new on it comes in */
  function render(motion) {
    plot.finish();
    sec.setAttribute("data-beat", BEATS[k]);
    Array.prototype.forEach.call(sec.querySelectorAll("[data-on]"), function (el) {
      var i = at(el.getAttribute("data-on"));
      el.classList.toggle("is-veiled", i > k);
      fresh(el, i === k && motion);
    });
    ui.calcs.hidden = k === at("algorithm");
    ui.card.hidden = k !== at("algorithm");
    if (motion) { apply(k - 1); animate(k); } else apply(k);
    plot.describe(describe());
  }

  Lec.scene({
    key: "gradient",
    order: 50,
    title: "The gradient",
    template: "tpl-gradient",

    build: function (section) {
      sec = section;
      ui.calcs = section.querySelector(".g-calcs");
      ui.card = section.querySelector(".g-algo");
      /* The numbers of the panel */
      var fill = {
        eps: N.toText(S.eps), alpha: N.toText(S.alpha), theta: N.toText(D.theta), thetaEps: N.toText(D.thetaEps),
        at: N.toText(D.at), after: N.toText(D.after), delta: N.toText(D.delta), gradient: N.toText(D.gradient),
        gradientP: paren(D.gradient), update: N.toText(D.update), updateP: paren(D.update), next: N.toText(D.next)
      };
      var signs = { delta: D.delta, gradient: D.gradient, update: D.update };
      Array.prototype.forEach.call(section.querySelectorAll("[data-fill]"), function (el) {
        var name = el.getAttribute("data-fill");
        if (fill[name] !== undefined) el.textContent = fill[name];
        if (el.hasAttribute("data-sign") && signs[name]) el.classList.add(signClass(N.sign(signs[name])));
      });
      Lec.fit(ui.calcs, "--g-fit");
      Lec.fit(ui.card, "--a-fit");

      plot = new Lec.Plot(section.querySelector(".plot"));
      plot.setView(S.view, false);
      plot.showAxes(true, false);
      plot.showCurve(true, false);
      hop = new Lec.Hopper(plot);
      var marks = plot.layer("marks"), labels = plot.layer("labels"), lane = plot.layer("arrows");
      ui.tri = make("path", "g-tri", marks);
      ui.seg = make("line", "g-seg", marks);
      ui.eps = make("text", "lbl lbl-tri lbl-eps", labels);
      ui.eps.textContent = EPS;
      ui.delta = make("text", "lbl lbl-tri lbl-delta", labels);
      ui.delta.textContent = DELTA;
      MARKS.forEach(function (M) {
        var cls = signClass(N.sign(M.gradient));
        M.drop = make("line", "g-drop", marks);
        M.line = make("line", "g-mark " + cls, marks);
        M.on = false;
      });
      ARROWS.forEach(function (A) {
        var cls = signClass(A.sign);
        A.g = make("g", "g-arrow " + cls, lane);
        A.shaft = make("path", "g-shaft", A.g);
        A.head = make("path", "g-head", A.g);
        A.label = make("text", "lbl lbl-arrow " + cls, labels);
        A.label.textContent = A.text;
        A.p = -1;
        A.lab = false;
      });
      plot.onDraw(layout);
    },

    enter: function (api, how) {
      if (how.from === "link" && how.params) k = Math.max(0, at(how.params.get("beat")));
      else k = how.from === "back" ? BEATS.length - 1 : 0;
      render(how.from === "next" && api.motion(true));
    },

    next: function (api) {
      if (k === at("run") && plot.busy()) { plot.finish(); return true; }   /* Next during the run ends it */
      if (k >= BEATS.length - 1) return false;
      k += 1;
      render(api.motion(true));
      return true;
    },

    back: function () {
      if (k <= 0) return false;
      k -= 1;
      render(false);
      return true;
    },

    leave: function () { plot.finish(); },

    status: function () { return { atStart: k === 0, atEnd: k === BEATS.length - 1 }; },

    params: function () { return { beat: BEATS[k] }; }
  });
}(window));
