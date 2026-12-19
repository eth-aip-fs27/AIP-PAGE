/* fullscreen.js: the Full screen button (AIP's rule Full screen, setup/style/PRINCIPLES.md, 1; 19 December 2026), as
   AINIT's Old Bessie (02_old_bessie/source/game/fullscreen.js). One press and the page fills the whole screen, with no
   address bar or tabs, in Safari and Chrome on an iPad and on a computer: the Fullscreen API on the whole page
   (requestFullscreen, else webkitRequestFullscreen). The button (#btn-full in index.html, left in the bar) stays
   hidden where the browser cannot do that (an iPhone, a frame that does not allow it), on screens under 561 px and
   while the page is full screen. The browser's own exit button, a swipe down on an iPad, or Escape leave full
   screen. */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement, btn = doc.getElementById("btn-full");
  var request = root.requestFullscreen || root.webkitRequestFullscreen;
  if (!btn || !request || !(doc.fullscreenEnabled || doc.webkitFullscreenEnabled)) return;

  var narrow = window.matchMedia ? window.matchMedia("(max-width: 560px)") : null;
  function isFull() { return !!(doc.fullscreenElement || doc.webkitFullscreenElement); }
  function sync() { btn.hidden = isFull() || !!(narrow && narrow.matches); }

  btn.addEventListener("click", function () {
    btn.blur();
    var p = request.call(root);
    if (p && typeof p.catch === "function") p.catch(function () { /* refused */ });
  });
  doc.addEventListener("fullscreenchange", sync);
  doc.addEventListener("webkitfullscreenchange", sync);
  if (narrow && narrow.addEventListener) narrow.addEventListener("change", sync);
  else if (narrow && narrow.addListener) narrow.addListener(sync);
  sync();
})();
