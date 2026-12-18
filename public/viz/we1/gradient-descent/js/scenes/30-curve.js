/* 30-curve.js: part 3, "The curve" (key curve, order 30).

   The plot (js/plot.js) on the left, the panel on the right (the template tpl-curve). Beats, one new part per Next:
     define   panel: L(theta) = (y - theta x)^2, large; under it x = 2, y = 7; the plot's place kept, empty
     axes     plot: the axes, ticks 0 to 7 and 0 to 50 by 10, their names
     field    panel: "Pick a value of theta." and a field labelled "theta ="; Next hidden; Enter sends
     calc     panel: L(2) = (7 - 2 x 2)^2 = 9 for a typed 2, the result in red ochre
     point    plot: the point (2, 9), a red ochre disc
     (field, calc and point for the second and the third guess; the calculations stack in the panel)
     more     plot: five points of the page, rings, left to right, one every --motion-point, at
              theta = lo + (k + 1/4)(hi - lo)/5 in the view
     fill     plot: dots on grids of 16, 32, 64 and 128 points, one round per --motion-round, each a sweep from left to
              right; then the curve drawn (--motion-draw); the dots fade
     lower    panel: "From every point: how do we get lower?"
   Input: a decimal with a point or a comma, a sign allowed, from -1000 to 1000; else the hint. The view holds every
   guess drawn: theta from min(0, guesses) to max(2 y/x, guesses), out to the next tick; L to the nice ceiling of the
   larger end (js/numbers.js, view); a change of view glides, then the point appears. Next during a run (more, fill)
   ends it at once. Back keeps a later guess; a changed guess drops the guesses after it. Start again clears the
   guesses and opens the field of guess 1.
   Address: guesses=2,10,3.5 (up to three, with dots) and beat=define|axes|field|calc|point|more|fill|lower. field,
   calc and point belong to the last guess listed; field after the last listed is the field of the next guess. Without
   beat, or with a beat the guesses do not reach: the point of the last guess listed, else define. */
(function (root) {
  "use strict";

  var Lec = root.Lecture, N = Lec.num, S = Lec.settings, doc = root.document;
  var ROOM = 3;                           /* guesses typed by the room */
  var GRIDS = [16, 32, 64, 128];          /* the rounds of the fill */
  var LO = N.fromInt(-1000), HI = N.fromInt(1000);
  var PARTS = ["define", "prompt", "calcs", "form", "lower"];
  var LATE = { more: true, fill: true, lower: true };
  var FINE = !!(root.matchMedia && root.matchMedia("(hover: hover) and (pointer: fine)").matches);
  var SP = "\u205F";   /* around minus and times; U+2005 around equals: as LaTeX spaces them */

  var st = {
    list: [],      /* the room's guesses { value, text, L }; after Back, those ahead of the current beat stay until changed */
    pos: 0         /* the current beat: an index into seq() */
  };
  var ui = {}, plot = null;

  function makeGuess(p) { return { value: p.value, text: p.text, L: N.L(S.x, S.y, p.value) }; }

  /* The beats; field i is the field of guess i (from 0), calc i and point i its calculation and its point */
  function seq() {
    var out = [{ beat: "define", i: -1 }, { beat: "axes", i: -1 }];
    for (var i = 0; i < ROOM; i++) {
      out.push({ beat: "field", i: i });
      if (i >= st.list.length) return out;
      out.push({ beat: "calc", i: i }, { beat: "point", i: i });
    }
    out.push({ beat: "more", i: ROOM - 1 }, { beat: "fill", i: ROOM - 1 }, { beat: "lower", i: ROOM - 1 });
    return out;
  }
  function index(beat, i) {
    var q = seq();
    for (var j = 0; j < q.length; j++) if (q[j].beat === beat && (i === undefined || q[j].i === i)) return j;
    return -1;
  }
  /* How many guesses a beat draws on the plot and shows calculated in the panel */
  function counts(cur) {
    switch (cur.beat) {
      case "define": case "axes": return { drawn: 0, calcs: 0 };
      case "field": return { drawn: cur.i, calcs: cur.i };
      case "calc": return { drawn: cur.i, calcs: cur.i + 1 };
      case "point": return { drawn: cur.i + 1, calcs: cur.i + 1 };
      default: return { drawn: ROOM, calcs: ROOM };
    }
  }

  /* L(2) = (7 - 2 x 2)^2 = 9; a negative guess in parentheses: L(-2) = (7 - (-2) x 2)^2 = 121. Three parts, L(g), the
     square and the result: a line breaks before an equals sign, inside a part only when the part is wider than the
     panel. */
  function calcHTML(g) {
    var t = N.toText(g.value), f = N.sign(g.value) < 0 ? "(" + t + ")" : t, Q = "\u2005";
    function part(html) { return '<span class="p-part">' + html + "</span>"; }
    return '<span class="math">' + part("\u2112(" + t + ")") + Q +
      part("=" + Q + "(" + N.minus(S.y.text) + SP + "\u2212" + SP + f + SP + "\u00D7" + SP + N.minus(S.x.text) + ")<sup>2</sup>") + Q +
      part("=" + Q + '<span class="p-calc-result">' + N.toText(g.L) + "</span>") + "</span>";
  }

  function fresh(el) { el.classList.remove("is-new"); void el.offsetWidth; el.classList.add("is-new"); }

  function renderCalcs(n, motion) {
    var box = ui.calcs;
    while (box.children.length > n) box.removeChild(box.lastChild);
    for (var i = 0; i < n; i++) {
      var g = st.list[i], p = box.children[i];
      if (p && p.getAttribute("data-guess") === g.text) continue;
      if (!p) { p = doc.createElement("p"); p.className = "p-calc"; box.appendChild(p); }
      p.innerHTML = calcHTML(g);
      p.setAttribute("data-guess", g.text);
      if (motion) fresh(p);
    }
  }

  function describe(beat, v, drawn, five) {
    if (beat === "define") return "The plot of L against theta, still empty.";
    var s = "Axes: theta from " + N.toText(v.lo) + " to " + N.toText(v.hi) + ", L from 0 to " + N.toText(v.top) + ".";
    function pts(list) { return list.map(function (p) { return "(" + N.toText(p.theta) + ", " + N.toText(p.L) + ")"; }).join(", "); }
    if (drawn.length) s += " The room's values of theta and their L: " + pts(drawn.map(function (g) { return { theta: g.value, L: g.L }; })) + ".";
    if (five.length) s += " Five more: " + pts(five) + ".";
    if (beat === "fill" || beat === "lower") s += " Through all of them the curve of L(theta) = (y - theta x)^2.";
    return s;
  }

  /* The runs: the five rings one every --motion-point; the fill in rounds, then the curve, then the dots fade */
  function runMore(five) {
    var gap = plot.ms("--motion-point", 450);
    plot.setPoints("page", [], false);
    plot.tween(gap * (five.length - 1) + 1, function (p, t) {
      var k = Math.min(five.length, Math.floor(t / gap) + 1);
      if (plot.count("page") < k) plot.setPoints("page", five.slice(0, k), true);
    }, null, true);
  }
  function runFill(v) {
    var round = plot.ms("--motion-round", 900), dots = [];
    GRIDS.forEach(function (n, r) {
      N.grid(S.x, S.y, v, n).forEach(function (p, j) {
        dots.push({ theta: N.toNumber(p.theta), L: N.toNumber(p.L), t: (r + j / n) * round });
      });
    });
    plot.showCurve(false, false);
    plot.setPoints("fill", [], false);
    var k = 0;
    plot.tween(GRIDS.length * round, function (p, t) {
      var n = k;
      while (n < dots.length && (dots[n].t <= t || p >= 1)) n += 1;
      if (n !== k) { k = n; plot.setPoints("fill", dots.slice(0, k), false); }
    }, function () {
      plot.showCurve(true, true, function () { plot.fadePoints("fill", true); });
    }, true);
  }

  /* The newest part of the panel in sight: the panel scrolls (or the page, on narrow screens) */
  function reveal(el, motion) {
    if (!el || el.hidden || !el.scrollIntoView) return;
    try { el.scrollIntoView({ block: "nearest", behavior: motion ? "smooth" : "auto" }); } catch (e) { el.scrollIntoView(false); }
  }

  /* render(motion, forward): the panel and the plot of the current beat. With motion (a step forward) what is new on
     this beat comes in: a panel part appears; the axes fade in; the view glides, then the point appears; the runs. A
     step forward brings the new part of the panel in sight. */
  function render(motion, forward) {
    var q = seq();
    if (st.pos >= q.length) st.pos = q.length - 1;
    var cur = q[st.pos], beat = cur.beat, c = counts(cur), shown = {};
    plot.finish();

    /* The panel */
    shown.define = true;
    if (st.pos >= index("field", 0)) shown.prompt = true;
    if (c.calcs > 0) shown.calcs = true;
    if (beat === "field") shown.form = true;
    if (beat === "lower") shown.lower = true;
    PARTS.forEach(function (name) {
      var el = ui[name], was = !el.hidden;
      el.hidden = !shown[name];
      el.classList.remove("is-new");
      if (shown[name] && !was && motion && name !== "calcs") fresh(el);
    });
    if (ui.form.hidden && ui.form.contains(doc.activeElement)) doc.activeElement.blur();   /* the keys go back to the page */
    renderCalcs(c.calcs, motion);
    if (beat === "field") {
      var ahead = st.list[cur.i];
      ui.hint.hidden = true;
      ui.input.value = ahead ? ahead.text : "";
      if (FINE) {
        try { ui.input.focus({ preventScroll: true }); } catch (e) { ui.input.focus(); }
        if (ahead) ui.input.select();
      }
    }
    if (forward) reveal(beat === "field" ? ui.form : (beat === "calc" ? ui.calcs.lastChild : (beat === "lower" ? ui.lower : null)), motion);

    /* The plot */
    var drawn = st.list.slice(0, c.drawn), v = N.view(S.x, S.y, drawn.map(function (g) { return g.value; }));
    var room = drawn.map(function (g) { return { theta: g.value, L: g.L }; });
    var five = LATE[beat] ? N.five(S.x, S.y, v) : [];
    plot.showAxes(beat !== "define", motion && beat === "axes");
    plot.setPoints("fill", [], false);
    if (motion && beat === "point") {
      plot.setPoints("room", room.slice(0, -1), false);
      plot.setView(v, true, function () { plot.setPoints("room", room, true); });
    } else {
      plot.setView(v, false);
      plot.setPoints("room", room, false);
    }
    if (motion && beat === "more") runMore(five);
    else plot.setPoints("page", five, false);
    if (motion && beat === "fill") runFill(v);
    else plot.showCurve(beat === "fill" || beat === "lower", false);
    plot.describe(describe(beat, v, drawn, five));
  }

  /* The form of a field beat: a valid guess goes on to its calculation. */
  function send(api, fromForm) {
    var cur = seq()[st.pos], raw = ui.input.value;
    if (cur.beat !== "field") return;
    if (!fromForm && raw.trim() === "") { ui.input.focus(); return; }
    var p = N.parse(raw, LO, HI);
    if (!p.ok) { ui.hint.hidden = false; return; }
    ui.hint.hidden = true;
    var i = cur.i;
    if (!st.list[i] || st.list[i].text !== p.text) st.list = st.list.slice(0, i).concat([makeGuess(p)]);
    st.pos += 1;
    var active = doc.activeElement;
    if (active && ui.form.contains(active)) active.blur();
    render(api.motion(true), true);
    api.refresh();
  }

  function restore(params) {
    var raw = params.get("guesses"), list = [];
    if (raw) {
      raw.split(",").slice(0, ROOM).some(function (t) {
        var p = t.length <= 24 ? N.parse(t, LO, HI) : { ok: false };
        if (!p.ok) return true;
        list.push(makeGuess(p));
        return false;
      });
    }
    st.list = list;
    var want = params.get("beat"), n = list.length, pos = -1;
    if (want === "define" || want === "axes") pos = index(want);
    else if (want === "field" && n < ROOM) pos = index("field", n);
    else if ((want === "calc" || want === "point") && n > 0) pos = index(want, n - 1);
    else if (LATE[want] && n === ROOM) pos = index(want);
    if (pos < 0) pos = n > 0 ? index("point", n - 1) : 0;
    st.pos = pos;
  }

  Lec.scene({
    key: "curve",
    order: 30,
    title: "The curve",
    template: "tpl-curve",

    build: function (section, api) {
      function q(sel) { return section.querySelector(sel); }
      PARTS.forEach(function (name) { ui[name] = q('[data-part="' + name + '"]'); });
      ui.hint = q(".p-hint");
      ui.input = q(".p-input");
      Array.prototype.forEach.call(section.querySelectorAll("[data-fill]"), function (el) {
        var v = S[el.getAttribute("data-fill")];
        if (v && v.text !== undefined) el.textContent = N.minus(v.text);
      });
      Lec.fit(q(".p-def"), "--d-fit");
      plot = new Lec.Plot(q(".plot"));
      ui.form.addEventListener("submit", function (ev) { ev.preventDefault(); send(api, true); });
      ui.input.addEventListener("input", function () { ui.hint.hidden = true; });
    },

    enter: function (api, how) {
      if (how.from === "link" && how.params) restore(how.params);
      else if (how.from === "back") st.pos = seq().length - 1;
      else st.pos = 0;
      render(false);
    },

    next: function (api) {
      var q = seq(), cur = q[st.pos];
      if (cur.beat === "field") { send(api, false); return true; }
      if ((cur.beat === "more" || cur.beat === "fill") && plot.busy()) { plot.finish(); return true; }
      if (st.pos + 1 < q.length) { st.pos += 1; render(api.motion(true), true); return true; }
      return false;
    },

    back: function () {
      if (st.pos === 0) return false;
      st.pos -= 1;
      render(false);
      return true;
    },

    leave: function () {
      plot.finish();
      if (ui.form.contains(doc.activeElement)) doc.activeElement.blur();
    },

    restart: function () {
      st.list = [];
      st.pos = index("field", 0);
      render(false);
    },

    status: function () {
      var cur = seq()[st.pos];
      return { atStart: st.pos === 0, atEnd: cur.beat === "lower", nextHidden: cur.beat === "field",
        restart: st.pos > index("field", 0) };
    },

    params: function () {
      var cur = seq()[st.pos], n = cur.beat === "field" ? cur.i : counts(cur).calcs, out = {};
      if (n > 0) out.guesses = st.list.slice(0, n).map(function (g) { return g.text; }).join(",");
      out.beat = cur.beat;
      return out;
    }
  });
}(window));
