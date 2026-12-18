/* 40-hopper.js: part 4, "The grasshopper" (key hopper, order 40).

   The plot (js/plot.js) in the default view with the curve, the panel on the right (the template tpl-hopper); after the
   CSCS slides of Part 1 (slides 8 and 9: the hill, the flag, the idea), turned to descent. Beats, one new part per Next:
     hopper   plot: the grasshopper on the curve at theta = start (1), facing right; a dashed line from its feet to the
              theta axis, the label 1.00 under it
     goal     plot: a flag at the bottom (y/x, 0), "lowest L" over it
     flat     panel: a card "Idea", line 1 "while not flat:"; plot: a dashed bar at the bottom, "flat" under it
     jump     card line 2 (indented) "jump downhill"; plot: the arc of the first jump of the run (to 1.9998), drawn
              while the grasshopper stays at 1; "jump" over it (and over the grasshopper)
     which    panel: "Which way is downhill?"
   The grasshopper, the flag and the arc: js/hopper.js. Address: beat=hopper|goal|flat|jump|which; left out or unknown,
   hopper. */
(function (root) {
  "use strict";

  var Lec = root.Lecture, N = Lec.num, S = Lec.settings;
  var BEATS = ["hopper", "goal", "flat", "jump", "which"];
  var FLAT = 0.09;   /* the half-length of the dashed bar, in widths of the plot (CSCS 2-idea.tex: 0.6 cm of 6.6 cm) */
  var GAP = 0.3;     /* between a word and its mark, in tick-label sizes */

  var k = 0, sec = null, plot = null, hop = null, ui = {};
  var first = N.jump(S.x, S.y, S.start, S.eps, S.alpha).next;   /* the first jump of the run: 1.9998 */

  function fresh(el, on) {
    el.classList.remove("is-new");
    if (on) { void el.getBoundingClientRect(); el.classList.add("is-new"); }
  }
  /* A mark or a word of the plot: shown or not; with motion it fades in */
  function mark(el, on, motion) {
    el.setAttribute("visibility", on ? "visible" : "hidden");
    fresh(el, on && motion);
  }

  /* The words of the part beside their marks, after each drawing of the plot (after the grasshopper's) */
  function layout() {
    var b = plot.box;
    if (!b) return;
    var half = FLAT * b.W, fx = plot.X(N.fracToNumber(S.star)), ax = plot.Y(0), fs = b.fs;
    /* the dashed bar, resting on the theta axis */
    var wa = parseFloat(plot.style.getPropertyValue("--w-axis")) || 0;
    var wb = parseFloat(plot.style.getPropertyValue("--w-flat")) || 0, by = ax - (wa + wb) / 2;
    ui.bar.setAttribute("x1", (fx - half).toFixed(2));
    ui.bar.setAttribute("x2", (fx + half).toFixed(2));
    ui.bar.setAttribute("y1", by.toFixed(2));
    ui.bar.setAttribute("y2", by.toFixed(2));
    /* "flat" under the bar, in the row of the theta tick labels */
    ui.flatWord.setAttribute("x", fx.toFixed(2));
    ui.flatWord.setAttribute("y", plot.labelY().toFixed(2));
    var on = ui.flatWord.getAttribute("visibility") === "visible", w = ui.flatWord.getComputedTextLength();
    plot.mask("flat", on ? [[fx - w / 2, fx + w / 2]] : null);
    /* "lowest L" over the flag */
    var f = hop.flagBox(), lb = ui.lowest.getBBox();
    plot.put(ui.lowest, (f.x + f.right) / 2, f.top - GAP * fs - lb.height / 2);
    /* "jump" over the arc, and over the grasshopper where the arc rises less high */
    var top = hop.arcTop(), g = hop.glyphBox(), jb = ui.jump.getBBox();
    if (top) plot.put(ui.jump, top.x, Math.min(top.y, g ? g.top : top.y) - GAP * fs - jb.height / 2);
  }

  function describe() {
    var v = S.view, star = N.toText(N.roundSigFrac(S.star, 6));
    var s = "The curve of L against theta, theta from " + N.toText(v.lo) + " to " + N.toText(v.hi) + ", L from 0 to " +
      N.toText(v.top) + ". The grasshopper stands on it at theta = " + N.toFixed(S.start, 2) + ", L = " +
      N.toText(N.L(S.x, S.y, S.start)) + ", facing " + (hop.facing(S.start) > 0 ? "right" : "left") + ".";
    if (k >= 1) s += " A flag at the bottom, theta = " + star + ", L = 0: the lowest L.";
    if (k >= 2) s += " A dashed bar at the bottom: flat.";
    if (k >= 3) s += " An arc from the grasshopper to theta = " + N.toText(first) + ": a jump.";
    return s;
  }

  /* render(motion): the panel and the plot of beat k; with motion (a step forward) what is new on it comes in */
  function render(motion) {
    plot.finish();
    sec.setAttribute("data-beat", BEATS[k]);
    Array.prototype.forEach.call(sec.querySelectorAll("[data-on]"), function (el) {
      var i = BEATS.indexOf(el.getAttribute("data-on"));
      el.classList.toggle("is-veiled", i > k);
      fresh(el, i === k && motion);
    });
    hop.place(S.start);
    hop.trail([]);
    hop.showLabel(true);
    hop.showFlag(k >= 1, motion && k === 1);
    mark(ui.lowest, k >= 1, motion && k === 1);
    mark(ui.bar, k >= 2, motion && k === 2);
    mark(ui.flatWord, k >= 2, motion && k === 2);
    mark(ui.jump, k >= 3 && !(motion && k === 3), false);
    if (k >= 3 && motion && k === 3) hop.arc(first, true, function () { mark(ui.jump, true, true); });
    else hop.arc(k >= 3 ? first : null, false);
    plot.describe(describe());
    plot.draw();
  }

  Lec.scene({
    key: "hopper",
    order: 40,
    title: "The grasshopper",
    template: "tpl-hopper",

    build: function (section) {
      sec = section;
      plot = new Lec.Plot(section.querySelector(".plot"));
      plot.setView(S.view, false);
      plot.showAxes(true, false);
      plot.showCurve(true, false);
      hop = new Lec.Hopper(plot);
      ui.bar = document.createElementNS("http://www.w3.org/2000/svg", "line");
      ui.bar.setAttribute("class", "h-flat");
      plot.layer("marks").appendChild(ui.bar);
      ui.flatWord = plot.label("flat", "lbl-word lbl-flat");
      ui.lowest = plot.label("lowest ", "lbl-word lbl-lowest");
      var L = document.createElementNS("http://www.w3.org/2000/svg", "tspan");
      L.setAttribute("class", "lbl-math");
      L.textContent = "\u2112";   /* the script L, U+2112 */
      ui.lowest.appendChild(L);
      ui.jump = plot.label("jump", "lbl-word lbl-jump");
      plot.onDraw(layout);
    },

    enter: function (api, how) {
      if (how.from === "link" && how.params) k = Math.max(0, BEATS.indexOf(how.params.get("beat")));
      else k = how.from === "back" ? BEATS.length - 1 : 0;
      render(false);
    },

    next: function (api) {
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
