(function () {
  var grid = document.querySelector("body[data-page='countries'] .country-grid");
  if (!grid) return;
  var cards = Array.prototype.slice.call(grid.children);
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (cards.length <= 3 || reduce) return;

  var stage = document.createElement("div");
  stage.className = "country-scroll";
  var sticky = document.createElement("div");
  sticky.className = "country-sticky";
  var note = document.createElement("p");
  note.className = "country-scroll-note";
  grid.parentNode.insertBefore(stage, grid);
  sticky.appendChild(note);
  sticky.appendChild(grid);
  stage.appendChild(sticky);

  var gap = 17;
  var metrics = { visible: 3, card: 0 };

  function measure() {
    var noteHeight = note.offsetHeight + 14;
    var room = Math.max(300, window.innerHeight - 88 - noteHeight - 16);
    var visible = 3;
    var card = Math.floor((room - gap * (visible - 1)) / visible);
    card = Math.max(96, Math.min(card, 220));
    cards.forEach(function (cardEl) {
      cardEl.style.flex = "0 0 " + card + "px";
      cardEl.style.width = "100%";
      cardEl.style.height = card + "px";
    });
    metrics = { visible: visible, card: card };
    var windowHeight = noteHeight + visible * card + gap * (visible - 1);
    sticky.style.height = Math.round(windowHeight) + "px";
    var steps = Math.max(1, cards.length - visible);
    stage.style.height = Math.round(windowHeight + steps * Math.max(240, window.innerHeight * 0.42)) + "px";
  }

  function paint() {
    var travel = Math.max(1, stage.offsetHeight - sticky.offsetHeight);
    var passed = Math.min(Math.max(-stage.getBoundingClientRect().top + 88, 0), travel);
    var progress = passed / travel;
    var max = Math.max(0, cards.length - metrics.visible);
    var index = progress * max;
    grid.style.transform = "translate3d(0," + (-index * (metrics.card + gap)) + "px,0)";
    cards.forEach(function (cardEl, i) {
      var place = i - index;
      var outside = place < -0.12 ? -place : place > metrics.visible - 0.88 ? place - (metrics.visible - 1) : 0;
      var amount = Math.max(0, outside);
      cardEl.style.opacity = String(Math.max(0.28, 1 - amount * 0.55));
      cardEl.style.transform = "scale(" + (1 - Math.min(0.045, amount * 0.03)) + ")";
    });
    var start = Math.min(cards.length, Math.floor(index) + 1);
    var end = Math.min(cards.length, Math.max(start, Math.ceil(index + metrics.visible - 0.01)));
    note.textContent = "Showing " + start + "–" + end + " of " + cards.length + ". Scroll to move through the countries.";
  }

  function update() {
    measure();
    paint();
  }

  cards.forEach(function (cardEl) {
    var image = cardEl.querySelector("img");
    if (image && !image.complete) image.addEventListener("load", update, { once: true });
  });
  update();
  window.addEventListener("scroll", paint, { passive: true });
  window.addEventListener("resize", update);
})();
