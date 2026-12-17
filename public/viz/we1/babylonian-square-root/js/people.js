/* people.js: the people of scene 2 and of the lecture (Babylon.people).

   Five people (ten with people=10 in the address) guess theta, the side of the square of area y. Their guesses lie
   around the square root of y: very close, one just below and one just above (two significant digits); far below;
   far above; in between. Ten add the pair closer still (three significant digits), one very far below, one far
   above and one more in between. For y = 47: 12, 6.8, 2, 6.9, 5, then 6.86, 1, 10, 6.85, 8. Another y gets the
   same spread from the same rules.

   Pure part, in the browser and in node (check.js): PEOPLE, guesses(y, count), newGuess(theta, update).
   Browser part: icon(look), the drawing of a person; mark(kind, s), the small drawings beside a number;
   numberHTML(text); store, the guesses and the updates shared by scene 2 and the lecture.
   The JS sets classes only: colours and fonts come from css/theme.css. */
(function (root) {
  "use strict";
  var isNode = typeof module === "object" && module && module.exports;
  var N = isNode ? require("./numbers.js") : root.Babylon.num;

  /* Each person: a name, a rule for the guess and a look.
       near: -1 just below the root, 1 just above, with `digits` significant digits (exact, from the integer root)
       f:    the root times f, rounded half-up to two significant digits
     look: skin 1 to 6, hair (long, bob, short, bun, ponytail, afro, scarf), tone of the hair (black, brown,
     blond, red, grey), cloth 1 to 6, scarf (a cloth number), beard, glasses. */
  var PEOPLE = [
    { name: "Ana", f: 1.75, look: { skin: 3, hair: "long", tone: "brown", cloth: 1 } },
    { name: "Kofi", near: -1, digits: 2, look: { skin: 6, hair: "short", tone: "black", cloth: 2, beard: true } },
    { name: "Mei", f: 0.29, look: { skin: 2, hair: "bob", tone: "black", cloth: 3 } },
    { name: "Omar", near: 1, digits: 2, look: { skin: 4, hair: "short", tone: "grey", cloth: 4, beard: true } },
    { name: "Lena", f: 0.73, look: { skin: 1, hair: "bun", tone: "blond", cloth: 5, glasses: true } },
    { name: "Ravi", near: 1, digits: 3, look: { skin: 4, hair: "short", tone: "black", cloth: 6, glasses: true } },
    { name: "Zoe", f: 0.146, look: { skin: 5, hair: "afro", tone: "black", cloth: 1 } },
    { name: "Jonas", f: 1.46, look: { skin: 1, hair: "short", tone: "red", cloth: 3, beard: true } },
    { name: "Amara", near: -1, digits: 3, look: { skin: 6, hair: "scarf", tone: "black", cloth: 2, scarf: 5 } },
    { name: "Yuki", f: 1.17, look: { skin: 2, hair: "ponytail", tone: "brown", cloth: 6 } }
  ];

  function pow10(k) { return 10n ** BigInt(k); }

  /* near(y, side, digits): the decimal with `digits` significant digits next to the square root of y, strictly
     below it (side -1) or strictly above it (side 1). Exact: t = floor(root x 10^d) from the integer root. */
  function near(y, side, digits) {
    var Y = BigInt(y), r0 = N.isqrt(Y), d = digits - r0.toString().length;
    var t = d >= 0 ? N.isqrt(Y * pow10(2 * d)) : r0 / pow10(-d);
    var exact = N.cmp(N.square(N.ofUnits(t, d)), N.fromInt(Y)) === 0;
    if (side < 0) return N.ofUnits(exact ? t - 1n : t, d);
    return N.ofUnits(t + 1n, d);
  }

  /* far(y, f): the square root of y times f, rounded half-up to two significant digits. The factors keep 17 % or
     more from 1, and the rounding moves by 5 % at most, so the guess stays on its side of the root. */
  function far(y, f) {
    var x = Math.sqrt(Number(y)) * f, e = Math.floor(Math.log10(x));
    return N.ofUnits(BigInt(Math.round(x / Math.pow(10, e - 1))), 1 - e);
  }

  /* guesses(y, count): the first `count` people with their guesses: { name, look, value, text }. */
  function guesses(y, count) {
    return PEOPLE.slice(0, count).map(function (p) {
      var v = p.near ? near(y, p.near, p.digits) : far(y, p.f);
      return { name: p.name, look: p.look, value: v, text: N.toString(v) };
    });
  }

  /* newGuess(theta, update): theta + update, { ok, value }; ok only when it stays above 0. */
  function newGuess(theta, update) {
    var v = N.add(theta, update);
    return { ok: N.sign(v) > 0, value: v };
  }

  var P = { PEOPLE: PEOPLE, guesses: guesses, newGuess: newGuess, near: near, far: far };
  if (isNode) { module.exports = P; return; }

  /* The browser part: drawings and the store. */
  var B = root.Babylon, doc = root.document, SVGNS = "http://www.w3.org/2000/svg", uid = 0;

  function svgEl(name, attrs, cls) {
    var e = doc.createElementNS(SVGNS, name);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (cls) e.setAttribute("class", cls);
    return e;
  }
  function frame(cls, box) {
    return svgEl("svg", { viewBox: box, "aria-hidden": "true", focusable: "false" }, cls);
  }

  /* A person, head and shoulders in a disc, on a 40 x 40 grid. Parts drawn back to front: hair behind the head,
     clothes, neck, scarf, head, hair in front, beard, glasses. */
  var HAIR_BACK = {
    long: ["path", { d: "M11.6 18C11.6 10.2 15.2 8.2 20 8.2C24.8 8.2 28.4 10.2 28.4 18L29.2 32H10.8Z" }],
    bob: ["path", { d: "M11.8 17.5C11.8 10.2 15.4 8.2 20 8.2C24.6 8.2 28.2 10.2 28.2 17.5L28.6 24.8C25.8 26 14.2 26 11.4 24.8Z" }],
    afro: ["circle", { cx: 20, cy: 15.4, r: 10.4 }],
    bun: ["circle", { cx: 20, cy: 7.6, r: 3.6 }],
    ponytail: ["path", { d: "M25.4 10.4C31.2 11 32.8 19.4 30 27C29.2 21.6 28.2 16.8 24.6 13.6Z" }]
  };
  var HAIR_FRONT = {
    short: "M12.7 17.2C12.3 11.2 15.6 8.7 20 8.7C24.4 8.7 27.7 11.2 27.3 17.2C26.5 14 24.2 12.5 20 12.5C15.8 12.5 13.5 14 12.7 17.2Z",
    long: "M12.8 17C12.4 11 15.6 8.6 20 8.6C24.4 8.6 27.6 11 27.2 17C25.8 13.6 22 12.2 18.6 12.6C16 12.9 14 14.4 12.8 17Z",
    bob: "M12.8 16.2C12.6 11 15.8 8.6 20 8.6C24.2 8.6 27.4 11 27.2 16.2C24.8 13.6 15.2 13.6 12.8 16.2Z",
    bun: "M12.8 16.4C12.6 11 15.8 8.8 20 8.8C24.2 8.8 27.4 11 27.2 16.4C26 13 23.6 11.8 20 11.8C16.4 11.8 14 13 12.8 16.4Z",
    afro: "M13.1 15.6C13.6 11.4 16.2 9.6 20 9.6C23.8 9.6 26.4 11.4 26.9 15.6C25 13.4 23 12.6 20 12.6C17 12.6 15 13.4 13.1 15.6Z"
  };
  HAIR_FRONT.ponytail = HAIR_FRONT.bun;
  var BEARD = "M13.1 17.6C13.3 23 16.4 25.8 20 25.8C23.6 25.8 26.7 23 26.9 17.6C25.6 20.6 23.2 21.8 20 21.8C16.8 21.8 14.4 20.6 13.1 17.6Z";
  var SCARF = "M11 18.5C11 10.4 14.8 7.6 20 7.6C25.2 7.6 29 10.4 29 18.5C29 23.4 27.6 26.8 25.2 29.4H14.8C12.4 26.8 11 23.4 11 18.5Z";

  function icon(look) {
    var id = "person-clip-" + (++uid), svg = frame("person", "0 0 40 40");
    var skin = "person-skin skin-" + look.skin, hair = "person-hair hair-" + look.tone;
    var clip = svgEl("clipPath", { id: id });
    clip.appendChild(svgEl("circle", { cx: 20, cy: 20, r: 20 }));
    var defs = svgEl("defs");
    defs.appendChild(clip);
    svg.appendChild(defs);
    svg.appendChild(svgEl("circle", { cx: 20, cy: 20, r: 20 }, "person-disc"));
    var g = svgEl("g", { "clip-path": "url(#" + id + ")" });
    var back = HAIR_BACK[look.hair];
    if (back) g.appendChild(svgEl(back[0], back[1], hair));
    g.appendChild(svgEl("path", { d: "M4.5 40C4.5 31.6 11 27.6 20 27.6C29 27.6 35.5 31.6 35.5 40Z" }, "person-cloth cloth-" + look.cloth));
    if (look.hair === "scarf") {
      g.appendChild(svgEl("path", { d: SCARF }, "person-scarf cloth-" + look.scarf));
      g.appendChild(svgEl("circle", { cx: 20, cy: 17.8, r: 5.9 }, skin));
    } else {
      g.appendChild(svgEl("rect", { x: 16.8, y: 21, width: 6.4, height: 8 }, skin));
      g.appendChild(svgEl("circle", { cx: 20, cy: 17, r: 7 }, skin));
      if (HAIR_FRONT[look.hair]) g.appendChild(svgEl("path", { d: HAIR_FRONT[look.hair] }, hair));
    }
    if (look.beard) g.appendChild(svgEl("path", { d: BEARD }, hair));
    if (look.glasses) {
      g.appendChild(svgEl("circle", { cx: 16.9, cy: 17.4, r: 2.3 }, "person-glasses"));
      g.appendChild(svgEl("circle", { cx: 23.1, cy: 17.4, r: 2.3 }, "person-glasses"));
      g.appendChild(svgEl("path", { d: "M19.2 17.2C19.7 16.8 20.3 16.8 20.8 17.2" }, "person-glasses"));
    }
    svg.appendChild(g);
    return svg;
  }

  /* mark("side", s): a level line with a dot above it (s 1, above y), below it (s -1) or on it (s 0).
     mark("sign", s): an arrow up (s 1, positive: increase theta), down (s -1, negative: decrease) or a bar (0).
     Words or signs stand beside every mark: the drawing never carries the meaning alone. */
  var SIDE = { "1": "is-above", "-1": "is-below", "0": "is-equal" };
  var SIGN = { "1": "is-plus", "-1": "is-minus", "0": "is-zero" };
  function mark(kind, s) {
    var svg;
    if (kind === "side") {
      svg = frame("mark mark-side " + SIDE[s], "0 0 16 16");
      svg.appendChild(svgEl("line", { x1: 1, y1: 8, x2: 15, y2: 8 }, "mark-level"));
      svg.appendChild(svgEl("circle", { cx: 8, cy: s > 0 ? 3.4 : (s < 0 ? 12.6 : 8), r: 3 }, "mark-dot"));
    } else {
      svg = frame("mark mark-sign " + SIGN[s], "0 0 16 16");
      var d = s > 0 ? "M8 14.5V2.5M3.2 7.3L8 2.5L12.8 7.3" : (s < 0 ? "M8 1.5V13.5M3.2 8.7L8 13.5L12.8 8.7" : "M2.5 8H13.5");
      svg.appendChild(svgEl("path", { d: d }, "mark-arrow"));
    }
    return svg;
  }

  /* numberHTML(text): a number split at its point, so that a column lines up its points:
     <span class="num n"><span class="n-int">-0</span><span class="n-frac">.61</span></span> */
  function numberHTML(text) {
    var t = String(text), dot = t.indexOf(".");
    var ip = dot < 0 ? t : t.slice(0, dot), fp = dot < 0 ? "" : t.slice(dot);
    return '<span class="num n"><span class="n-int">' + ip + '</span><span class="n-frac">' + fp + "</span></span>";
  }

  /* The store: the people of this page (y and the number of people from the address) and their updates.
     updates[i] is null or { value, text, guess (theta + update), square, sign (-1 below y, 0, 1 above) }.
     Updates are entered in the order of the rows, so the rows with an update come first. */
  var y = B.settings.y, Y = N.fromInt(y);
  var list = P.guesses(y, B.settings.people).map(function (p) {
    var sq = N.square(p.value);
    return { name: p.name, look: p.look, value: p.value, text: p.text, square: sq, sign: N.cmp(sq, Y),
      diff: N.difference(y, p.value) };
  });
  var store = {
    list: list,
    updates: list.map(function () { return null; }),
    /* set(i, text): reads an update for row i; gives { ok: true } or { ok: false, reason: "format" | "empty" |
       "positive" (theta + update would be 0 or less) } */
    set: function (i, text) {
      var p = N.parseSigned(text);
      if (!p.ok) return p;
      var g = P.newGuess(list[i].value, p.value);
      if (!g.ok) return { ok: false, reason: "positive" };
      var sq = N.square(g.value);
      store.updates[i] = { value: p.value, text: p.text, guess: g.value, square: sq, sign: N.cmp(sq, Y) };
      return { ok: true };
    },
    /* filled(): the number of rows, from the first, with an update */
    filled: function () {
      var k = 0;
      while (k < list.length && store.updates[k]) k += 1;
      return k;
    },
    /* param(n): the first n updates for the address, "-5,0.05,4.8" */
    param: function (n) {
      return store.updates.slice(0, n).map(function (u) { return u ? u.text : ""; }).join(",");
    },
    /* read(text): the updates of an address, in the order of the rows; stops at the first that does not read */
    read: function (text) {
      store.updates = list.map(function () { return null; });
      if (!text) return;
      String(text).split(",").slice(0, list.length).some(function (t, i) {
        return t.length > 24 || !store.set(i, t).ok;
      });
    },
    clear: function () { store.updates = list.map(function () { return null; }); }
  };

  P.icon = icon;
  P.mark = mark;
  P.numberHTML = numberHTML;
  P.store = store;
  B.people = P;
}(typeof window !== "undefined" ? window : this));
