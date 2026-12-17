/* 20-update.js: scene 2, "The update" (key update, order 20).

   "What is the update for each?" over a table of five people (ten with people=10). Beats:
     people  one per person, top to bottom: the person (drawing, name) and the guess
     ideal   the ideal update of each: the square root of y minus the guess, three significant digits
             (people.js), with its sign
   Rows still to come and the column of the updates are veiled: their place is kept, so nothing moves.

   Address: beat=people&row=3 (the first three people) or beat=ideal; beat=all is read as ideal. */
(function (root) {
  "use strict";

  var B = root.Babylon, N = B.num, P = B.people, doc = root.document;
  var n = P.list.length;
  var st = { pos: 0 }, ui = {}, rows = [];   /* pos 0 to n - 1: the people up to row pos + 1; pos n: ideal */

  function fresh(el) { el.classList.remove("is-new"); void el.offsetWidth; el.classList.add("is-new"); }
  function signClass(v) { var s = N.sign(v); return s > 0 ? "is-plus" : (s < 0 ? "is-minus" : "is-zero"); }

  function build(sec) {
    ui.table = sec.querySelector(".u-table");
    ui.table.classList.toggle("is-many", n > 5);
    var tbody = sec.querySelector(".u-table tbody");
    P.list.forEach(function (p) {
      var tr = doc.createElement("tr"), theta = doc.createElement("td"), upd = doc.createElement("td");
      tr.className = "u-row";
      tr.appendChild(P.personCell(p));
      theta.className = "u-theta";
      theta.innerHTML = P.numberHTML(p.text);
      upd.className = "u-update " + signClass(p.ideal);
      upd.setAttribute("data-col", "update");
      upd.innerHTML = P.signedHTML(p.ideal);
      tr.appendChild(theta);
      tr.appendChild(upd);
      tbody.appendChild(tr);
      rows.push(tr);
    });
    [".u-theta", ".u-update"].forEach(function (c) { P.alignColumn(Array.prototype.slice.call(tbody.querySelectorAll(c))); });
  }

  /* render(motion): the rows shown and the column of the updates; with motion the part new on this beat fades in */
  function render(motion) {
    var ideal = st.pos >= n, shownRows = ideal ? n : st.pos + 1;
    Array.prototype.forEach.call(ui.table.querySelectorAll(".is-new"), function (e) { e.classList.remove("is-new"); });
    rows.forEach(function (tr, i) { tr.classList.toggle("is-veiled", i >= shownRows); });
    ui.table.classList.toggle("show-update", ideal);
    if (!motion) return;
    if (ideal) Array.prototype.forEach.call(ui.table.querySelectorAll('[data-col="update"]'), fresh);
    else fresh(rows[st.pos]);
  }

  B.scene({
    key: "update",
    order: 20,
    title: "The update",
    template: "tpl-update",

    build: function (sec) { build(sec); },

    enter: function (api, how) {
      if (how.from === "link" && how.params) {
        var want = how.params.get("beat"), row = parseInt(how.params.get("row"), 10);
        st.pos = want === "ideal" || want === "all" ? n : Math.min(n - 1, Math.max(0, (row || 1) - 1));
      } else st.pos = how.from === "back" ? n : 0;
      render(false);
    },

    next: function (api) {
      if (st.pos >= n) return false;
      st.pos += 1;
      render(api.motion(true));
      return true;
    },

    back: function () {
      if (st.pos <= 0) return false;
      st.pos -= 1;
      render(false);
      return true;
    },

    status: function () { return { atStart: st.pos === 0, atEnd: st.pos >= n }; },

    params: function () { return st.pos >= n ? { beat: "ideal" } : { beat: "people", row: st.pos + 1 }; }
  });
}(window));
