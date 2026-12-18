/* engine.js: parts, Back and Next, keys, the settings and the address of the page (window.Lecture).

   The page is a list of parts (scenes) sorted by `order`. Each part sits in its own file in js/scenes/ and registers
   itself with Lecture.scene(spec), or Lecture.screens(spec) for a part made of screens of one centred column (parts 1
   and 2); README.md, section "Adding a part", is the contract. A part walks its own beats; when it has no beat left
   in a direction, Next and Back move to the neighbouring part. Keys: Enter, Space, Right arrow and Page Down are
   Next; Left arrow and Page Up are Back.

   The parts: one number per part in the middle of the bar (#parts), the current one marked (aria-current). A number
   opens its part: where it was left, if it was shown before (the engine keeps the part's own address parameters
   when the part is left and gives them back through enter, as for a link), else at its start.

   Settings in the address, read once (js/numbers.js, settings: x, y, start, eps, alpha and the values derived from
   them), and motion=0 or instant (no motion; also the system setting "reduce motion"): Lecture.settings. The engine
   writes the current part and beat back into the address (history.replaceState), so a reload or a copied link shows
   the same screen.

   Lecture.fit(el, prop): a part as wide as its content (the formulas of part 1, the code of part 6) gets its width in
   em measured, so that css/base.css can size its words to fit the window. */
(function (root) {
  "use strict";

  var Lec = root.Lecture = root.Lecture || {};
  var doc = root.document;
  var query = new URLSearchParams(root.location.search);
  var REDUCED = !!(root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var STILL = REDUCED || query.get("motion") === "0" || query.has("instant");
  var SETTINGS = ["x", "y", "start", "eps", "alpha", "motion", "instant"];

  Lec.settings = Lec.num.settings(query);
  Lec.settings.still = STILL;

  var REG = [], scenes = [], cur = -1;
  var stage, btnBack, btnNext, btnRestart, partBtns = [];

  /* Lecture.scene(spec): register a part. See README.md, "Adding a part". */
  Lec.scene = function (spec) {
    if (!spec || !spec.key) { console.error("Lecture.scene: a part needs a key"); return; }
    if (typeof spec.beats === "number" && typeof spec.beat === "function" && !spec.next) fixedBeats(spec);
    spec.seq = REG.length;
    REG.push(spec);
  };

  /* A part with a fixed number of beats: { beats: 4, beat: function (k, api, motion) {} } and nothing else.
     The engine walks k from 0 to beats - 1; its address carries k counted from 1. */
  function fixedBeats(spec) {
    var k = 0;
    function show(motion) { spec.beat(k, spec.api, motion); }
    spec.enter = function (api, how) {
      if (how.from === "back") k = spec.beats - 1;
      else if (how.from === "link" && how.params && how.params.get("k")) {
        k = Math.min(spec.beats - 1, Math.max(0, (parseInt(how.params.get("k"), 10) || 1) - 1));
      } else k = 0;
      show(false);
    };
    spec.next = function (api) { if (k >= spec.beats - 1) return false; k += 1; show(api.motion(true)); return true; };
    spec.back = function () { if (k <= 0) return false; k -= 1; show(false); return true; };
    spec.status = function () { return { atStart: k === 0, atEnd: k === spec.beats - 1 }; };
    spec.params = function () { return { k: k + 1 }; };
  }

  /* Lecture.screens(spec): a part made of screens of one centred column, one new part of a screen per Next (parts 1
     and 2). spec: key, order, title, template, beats: [{ name, screen }]. In the template: each screen an element
     with data-screen ("1", "2", ...), shown alone; each part of a screen with data-on, the name of the beat on which it
     appears. A part still to come is veiled (is-veiled: its place kept); a part new on a beat appears (is-new). An
     element with data-fill="x" gets the canonical text of that setting; one with data-one="y", the noun after that
     number, its data-one-text (the singular) when the setting is 1; one with data-fit="--prop" is measured by
     Lecture.fit. Address: beat=<name>; left out or unknown, the first beat. */
  Lec.screens = function (spec) {
    var names = spec.beats.map(function (b) { return b.name; }), k = 0, sec = null;
    function all(sel) { return Array.prototype.slice.call(sec.querySelectorAll(sel)); }
    function fresh(el) { el.classList.remove("is-new"); void el.offsetWidth; el.classList.add("is-new"); }
    function render(motion) {
      var screen = String(spec.beats[k].screen);
      sec.setAttribute("data-beat", names[k]);
      all(".is-new").forEach(function (el) { el.classList.remove("is-new"); });
      all("[data-screen]").forEach(function (el) { el.hidden = el.getAttribute("data-screen") !== screen; });
      all("[data-on]").forEach(function (el) {
        var i = names.indexOf(el.getAttribute("data-on"));
        el.classList.toggle("is-veiled", i > k);
        if (i === k && motion) fresh(el);
      });
    }
    Lec.scene({
      key: spec.key, order: spec.order, title: spec.title, template: spec.template,
      build: function (section) {
        sec = section;
        all("[data-fill]").forEach(function (el) {
          var v = Lec.settings[el.getAttribute("data-fill")];
          if (v && v.text !== undefined) el.textContent = Lec.num.minus(v.text);
        });
        all("[data-one]").forEach(function (el) {
          var v = Lec.settings[el.getAttribute("data-one")];
          if (v && v.text === "1") el.textContent = el.getAttribute("data-one-text");
        });
        all("[data-fit]").forEach(function (el) { Lec.fit(el, el.getAttribute("data-fit")); });
      },
      enter: function (api, how) {
        if (how.from === "link" && how.params) k = Math.max(0, names.indexOf(how.params.get("beat")));
        else k = how.from === "back" ? names.length - 1 : 0;
        render(false);
      },
      next: function (api) {
        if (k >= names.length - 1) return false;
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
      status: function () { return { atStart: k === 0, atEnd: k === names.length - 1 }; },
      params: function () { return { beat: names[k] }; }
    });
  };

  function apiFor(s) {
    return {
      root: s.section,
      settings: Lec.settings,
      motion: function (forward) { return !!forward && !STILL; },
      refresh: refresh,
      next: next,
      back: back
    };
  }

  function call(s, name) {
    if (typeof s[name] !== "function") return undefined;
    try { return s[name].apply(s, Array.prototype.slice.call(arguments, 2)); }
    catch (e) { console.error("Lecture part " + s.key + " failed in " + name, e); return undefined; }
  }

  /* Lecture.fit(el, prop): the width of el in em of its own font, plus 1, goes into the custom property prop, which
     css/base.css uses to size the words of el so that it fits the window. Measured when a part shows, after each beat,
     when the window changes and when a font has loaded; not while el is hidden. */
  var FITS = [];
  Lec.fit = function (el, prop) { FITS.push([el, prop]); measure(); };
  function measure() {
    FITS.forEach(function (f) {
      var w = f[0].getBoundingClientRect().width, fs = parseFloat(root.getComputedStyle(f[0]).fontSize);
      if (w > 0 && fs > 0) f[0].style.setProperty(f[1], (w / fs + 1).toFixed(3));
    });
  }

  function status() {
    var s = scenes[cur];
    var st = (s && typeof s.status === "function" && call(s, "status")) || {};
    return {
      atStart: st.atStart !== false, atEnd: st.atEnd !== false, nextHidden: !!st.nextHidden,
      restart: !!st.restart && typeof s.restart === "function", nextLabel: st.nextLabel || "Next"
    };
  }

  function go(i, how) {
    var s = scenes[i];
    if (!s) return;
    if (cur >= 0 && cur !== i) {
      var old = scenes[cur];
      old.saved = (typeof old.params === "function" && call(old, "params")) || {};   /* for jump() */
      call(old, "leave", old.api);
      old.section.hidden = true;
    }
    s.section.hidden = false;
    if (!s.built) {
      if (s.template) {
        var tpl = doc.getElementById(s.template);
        if (tpl) s.section.appendChild(tpl.content.cloneNode(true));
        else console.error("Lecture.scene " + s.key + ": no template #" + s.template);
      }
      s.built = true;
      call(s, "build", s.section, s.api);
    }
    cur = i;
    call(s, "enter", s.api, how);
    refresh();
  }

  function next() {
    var s = scenes[cur];
    if (!s) return;
    if (call(s, "next", s.api) === true) { refresh(); return; }
    if (cur + 1 < scenes.length) go(cur + 1, { from: "next", params: null });
  }

  function back() {
    var s = scenes[cur];
    if (!s) return;
    if (call(s, "back", s.api) === true) { refresh(); return; }
    if (cur > 0) go(cur - 1, { from: "back", params: null });
  }

  /* jump(i): the part i, from its number in the bar: where it was left, else at its start */
  function jump(i) {
    var s = scenes[i];
    if (!s || i === cur) return;
    if (s.saved) {
      var p = new URLSearchParams();
      Object.keys(s.saved).forEach(function (k) {
        var v = s.saved[k];
        if (v !== null && v !== undefined && v !== "") p.set(k, String(v));
      });
      go(i, { from: "link", params: p });
    } else go(i, { from: "jump", params: null });
  }

  function restart() {
    var s = scenes[cur];
    if (s) { call(s, "restart", s.api); refresh(); }
  }

  /* The fits, the buttons and the address after any change of beat. A part calls api.refresh() after it changed its
     beat on its own (for example after its form was sent). */
  function refresh() {
    measure();
    var st = status();
    btnBack.disabled = st.atStart && cur === 0;
    btnNext.hidden = st.nextHidden || (st.atEnd && cur === scenes.length - 1);
    btnNext.textContent = st.nextLabel;
    btnRestart.hidden = !st.restart;
    partBtns.forEach(function (b, j) {
      if (j === cur) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
    });
    writeAddress();
  }

  function enc(v) { return encodeURIComponent(String(v)).replace(/%2C/gi, ","); }
  function writeAddress() {
    var s = scenes[cur], parts = [];
    SETTINGS.forEach(function (k) {
      if (query.has(k)) parts.push(query.get(k) === "" ? enc(k) : enc(k) + "=" + enc(query.get(k)));
    });
    if (cur > 0) parts.push("scene=" + enc(s.key));
    var own = (typeof s.params === "function" && call(s, "params")) || {};
    Object.keys(own).forEach(function (k) {
      if (own[k] !== null && own[k] !== undefined && own[k] !== "") parts.push(enc(k) + "=" + enc(own[k]));
    });
    var url = parts.length ? "?" + parts.join("&") : root.location.pathname;
    try { root.history.replaceState(null, "", url); } catch (e) { /* some file:// setups refuse: the page works on */ }
  }

  function onKey(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var t = e.target, tag = t && t.tagName ? t.tagName.toLowerCase() : "";
    if (tag === "input" || tag === "textarea" || tag === "select" || (t && t.isContentEditable)) {
      if (e.key === "PageUp") { e.preventDefault(); back(); }
      else if (e.key === "PageDown") { e.preventDefault(); next(); }
      else if (e.key === "Escape") t.blur();
      return;
    }
    var activate = e.key === "Enter" || e.key === " ";
    if (activate && (tag === "button" || tag === "a" || tag === "summary")) return;   /* the focused control acts */
    if (activate && e.repeat) { e.preventDefault(); return; }
    if (activate || e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); next(); }
    else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); back(); }
  }

  /* A clicked button gives the focus back to the page, so that Space and Enter keep meaning Next. */
  function button(el, fn) { el.addEventListener("click", function () { el.blur(); fn(); }); }

  function start() {
    stage = doc.getElementById("stage");
    btnBack = doc.getElementById("btn-back");
    btnNext = doc.getElementById("btn-next");
    btnRestart = doc.getElementById("btn-restart");
    if (STILL) doc.documentElement.classList.add("is-still-all");
    scenes = REG.slice().sort(function (a, b) { return (a.order - b.order) || (a.seq - b.seq); });
    if (!scenes.length) { console.error("Lecture: no part registered"); return; }
    scenes.forEach(function (s) {
      var sec = doc.createElement("section");
      sec.className = "scene scene-" + s.key;
      sec.setAttribute("data-scene", s.key);
      if (s.title) sec.setAttribute("aria-label", s.title);
      sec.hidden = true;
      stage.appendChild(sec);
      s.section = sec;
      s.api = apiFor(s);
    });
    button(btnBack, back);
    button(btnNext, next);
    button(btnRestart, restart);
    var parts = doc.getElementById("parts");
    if (parts && scenes.length > 1) scenes.forEach(function (s, j) {
      var b = doc.createElement("button"), name = "Part " + (j + 1) + (s.title ? ": " + s.title : "");
      b.type = "button";
      b.className = "part";
      b.textContent = String(j + 1);
      b.setAttribute("aria-label", name);
      b.title = name;
      button(b, function () { jump(j); });
      parts.appendChild(b);
      partBtns.push(b);
    });
    doc.addEventListener("keydown", onKey);
    root.addEventListener("resize", measure);
    if (doc.fonts) {
      doc.fonts.addEventListener("loadingdone", measure);
      if (doc.fonts.ready) doc.fonts.ready.then(measure);
    }
    var key = query.get("scene"), i = 0;
    scenes.forEach(function (s, j) { if (s.key === key) i = j; });
    go(i, { from: "link", params: query });
  }

  Lec.start = start;
  Lec.next = next;
  Lec.back = back;
  Lec.restart = restart;
  Lec.jump = jump;
  Lec.state = function () {
    var s = scenes[cur];
    return { scene: s ? s.key : null, params: s && typeof s.params === "function" ? s.params() : {}, status: status() };
  };

  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", start);
  else root.setTimeout(start, 0);
}(window));
