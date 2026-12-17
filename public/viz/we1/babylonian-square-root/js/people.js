/* people.js: the people of scene 2 and of the lecture (Babylon.people).

   Five people (ten with people=10 in the address) guess theta, the side of the square of area y. Their guesses lie
   around the square root of y: very close, one just below and one just above (two significant digits); far below;
   far above; in between. Ten add the pair closer still (three significant digits), one very far below, one far
   above and one more in between. For y = 47: 12, 6.8, 2, 6.9, 5, then 6.86, 1, 10, 6.85, 8. Another y gets the
   same spread from the same rules.

   Each guess comes with its ideal update, the square root of y minus theta to three significant digits (12: -5.14,
   2: +4.86), with theta x theta (12: 144) and with y - theta x theta (12: -97), which the lecture compares with it.

   theta*, the ideal guess of the lecture: the square root of y with the fewest decimals with which theta* - theta, to
   three significant digits, is the ideal update of every person shown. y = 47: 6.8557 for five people, 6.8556546 for
   ten (with 5 or 6 decimals 6.9 or 6.85 would round otherwise).

   Pure part, in the browser and in node (check.js): PEOPLE, guesses(y, count), thetaStar(y, list), table(y, count).
   Browser part: icon(look), the drawing of a person; numberHTML(text), signedHTML(value), alignColumn(cells); list,
   the people of this page. The JS sets classes only: colours and fonts come from css/theme.css. */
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
  var IDEAL_DIGITS = 3;   /* significant digits of the ideal update */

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

  /* guesses(y, count): the first `count` people: { name, look, value, text, ideal, square, diff }, ideal the square
     root of y minus theta (IDEAL_DIGITS significant digits), square theta x theta, diff y - theta x theta. */
  function guesses(y, count) {
    return PEOPLE.slice(0, count).map(function (p) {
      var v = p.near ? near(y, p.near, p.digits) : far(y, p.f);
      return { name: p.name, look: p.look, value: v, text: N.toString(v),
        ideal: N.sqrtMinus(y, v, IDEAL_DIGITS), square: N.square(v), diff: N.difference(y, v) };
    });
  }

  /* thetaStar(y, list): the square root of y rounded half-up to the fewest decimals d with which theta* - theta,
     rounded to IDEAL_DIGITS significant digits as the ideal update is, equals the ideal update of every person in
     list: { value, text, decimals }. Exact; d from 0 up. */
  var MAX_DECIMALS = 400;
  function thetaStar(y, list) {
    for (var d = 0; d <= MAX_DECIMALS; d++) {
      var u = N.sqrtUnits(y, d), v = N.ofUnits(u, d);
      if (list.every(function (p) { return N.cmp(N.roundSig(N.sub(v, p.value), IDEAL_DIGITS), p.ideal) === 0; })) {
        return { value: v, text: N.fixed(u, d), decimals: d };
      }
    }
    throw new RangeError("people.js: no theta* with at most " + MAX_DECIMALS + " decimals");
  }

  /* table(y, count): the table of the lecture: { star, rows }, star theta* (thetaStar), rows the first `count` people
     sorted by their guess. */
  function table(y, count) {
    var list = guesses(y, count);
    return { star: thetaStar(y, list), rows: list.slice().sort(function (a, b) { return N.cmp(a.value, b.value); }) };
  }

  var P = { PEOPLE: PEOPLE, IDEAL_DIGITS: IDEAL_DIGITS, guesses: guesses, near: near, far: far, thetaStar: thetaStar,
    table: table };
  if (isNode) { module.exports = P; return; }

  /* The browser part: drawings and the people of this page. */
  var B = root.Babylon, doc = root.document, SVGNS = "http://www.w3.org/2000/svg", uid = 0;

  function svgEl(name, attrs, cls) {
    var e = doc.createElementNS(SVGNS, name);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (cls) e.setAttribute("class", cls);
    return e;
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
    var id = "person-clip-" + (++uid);
    var svg = svgEl("svg", { viewBox: "0 0 40 40", "aria-hidden": "true", focusable: "false" }, "person");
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

  /* numberHTML(text): a number split at its point, so that a column lines up its points:
     <span class="num n"><span class="n-int">12</span><span class="n-frac">.5</span></span> */
  function numberHTML(text) {
    var t = String(text), dot = t.indexOf(".");
    var ip = dot < 0 ? t : t.slice(0, dot), fp = dot < 0 ? "" : t.slice(dot);
    return '<span class="num n"><span class="n-int">' + ip + '</span><span class="n-frac">' + fp + "</span></span>";
  }

  /* signedHTML(value): a decimal with its sign, + or the minus sign U+2212 */
  function signedHTML(value) {
    return numberHTML(N.toSigned(value).replace("-", "\u2212"));
  }

  /* alignColumn(cells): the cells of one column line up at the point. The part before the point takes the width of
     the longest: its digits in ch (the figures are tabular), its sign in em (+ and the minus sign are 0.72 em wide in
     STIX Two Text; a narrower sign of another font leaves the column aligned). */
  function alignColumn(cells) {
    var digits = 0, signed = false;
    cells.forEach(function (c) {
      var ip = c.querySelector(".n-int"), t = ip ? ip.textContent : "", sg = /^[+\u2212-]/.test(t);
      signed = signed || sg;
      digits = Math.max(digits, t.length - (sg ? 1 : 0));
    });
    var w = signed ? "calc(" + digits + "ch + 0.72em)" : digits + "ch";
    cells.forEach(function (c) { c.style.setProperty("--int", w); });
  }

  /* A person in a table cell: the drawing and the name */
  function personCell(p) {
    var th = doc.createElement("th"), who = doc.createElement("span"), name = doc.createElement("span");
    th.className = "u-person";
    th.setAttribute("scope", "row");
    who.className = "u-who";
    who.appendChild(icon(p.look));
    name.className = "u-name";
    name.textContent = p.name;
    who.appendChild(name);
    th.appendChild(who);
    return th;
  }

  P.icon = icon;
  P.numberHTML = numberHTML;
  P.signedHTML = signedHTML;
  P.personCell = personCell;
  P.alignColumn = alignColumn;
  P.list = P.guesses(B.settings.y, B.settings.people);
  B.people = P;
}(typeof window !== "undefined" ? window : this));
