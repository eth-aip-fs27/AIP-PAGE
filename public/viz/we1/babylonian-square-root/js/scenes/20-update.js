/* 20-update.js: scene 2, "The update" (key update, order 20).

   A table of the guesses of five people (ten with people=10). The update is the number added to theta: the new
   guess is theta + update. Beats:
     people  the people and their guesses theta
     check   theta x theta beside each guess, above or below y: the check of scene 1, for all rows at once
     ask     one beat per person, top to bottom: the field for the update in that person's row. Enter, or Try (the
             Next button), adds the update to theta; the row then shows the update, the new guess, its square, above
             or below y, and the field moves to the next row
     all     every row with its update and its result
   Back walks the beats backwards; in an ask beat the field holds the update given before, selected, so that a typo
   is typed over. Updates entered further down stay until typed over. "Start again" clears the updates.

   Address: beat=people|check|ask|all, row=1..N (the row of the field, with beat=ask), updates=-5,0.05 (the updates
   of the rows above the field; every row with beat=all). The updates live in Babylon.people.store, shared with
   the lecture (30-rule.js).

   Scene 2 never shows y - theta x theta: the lecture reveals it. */
(function (root) {
  "use strict";

  var B = root.Babylon, N = B.num, P = B.people, S = P.store, doc = root.document;
  var FINE = !!(root.matchMedia && root.matchMedia("(hover: hover) and (pointer: fine)").matches);
  var COUNT = { 5: "Five", 10: "Ten" };
  var SIDE = { "-1": "below", "0": "equal", "1": "above" };
  var TH = '<span class="sym">\u03B8</span>';
  var HINT = {
    format: "Type a number, such as -0.5.",
    positive: TH + " + update must stay above 0."
  };
  var n = S.list.length, LAST = n + 2;
  var st = { pos: 0 }, ui = {}, rows = [], last = null;

  /* pos 0 people, 1 check, 2 + i the field in row i, n + 2 all */
  function beatAt(pos) {
    if (pos <= 0) return { beat: "people", row: -1 };
    if (pos === 1) return { beat: "check", row: -1 };
    if (pos < LAST) return { beat: "ask", row: pos - 2 };
    return { beat: "all", row: n };
  }

  function num(t) { return '<span class="num">' + t + "</span>"; }
  function fresh(el) { el.classList.remove("is-new"); void el.offsetWidth; el.classList.add("is-new"); }

  /* "144 [dot over the line] above": a number and the side of the square against y */
  function sideCell(td, text, s) {
    td.innerHTML = P.numberHTML(text) + ' <span class="u-side">' + SIDE[s] + "</span>";
    var side = td.querySelector(".u-side");
    side.insertBefore(P.mark("side", s), side.firstChild);
    td.classList.add(s < 0 ? "is-below" : (s > 0 ? "is-above" : "is-equal"));
  }
  /* "-5 [arrow down]": a number with its sign */
  function signCell(td, value) {
    var s = N.sign(value);
    td.innerHTML = P.numberHTML(N.toSigned(value));
    td.appendChild(P.mark("sign", s));
    td.classList.add(s > 0 ? "is-plus" : (s < 0 ? "is-minus" : "is-zero"));
  }
  function clearCell(td) {
    td.textContent = "";
    td.classList.remove("is-below", "is-above", "is-equal", "is-plus", "is-minus", "is-zero", "is-new");
  }

  function build(sec) {
    function q(s) { return sec.querySelector(s); }
    ui.sec = sec;
    ui.title = q('[data-part="title"]');
    ui.rule = q('[data-part="rule"]');
    ui.hint = q('[data-part="hint"]');
    ui.table = q(".u-table");
    ui.form = q(".u-form");
    ui.input = q(".u-input");
    ui.input.parentNode.removeChild(ui.input);   /* it moves into the row asked */
    ui.table.classList.toggle("is-many", n > 5);
    var tbody = q(".u-table tbody");
    S.list.forEach(function (p) {
      var tr = doc.createElement("tr"), th = doc.createElement("th"), who = doc.createElement("span");
      tr.className = "u-row";
      th.className = "u-person";
      th.setAttribute("scope", "row");
      who.className = "u-who";
      who.appendChild(P.icon(p.look));
      who.insertAdjacentHTML("beforeend", '<span class="u-name">' + p.name + "</span>");
      th.appendChild(who);
      tr.appendChild(th);
      var r = { tr: tr, state: "" };
      [["theta", ""], ["square", "square"], ["update", "update"], ["new", "new"], ["newSquare", "new"]].forEach(function (c) {
        var td = doc.createElement("td");
        td.className = "u-" + c[0].replace(/[A-Z]/g, function (m) { return "-" + m.toLowerCase(); });
        if (c[1]) td.setAttribute("data-col", c[1]);
        tr.appendChild(td);
        r[c[0]] = td;
      });
      r.theta.innerHTML = P.numberHTML(p.text);
      sideCell(r.square, N.toString(p.square), p.sign);
      tbody.appendChild(tr);
      rows.push(r);
    });
  }

  /* render(motion): the title, the columns shown, each row (plain, asked or done), the field. With motion the
     parts new on this beat fade in. */
  function render(motion) {
    var cur = beatAt(st.pos), b = cur.beat, prev = last, asking = b === "ask" || b === "all";
    last = cur;
    Array.prototype.forEach.call(ui.sec.querySelectorAll(".is-new"), function (e) { e.classList.remove("is-new"); });
    var title = asking ? "What is the update for each?" : COUNT[n] + " people guess the square root of " +
      num(B.settings.y.toString()) + ".";
    if (ui.title.innerHTML !== title) { ui.title.innerHTML = title; if (motion) fresh(ui.title); }
    var ruleWas = !ui.rule.classList.contains("is-veiled");
    ui.rule.classList.toggle("is-veiled", !asking);
    if (motion && asking && !ruleWas) fresh(ui.rule);

    var cols = { square: b !== "people", update: asking, "new": asking };
    Object.keys(cols).forEach(function (c) {
      var was = ui.table.classList.contains("show-" + c);
      ui.table.classList.toggle("show-" + c, cols[c]);
      if (motion && cols[c] && !was) {
        Array.prototype.forEach.call(ui.table.querySelectorAll('[data-col="' + c + '"]'), fresh);
      }
    });

    if (ui.input.parentNode) ui.input.parentNode.removeChild(ui.input);
    rows.forEach(function (r, i) {
      var state = b === "all" || (b === "ask" && i < cur.row) ? "done" : (b === "ask" && i === cur.row ? "ask" : "none");
      r.tr.classList.toggle("is-now", state === "ask");
      var u = S.updates[i];
      if (state === "done" && u) {
        if (r.state !== "done" || r.shown !== u) {
          clearCell(r.update); clearCell(r["new"]); clearCell(r.newSquare);
          signCell(r.update, u.value);
          r["new"].innerHTML = P.numberHTML(N.toString(u.guess));
          sideCell(r.newSquare, N.toString(u.square), u.sign);
          if (motion) { fresh(r.update); fresh(r["new"]); fresh(r.newSquare); }
        }
        r.shown = u;
      } else {
        clearCell(r.update); clearCell(r["new"]); clearCell(r.newSquare);
        r.shown = null;
        if (state === "ask") {
          r.update.appendChild(ui.input);
          ui.input.value = u ? u.text : "";
          ui.input.setAttribute("aria-label", "Update for " + S.list[i].name + ", theta = " + S.list[i].text);
        }
      }
      r.state = state;
    });
    ui.hint.hidden = true;
    if (b === "ask" && FINE) {
      try { ui.input.focus({ preventScroll: true }); } catch (e) { ui.input.focus(); }
      if (ui.input.value) ui.input.select();
    }
    if (b === "ask" && prev && prev.beat === "ask" && prev.row !== cur.row) {
      var box = rows[cur.row].tr.getBoundingClientRect();
      if (box.bottom > root.innerHeight || box.top < 0) rows[cur.row].tr.scrollIntoView({ block: "nearest" });
    }
  }

  function hint(reason) {
    ui.hint.innerHTML = HINT[reason === "positive" ? "positive" : "format"];
    ui.hint.hidden = false;
  }

  /* The field of an ask beat: a valid update goes on to the next row (or to all). */
  function send(api, fromForm) {
    var cur = beatAt(st.pos);
    if (cur.beat !== "ask") return;
    if (!fromForm && ui.input.value.trim() === "") { ui.input.focus(); return; }
    var r = S.set(cur.row, ui.input.value);
    if (!r.ok) { hint(r.reason); return; }
    st.pos += 1;
    var active = doc.activeElement;
    if (active === ui.input) active.blur();
    render(api.motion(true));
    api.refresh();
  }

  function restore(params) {
    S.read(params.get("updates"));
    var f = S.filled(), want = params.get("beat"), row = parseInt(params.get("row"), 10);
    if (want === "people") st.pos = 0;
    else if (want === "check") st.pos = 1;
    else if (want === "ask") st.pos = 2 + Math.min(f, n - 1, Math.max(0, (row || 1) - 1));
    else if (want === "all") st.pos = f === n ? LAST : 2 + f;
    else st.pos = f === 0 ? 0 : (f === n ? LAST : 2 + f);
  }

  B.scene({
    key: "update",
    order: 20,
    title: "The update",
    template: "tpl-update",

    build: function (sec, api) {
      build(sec);
      ui.form.addEventListener("submit", function (ev) { ev.preventDefault(); send(api, true); });
      ui.input.addEventListener("input", function () { ui.hint.hidden = true; });
    },

    enter: function (api, how) {
      if (how.from === "link" && how.params) restore(how.params);
      else if (how.from === "back") st.pos = S.filled() === n ? LAST : 2 + S.filled();
      else st.pos = 0;
      last = null;
      render(false);
    },

    next: function (api) {
      var cur = beatAt(st.pos);
      if (cur.beat === "ask") { send(api, false); return true; }
      if (st.pos < LAST) { st.pos += 1; render(api.motion(true)); return true; }
      return false;
    },

    back: function () {
      if (st.pos <= 0) return false;
      st.pos -= 1;
      render(false);
      return true;
    },

    restart: function () {
      S.clear();
      st.pos = 0;
      render(false);
    },

    status: function () {
      var b = beatAt(st.pos).beat;
      return { atStart: st.pos === 0, atEnd: b === "all", nextLabel: b === "ask" ? "Try" : "Next",
        restart: S.updates.some(Boolean) };
    },

    params: function () {
      var cur = beatAt(st.pos);
      if (cur.beat === "ask") return { beat: "ask", row: cur.row + 1, updates: S.param(cur.row) };
      if (cur.beat === "all") return { beat: "all", updates: S.param(n) };
      return { beat: cur.beat };
    }
  });
}(window));
