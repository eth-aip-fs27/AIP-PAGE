/* 30-rule.js: the lecture after scene 2, "Can the update be automated?" (key rule, order 30).

   Beats:
     question      Can the update be automated?
     compare       the people of scene 2 sorted by theta: theta, theta x theta, the update given in scene 2 and
                   y - theta x theta beside it, both with their signs
     proportional  under the table: The update should be proportional to the difference y - theta x theta.
     formula       update = y - theta x theta
     sign          y - theta x theta also gives the sign of the update: positive, increase theta; negative, decrease
                   theta. More on this later.
   Address: beat=question|compare|proportional|formula|sign and updates=... (the updates of scene 2, as there).

   No new guess is computed from y - theta x theta on this page: taken as the step itself it overshoots
   (theta = 6 gives 11, theta = 12 gives -97). The size of the step is left to a later part of the lecture. */
(function (root) {
  "use strict";

  var B = root.Babylon, N = B.num, P = B.people, S = P.store, doc = root.document;
  var BEATS = ["question", "compare", "proportional", "formula", "sign"];
  var st = { k: 0 }, ui = {}, rows = [];

  function fresh(el) { el.classList.remove("is-new"); void el.offsetWidth; el.classList.add("is-new"); }

  /* "-97 [arrow down]": a number with its sign */
  function signCell(td, value) {
    var s = N.sign(value);
    td.innerHTML = P.numberHTML(N.toSigned(value));
    td.appendChild(P.mark("sign", s));
    td.classList.remove("is-plus", "is-minus", "is-zero");
    td.classList.add(s > 0 ? "is-plus" : (s < 0 ? "is-minus" : "is-zero"));
  }

  function build(sec) {
    function q(s) { return sec.querySelector(s); }
    ui.sec = sec;
    ["top", "table", "claim", "formula", "sign"].forEach(function (k) { ui[k] = q('[data-part="' + k + '"]'); });
    q(".r-table").classList.toggle("is-many", S.list.length > 5);
    Array.prototype.forEach.call(sec.querySelectorAll(".r-sign-row"), function (p) {
      p.insertBefore(P.mark("sign", p.classList.contains("is-plus") ? 1 : -1), p.firstChild);
    });
    var tbody = q(".r-table tbody");
    var order = S.list.map(function (p, i) { return i; });
    order.sort(function (a, b) { return N.cmp(S.list[a].value, S.list[b].value) || a - b; });
    order.forEach(function (i) {
      var p = S.list[i], tr = doc.createElement("tr"), th = doc.createElement("th"), who = doc.createElement("span");
      tr.className = "u-row";
      th.className = "u-person";
      th.setAttribute("scope", "row");
      who.className = "u-who";
      who.appendChild(P.icon(p.look));
      who.insertAdjacentHTML("beforeend", '<span class="u-name">' + p.name + "</span>");
      th.appendChild(who);
      tr.appendChild(th);
      var r = { i: i };
      ["theta", "square", "update", "diff"].forEach(function (c) {
        var td = doc.createElement("td");
        td.className = "u-" + c;
        tr.appendChild(td);
        r[c] = td;
      });
      r.theta.innerHTML = P.numberHTML(p.text);
      r.square.innerHTML = P.numberHTML(N.toString(p.square));
      signCell(r.diff, p.diff);
      tbody.appendChild(tr);
      rows.push(r);
    });
  }

  /* The updates of scene 2, as they are now in the store; a row without one stays empty. */
  function fillUpdates() {
    rows.forEach(function (r) {
      var u = S.updates[r.i];
      if (u) signCell(r.update, u.value);
      else { r.update.textContent = ""; r.update.classList.remove("is-plus", "is-minus", "is-zero"); }
    });
  }

  /* is-veiled keeps the place of a part still to come, so that nothing moves when it appears. */
  function part(el, on, veil, motion) {
    var was = !el.hidden && !el.classList.contains("is-veiled");
    el.hidden = !on && !veil;
    el.classList.toggle("is-veiled", !on && veil);
    if (on && !was && motion) fresh(el);
  }

  function render(motion) {
    var k = st.k, top = k <= 2;
    ui.sec.setAttribute("data-beat", BEATS[k]);
    Array.prototype.forEach.call(ui.sec.querySelectorAll(".is-new"), function (e) { e.classList.remove("is-new"); });
    fillUpdates();
    part(ui.top, top, false, false);
    part(ui.table, k >= 1, true, motion);
    part(ui.claim, k >= 2, true, motion);
    part(ui.formula, !top, false, motion);
    part(ui.sign, k >= 4, true, motion);
  }

  B.scene({
    key: "rule",
    order: 30,
    title: "Can the update be automated?",
    template: "tpl-rule",

    build: function (sec) { build(sec); },

    enter: function (api, how) {
      if (how.from === "link" && how.params) {
        S.read(how.params.get("updates"));
        st.k = Math.max(0, BEATS.indexOf(how.params.get("beat")));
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

    params: function () { return { beat: BEATS[st.k], updates: S.param(S.filled()) }; }
  });
}(window));
