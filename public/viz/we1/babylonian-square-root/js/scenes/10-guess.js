/* 10-guess.js: scene 1, "Guess the square root" (key guess, order 10).

   A square of area y (47 unless the address says otherwise); the participant guesses its side, theta. Each guess
   runs through four beats: ask (the question), square (theta x theta, drawn, below or above y), diff (the band
   between the two squares and its area) and strips (the band as two strips along two sides of the guess square,
   with the field for the next guess). The guess that meets the stopping rule (numbers.js, isDone) ends with the
   beat answer instead: the root and the list of guesses.

   The beats form one sequence: start, then ask, square, diff, strips for every guess (ask, square, answer for the
   last one). Back walks it backwards; a guess sent again unchanged keeps the guesses after it, a changed one drops
   them. Address: guesses=7,6.857 (dots only) and beat=ask|square|diff|strips|answer, the beat of the last guess
   listed; without beat, its last beat.

   Scene 1 names the area y and the guess theta, and never shows y - theta x theta: a later part of the lecture
   reveals it. */
(function (root) {
  "use strict";

  var B = root.Babylon, N = B.num;
  var TH = "\u03B8";   /* theta */
  var GUESS_BEATS = { square: true, diff: true, strips: true };
  var PARTS = ["prompt", "guess", "question", "calc", "verdict", "diff", "strips", "form", "formLead", "hint", "answer"];
  var FINE = !!(root.matchMedia && root.matchMedia("(hover: hover) and (pointer: fine)").matches);

  var y = B.settings.y, k = B.settings.decimals, yText = y.toString();
  var st = {
    s: Math.sqrt(Number(y)),
    perfect: N.isSquare(y),
    list: [],      /* the guesses entered, in order; after Back, those ahead of the current beat stay until changed */
    pos: 0         /* the current beat: an index into seq() */
  };
  st.root = st.perfect ? N.isqrt(y).toString() : N.sqrtRounded(y, k);
  st.rootValue = st.perfect ? N.fromInt(N.isqrt(y)) : { m: N.sqrtUnits(y, k), e: k };

  var ui = {}, board = null, scene;

  function makeGuess(p) {
    var chk = N.check(y, p.value, k), th = N.toNumber(p.value), d = N.toNumber(chk.diff);
    /* t = |theta - s| from the exact difference: no cancellation when theta is close to s */
    return { text: p.text, value: p.value, chk: chk, theta: th, t: d / (th + st.s), w: d / (2 * th) };
  }

  function seq() {
    var out = [{ beat: "start", i: -1 }];
    st.list.forEach(function (g, i) {
      out.push({ beat: "ask", i: i }, { beat: "square", i: i });
      if (g.chk.done) out.push({ beat: "answer", i: i });
      else out.push({ beat: "diff", i: i }, { beat: "strips", i: i });
    });
    return out;
  }

  function num(t) { return '<span class="num">' + t + "</span>"; }
  function sym(t) { return '<span class="sym">' + t + "</span>"; }
  function line(html, cls) { return '<span class="line' + (cls ? " " + cls : "") + '">' + html + "</span>"; }
  function sideWord(sign) { return sign > 0 ? "above" : (sign < 0 ? "below" : "equal"); }

  function verdict(g) {
    var sq = num(N.toString(g.chk.square)), yv = num(yText), sign = g.chk.sign;
    var first = sign === 0 ? line("Exactly " + yv + ".") : line(sq + " is " + sideWord(sign) + " " + yv + ".");
    if (!g.chk.done) return first + line(sign > 0 ? "Decrease the guess." : "Increase the guess.");
    if (st.perfect) return first + line(num(g.text) + " is the square root of " + yv + ".", "found");
    var tail = " the square root of " + yv + " to " + k + " decimals.";
    var exact = N.cmp(g.value, st.rootValue) === 0;
    return first + line(exact ? num(g.text) + " is" + tail : num(g.text) + " rounds to " + num(st.root) + "," + tail, "found");
  }

  function differenceText(g) {
    var sq = num(N.toString(g.chk.square)), yv = num(yText), d = num(N.toString(g.chk.diff));
    return "Difference: " + (g.chk.sign > 0 ? sq + " - " + yv : yv + " - " + sq) + " = " + d;
  }

  function stripsText(g) {
    return "The difference as two strips, " + (g.chk.sign > 0 ? "cut away inside" : "added outside") +
      ": each " + num(g.text) + " long, area " + num(N.toString(g.chk.strip)) + ".";
  }

  function fillAnswer(last) {
    ui.answerLead.textContent = "Square root of " + yText + (st.perfect ? "" : " to " + k + " decimals");
    ui.answerValue.textContent = st.root;
    ui.answerCount.textContent = "Found in " + (last + 1) + (last === 0 ? " guess." : " guesses.");
    ui.log.innerHTML = st.list.slice(0, last + 1).map(function (g, i) {
      return "<tr><td>" + num(i + 1) + "</td><td>" + num(g.text) + "</td><td>" + num(N.toString(g.chk.square)) +
        "</td><td>" + sideWord(g.chk.sign) + "</td></tr>";
    }).join("");
  }

  function describe(cur, g) {
    var out = "A square of area " + yText + ", its side " + (cur.beat === "answer" ? st.root : "unknown") + ".";
    if (!g || !GUESS_BEATS[cur.beat]) return out;
    out += " From the same corner, the square of the guess " + g.text + ", area " + N.toString(g.chk.square) +
      ", " + sideWord(g.chk.sign) + " " + yText + ".";
    if (cur.beat === "diff") out += " The difference between the two squares, area " + N.toString(g.chk.diff) + ".";
    if (cur.beat === "strips") {
      out += " The difference as two strips along two sides of the guess square, each " + g.text + " long, area " +
        N.toString(g.chk.strip) + (g.chk.sign > 0 ? ", cut away." : ", added.");
    }
    return out;
  }

  function boardSpec(cur, g) {
    var spec = { beat: cur.beat, s: st.s, areaSym: "y", areaText: yText,
      sideText: cur.beat === "answer" ? st.root : "?", desc: describe(cur, g), guess: null };
    if (g && GUESS_BEATS[cur.beat]) {
      spec.guess = { theta: g.theta, t: g.t, w: g.w, sign: g.chk.sign, sym: TH, text: g.text,
        bandText: "area " + N.toString(g.chk.diff),
        stripLines: ["length " + g.text, "area " + N.toString(g.chk.strip)] };
    }
    return spec;
  }

  /* render(motion): the panel and the drawing of the current beat. Parts new on this beat fade in with motion. */
  function render(motion) {
    var q = seq();
    if (st.pos >= q.length) st.pos = q.length - 1;
    var cur = q[st.pos], g = cur.i >= 0 ? st.list[cur.i] : null, beat = cur.beat, shown = {};
    function part(name, html) { shown[name] = true; if (html !== undefined) ui[name].innerHTML = html; }
    if (beat === "start") { part("prompt"); part("form"); }
    if (beat === "ask") { part("guess", sym(TH) + " = " + num(g.text)); part("question"); }
    if (GUESS_BEATS[beat]) {
      part("guess", "Guess " + (cur.i + 1) + ": " + sym(TH) + " = " + num(g.text));
      part("calc", num(g.text) + " x " + num(g.text) + " = " + num(N.toString(g.chk.square)));
      part("verdict", verdict(g));
    }
    if (beat === "diff" || beat === "strips") part("diff", differenceText(g));
    if (beat === "strips") { part("strips", stripsText(g)); part("form"); part("formLead"); }
    if (beat === "answer") { part("answer"); fillAnswer(cur.i); }
    PARTS.forEach(function (name) {
      var el = ui[name], was = !el.hidden;
      el.hidden = !shown[name];
      el.classList.remove("is-new");
      if (shown[name] && !was && motion) { void el.offsetWidth; el.classList.add("is-new"); }
    });
    if (beat === "start" || beat === "strips") {
      var ahead = st.list[cur.i + 1];
      ui.input.value = ahead ? ahead.text : "";
      if (FINE) {
        try { ui.input.focus({ preventScroll: true }); } catch (e) { ui.input.focus(); }
        if (ahead) ui.input.select();
      }
    }
    board.show(boardSpec(cur, g), motion);
  }

  /* The form of the start and strips beats: a valid guess goes on to its ask beat. */
  function send(api, fromForm) {
    var cur = seq()[st.pos], i = cur.i + 1, raw = ui.input.value;
    if (cur.beat !== "start" && cur.beat !== "strips") return;
    if (!fromForm && raw.trim() === "") { ui.input.focus(); return; }
    var p = N.parse(raw);
    if (!p.ok) { ui.hint.hidden = false; return; }
    ui.hint.hidden = true;
    if (!st.list[i] || st.list[i].text !== p.text) st.list = st.list.slice(0, i).concat([makeGuess(p)]);
    st.pos += 1;
    var active = root.document.activeElement;
    if (active && ui.form.contains(active)) active.blur();
    render(api.motion(true));
    api.refresh();
  }

  function restore(params) {
    var raw = params.get("guesses"), list = [];
    if (raw) {
      raw.split(",").some(function (t) {
        var p = t.length <= 24 ? N.parse(t) : { ok: false };
        if (!p.ok) return true;
        var g = makeGuess(p);
        list.push(g);
        return g.chk.done;   /* no guess after the one that ends the round */
      });
    }
    st.list = list;
    var q = seq(), want = params.get("beat"), last = list.length - 1;
    st.pos = q.length - 1;
    if (!list.length) st.pos = 0;
    else if (want) q.forEach(function (b, j) { if (b.i === last && b.beat === want) st.pos = j; });
  }

  scene = {
    key: "guess",
    order: 10,
    title: "Guess the square root",
    template: "tpl-guess",

    build: function (sec, api) {
      function q(sel) { return sec.querySelector(sel); }
      PARTS.forEach(function (name) { ui[name] = q('[data-part="' + name + '"]'); });
      ui.input = q(".p-input");
      ui.answerLead = q(".p-answer-lead");
      ui.answerValue = q(".p-answer-value");
      ui.answerCount = q(".p-answer-count");
      ui.log = q(".p-log tbody");
      Array.prototype.forEach.call(sec.querySelectorAll('[data-fill="y"]'), function (el) { el.textContent = yText; });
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
      if (cur.beat === "start" || cur.beat === "strips") { send(api, false); return true; }
      if (st.pos + 1 < q.length) { st.pos += 1; render(api.motion(true)); return true; }
      return false;
    },

    back: function () {
      if (st.pos === 0) return false;
      st.pos -= 1;
      render(false);
      return true;
    },

    restart: function () {
      st.list = [];
      st.pos = 0;
      render(false);
    },

    status: function () {
      var cur = seq()[st.pos];
      return { atStart: st.pos === 0, atEnd: cur.beat === "answer",
        nextHidden: cur.beat === "start" || cur.beat === "strips", restart: st.pos > 0 };
    },

    params: function () {
      var cur = seq()[st.pos];
      if (cur.i < 0) return {};
      return { guesses: st.list.slice(0, cur.i + 1).map(function (g) { return g.text; }).join(","), beat: cur.beat };
    }
  };

  B.scene(scene);
}(window));
