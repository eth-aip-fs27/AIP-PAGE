/* 10-problem.js: part 1, "The new problem" (key problem, order 10).

   One centred column, three screens; a screen replaces the one before. Beats, one part per Next:
     before   screen 1: "Before: find theta with" over y = theta x theta
     same     "same as" y - theta x theta = 0
     new      screen 2: "New problem" and the story: at a market in Babylon, x gur of barley cost y shekels of silver
     ask      "What does 1 gur cost?"
     find     "Find theta with" over y = theta x x
     given    x = 2, y = 7 (the settings)
     eq       screen 3: y = theta x x
     eq0      "same as" y - theta x x = 0
     eqsq     "same as" (y - theta x x)^2 = 0
     lowest   "Find the theta where (y - theta x x)^2 is lowest."
   The texts: the template tpl-problem in index.html. Address: beat=before|same|new|ask|find|given|eq|eq0|eqsq|lowest;
   left out, before. The mechanics: Lecture.screens (js/engine.js). */
(function (root) {
  "use strict";

  root.Lecture.screens({
    key: "problem",
    order: 10,
    title: "The new problem",
    template: "tpl-problem",
    beats: [
      { name: "before", screen: 1 }, { name: "same", screen: 1 },
      { name: "new", screen: 2 }, { name: "ask", screen: 2 }, { name: "find", screen: 2 },
      { name: "given", screen: 2 },
      { name: "eq", screen: 3 }, { name: "eq0", screen: 3 }, { name: "eqsq", screen: 3 }, { name: "lowest", screen: 3 }
    ]
  });
}(window));
