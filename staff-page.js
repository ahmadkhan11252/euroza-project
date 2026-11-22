(function () {
  var form = document.getElementById("staff-form");
  var note = document.getElementById("staff-note");
  var codeForm = document.getElementById("code-form");
  var codeNote = document.getElementById("code-note");
  var passwordForm = document.getElementById("staff-password-form");
  var passwordNote = document.getElementById("staff-password-note");
  var list = document.getElementById("staff-list");
  var rows = document.getElementById("staff-rows");
  var count = document.getElementById("staff-count");
  var logout = document.getElementById("staff-logout");
  var intro = document.getElementById("staff-intro");
  var verifyMessage = "";

  function escapeHtml(value) {
    return String(value || "").replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  }

  function kindLabel(kind) {
    if (kind === "account") return "New account";
    if (kind === "appointment") return "Appointment";
    return "Message";
  }

  function whenLabel(value) {
    var date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleString();
  }

  function postStaff(body) {
    return fetch("/api/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json", "X-Euroza-Request": "1" },
      body: JSON.stringify(body)
    }).then(function (response) {
      return response.json().then(function (payload) {
        return { ok: response.ok, body: payload };
      });
    });
  }

  function showRecords(customers) {
    note.textContent = "";
    form.hidden = true;
    codeForm.hidden = true;
    list.hidden = false;
    intro.textContent = "These are the names and messages saved from the public site. Log out when you are finished.";
    count.textContent = customers.length === 1 ? "1 record" : customers.length + " records";
    if (!customers.length) {
      rows.innerHTML = '<article class="inbox-card"><h2>No customer details yet</h2><p>They appear here after someone creates an account or sends the contact form.</p></article>';
      return;
    }
    rows.innerHTML = customers.map(function (person) {
      var extra = [person.email, person.phone, person.topic, person.country].filter(Boolean).join(" · ");
      return '<article class="inbox-card"><h2>' + escapeHtml(person.name) + '</h2><p class="inbox-meta">' + escapeHtml(kindLabel(person.kind)) + " · " + escapeHtml(whenLabel(person.createdAt)) + "</p><p>" + escapeHtml(extra) + "</p><p>" + escapeHtml(person.message) + "</p></article>";
    }).join("");
  }

  function errorText(body) {
    if (!body) return "That email or password is not right.";
    if (typeof body.error === "string") return body.error;
    if (body.error && typeof body.error.message === "string") return body.error.message;
    return "That email or password is not right.";
  }

  function loadSession() {
    fetch("/api/staff", { headers: { Accept: "application/json" } }).then(function (response) {
      return response.json();
    }).then(function (session) {
      if (!session.ready) {
        form.hidden = false;
        note.textContent = verifyMessage || "This is the staff sign-in. There is no separate signup page. The password box starts working after the office password is saved in Cursor.";
        return;
      }
      if (!session.signedIn) {
        note.textContent = verifyMessage || "After the password is accepted, open the email at ahmaddkhan1332@gmail.com and type the code.";
        return;
      }
      showRecords(session.customers || []);
      if (verifyMessage) passwordNote.textContent = verifyMessage;
    }).catch(function () {
      note.textContent = verifyMessage || "The staff page could not be opened. Refresh and try again.";
    });
  }

  var verifyToken = new URLSearchParams(window.location.search).get("verify");
  if (verifyToken) {
    history.replaceState(null, "", "staff.html");
    note.textContent = "Checking the confirmation link.";
    postStaff({ action: "verify-password", token: verifyToken }).then(function (result) {
      verifyMessage = result.ok
        ? "The staff password is changed. Sign in with the new password."
        : errorText(result.body);
      if (!result.ok && verifyMessage === "That email or password is not right.") {
        verifyMessage = "This confirmation link is not valid or it has expired. The staff password is unchanged.";
      }
      note.textContent = verifyMessage;
      loadSession();
    }).catch(function () {
      verifyMessage = "This confirmation link is not valid or it has expired. The staff password is unchanged.";
      note.textContent = verifyMessage;
      loadSession();
    });
  } else {
    loadSession();
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var data = new FormData(form);
    note.textContent = "Checking the office email and password.";
    postStaff({ email: data.get("email"), password: data.get("password") }).then(function (result) {
      if (!result.ok) {
        note.textContent = errorText(result.body);
        return;
      }
      form.querySelector("[name=password]").value = "";
      if (result.body && result.body.step === "code") {
        form.hidden = true;
        codeForm.hidden = false;
        codeNote.textContent = "A code was sent to ahmaddkhan1332@gmail.com. Type it here. No customer names are shown until the code is right.";
        return;
      }
      note.textContent = "Sign-in could not be completed. Try again in a minute.";
    }).catch(function () {
      note.textContent = "Sign-in could not be completed. Try again in a minute.";
    });
  });

  codeForm.addEventListener("submit", function (event) {
    event.preventDefault();
    var data = new FormData(codeForm);
    codeNote.textContent = "Checking the code.";
    postStaff({ action: "code", code: data.get("code") }).then(function (result) {
      if (!result.ok) {
        codeNote.textContent = errorText(result.body);
        return;
      }
      showRecords((result.body && result.body.customers) || []);
    }).catch(function () {
      codeNote.textContent = "Sign-in could not be completed. Try again in a minute.";
    });
  });

  passwordForm.addEventListener("submit", function (event) {
    event.preventDefault();
    var data = new FormData(passwordForm);
    var submit = passwordForm.querySelector("button");
    submit.disabled = true;
    passwordNote.textContent = "Sending the confirmation email to ahmaddkhan1332@gmail.com.";
    postStaff({
      action: "change-password",
      currentPassword: data.get("currentPassword"),
      newPassword: data.get("newPassword"),
      confirmPassword: data.get("confirmPassword")
    }).then(function (result) {
      if (!result.ok) {
        passwordNote.textContent = errorText(result.body);
        if (passwordNote.textContent === "That email or password is not right.") {
          passwordNote.textContent = "The verification email was not sent. The staff password is unchanged.";
        }
        return;
      }
      passwordForm.reset();
      passwordNote.textContent = "A confirmation email was sent to ahmaddkhan1332@gmail.com. The password stays the same until that email is opened.";
    }).catch(function () {
      passwordNote.textContent = "The verification email was not sent. The staff password is unchanged.";
    }).finally(function () {
      submit.disabled = false;
    });
  });

  logout.addEventListener("click", function () {
    fetch("/api/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Euroza-Request": "1" },
      body: JSON.stringify({ action: "logout" })
    }).finally(function () {
      list.hidden = true;
      form.hidden = false;
      codeForm.hidden = true;
      rows.innerHTML = "";
      note.textContent = "You are logged out.";
      intro.textContent = "Sign in with the office email to see names, emails, phone numbers, and messages saved from the site.";
    });
  });
})();
