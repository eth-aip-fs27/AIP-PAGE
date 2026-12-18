/* numbers.js: the exact arithmetic of the page.

   Names: x and y the given numbers of y = theta x, theta a value of the unknown, L(theta) = (y - theta x)^2, eps the
   small step, alpha the jump size. A decimal is an object { m: BigInt, e: Number }, the value m / 10^e, e >= 0. Every
   function returns it normalized (no trailing zeros after the point), so L(1.001) is 24.980004 exactly. A fraction
   { n: BigInt, d: BigInt }, d > 0, holds a quotient without a finite decimal, such as y / x for y = 7, x = 3. No
   floating-point number enters a result; toNumber() and fracToNumber() exist only for the drawing.

   The settings of the address and the values derived from them (PLAN.md, "Settings in the address"): settings().

   Loads as a classic script in the browser (window.Lecture.num) and in node (module.exports). */
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module && module.exports) module.exports = api;
  else { root.Lecture = root.Lecture || {}; root.Lecture.num = api; }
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
  function neg(a) { return norm(-a.m, a.e); }
  function abs(a) { return { m: absBig(a.m), e: a.e }; }
  function cmp(a, b) {
    var e = Math.max(a.e, b.e), x = scaled(a, e), z = scaled(b, e);
    return x < z ? -1 : (x > z ? 1 : 0);
  }
  function square(a) { return mul(a, a); }

  /* The canonical text of a decimal: "24.980004", "49", "0.5", "-2". */
  function toString(a) {
    var s = absBig(a.m).toString();
    if (a.e > 0) {
      while (s.length <= a.e) s = "0" + s;
      s = s.slice(0, s.length - a.e) + "." + s.slice(s.length - a.e);
    }
    return (a.m < 0n ? "-" : "") + s;
  }
  function toNumber(a) { return parseFloat(toString(a)); }

  /* units (a BigInt counting 10^-k) with exactly k decimals: fixed(200n, 2) is "2.00". */
  function fixed(units, k) {
    var s = absBig(units).toString();
    if (k > 0) {
      while (s.length <= k) s = "0" + s;
      s = s.slice(0, s.length - k) + "." + s.slice(s.length - k);
    }
    return (units < 0n ? "-" : "") + s;
  }

  /* digits(t): the decimal written by t, digits with at most one decimal point or one decimal comma ("2,5"), no
     sign; null when t is no such number. */
  function digits(t) {
    if (t.indexOf(",") >= 0) {
      if (t.indexOf(".") >= 0 || t.indexOf(",") !== t.lastIndexOf(",")) return null;
      t = t.replace(",", ".");
    }
    if (!/^(\d+\.?\d*|\.\d+)$/.test(t)) return null;
    var dot = t.indexOf("."), ip = dot < 0 ? t : t.slice(0, dot), fp = dot < 0 ? "" : t.slice(dot + 1);
    return norm(BigInt((ip || "0") + fp), fp.length);
  }

  /* sign(a): -1, 0 or 1. toSigned(a): the text with its sign, "+16.004", "-19.996", "0". */
  function sign(a) { return a.m > 0n ? 1 : (a.m < 0n ? -1 : 0); }
  function toSigned(a) { return (a.m > 0n ? "+" : "") + toString(a); }

  /* The texts of the page: the minus sign U+2212 for the hyphen. minus("-19.996") is "\u221219.996". */
  function minus(text) { return String(text).replace(/^-/, "\u2212"); }
  function toText(a) { return minus(toString(a)); }
  function toSignedText(a) { return minus(toSigned(a)); }

  /* ofUnits(units, k): the decimal units x 10^-k, units a BigInt, k an integer (negative k: a multiple of 10^-k). */
  function ofUnits(units, k) { return k >= 0 ? norm(BigInt(units), k) : norm(BigInt(units) * pow10(-k), 0); }
  /* pow10Dec(k): 10^k as a decimal, k any integer. */
  function pow10Dec(k) { return ofUnits(1n, -k); }

  /* divPow10(a, k): a / 10^k, k any integer (a negative k multiplies). */
  function divPow10(a, k) { var e = a.e + k; return e >= 0 ? norm(a.m, e) : norm(a.m * pow10(-e), 0); }

  /* log10Exact(a): k when a is 10^k, else null. */
  function log10Exact(a) {
    if (a.m <= 0n || !/^10*$/.test(a.m.toString())) return null;
    return a.m.toString().length - 1 - a.e;
  }

  /* sigDigits(a): the significant digits of a, trailing zeros not counted: 2 for 0.05, 1 for 10000, 0 for 0. */
  function sigDigits(a) { return a.m === 0n ? 0 : absBig(a.m).toString().replace(/0+$/, "").length; }

  /* roundUnits(a, k): a rounded half away from zero to k decimals, in units of 10^-k (a BigInt). round(a, k): the
     decimal. toFixed(a, k): the text with exactly k decimals, "2.00" for 1.9998, "3.50" for 3.4983...; no "-0.00". */
  function roundUnits(a, k) {
    if (a.e <= k) return a.m * pow10(k - a.e);
    var d = pow10(a.e - k), m = absBig(a.m), q = m / d;
    if (2n * (m - q * d) >= d) q += 1n;
    return a.m < 0n ? -q : q;
  }
  function round(a, k) { return ofUnits(roundUnits(a, k), k); }
  function toFixed(a, k) { return fixed(roundUnits(a, k), k); }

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

  /* Fractions. frac(a, b): the quotient of two decimals, b not 0; a decimal as a fraction: toFrac(a). */
  function toFrac(a) { return a && typeof a.n === "bigint" ? a : { n: a.m, d: pow10(a.e) }; }
  function frac(a, b) {
    var n = a.m * pow10(b.e), d = b.m * pow10(a.e);
    if (d === 0n) throw new RangeError("frac: division by zero");
    return d < 0n ? { n: -n, d: -d } : { n: n, d: d };
  }
  function fracCmp(p, q) {
    p = toFrac(p); q = toFrac(q);
    var a = p.n * q.d, b = q.n * p.d;
    return a < b ? -1 : (a > b ? 1 : 0);
  }
  function fracToNumber(q) { q = toFrac(q); return Number(q.n) / Number(q.d); }
  function floorDiv(n, d) { var q = n / d; return (n % d !== 0n && (n < 0n) !== (d < 0n)) ? q - 1n : q; }
  function ceilDiv(n, d) { return -floorDiv(-n, d); }

  /* roundSigFrac(q, digits): the fraction q rounded half away from zero to `digits` significant digits, a decimal.
     2/7 of 15 is 4.2857...: 4.3 to 2 digits. */
  function roundSigFrac(q, digits) {
    q = toFrac(q);
    if (q.n === 0n) return { m: 0n, e: 0 };
    var a = absBig(q.n), d = q.d, lo = pow10(digits - 1), hi = pow10(digits);
    var p = digits - 1 - (a.toString().length - d.toString().length);
    function part(p) { return p >= 0 ? [a * pow10(p), d] : [a, d * pow10(-p)]; }   /* a 10^p / d */
    for (var guard = 0; guard < 8; guard++) {
      var s = part(p), t = s[0] / s[1];
      if (t < lo) p += 1; else if (t >= hi) p -= 1; else break;
    }
    var f = part(p), u = f[0] / f[1];
    if (2n * (f[0] - u * f[1]) >= f[1]) u += 1n;
    return ofUnits(q.n < 0n ? -u : u, p);
  }

  /* parse(text, lo, hi): a number as typed. Accepts "2", "-2", "+2", "2.5", "2,5", ".5", "5." and spaces around it;
     with lo and hi (decimals), only from lo to hi. Gives { ok: true, value, text } (text canonical: "2.5") or
     { ok: false, reason }, reason one of "empty", "format" (no number), "range". */
  function parse(text, lo, hi) {
    var t = String(text === undefined || text === null ? "" : text).trim();
    if (t === "") return { ok: false, reason: "empty" };
    var c = t.charAt(0), negative = c === "-" || c === "\u2212";
    if (negative || c === "+") t = t.slice(1);
    var v = digits(t);
    if (!v) return { ok: false, reason: "format" };
    if (negative) v = neg(v);
    if ((lo && cmp(v, lo) < 0) || (hi && cmp(v, hi) > 0)) return { ok: false, reason: "range" };
    return { ok: true, value: v, text: toString(v) };
  }

  /* L(x, y, theta) = (y - theta x)^2 */
  function L(x, y, theta) { return square(sub(y, mul(theta, x))); }

  /* probe(x, y, theta, eps): L at theta and at theta + eps, their difference Delta and the gradient Delta / eps
     (eps a power of 10). */
  function probe(x, y, theta, eps) {
    var k = log10Exact(eps);
    if (k === null) throw new RangeError("probe: eps must be a power of 10");
    var at = L(x, y, theta), after = L(x, y, add(theta, eps)), delta = sub(after, at);
    return { at: at, after: after, delta: delta, gradient: divPow10(delta, k) };
  }

  /* jump(x, y, theta, eps, alpha): the probe at theta, then update = -alpha x gradient, next = theta + update; tip,
     the tip of the gradient's arrow, theta + alpha x gradient (alpha units of theta per unit of gradient). */
  function jump(x, y, theta, eps, alpha) {
    var p = probe(x, y, theta, eps), step = mul(alpha, p.gradient);
    p.update = neg(step);
    p.next = sub(theta, step);
    p.tip = add(theta, step);
    return p;
  }

  /* run(x, y, start, eps, alpha, n): theta before each of n jumps and after the last: n + 1 decimals. */
  function run(x, y, start, eps, alpha, n) {
    var out = [start];
    for (var k = 0; k < n; k++) out.push(jump(x, y, out[k], eps, alpha).next);
    return out;
  }

  /* descent(s, n): the numbers of part 5 for the settings s (x, y, start, eps, alpha, places, as settings() gives
     them): the probe and the first jump at the start, as jump() (at, after, delta, gradient, update, next, tip), with
     theta (the start) and thetaEps (start + eps); arrows, the gradient's arrow at the start and at each place,
     [{ theta, L, gradient, tip }]; run, the n jumps from the start (n + 1 decimals, as run()). x = 2, y = 7: 25,
     24.980004, -0.019996, -19.996, 0.9998, 1.9998; the arrows from 1, 3, 5.5 to 0.0002, 2.8002, 6.3002. */
  function descent(s, n) {
    var p = jump(s.x, s.y, s.start, s.eps, s.alpha);
    p.theta = s.start;
    p.thetaEps = add(s.start, s.eps);
    p.arrows = [s.start].concat(s.places).map(function (t) {
      var j = jump(s.x, s.y, t, s.eps, s.alpha);
      return { theta: t, L: j.at, gradient: j.gradient, tip: j.tip };
    });
    p.run = run(s.x, s.y, s.start, s.eps, s.alpha, n);
    return p;
  }

  /* niceCeil(a): the smallest c 10^k at least a, c in 1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8; a > 0.
     49: 50; 169: 200; 121: 150; 2025: 2500. */
  var NICE = [10n, 12n, 15n, 20n, 25n, 30n, 40n, 50n, 60n, 80n];   /* in tenths */
  function niceCeil(a) {
    if (a.m <= 0n) throw new RangeError("niceCeil: a positive number");
    var k = a.m.toString().length - 1 - a.e;   /* 10^k <= a < 10^(k+1) */
    for (var i = 0; i < NICE.length; i++) {
      var c = ofUnits(NICE[i], 1 - k);
      if (cmp(c, a) >= 0) return c;
    }
    return pow10Dec(k + 1);
  }

  /* ticks(lo, hi, most, within): the ticks of an axis from lo to hi (decimals or fractions), steps of 1, 2, 2.5 or
     5 x 10^k; the smallest step that gives at most `most` ticks. within false: the axis goes out to the next tick at
     each end (theta); within true: the ticks inside lo to hi (L). Gives { step, list } (decimals). */
  var STEPS = [10n, 20n, 25n, 50n];   /* in tenths */
  function ticks(lo, hi, most, within) {
    var a = toFrac(lo), b = toFrac(hi), r = fracToNumber(b) - fracToNumber(a);
    if (!(r > 0)) throw new RangeError("ticks: hi must be above lo");
    var k0 = Math.floor(Math.log10(r)) - 2;
    for (var g = 0; g < 400; g++) {
      var s = ofUnits(STEPS[g % 4], 1 - (k0 + Math.floor(g / 4)));   /* the step, STEPS[g % 4] x 10^(k - 1) */
      var sa = { n: a.n * pow10(s.e), d: a.d * s.m }, sb = { n: b.n * pow10(s.e), d: b.d * s.m };   /* lo / s, hi / s */
      var i0 = within ? ceilDiv(sa.n, sa.d) : floorDiv(sa.n, sa.d), i1 = within ? floorDiv(sb.n, sb.d) : ceilDiv(sb.n, sb.d);
      if (i1 - i0 + 1n <= BigInt(most)) {
        var list = [];
        for (var i = i0; i <= i1; i++) list.push(mul(fromInt(i), s));
        return { step: s, list: list };
      }
    }
    throw new RangeError("ticks: no step found");
  }

  /* view(x, y, extra): the view of the plot. theta from min(0, extra) to max(2 y/x, extra), out to the next tick
     (at most 11 ticks); L from 0 to the nice ceiling of L at the larger end (4 to 6 ticks). extra: decimals, the
     guesses of part 3, or none. Gives { lo, hi, step, ticks, top, lStep, lTicks }. x = 2, y = 7: theta 0 to 7 by 1,
     L 0 to 50 by 10. */
  function view(x, y, extra) {
    var lo = { n: 0n, d: 1n }, hi = frac(mul(fromInt(2), y), x);
    (extra || []).forEach(function (g) {
      if (fracCmp(g, lo) < 0) lo = toFrac(g);
      if (fracCmp(g, hi) > 0) hi = toFrac(g);
    });
    var t = ticks(lo, hi, 11, false), a = t.list[0], b = t.list[t.list.length - 1];
    var la = L(x, y, a), lb = L(x, y, b), top = niceCeil(cmp(la, lb) >= 0 ? la : lb), u = ticks(fromInt(0), top, 6, true);
    return { lo: a, hi: b, step: t.step, ticks: t.list, top: top, lStep: u.step, lTicks: u.list };
  }

  /* five(x, y, v): the five points of part 3 in the view v: theta = lo + (k + 1/4)(hi - lo)/5, k = 0 to 4, each with
     its L. The default view: 0.35, 1.75, 3.15, 4.55, 5.95 (none on y/x = 3.5). */
  function five(x, y, v) {
    var w = sub(v.hi, v.lo), out = [];
    for (var k = 0; k < 5; k++) {
      var t = add(v.lo, mul(w, ofUnits(BigInt(5 * (4 * k + 1)), 2)));   /* (4k + 1) / 20 = (4k + 1) x 0.05 */
      out.push({ theta: t, L: L(x, y, t) });
    }
    return out;
  }

  /* grid(x, y, v, n): the fill of part 3, n points over the view v: theta = lo + (j + 1/2)(hi - lo)/n, j = 0 to n - 1,
     each with its L. n a power of 2 (16, 32, 64, 128): (2j + 1)/(2n) is then a finite decimal, 5^k / 10^k for 2n = 2^k.
     The default view, n = 16: 0.21875 to 6.78125. */
  function grid(x, y, v, n) {
    var k = Math.round(Math.log2(2 * n));
    if (!(n >= 1) || Math.pow(2, k) !== 2 * n) throw new RangeError("grid: n must be a power of 2");
    var w = sub(v.hi, v.lo), five = 5n ** BigInt(k), out = [];
    for (var j = 0; j < n; j++) {
      var t = add(v.lo, mul(w, ofUnits(BigInt(2 * j + 1) * five, k)));
      out.push({ theta: t, L: L(x, y, t) });
    }
    return out;
  }

  /* toGroupedText(a): the text of a number outside formulas (tick labels): the minus U+2212, and from five digits
     before the point on, those digits in groups of three with thin spaces (U+2009): "40\u2009000", "\u22122". */
  function toGroupedText(a) {
    var s = toString(abs(a)), dot = s.indexOf("."), ip = dot < 0 ? s : s.slice(0, dot), fp = dot < 0 ? "" : s.slice(dot);
    if (ip.length > 4) ip = ip.replace(/\B(?=(\d{3})+(?!\d))/g, "\u2009");
    return (a.m < 0n ? "\u2212" : "") + ip + fp;
  }

  /* places(x, y): the other two places of part 5, 6/7 and 11/7 of y/x to 2 significant digits: 3 and 5.5. */
  function places(x, y) {
    var d = mul(fromInt(7), x);
    return [roundSigFrac(frac(mul(fromInt(6), y), d), 2), roundSigFrac(frac(mul(fromInt(11), y), d), 2)];
  }

  /* zoom(width, eps): the zoom of the probe, the power of 10 nearest to 0.15 x width / eps on a log scale (a
     decimal). Width 7, eps 0.001: 1050, so 1000. Width 30: 4500, so 10000. */
  function zoom(width, eps) {
    var v = divPow10(mul(ofUnits(15n, 2), width), log10Exact(eps));
    var k = v.m.toString().length - 1 - v.e;   /* 10^k <= v < 10^(k+1) */
    return pow10Dec(cmp(square(v), pow10Dec(2 * k + 1)) >= 0 ? k + 1 : k);
  }

  /* settings(params): the settings of the address (params: URLSearchParams, or any object with get(name) giving a
     string or null), read once; a value outside its rule falls back to the default.
       x, y    a positive decimal, at most 6 significant digits, at most 10000; default 2 and 7
       start   a decimal from 0 to 2 y/x, at most 6 significant digits; default 2/7 of y/x to 2 significant digits
       eps     0.1, 0.01, 0.001 or 0.0001; default 0.001
       alpha   a positive decimal below 1 / x^2; default 0.2 / x^2 to 1 significant digit
     Derived: star (y/x, a fraction), view (the default view, as view()), five (as five(), in the default view),
     places (as places()), zoom (as zoom(), for the width of the default view). Each decimal of the result carries
     its canonical text: settings(p).x.text is "2". */
  var EPS = [ofUnits(1n, 1), ofUnits(1n, 2), ofUnits(1n, 3), ofUnits(1n, 4)];
  function named(a) { return { m: a.m, e: a.e, text: toString(a) }; }
  function settings(params) {
    function read(name, ok) {
      var t = params && typeof params.get === "function" ? params.get(name) : null;
      if (t === null || t === undefined) return null;
      var p = parse(t);
      return p.ok && ok(p.value) ? p.value : null;
    }
    var MAX = fromInt(10000), ONE = fromInt(1), TWO = fromInt(2);
    function given(v) { return v.m > 0n && sigDigits(v) <= 6 && cmp(v, MAX) <= 0; }
    var x = read("x", given) || fromInt(2);
    var y = read("y", given) || fromInt(7);
    var start = read("start", function (v) {
      return v.m >= 0n && sigDigits(v) <= 6 && cmp(mul(v, x), mul(TWO, y)) <= 0;
    }) || roundSigFrac(frac(mul(TWO, y), mul(fromInt(7), x)), 2);
    var eps = read("eps", function (v) { return EPS.some(function (e) { return cmp(v, e) === 0; }); }) || EPS[2];
    var alpha = read("alpha", function (v) { return v.m > 0n && cmp(mul(v, square(x)), ONE) < 0; }) ||
      roundSigFrac(frac(ofUnits(2n, 1), square(x)), 1);
    var v = view(x, y, []);
    return {
      x: named(x), y: named(y), start: named(start), eps: named(eps), alpha: named(alpha),
      star: frac(y, x),
      view: {
        lo: named(v.lo), hi: named(v.hi), step: named(v.step), ticks: v.ticks.map(named),
        top: named(v.top), lStep: named(v.lStep), lTicks: v.lTicks.map(named)
      },
      five: five(x, y, v).map(function (p) { return { theta: named(p.theta), L: named(p.L) }; }),
      places: places(x, y).map(named),
      zoom: named(zoom(sub(v.hi, v.lo), eps))
    };
  }

  return {
    fromInt: fromInt, ofUnits: ofUnits, pow10Dec: pow10Dec, add: add, sub: sub, mul: mul, neg: neg, abs: abs,
    cmp: cmp, square: square, sign: sign, divPow10: divPow10, log10Exact: log10Exact, sigDigits: sigDigits,
    toString: toString, toSigned: toSigned, toNumber: toNumber, fixed: fixed, minus: minus, toText: toText,
    toSignedText: toSignedText, roundUnits: roundUnits, round: round, toFixed: toFixed, roundSig: roundSig,
    toFrac: toFrac, frac: frac, fracCmp: fracCmp, fracToNumber: fracToNumber, roundSigFrac: roundSigFrac,
    parse: parse, L: L, probe: probe, jump: jump, run: run, descent: descent, niceCeil: niceCeil, ticks: ticks, view: view,
    five: five, grid: grid, toGroupedText: toGroupedText, places: places, zoom: zoom, settings: settings
  };
}));
