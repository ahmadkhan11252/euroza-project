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
      loginNote.textContent = "Sign-in is not open yet. There is no account to check. Use the contact page and the team can reply by email.";
    });
  }

  var enquiryForm = document.getElementById("enquiry-form");
  var enquiryNote = document.getElementById("enquiry-note");
  var sendPanel = document.getElementById("send-panel");
  var openMail = document.getElementById("open-mail");
  var copyMessage = document.getElementById("copy-message");
  var writeAnother = document.getElementById("write-another");
  var sendSubject = document.getElementById("send-subject");
  var messagePreview = document.getElementById("message-preview");
  var sendNote = document.getElementById("send-note");
  var roleBanner = document.getElementById("role-banner");
  var roleField = document.getElementById("role-field");
  var countrySelect = document.getElementById("country-select");

  function libraryItem(list, id) {
    var data = window.EUROZA;
    if (!data || !data[list] || !id) return null;
    for (var i = 0; i < data[list].length; i++) {
      if (data[list][i].id === id) return data[list][i];
    }
    return null;
  }

  if (enquiryForm && enquiryNote && sendPanel && openMail) {
    var params = new URLSearchParams(window.location.search);
    var job = libraryItem("jobs", params.get("role") || "");
    var linkedCountry = libraryItem("countries", params.get("country") || "");
    var topicField = enquiryForm.querySelector("[name=topic]");
    var messageField = enquiryForm.querySelector("[name=message]");

    if (job) {
      var jobCountry = libraryItem("countries", job.country);
      var roleLabel = job.title + " — " + job.city + (jobCountry ? ", " + jobCountry.name : "");
      if (roleField) roleField.value = roleLabel;
      if (roleBanner) {
        roleBanner.hidden = false;
        roleBanner.textContent = "This note is about the sample role " + roleLabel + ". It is not a verified vacancy.";
      }
      if (topicField) topicField.value = "A sample role";
      if (countrySelect && jobCountry) countrySelect.value = jobCountry.name;
      if (messageField && !messageField.value) {
        messageField.value = "I would like to ask about the sample role " + roleLabel + ".";
      }
    } else if (linkedCountry) {
      if (countrySelect) countrySelect.value = linkedCountry.name;
      if (topicField) topicField.value = "A country";
      if (roleBanner) {
        roleBanner.hidden = false;
        roleBanner.textContent = "This note is about " + linkedCountry.name + ".";
      }
      if (messageField && !messageField.value) {
        messageField.value = "I would like to ask about working in " + linkedCountry.name + ".";
      }
    }

    var draft = null;

    enquiryForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var data = new FormData(enquiryForm);
      var name = String(data.get("name") || "").trim();
      var email = String(data.get("email") || "").trim();
      var phone = String(data.get("phone") || "").trim();
      var topic = String(data.get("topic") || "").trim();
      var country = String(data.get("country") || "").trim();
      var role = String(data.get("role") || "").trim();
      var message = String(data.get("message") || "").trim();
      var emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      var phoneDigits = phone.replace(/\D/g, "");
      if (!name || !emailOk || message.length < 10) {
        enquiryNote.textContent = "Add your name, a valid email, and a message of at least 10 characters.";
        return;
      }
      if (phone && phoneDigits.length < 6) {
        enquiryNote.textContent = "Add a phone number we can read, or leave the phone field empty.";
        return;
      }
      var lines = ["Name: " + name, "Email: " + email];
      if (phone) lines.push("Phone: " + phone);
      if (topic) lines.push("Topic: " + topic);
      if (country) lines.push("Country: " + country);
      if (role) lines.push("Sample role: " + role);
      lines.push("", message);
      var body = lines.join("\n");
      var subject = "Euroza enquiry from " + name;
      draft = {
        subject: subject,
        body: body,
        mailto: "mailto:info@euroza.example?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body)
      };
      sendSubject.textContent = subject;
      messagePreview.textContent = body;
      openMail.setAttribute("href", draft.mailto);
      enquiryNote.textContent = "";
      if (sendNote) sendNote.textContent = "";
      enquiryForm.hidden = true;
      sendPanel.hidden = false;
      sendPanel.scrollIntoView({ block: "nearest" });
    });

    if (writeAnother) {
      writeAnother.addEventListener("click", function () {
        sendPanel.hidden = true;
        enquiryForm.hidden = false;
        if (sendNote) sendNote.textContent = "";
        var nameInput = enquiryForm.querySelector("[name=name]");
        if (nameInput) nameInput.focus();
      });
    }

    if (copyMessage) {
      copyMessage.addEventListener("click", function () {
        if (!draft || !sendNote) return;
        var text = "To: info@euroza.example\nSubject: " + draft.subject + "\n\n" + draft.body;
        function copied() {
          sendNote.textContent = "Copied. Paste it into your email. Nothing has been sent yet.";
        }
        function blocked() {
          sendNote.textContent = "The browser blocked copying. Select the message above and copy it yourself. Nothing has been sent yet.";
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(copied, blocked);
        } else {
          blocked();
        }
      });
    }
  }
})();
