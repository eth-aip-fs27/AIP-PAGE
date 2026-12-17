/* 10-guess.js: scene 1, "Guess the square root" (key guess, order 10).

   A square of area y (47 unless the address says otherwise); the room guesses its side twice. Beats:
     start    the square, its side "?", the question and the field for guess 1
     ask      "Guess 1: 7" and "How can we check if this is good or bad?"
     square   7 x 7 = 49; the square of the guess drawn from the same corner
     compare  "49 is above 47."
     diff     the band between the two squares, labelled with its area
     field    the field for guess 2 (after guess 1 only)
     then ask, square, compare and diff of guess 2, and
     table    the guesses in a table, three more after the room's two, one after another
   A guess whose square equals y has no diff beat; the table follows it.

   The three further guesses: each is the Babylonian step from the guess before, theta + (y - theta x theta) /
   (2 theta), rounded half-up to one decimal more than that guess (numbers.js, stepUnits). From 6.8: 6.86, 6.856,
   6.8557. The table stops early at a guess whose square equals y.

   Back walks the beats backwards; a guess sent again unchanged keeps the guess after it, a changed one drops it.
   Address: guesses=7,6.8 (dots only, at most two) and beat=ask|square|compare|diff|field|table, the beat of the
   last guess listed; without beat, its last beat. beat=strips is read as field, beat=answer as table. */
(function (root) {
  "use strict";

  var B = root.Babylon, N = B.num, doc = root.document;
  var GUESS_BEATS = { square: true, compare: true, diff: true, field: true };
  var PARTS = ["prompt", "guess", "question", "calc", "compare", "form", "hint", "table"];
  var FINE = !!(root.matchMedia && root.matchMedia("(hover: hover) and (pointer: fine)").matches);
  var ROOM = 2, MORE = 3;   /* guesses typed by the room; further guesses in the table */
  var TIMES = "\u205F\u00D7\u205F", EQUALS = "\u2005=\u2005";   /* spaced as LaTeX spaces them */

  var y = B.settings.y, yText = y.toString();
  var st = {
    s: Math.sqrt(Number(y)),
    list: [],      /* the room's guesses, in order; after Back, the one ahead of the current beat stays until changed */
    pos: 0,        /* the current beat: an index into seq() */
    timers: [],    /* the rows of the table still to appear */
    rows: []       /* the rows of the table: { tr, more } */
  };
  var ui = {}, board = null, sec = null;

  function makeGuess(p) {
    var chk = N.check(y, p.value), th = N.toNumber(p.value), d = N.toNumber(chk.diff);
    /* t = |theta - s| from the exact difference: no cancellation when theta is close to s */
    return { text: p.text, value: p.value, chk: chk, theta: th, t: d / (th + st.s) };
  }

  function seq() {
    var out = [{ beat: "start", i: -1 }];
    st.list.forEach(function (g, i) {
      out.push({ beat: "ask", i: i }, { beat: "square", i: i }, { beat: "compare", i: i });
      if (g.chk.sign === 0) { out.push({ beat: "table", i: i }); return; }
      out.push({ beat: "diff", i: i });
      out.push(i + 1 < ROOM ? { beat: "field", i: i } : { beat: "table", i: i });
    });
    return out;
  }

  function num(t) { return '<span class="num">' + t + "</span>"; }
  function math(t) { return '<span class="math">' + t + "</span>"; }
  function sideWord(sign) { return sign > 0 ? "is above" : (sign < 0 ? "is below" : "equals"); }

  /* The rows of the table: the room's guesses, then up to three more (numbers.js, steps). */
  function tableRows(last) {
    var out = st.list.slice(0, last + 1).map(function (g) { return { text: g.text, square: g.chk.square, more: false }; });
    N.steps(y, st.list[last].value, MORE).forEach(function (r) {
      out.push({ text: r.text, square: N.square(r.value), more: true });
    });
    return out;
  }

  function stopRun() {
    st.timers.forEach(function (t) { root.clearTimeout(t); });
    st.timers = [];
  }
  /* Shows every row of the table at once (the end of the run). */
  function finishRun() {
    stopRun();
    st.rows.forEach(function (r) { r.tr.classList.remove("is-veiled"); });
  }
  function running() { return st.timers.length > 0; }

  function fillTable(last, motion) {
    var P = B.people;
    stopRun();
    ui.tbody.textContent = "";
    st.rows = tableRows(last).map(function (r, i) {
      var tr = doc.createElement("tr");
      tr.className = "g-row" + (r.more ? " is-more" : "");
      tr.innerHTML = '<th scope="row" class="g-n">' + num(i + 1) + '</th><td class="g-guess">' + P.numberHTML(r.text) +
        '</td><td class="g-square">' + P.numberHTML(N.toString(r.square)) + "</td>";
      ui.tbody.appendChild(tr);
      return { tr: tr, more: r.more };
    });
    [".g-guess", ".g-square"].forEach(function (c) { P.alignColumn(Array.prototype.slice.call(ui.tbody.querySelectorAll(c))); });
    if (!motion) return;
    var gap = ms(root.getComputedStyle(sec).getPropertyValue("--motion-row"), 900), k = 0;
    st.rows.forEach(function (r) {
      if (!r.more) return;
      k += 1;
      r.tr.classList.add("is-veiled");
      var t = root.setTimeout(function () {
        st.timers.splice(st.timers.indexOf(t), 1);
        r.tr.classList.remove("is-veiled");
        r.tr.classList.add("is-new");
      }, gap * k);
      st.timers.push(t);
    });
  }
  function ms(v, dflt) {
    var m = /^\s*([\d.]+)\s*(ms|s)\s*$/.exec(String(v || ""));
    return m ? parseFloat(m[1]) * (m[2] === "s" ? 1000 : 1) : dflt;
  }

  function describe(cur, g) {
    var out = "A square of area " + yText + ", its side unknown.";
    if (!g || !GUESS_BEATS[cur.beat]) return out;
    out += " From the same corner, the square of the guess " + g.text + ", area " + N.toString(g.chk.square) + ".";
    if (cur.beat === "diff" || cur.beat === "field") {
      out += " The difference between the two squares, area " + N.toString(g.chk.diff) + ", highlighted.";
    }
    return out;
  }

  function boardSpec(cur, g) {
    var spec = { beat: cur.beat, s: st.s, areaText: yText, sideText: "?", desc: describe(cur, g), guess: null };
    if (g && GUESS_BEATS[cur.beat]) {
      spec.guess = { theta: g.theta, t: g.t, sign: g.chk.sign, text: g.text, bandText: N.toString(g.chk.diff) };
    }
    return spec;
  }

  /* render(motion): the panel and the drawing of the current beat. Parts new on this beat fade in with motion. */
  function render(motion) {
    var q = seq();
    if (st.pos >= q.length) st.pos = q.length - 1;
    var cur = q[st.pos], g = cur.i >= 0 ? st.list[cur.i] : null, beat = cur.beat, shown = {};
    function part(name, html) { shown[name] = true; if (html !== undefined) ui[name].innerHTML = html; }
    stopRun();
    sec.classList.toggle("is-table", beat === "table");
    if (beat === "start") { part("prompt"); part("form"); }
    if (g && beat !== "table") part("guess", '<span class="p-guess-label">Guess ' + (cur.i + 1) + ":</span> " + num(g.text));
    if (beat === "ask") part("question");
    if (GUESS_BEATS[beat]) {
      part("calc", math(g.text + TIMES + g.text + EQUALS + '<span class="p-calc-result">' +
        N.toString(g.chk.square) + "</span>"));
    }
    if (beat === "compare" || beat === "diff" || beat === "field") {
      part("compare", num(N.toString(g.chk.square)) + " " + sideWord(g.chk.sign) + " " + num(yText) + ".");
    }
    if (beat === "field") part("form");
    if (beat === "table") part("table");
    PARTS.forEach(function (name) {
      var el = ui[name], was = !el.hidden;
      el.hidden = !shown[name];
      el.classList.remove("is-new");
      if (shown[name] && !was && motion) { void el.offsetWidth; el.classList.add("is-new"); }
    });
    if (beat === "start" || beat === "field") {
      var i = cur.i + 1, ahead = st.list[i];
      ui.label.textContent = "Guess " + (i + 1) + ":";
      ui.label.classList.toggle("visually-hidden", beat === "start");
      ui.input.value = ahead ? ahead.text : "";
      if (FINE) {
        try { ui.input.focus({ preventScroll: true }); } catch (e) { ui.input.focus(); }
        if (ahead) ui.input.select();
      }
    }
    if (beat === "table") {
      board.finish();
      fillTable(cur.i, motion);
      return;
    }
    board.show(boardSpec(cur, g), motion);
  }

  /* The form of the start and field beats: a valid guess goes on to its ask beat. */
  function send(api, fromForm) {
    var cur = seq()[st.pos], i = cur.i + 1, raw = ui.input.value;
    if (cur.beat !== "start" && cur.beat !== "field") return;
    if (!fromForm && raw.trim() === "") { ui.input.focus(); return; }
    var p = N.parse(raw);
    if (!p.ok) { ui.hint.hidden = false; return; }
    ui.hint.hidden = true;
    if (!st.list[i] || st.list[i].text !== p.text) st.list = st.list.slice(0, i).concat([makeGuess(p)]);
    st.pos += 1;
    var active = doc.activeElement;
    if (active && ui.form.contains(active)) active.blur();
    render(api.motion(true));
    api.refresh();
  }

  function restore(params) {
    var raw = params.get("guesses"), list = [];
    if (raw) {
      raw.split(",").slice(0, ROOM).some(function (t) {
        var p = t.length <= 24 ? N.parse(t) : { ok: false };
        if (!p.ok) return true;
        var g = makeGuess(p);
        list.push(g);
        return g.chk.sign === 0;   /* no guess after one whose square equals y */
      });
    }
    st.list = list;
    var q = seq(), want = params.get("beat"), last = list.length - 1;
    if (want === "answer") want = "table";
    if (want === "strips") want = last + 1 < ROOM ? "field" : "table";
    st.pos = q.length - 1;
    if (!list.length) st.pos = 0;
    else if (want) q.forEach(function (b, j) { if (b.i === last && b.beat === want) st.pos = j; });
  }

  B.scene({
    key: "guess",
    order: 10,
    title: "Guess the square root",
    template: "tpl-guess",

    build: function (section, api) {
      function q(sel) { return section.querySelector(sel); }
      sec = section;
      PARTS.forEach(function (name) { ui[name] = q('[data-part="' + name + '"]'); });
      ui.input = q(".p-input");
      ui.label = q(".p-form-label");
      ui.tbody = q(".g-table tbody");
      Array.prototype.forEach.call(section.querySelectorAll('[data-fill="y"]'), function (el) { el.textContent = yText; });
      board = new B.Board(q(".board"));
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
      if (cur.beat === "start" || cur.beat === "field") { send(api, false); return true; }
      if (cur.beat === "table" && running()) { finishRun(); return true; }
      if (st.pos + 1 < q.length) { st.pos += 1; render(api.motion(true)); return true; }
      return false;
    },

    back: function () {
      if (st.pos === 0) return false;
      st.pos -= 1;
      render(false);
      return true;
    },

    leave: function () { finishRun(); },

    restart: function () {
      st.list = [];
      st.pos = 0;
      render(false);
    },

    status: function () {
      var cur = seq()[st.pos];
      return { atStart: st.pos === 0, atEnd: cur.beat === "table",
        nextHidden: cur.beat === "start" || cur.beat === "field", restart: st.pos > 0 };
    },

    params: function () {
      var cur = seq()[st.pos];
      if (cur.i < 0) return {};
      return { guesses: st.list.slice(0, cur.i + 1).map(function (g) { return g.text; }).join(","), beat: cur.beat };
    }
  });
}(window));
