/* 60-code.js: part 6, "Python" (key code, order 60). The live coding of the Babylonian part 4
   (../babylonian-square-root/js/scenes/40-code.js at commit aa181a7), with the lines of gradient descent.

   Gradient descent in Python, typed as in live coding. The part opens on an empty code area with a caret. Each Next
   types the next entry of LINES, one character after another: a leading empty line and the indentation at once, then
   the rest, a line in --motion-type at most and a character in --motion-key at most (css/theme.css). Next while a
   line is typing finishes it at once; Back removes the last entry. Without motion (motion=0, or the system asks for
   reduced motion) an entry appears whole. The last entry ends the page; "Start again" then empties the area. No
   output on the page. Keywords and numbers in colour (classes c-kw, c-num); their words tell them apart as well. Each
   line a block (c-line); an empty line half a line high (is-blank), so that the code fits the height larger.

   Address: beat=line&line=3 (the first three entries); line=0 is the empty area, line=13 the whole code.

   lines(settings) also loads in node (module.exports), for check.js. */
(function (root) {
  "use strict";

  /* lines(S): the code, one entry per Next, for the settings S (Lecture.settings, js/numbers.js): the canonical texts
     of x, y, start, eps and alpha. An empty line rides on the entry after it as a leading "\n". Plain ASCII. */
  function lines(S) {
    return [
      "x = " + S.x.text,
      "y = " + S.y.text,
      "\ndef L(theta):",
      "    return (y - theta * x) ** 2",
      "\ntheta = " + S.start.text,
      "eps = " + S.eps.text,
      "alpha = " + S.alpha.text,
      "\nfor step in range(15):",
      "    delta = L(theta + eps) - L(theta)",
      "    gradient = delta / eps",
      "    update = -alpha * gradient",
      "    theta = theta + update",
      "    print(theta)"
    ];
  }

  if (typeof module === "object" && module && module.exports) { module.exports = { lines: lines }; return; }

  var Lec = root.Lecture, doc = root.document;
  var LINES = lines(Lec.settings);

  var KEYWORDS = ("False None True and as assert async await break class continue def del elif else except finally " +
    "for from global if import in is lambda nonlocal not or pass raise return try while with yield").split(" ");
  /* One token: a comment, a string, a word, a number or one other character */
  var TOKEN = /(#.*)|("[^"\n]*"?|'[^'\n]*'?)|([A-Za-z_]\w*)|(\d+(?:\.\d*)?|\.\d+)|([\s\S])/g;

  var st = { n: 0, typed: -1, timer: 0 };   /* n: the entries shown; typed: the characters of the last one, while it types */
  var ui = {};

  /* The code's font loads with the page, so that the area has its size when the part first shows */
  if (doc.fonts && doc.fonts.load) doc.fonts.load("1em 'Latin Modern Mono'").catch(function () {});

  /* paint(el, text): the text into el, one span c-line per line (an empty line before the last: is-blank, half a line
     high), keywords and numbers in spans */
  function paint(el, text) {
    el.textContent = "";
    text.split("\n").forEach(function (line, i, all) {
      var row = doc.createElement("span"), m, plain = "";
      function flush() { if (plain) row.appendChild(doc.createTextNode(plain)); plain = ""; }
      row.className = line === "" && i < all.length - 1 ? "c-line is-blank" : "c-line";
      TOKEN.lastIndex = 0;
      while ((m = TOKEN.exec(line))) {
        var cls = m[3] && KEYWORDS.indexOf(m[3]) >= 0 ? "c-kw" : (m[4] ? "c-num" : "");
        if (!cls) { plain += m[0]; continue; }
        flush();
        var span = doc.createElement("span");
        span.className = cls;
        span.textContent = m[0];
        row.appendChild(span);
      }
      flush();
      el.appendChild(row);
    });
  }

  function chars(s) { return Array.from(s); }
  function typing() { return st.typed >= 0; }

  function render() {
    var out = LINES.slice(0, st.n);
    if (typing()) out[st.n - 1] = chars(LINES[st.n - 1]).slice(0, st.typed).join("");
    paint(ui.text, out.join("\n"));
    ui.text.lastChild.appendChild(ui.caret);   /* the caret after the last character */
    ui.area.classList.toggle("is-typing", typing());
  }

  function stop() {
    if (st.timer) root.clearTimeout(st.timer);
    st.timer = 0;
    st.typed = -1;
  }

  /* A duration of css/theme.css, in ms */
  function ms(name, dflt) {
    var m = /^\s*([\d.]+)\s*(ms|s)\s*$/.exec(root.getComputedStyle(ui.area).getPropertyValue(name) || "");
    return m ? parseFloat(m[1]) * (m[2] === "s" ? 1000 : 1) : dflt;
  }

  /* The area's height in em, plus 0.25, into --c-high: css/base.css keeps the area inside the height of the stage */
  function high() {
    var h = ui.area.getBoundingClientRect().height, fs = parseFloat(root.getComputedStyle(ui.area).fontSize);
    if (h > 0 && fs > 0) ui.area.style.setProperty("--c-high", (h / fs + 0.25).toFixed(3));
  }

  /* type(api): the last entry shown, typed one character per tick; its leading white space (an empty line, the
     indentation) at once */
  function type(api) {
    var line = chars(LINES[st.n - 1]), indent = /^\s*/.exec(LINES[st.n - 1])[0].length;
    var dt = Math.min(ms("--motion-key", 55), ms("--motion-type", 800) / Math.max(1, line.length - indent));
    function tick() {
      st.typed += 1;
      if (st.typed >= line.length) { stop(); render(); api.refresh(); return; }
      render();
      st.timer = root.setTimeout(tick, dt);
    }
    st.typed = indent;
    if (st.typed >= line.length) { stop(); render(); return; }
    render();
    st.timer = root.setTimeout(tick, dt);
  }

  Lec.scene({
    key: "code",
    order: 60,
    title: "Python",
    template: "tpl-code",

    build: function (sec) {
      ui.area = sec.querySelector(".c-area");
      ui.text = sec.querySelector(".c-text");
      ui.caret = sec.querySelector(".c-caret");
      paint(sec.querySelector(".c-sizer"), LINES.join("\n"));
      Lec.fit(ui.area, "--c-fit");
      high();
    },

    enter: function (api, how) {
      stop();
      if (how.from === "link" && how.params) {
        st.n = Math.min(LINES.length, Math.max(0, parseInt(how.params.get("line"), 10) || 0));
      } else st.n = how.from === "back" ? LINES.length : 0;
      render();
      high();
    },

    next: function (api) {
      if (typing()) { stop(); render(); return true; }   /* the entry typing now, whole */
      if (st.n >= LINES.length) return false;
      st.n += 1;
      if (api.motion(true)) type(api); else render();
      return true;
    },

    back: function () {
      if (st.n <= 0) return false;
      stop();
      st.n -= 1;
      render();
      return true;
    },

    leave: function () { stop(); render(); },

    restart: function () { stop(); st.n = 0; render(); },

    status: function () {
      var end = st.n >= LINES.length && !typing();
      return { atStart: st.n === 0, atEnd: end, restart: end };
    },

    params: function () { return { beat: "line", line: st.n }; }
  });
}(typeof window !== "undefined" ? window : this));
