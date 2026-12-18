/* 20-plan.js: part 2, "The plan" (key plan, order 20).

   One centred column, two screens. Beats, one per Next:
     loop       screen 1: "As before:" over a card: theta = a guess / repeat: / (indented) theta = theta + update
     question   screen 2: "How do we come up with the update?" alone
   The texts: the template tpl-plan in index.html. Address: beat=loop|question; left out, loop. The mechanics:
   Lecture.screens (js/engine.js). */
(function (root) {
  "use strict";

  root.Lecture.screens({
    key: "plan",
    order: 20,
    title: "The plan",
    template: "tpl-plan",
    beats: [{ name: "loop", screen: 1 }, { name: "question", screen: 2 }]
  });
}(window));
