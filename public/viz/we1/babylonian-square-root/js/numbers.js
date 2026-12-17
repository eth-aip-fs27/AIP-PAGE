/* numbers.js: the exact arithmetic of the page.

   Names: y is the area of the square (a positive integer), theta a guess of its side (a positive decimal), an
   update the number added to theta (a decimal with a sign). A decimal is an object { m: BigInt, e: Number }, the
   value m / 10^e. Every function returns it normalized
   (no trailing zeros after the point), so 6.857 x 6.857 is 47.018449 exactly. No floating-point number enters a
   result; toNumber() exists only for the drawing.

   Loads as a classic script in the browser (window.Babylon.num) and in node (module.exports). */
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module && module.exports) module.exports = api;
  else { root.Babylon = root.Babylon || {}; root.Babylon.num = api; }
}(typeof window !== "undefined" ? window : this, function () {
  "use strict";

  function pow10(k) { return 10n ** BigInt(k); }
  function absBig(m) { return m < 0n ? -m : m; }

  function norm(m, e) {
    while (e > 0 && m % 10n === 0n) { m /= 10n; e -= 1; }
    if (m === 0n) e = 0;
    return { m: m, e: e };
  }

  /* An integer (Number, BigInt or a string of digits) as a decimal. */
  function fromInt(i) { return norm(BigInt(i), 0); }

  function scaled(a, e) { return a.m * pow10(e - a.e); }   /* a.m at the scale 10^-e, e >= a.e */
  function add(a, b) { var e = Math.max(a.e, b.e); return norm(scaled(a, e) + scaled(b, e), e); }
  function sub(a, b) { var e = Math.max(a.e, b.e); return norm(scaled(a, e) - scaled(b, e), e); }
  function mul(a, b) { return norm(a.m * b.m, a.e + b.e); }
  function half(a) { return norm(a.m * 5n, a.e + 1); }
  function abs(a) { return { m: absBig(a.m), e: a.e }; }
  function cmp(a, b) {
    var e = Math.max(a.e, b.e), x = scaled(a, e), z = scaled(b, e);
    return x < z ? -1 : (x > z ? 1 : 0);
  }
  function square(theta) { return mul(theta, theta); }

  /* The canonical text of a decimal: "47.018449", "49", "0.5", "-2". */
  function toString(a) {
    var s = absBig(a.m).toString();
    if (a.e > 0) {
      while (s.length <= a.e) s = "0" + s;
      s = s.slice(0, s.length - a.e) + "." + s.slice(s.length - a.e);
    }
    return (a.m < 0n ? "-" : "") + s;
  }
  function toNumber(a) { return parseFloat(toString(a)); }

  /* units (a BigInt counting 10^-k) with exactly k decimals: fixed(9950n, 3) is "9.950". */
  function fixed(units, k) {
    var s = absBig(units).toString();
    if (k > 0) {
      while (s.length <= k) s = "0" + s;
      s = s.slice(0, s.length - k) + "." + s.slice(s.length - k);
    }
    return (units < 0n ? "-" : "") + s;
  }

  /* digits(t): the decimal written by t, digits with at most one decimal point or one decimal comma ("6,856"),
     no sign; null when t is no such number. */
  function digits(t) {
    if (t.indexOf(",") >= 0) {
      if (t.indexOf(".") >= 0 || t.indexOf(",") !== t.lastIndexOf(",")) return null;
      t = t.replace(",", ".");
    }
    if (!/^(\d+\.?\d*|\.\d+)$/.test(t)) return null;
    var dot = t.indexOf("."), ip = dot < 0 ? t : t.slice(0, dot), fp = dot < 0 ? "" : t.slice(dot + 1);
    return norm(BigInt((ip || "0") + fp), fp.length);
  }

  /* parse(text): a guess as typed. Accepts "7", "6.856", "6,856", ".5", "5.", "+7" and spaces around it.
     Gives { ok: true, value, text } (text canonical: "6.856") or { ok: false, reason }, reason one of
     "empty", "format" (no number), "zero", "negative". */
  function parse(text) {
    var t = String(text === undefined || text === null ? "" : text).trim();
    if (t === "") return { ok: false, reason: "empty" };
    var neg = false;
    if (t.charAt(0) === "+" || t.charAt(0) === "-") { neg = t.charAt(0) === "-"; t = t.slice(1); }
    var v = digits(t);
    if (!v) return { ok: false, reason: "format" };
    if (v.m === 0n) return { ok: false, reason: "zero" };
    if (neg) return { ok: false, reason: "negative" };
    return { ok: true, value: v, text: toString(v) };
  }

  /* parseSigned(text): an update as typed, a number with or without a sign. Accepts "-0.5", "0,25", "+1", "0",
     the minus sign U+2212 as "-", and spaces around the number and after its sign. Gives { ok: true, value, text }
     (text canonical, without "+": "-0.5", "0.25", "1", "0") or { ok: false, reason }, reason "empty" or
     "format" (no number). */
  function parseSigned(text) {
    var t = String(text === undefined || text === null ? "" : text).trim();
    if (t === "") return { ok: false, reason: "empty" };
    var c = t.charAt(0), neg = c === "-" || c === "\u2212";
    if (neg || c === "+") t = t.slice(1).trim();
    var v = digits(t);
    if (!v) return { ok: false, reason: "format" };
    if (neg) v = norm(-v.m, v.e);
    return { ok: true, value: v, text: toString(v) };
  }

  /* sign(a): -1, 0 or 1. toSigned(a): the text with its sign, "+5", "-0.04", "0". */
  function sign(a) { return a.m > 0n ? 1 : (a.m < 0n ? -1 : 0); }
  function toSigned(a) { return (a.m > 0n ? "+" : "") + toString(a); }

  /* ofUnits(units, k): the decimal units x 10^-k, units a BigInt, k an integer (negative k: a multiple of 10^-k). */
  function ofUnits(units, k) { return k >= 0 ? norm(BigInt(units), k) : norm(BigInt(units) * pow10(-k), 0); }

  /* parseArea(text): y from the address, a positive integer of at most 12 digits; null otherwise. */
  function parseArea(text) {
    var t = String(text === undefined || text === null ? "" : text).trim();
    if (!/^\d{1,12}$/.test(t)) return null;
    var y = BigInt(t);
    return y > 0n ? y : null;
  }

  /* isqrt(N): the integer square root, floor(sqrt(N)), of a BigInt N >= 0 (Newton's method from above). */
  function isqrt(N) {
    N = BigInt(N);
    if (N < 0n) throw new RangeError("isqrt of a negative number");
    if (N < 2n) return N;
    var x = 1n << BigInt(Math.ceil(N.toString(2).length / 2));
    for (;;) {
      var z = (x + N / x) >> 1n;
      if (z >= x) return x;
      x = z;
    }
  }
  function isSquare(y) { var Y = BigInt(y), r = isqrt(Y); return r * r === Y; }

  /* roundUnits(a, k): a >= 0 rounded half-up to k decimals, in units of 10^-k (a BigInt). */
  function roundUnits(a, k) {
    if (a.e <= k) return a.m * pow10(k - a.e);
    var d = pow10(a.e - k), q = a.m / d, r = a.m - q * d;
    return 2n * r >= d ? q + 1n : q;
  }
  /* sqrtUnits(y, k): the square root of the integer y rounded half-up to k decimals, in units of 10^-k.
     With N = y 10^(2k) and r = isqrt(N): the root is r + 1/2 or more exactly when N - r^2 > r. */
  function sqrtUnits(y, k) {
    var N = BigInt(y) * pow10(2 * k), r = isqrt(N);
    return N - r * r > r ? r + 1n : r;
  }
  function sqrtRounded(y, k) { return fixed(sqrtUnits(y, k), k); }                       /* "6.856" */
  function sqrtTruncated(y, k) { return fixed(isqrt(BigInt(y) * pow10(2 * k)), k); }     /* "6.8556546004" */
  function rounded(a, k) { return fixed(roundUnits(a, k), k); }

  /* isDone(y, theta, k): the stopping rule. y a perfect square: theta x theta equals y exactly. Otherwise:
     theta and the square root of y, both rounded half-up to k decimals, are equal. */
  function isDone(y, theta, k) {
    if (isSquare(y)) return cmp(square(theta), fromInt(y)) === 0;
    return roundUnits(theta, k) === sqrtUnits(y, k);
  }

  /* check(y, theta, k): one guess against y.
       square  theta x theta
       sign    -1 below y, 0 equal to y, 1 above y
       diff    the difference of the two areas, |y - theta x theta|
       strip   the area of one of the two strips, diff / 2
       done    the stopping rule */
  function check(y, theta, k) {
    var Y = fromInt(y), sq = square(theta), diff = abs(sub(Y, sq));
    return { square: sq, sign: cmp(sq, Y), diff: diff, strip: half(diff), done: isDone(y, theta, k) };
  }

  /* difference(y, theta): y - theta x theta with its sign: positive for a guess below y, negative above. */
  function difference(y, theta) { return sub(fromInt(y), square(theta)); }

  /* stripWidth(y, theta, places): the width of one strip, diff / (2 theta), rounded half-up to `places`
     decimals, as text with exactly that many decimals. */
  function stripWidth(y, theta, places) {
    var d = abs(sub(fromInt(y), square(theta)));
    var num = d.m * pow10(theta.e + places), den = 2n * theta.m * pow10(d.e);
    var q = num / den, r = num - q * den;
    return fixed(2n * r >= den ? q + 1n : q, places);
  }

  return {
    fromInt: fromInt, ofUnits: ofUnits, add: add, sub: sub, mul: mul, half: half, abs: abs, cmp: cmp,
    square: square, sign: sign,
    toString: toString, toSigned: toSigned, toNumber: toNumber, fixed: fixed,
    parse: parse, parseSigned: parseSigned, parseArea: parseArea,
    isqrt: isqrt, isSquare: isSquare,
    roundUnits: roundUnits, sqrtUnits: sqrtUnits, sqrtRounded: sqrtRounded, sqrtTruncated: sqrtTruncated,
    rounded: rounded, isDone: isDone, check: check, difference: difference, stripWidth: stripWidth
  };
}));
