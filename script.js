(function () {
  var toggle = document.querySelector(".menu-toggle");
  var nav = document.querySelector(".main-nav");
  var year = document.getElementById("year");

  if (year) year.textContent = String(new Date().getFullYear());

  function setOpen(open) {
    if (!nav || !toggle) return;
    nav.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  }

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      setOpen(!nav.classList.contains("open"));
    });

    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) setOpen(false);
    });

    document.addEventListener("click", function (event) {
      if (!nav.classList.contains("open")) return;
      if (nav.contains(event.target) || toggle.contains(event.target)) return;
      setOpen(false);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") setOpen(false);
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 980) setOpen(false);
    });
  }

  var loginForm = document.getElementById("login-form");
  var loginNote = document.getElementById("login-note");
  if (loginForm && loginNote) {
    loginForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var data = new FormData(loginForm);
      var email = String(data.get("email") || "").trim();
      var password = String(data.get("password") || "");
      var emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      if (!emailOk || password.length < 8) {
        loginNote.textContent = "Enter a valid email and a password of at least 8 characters.";
        return;
      }
      loginNote.textContent = "Sign-in is not available in this preview. Use Send enquiry and the team can reply by email.";
    });
  }

  var enquiryForm = document.getElementById("enquiry-form");
  var enquiryNote = document.getElementById("enquiry-note");
  if (enquiryForm && enquiryNote) {
    enquiryForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var data = new FormData(enquiryForm);
      var name = String(data.get("name") || "").trim();
      var email = String(data.get("email") || "").trim();
      var message = String(data.get("message") || "").trim();
      var emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      if (!name || !emailOk || message.length < 10) {
        enquiryNote.textContent = "Add your name, a valid email, and a message of at least 10 characters.";
        return;
      }
      var body = "Name: " + name + "\nEmail: " + email + "\n\n" + message;
      window.location.href = "mailto:info@euroza.example?subject=" + encodeURIComponent("Euroza enquiry from " + name) + "&body=" + encodeURIComponent(body);
      enquiryNote.textContent = "Your email app should open with this enquiry. This site does not store the message.";
      enquiryForm.reset();
    });
  }
})();
