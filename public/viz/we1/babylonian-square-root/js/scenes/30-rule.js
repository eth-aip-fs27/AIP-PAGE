/* 30-rule.js: the lecture after scene 2, "Can the update be automated?" (key rule, order 30).

   Beats, one part per Next:
     question      Can the update be automated?
     guess         the people of scene 2 sorted by their guess: the guess theta
     given         y = 47 and theta* = 6.8557 over the table, kept while it grows
     square        the column theta x theta, exact
     diff          the column y - theta x theta, with its sign
     ideal         the column theta*, the ideal guess, the same in every row
     update        the column "ideal update", theta* - theta: the ideal update of scene 2
     proportional  The update should be proportional to y - theta x theta.
     formula       update = y - theta x theta
     sign          positive: increase theta; negative: decrease theta. More on this later.
   Address: beat=question|guess|given|square|diff|ideal|update|proportional|formula|sign; left out, question. Read as
   before: beat=table as guess, beat=compare as update.

   theta*: the square root of y with the fewest decimals with which theta* - theta, to three significant digits, is the
   ideal update of every person shown (people.js, thetaStar): y = 47, 6.8557 for five people, 6.8556546 for ten.
   The table is as wide as its numbers; its width in em sets the size of its words (engine.js, Babylon.fit).

   No new guess is computed from y - theta x theta on this page: taken as the step itself it overshoots
   (theta = 6 gives 11, theta = 12 gives -97). The size of the step is left to a later part of the lecture. */
(function (root) {
  "use strict";

  var B = root.Babylon, N = B.num, P = B.people, doc = root.document;
  var BEATS = ["question", "guess", "given", "square", "diff", "ideal", "update", "proportional", "formula", "sign"];
  var OLD = { table: "guess", compare: "update" };   /* the beats of the earlier lecture */
  var COLS = { square: 3, diff: 4, root: 5, update: 6 };   /* each column of numbers and the beat that shows it */
  var TOP = 7;   /* the last beat of the table; the formula follows */
  var st = { k: 0 }, ui = {};

  function fresh(el) { el.classList.remove("is-new"); void el.offsetWidth; el.classList.add("is-new"); }
  function signClass(v) { var s = N.sign(v); return s > 0 ? "is-plus" : (s < 0 ? "is-minus" : "is-zero"); }

  function build(sec) {
    function q(s) { return sec.querySelector(s); }
    function fill(key, text) {
      Array.prototype.forEach.call(sec.querySelectorAll('[data-fill="' + key + '"]'), function (el) { el.textContent = text; });
    }
    var t = P.table(B.settings.y, B.settings.people);
    ui.sec = sec;
    ["top", "given", "table", "claim", "formula", "sign"].forEach(function (k) { ui[k] = q('[data-part="' + k + '"]'); });
    ui.grid = q(".r-table");
    ui.grid.classList.toggle("is-many", t.rows.length > 5);
    fill("y", B.settings.y.toString());
    fill("star", t.star.text);
    var tbody = q(".r-table tbody");
    t.rows.forEach(function (p) {
      var tr = doc.createElement("tr");
      tr.className = "u-row";
      tr.appendChild(P.personCell(p));
      [["u-theta", P.numberHTML(p.text), ""],
        ["u-square", P.numberHTML(N.toString(p.square)), "square"],
        ["u-diff " + signClass(p.diff), P.signedHTML(p.diff), "diff"],
        ["u-root", P.numberHTML(t.star.text), "root"],
        ["u-update " + signClass(p.ideal), P.signedHTML(p.ideal), "update"]].forEach(function (c) {
        var td = doc.createElement("td");
        td.className = c[0];
        td.innerHTML = c[1];
        if (c[2]) td.setAttribute("data-col", c[2]);
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    [".u-theta", ".u-square", ".u-diff", ".u-root", ".u-update"].forEach(function (c) {
      P.alignColumn(Array.prototype.slice.call(tbody.querySelectorAll(c)));
    });
    B.fit(ui.grid, "--u-fit");
  }

  /* is-veiled keeps the place of a part still to come, so that nothing moves when it appears. */
  function part(el, on, veil, motion) {
    var was = !el.hidden && !el.classList.contains("is-veiled");
    el.hidden = !on && !veil;
    el.classList.toggle("is-veiled", !on && veil);
    if (on && !was && motion) fresh(el);
  }

  function render(motion) {
    var k = st.k, top = k <= TOP;
    ui.sec.setAttribute("data-beat", BEATS[k]);
    Array.prototype.forEach.call(ui.sec.querySelectorAll(".is-new"), function (e) { e.classList.remove("is-new"); });
    part(ui.top, top, false, false);
    part(ui.table, k >= 1, true, motion);
    part(ui.given, k >= 2, true, motion);
    Object.keys(COLS).forEach(function (c) {
      var on = k >= COLS[c], was = ui.grid.classList.contains("show-" + c);
      ui.grid.classList.toggle("show-" + c, on);
      if (motion && on && !was) Array.prototype.forEach.call(ui.grid.querySelectorAll('[data-col="' + c + '"]'), fresh);
    });
    part(ui.claim, k >= TOP, true, motion);
    part(ui.formula, !top, false, motion);
    part(ui.sign, k === BEATS.length - 1, true, motion);
  }

  B.scene({
    key: "rule",
    order: 30,
    title: "Can the update be automated?",
    template: "tpl-rule",

    build: function (sec) { build(sec); },

    enter: function (api, how) {
      if (how.from === "link" && how.params) {
        var b = how.params.get("beat");
        st.k = Math.max(0, BEATS.indexOf(OLD[b] || b));
      } else st.k = how.from === "back" ? BEATS.length - 1 : 0;
      render(false);
    },

    next: function (api) {
      if (st.k >= BEATS.length - 1) return false;
      st.k += 1;
      render(api.motion(true));
      return true;
    },

    back: function () {
      if (st.k <= 0) return false;
      st.k -= 1;
      render(false);
      return true;
    },

    status: function () { return { atStart: st.k === 0, atEnd: st.k === BEATS.length - 1 }; },

    params: function () { return { beat: BEATS[st.k] }; }
  });
}(window));
