(function () {
  var slides = Array.prototype.slice.call(document.querySelectorAll(".slide"));
  var count = document.getElementById("count");
  var progress = document.getElementById("progress");
  var index = 0;
  var touchX = null;

  function show(next) {
    index = Math.max(0, Math.min(slides.length - 1, next));
    slides.forEach(function (slide, i) {
      slide.classList.toggle("is-on", i === index);
    });
    count.textContent = (index + 1) + " / " + slides.length;
    progress.style.width = ((index + 1) / slides.length * 100) + "%";
  }

  document.getElementById("next").addEventListener("click", function () { show(index + 1); });
  document.getElementById("prev").addEventListener("click", function () { show(index - 1); });
  document.getElementById("full").addEventListener("click", function () {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen();
    else document.exitFullscreen();
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "ArrowRight" || event.key === "PageDown" || event.key === " ") {
      event.preventDefault();
      show(index + 1);
    } else if (event.key === "ArrowLeft" || event.key === "PageUp") {
      event.preventDefault();
      show(index - 1);
    } else if (event.key === "Home") {
      show(0);
    } else if (event.key === "End") {
      show(slides.length - 1);
    } else if (event.key === "f" || event.key === "F") {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen();
      else document.exitFullscreen();
    }
  });

  document.addEventListener("touchstart", function (event) {
    touchX = event.changedTouches[0].clientX;
  }, { passive: true });
  document.addEventListener("touchend", function (event) {
    if (touchX == null) return;
    var delta = event.changedTouches[0].clientX - touchX;
    if (Math.abs(delta) > 40) show(index + (delta < 0 ? 1 : -1));
    touchX = null;
  }, { passive: true });

  show(0);
})();
