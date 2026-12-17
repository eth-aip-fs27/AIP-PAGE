/* 30-rule.js: the lecture after scene 2, "Can the update be automated?" (key rule, order 30).

   Beats:
     question      Can the update be automated?
     table         the people of scene 2 sorted by theta: the guess theta and the ideal update of scene 2
     compare       beside it y - theta x theta, under y = 47: the same sign, the size roughly proportional
     proportional  The update should be proportional to y - theta x theta.
     formula       update = y - theta x theta
     sign          positive: increase theta; negative: decrease theta. More on this later.
   Address: beat=question|table|compare|proportional|formula|sign.

   No new guess is computed from y - theta x theta on this page: taken as the step itself it overshoots
   (theta = 6 gives 11, theta = 12 gives -97). The size of the step is left to a later part of the lecture. */
(function (root) {
  "use strict";

  var B = root.Babylon, N = B.num, P = B.people, doc = root.document;
  var BEATS = ["question", "table", "compare", "proportional", "formula", "sign"];
  var st = { k: 0 }, ui = {};

  function fresh(el) { el.classList.remove("is-new"); void el.offsetWidth; el.classList.add("is-new"); }
  function signClass(v) { var s = N.sign(v); return s > 0 ? "is-plus" : (s < 0 ? "is-minus" : "is-zero"); }

  function build(sec) {
    function q(s) { return sec.querySelector(s); }
    ui.sec = sec;
    ["top", "table", "claim", "formula", "sign"].forEach(function (k) { ui[k] = q('[data-part="' + k + '"]'); });
    ui.grid = q(".r-table");
    ui.grid.classList.toggle("is-many", P.list.length > 5);
    Array.prototype.forEach.call(sec.querySelectorAll('[data-fill="y"]'), function (el) { el.textContent = B.settings.y.toString(); });
    var tbody = q(".r-table tbody");
    P.list.slice().sort(function (a, b) { return N.cmp(a.value, b.value); }).forEach(function (p) {
      var tr = doc.createElement("tr");
      tr.className = "u-row";
      tr.appendChild(P.personCell(p));
      [["u-theta", P.numberHTML(p.text), ""], ["u-update " + signClass(p.ideal), P.signedHTML(p.ideal), ""],
        ["u-diff " + signClass(p.diff), P.signedHTML(p.diff), "diff"]].forEach(function (c) {
        var td = doc.createElement("td");
        td.className = c[0];
        td.innerHTML = c[1];
        if (c[2]) td.setAttribute("data-col", c[2]);
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    [".u-theta", ".u-update", ".u-diff"].forEach(function (c) { P.alignColumn(Array.prototype.slice.call(tbody.querySelectorAll(c))); });
  }

  /* is-veiled keeps the place of a part still to come, so that nothing moves when it appears. */
  function part(el, on, veil, motion) {
    var was = !el.hidden && !el.classList.contains("is-veiled");
    el.hidden = !on && !veil;
    el.classList.toggle("is-veiled", !on && veil);
    if (on && !was && motion) fresh(el);
  }

  function render(motion) {
    var k = st.k, top = k <= 3, diffWas = ui.grid.classList.contains("show-diff");
    ui.sec.setAttribute("data-beat", BEATS[k]);
    Array.prototype.forEach.call(ui.sec.querySelectorAll(".is-new"), function (e) { e.classList.remove("is-new"); });
    part(ui.top, top, false, false);
    part(ui.table, k >= 1, true, motion);
    ui.grid.classList.toggle("show-diff", k >= 2);
    if (motion && k === 2 && !diffWas) Array.prototype.forEach.call(ui.grid.querySelectorAll('[data-col="diff"]'), fresh);
    part(ui.claim, k >= 3, true, motion);
    part(ui.formula, !top, false, motion);
    part(ui.sign, k >= 5, true, motion);
  }

  B.scene({
    key: "rule",
    order: 30,
    title: "Can the update be automated?",
    template: "tpl-rule",

    build: function (sec) { build(sec); },

    enter: function (api, how) {
      if (how.from === "link" && how.params) st.k = Math.max(0, BEATS.indexOf(how.params.get("beat")));
      else st.k = how.from === "back" ? BEATS.length - 1 : 0;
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
