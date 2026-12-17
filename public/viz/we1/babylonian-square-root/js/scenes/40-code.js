/* 40-code.js: part 4, "Python" (key code, order 40).

   The update in Python, typed as in live coding. The part opens on an empty code area with a caret. Each Next types
   the next line of LINES, one character after another: the indentation at once, then the rest, a line in
   --motion-type at most and a character in --motion-key at most (css/theme.css). Next while a line is typing
   finishes it at once; Back removes the last line. Without motion (motion=0, or the system asks for reduced motion)
   a line appears whole. The last line ends the page; "Start again" then empties the area.
   Keywords and numbers in colour (classes c-kw, c-num); their words tell them apart as well.

   Address: beat=line&line=3 (the first three lines); line=0 is the empty area. The name n is taken: engine.js reads
   n as y. */
(function (root) {
  "use strict";

  var B = root.Babylon, doc = root.document;

  /* The code, one line per Next: edit the lines here. Plain ASCII. The first line takes y from the page (47 unless
     the address gives another y). */
  var LINES = [
    "y = " + B.settings.y,
    "theta = 7",
    "for step in range(5):",
    "    update = y - theta * theta",
    "    theta = theta + update",
    "    print(theta)"
  ];

  var KEYWORDS = ("False None True and as assert async await break class continue def del elif else except finally " +
    "for from global if import in is lambda nonlocal not or pass raise return try while with yield").split(" ");
  /* One token: a comment, a string, a word, a number or one other character */
  var TOKEN = /(#.*)|("[^"\n]*"?|'[^'\n]*'?)|([A-Za-z_]\w*)|(\d+(?:\.\d*)?|\.\d+)|([\s\S])/g;

  var st = { n: 0, typed: -1, timer: 0 };   /* n: the lines shown; typed: the characters of the last one, while it types */
  var ui = {};

  /* The code's font loads with the page, so that the area has its size when the part first shows */
  if (doc.fonts && doc.fonts.load) doc.fonts.load("1em 'Latin Modern Mono'").catch(function () {});

  /* paint(el, text): the text into el, keywords and numbers in spans */
  function paint(el, text) {
    var m, plain = "";
    function flush() { if (plain) el.appendChild(doc.createTextNode(plain)); plain = ""; }
    el.textContent = "";
    TOKEN.lastIndex = 0;
    while ((m = TOKEN.exec(text))) {
      var cls = m[3] && KEYWORDS.indexOf(m[3]) >= 0 ? "c-kw" : (m[4] ? "c-num" : "");
      if (!cls) { plain += m[0]; continue; }
      flush();
      var span = doc.createElement("span");
      span.className = cls;
      span.textContent = m[0];
      el.appendChild(span);
    }
    flush();
  }

  function chars(s) { return Array.from(s); }
  function typing() { return st.typed >= 0; }

  function render() {
    var out = LINES.slice(0, st.n);
    if (typing()) out[st.n - 1] = chars(LINES[st.n - 1]).slice(0, st.typed).join("");
    paint(ui.text, out.join("\n"));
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

  /* type(api): the last line shown, typed one character per tick */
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

  B.scene({
    key: "code",
    order: 40,
    title: "Python",
    template: "tpl-code",

    build: function (sec) {
      ui.area = sec.querySelector(".c-area");
      ui.text = sec.querySelector(".c-text");
      paint(sec.querySelector(".c-sizer"), LINES.join("\n"));
      B.fit(ui.area, "--c-fit");
    },

    enter: function (api, how) {
      stop();
      if (how.from === "link" && how.params) {
        st.n = Math.min(LINES.length, Math.max(0, parseInt(how.params.get("line"), 10) || 0));
      } else st.n = how.from === "back" ? LINES.length : 0;
      render();
    },

    next: function (api) {
      if (typing()) { stop(); render(); return true; }   /* the line typing now, whole */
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
}(window));
