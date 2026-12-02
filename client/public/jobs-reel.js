(function () {
  var data = window.EUROZA || { jobs: [], countries: [] };
  var countries = {};
  (data.countries || []).forEach(function (country) {
    countries[country.id] = country.name;
  });
  var jobs = (data.jobs || []).filter(function (job) {
    return job.image && job.title;
  });
  var stage = document.getElementById("reel-stage");
  var nameLink = document.getElementById("reel-name");
  var links = document.getElementById("reel-links");
  var cards = [];
  var position = 0;
  var target = 0;
  var dragging = false;
  var moved = 0;
  var lastX = 0;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function escapeHtml(value) {
    return String(value || "").replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[char];
    });
  }

  function place(job) {
    var country = countries[job.country] || "";
    return [job.city, country].filter(Boolean).join(", ");
  }

  function line(job) {
    var text = String(job.about || "").split(". ")[0];
    if (text.length > 92) text = text.slice(0, 89).trim() + "…";
    return text;
  }

  jobs.forEach(function (job) {
    var href = "job.html?id=" + encodeURIComponent(job.id);
    var link = document.createElement("a");
    link.href = href;
    link.textContent = job.title;
    links.appendChild(link);

    var card = document.createElement("a");
    card.className = "reel-card";
    card.href = href;
    card.innerHTML =
      '<img alt="" src="' + escapeHtml(job.image) + '">' +
      '<div class="reel-copy">' +
      '<p class="reel-kicker">' + escapeHtml(job.categoryLabel || job.type || "Sample role") + "</p>" +
      "<h2>" + escapeHtml(job.title) + "</h2>" +
      "<p>" + escapeHtml(place(job)) + ". " + escapeHtml(line(job)) + "</p>" +
      (job.salary && job.salary !== "Not stated" ? '<span class="reel-pay">' + escapeHtml(job.salary) + " / month</span>" : "") +
      '<span class="reel-open">Open the role</span>' +
      "</div>";
    card.addEventListener("click", function (event) {
      if (moved > 8) event.preventDefault();
    });
    stage.appendChild(card);
    cards.push({ job: job, el: card });
  });

  function wrapDiff(index) {
    var diff = index - position;
    var count = cards.length || 1;
    return diff - count * Math.round(diff / count);
  }

  function frame() {
    if (!dragging) {
      target += (Math.round(target) - target) * (reduce ? 1 : 0.08);
      position += (target - position) * (reduce ? 1 : 0.16);
    }
    var nearest = cards.length ? ((Math.round(position) % cards.length) + cards.length) % cards.length : 0;
    cards.forEach(function (card, index) {
      var diff = wrapDiff(index);
      var width = card.el.offsetWidth || 640;
      var shown = Math.abs(diff) < 1.25;
      card.el.style.visibility = shown ? "visible" : "hidden";
      card.el.style.zIndex = String(20 - Math.round(Math.abs(diff) * 8));
      card.el.style.transform =
        "translate(-50%, -50%) translateX(" + (diff * width * 1.06) + "px) translateZ(" + (-Math.abs(diff) * 120) + "px) rotateY(" + (-diff * 26) + "deg)";
    });
    var current = cards[nearest];
    if (current) {
      nameLink.textContent = current.job.title + (place(current.job) ? " · " + place(current.job) : "");
      nameLink.href = current.el.href;
      var stageBox = stage.getBoundingClientRect();
      var cardBox = current.el.getBoundingClientRect();
      nameLink.style.top = Math.min(stageBox.height - 64, cardBox.bottom + 16) + "px";
    }
    requestAnimationFrame(frame);
  }

  stage.addEventListener("pointerdown", function (event) {
    dragging = true;
    moved = 0;
    lastX = event.clientX;
    stage.classList.add("is-dragging");
    if (stage.setPointerCapture) stage.setPointerCapture(event.pointerId);
  });

  stage.addEventListener("pointermove", function (event) {
    if (!dragging) return;
    var dx = event.clientX - lastX;
    lastX = event.clientX;
    moved += Math.abs(dx);
    var width = (cards[0] && cards[0].el.offsetWidth) || 640;
    target -= dx / (width * 1.06);
    position = target;
  });

  function endDrag() {
    dragging = false;
    stage.classList.remove("is-dragging");
  }

  stage.addEventListener("pointerup", endDrag);
  stage.addEventListener("pointercancel", endDrag);

  window.addEventListener("wheel", function (event) {
    event.preventDefault();
    target += event.deltaY / 700;
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) target += event.deltaX / 700;
  }, { passive: false });

  window.addEventListener("keydown", function (event) {
    if (event.key === "ArrowRight") target += 1;
    if (event.key === "ArrowLeft") target -= 1;
  });

  if (cards.length) requestAnimationFrame(frame);
})();
