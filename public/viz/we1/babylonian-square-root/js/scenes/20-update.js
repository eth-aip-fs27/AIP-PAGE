/* 20-update.js: scene 2, "The update" (key update, order 20).

   "What is the update for each?" over a table of five people (ten with people=10). Two beats per person, top to
   bottom, one per Next:
     guess   the person (drawing, name) and the guess
     update  the ideal update of that person: the square root of y minus the guess, three significant digits
             (people.js), with its sign; the head "ideal update" comes with the first one
   The scene opens on the question and the guess of the first person, and ends on the update of the last. Rows and
   cells still to come are veiled: their place is kept, so nothing moves.

   Address: beat=guess&row=3 (the third person and the guess) or beat=update&row=3 (and the third update). Read as
   before: beat=people&row=3 as beat=guess&row=3; beat=ideal and beat=all as the update of the last person. */
(function (root) {
  "use strict";

  var B = root.Babylon, N = B.num, P = B.people, doc = root.document;
  var n = P.list.length, last = 2 * n - 1;
  var st = { pos: 0 }, ui = {}, rows = [], cells = [];   /* pos 2i: the guess of person i + 1; pos 2i + 1: the update */

  function fresh(el) { el.classList.remove("is-new"); void el.offsetWidth; el.classList.add("is-new"); }
  function signClass(v) { var s = N.sign(v); return s > 0 ? "is-plus" : (s < 0 ? "is-minus" : "is-zero"); }

  function build(sec) {
    ui.table = sec.querySelector(".u-table");
    ui.head = sec.querySelector(".u-h-update");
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
      cells.push(upd);
    });
    [".u-theta", ".u-update"].forEach(function (c) { P.alignColumn(Array.prototype.slice.call(tbody.querySelectorAll(c))); });
  }

  /* render(motion): the people and their updates up to this beat; with motion the part new on it fades in */
  function render(motion) {
    var i = Math.floor(st.pos / 2), upd = st.pos % 2 === 1;   /* the person of this beat, from 0; its update shown */
    Array.prototype.forEach.call(ui.table.querySelectorAll(".is-new"), function (e) { e.classList.remove("is-new"); });
    rows.forEach(function (tr, j) { tr.classList.toggle("is-veiled", j > i); });
    cells.forEach(function (td, j) { td.classList.toggle("is-veiled", j > i || (j === i && !upd)); });
    ui.table.classList.toggle("show-update", st.pos > 0);
    if (!motion) return;
    if (!upd) { fresh(rows[i]); return; }
    fresh(cells[i]);
    if (i === 0) fresh(ui.head);
  }

  /* The beat an address asks for: row 1 to n, 1 when missing */
  function fromAddress(p) {
    var beat = p.get("beat"), i = Math.min(n, Math.max(1, parseInt(p.get("row"), 10) || 1)) - 1;
    if (beat === "ideal" || beat === "all") return last;
    return beat === "update" ? 2 * i + 1 : 2 * i;
  }

  B.scene({
    key: "update",
    order: 20,
    title: "The update",
    template: "tpl-update",

    build: function (sec) { build(sec); },

    enter: function (api, how) {
      if (how.from === "link" && how.params) st.pos = fromAddress(how.params);
      else st.pos = how.from === "back" ? last : 0;
      render(false);
    },

    next: function (api) {
      if (st.pos >= last) return false;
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

    status: function () { return { atStart: st.pos === 0, atEnd: st.pos >= last }; },

    params: function () { return { beat: st.pos % 2 === 1 ? "update" : "guess", row: Math.floor(st.pos / 2) + 1 }; }
  });
}(window));
