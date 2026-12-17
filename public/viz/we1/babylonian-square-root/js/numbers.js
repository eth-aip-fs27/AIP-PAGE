/* numbers.js: the exact arithmetic of the page.

   Names: y is the area of the square (a positive integer), theta a guess of its side (a positive decimal). A
   decimal is an object { m: BigInt, e: Number }, the value m / 10^e. Every function returns it normalized (no
   trailing zeros after the point), so 6.857 x 6.857 is 47.018449 exactly. No floating-point number enters a result;
   toNumber() exists only for the drawing.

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

  /* units (a BigInt counting 10^-k) with exactly k decimals: fixed(68560n, 4) is "6.8560". */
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

  /* sqrtUnits(y, k): the square root of the integer y rounded half-up to k decimals, in units of 10^-k.
     With N = y 10^(2k) and r = isqrt(N): the root is r + 1/2 or more exactly when N - r^2 > r. */
  function sqrtUnits(y, k) {
    var N = BigInt(y) * pow10(2 * k), r = isqrt(N);
    return N - r * r > r ? r + 1n : r;
  }
  function sqrtRounded(y, k) { return fixed(sqrtUnits(y, k), k); }                       /* "6.856" */
  function sqrtTruncated(y, k) { return fixed(isqrt(BigInt(y) * pow10(2 * k)), k); }     /* "6.8556546004" */

  /* check(y, theta): one guess against y.
       square  theta x theta
       sign    -1 below y, 0 equal to y, 1 above y
       diff    the difference of the two areas, |y - theta x theta| */
  function check(y, theta) {
    var Y = fromInt(y), sq = square(theta);
    return { square: sq, sign: cmp(sq, Y), diff: abs(sub(Y, sq)) };
  }

  /* difference(y, theta): y - theta x theta with its sign: positive for a guess below y, negative above. */
  function difference(y, theta) { return sub(fromInt(y), square(theta)); }

  /* stepUnits(y, theta, places): the Babylonian step from theta, theta + (y - theta x theta) / (2 theta), which is
     (theta x theta + y) / (2 theta), rounded half-up to `places` decimals, in units of 10^-places (a BigInt).
     With theta = m / 10^e: (m^2 + y 10^(2e)) / (2 m 10^e). */
  function stepUnits(y, theta, places) {
    var Y = BigInt(y), m = theta.m, e = theta.e;
    var num = (m * m + Y * pow10(2 * e)) * pow10(places), den = 2n * m * pow10(e);
    return (2n * num + den) / (2n * den);
  }

  /* steps(y, theta, count): up to `count` further guesses after theta, each the step from the one before rounded
     to one decimal more than it: [{ value, text }], text with exactly that many decimals ("6.8560"). None after a
     guess whose square equals y; the list stops at such a guess. */
  function steps(y, theta, count) {
    var out = [], prev = theta, d = theta.e, Y = fromInt(y);
    if (cmp(square(theta), Y) === 0) return out;
    for (var k = 0; k < count; k++) {
      d += 1;
      var u = stepUnits(y, prev, d), v = ofUnits(u, d);
      out.push({ value: v, text: fixed(u, d) });
      prev = v;
      if (cmp(square(v), Y) === 0) break;
    }
    return out;
  }

  /* roundSig(a, digits): a rounded half away from zero to `digits` significant digits. */
  function roundSig(a, digits) {
    if (a.m === 0n) return { m: 0n, e: 0 };
    var m = absBig(a.m), drop = m.toString().length - digits;
    if (drop > 0) {
      var d = pow10(drop), q = m / d;
      if (2n * (m - q * d) >= d) q += 1n;
      m = q * d;
    }
    return norm(a.m < 0n ? -m : m, a.e);
  }

  /* sqrtMinus(y, theta, digits): the square root of y minus theta, rounded half away from zero to `digits`
     significant digits: the update that takes theta to the root. Exact: the root lies between r and r + 1 units
     of 10^-k (r = isqrt(y 10^(2k))); k grows until both ends round alike. For a perfect square y the root is r. */
  function sqrtMinus(y, theta, digits) {
    var Y = BigInt(y);
    if (isSquare(Y)) return roundSig(sub(fromInt(isqrt(Y)), theta), digits);
    for (var k = 24; k <= 3072; k *= 2) {
      var r = isqrt(Y * pow10(2 * k));
      var lo = roundSig(sub(ofUnits(r, k), theta), digits), hi = roundSig(sub(ofUnits(r + 1n, k), theta), digits);
      if (cmp(lo, hi) === 0) return lo;
    }
    throw new RangeError("sqrtMinus: no rounding found");
  }

  return {
    fromInt: fromInt, ofUnits: ofUnits, add: add, sub: sub, mul: mul, abs: abs, cmp: cmp,
    square: square, sign: sign,
    toString: toString, toSigned: toSigned, toNumber: toNumber, fixed: fixed,
    parse: parse, parseArea: parseArea,
    isqrt: isqrt, isSquare: isSquare, sqrtUnits: sqrtUnits, sqrtRounded: sqrtRounded, sqrtTruncated: sqrtTruncated,
    check: check, difference: difference, stepUnits: stepUnits, steps: steps, roundSig: roundSig, sqrtMinus: sqrtMinus
  };
}));
