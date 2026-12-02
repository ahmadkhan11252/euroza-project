(function () {
  var toggle = document.querySelector(".menu-toggle");
  var nav = document.querySelector(".main-nav");
  var year = document.getElementById("year");

  if (year) year.textContent = String(new Date().getFullYear());

  var countryList = document.querySelector(".footer-country-list");
  if (countryList && window.EUROZA && window.EUROZA.countries) {
    window.EUROZA.countries.forEach(function (country) {
      var link = document.createElement("a");
      link.href = "country.html?id=" + encodeURIComponent(country.id);
      if (country.flag) {
        var flag = document.createElement("span");
        flag.setAttribute("aria-hidden", "true");
        flag.textContent = country.flag;
        link.appendChild(flag);
      }
      link.appendChild(document.createTextNode(country.name));
      countryList.appendChild(link);
    });
  }

  var THEME_KEY = "euroza-theme";
  var THEME_REV = "navy";

  function paintTheme(name) {
    document.documentElement.setAttribute("data-theme", name);
    document.body.classList.toggle("theme-aesthetic", name === "aesthetic");
    document.body.classList.toggle("theme-navy", name === "navy");
    document.querySelectorAll("[data-theme]").forEach(function (button) {
      button.setAttribute("aria-pressed", button.getAttribute("data-theme") === name ? "true" : "false");
    });
  }

  var theme = localStorage.getItem(THEME_KEY);
  if (localStorage.getItem("euroza-theme-rev") !== THEME_REV) theme = "navy";
  if (theme !== "original" && theme !== "aesthetic" && theme !== "navy") theme = "navy";
  localStorage.setItem(THEME_KEY, theme);
  localStorage.setItem("euroza-theme-rev", THEME_REV);
  var themeSwitch = document.createElement("div");
  themeSwitch.className = "theme-switch";
  themeSwitch.setAttribute("role", "group");
  themeSwitch.setAttribute("aria-label", "Page background");
  themeSwitch.innerHTML = "<span>Background</span><button type=\"button\" data-theme=\"navy\">Navy</button><button type=\"button\" data-theme=\"aesthetic\">Aesthetic</button><button type=\"button\" data-theme=\"original\">Original</button>";
  document.body.appendChild(themeSwitch);
  paintTheme(theme);
  themeSwitch.addEventListener("click", function (event) {
    var button = event.target.closest("[data-theme]");
    if (!button) return;
    theme = button.getAttribute("data-theme");
    localStorage.setItem(THEME_KEY, theme);
    paintTheme(theme);
  });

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

  var ACCOUNTS_KEY = "euroza-accounts";
  var SESSION_KEY = "euroza-session";
  var CASE_TOKEN_KEY = "euroza-case-token";
  var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function readAccounts() {
    try {
      var saved = JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || "{}");
      if (!saved || typeof saved !== "object") return {};
      var changed = false;
      Object.keys(saved).forEach(function (email) {
        var account = saved[email];
        if (account && Object.prototype.hasOwnProperty.call(account, "password")) {
          delete account.password;
          changed = true;
        }
      });
      if (changed) localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(saved));
      return saved;
    } catch (error) {
      return {};
    }
  }

  function writeAccounts(accounts) {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  }

  function currentUser() {
    var email = localStorage.getItem(SESSION_KEY) || "";
    var accounts = readAccounts();
    return email && accounts[email] ? accounts[email] : null;
  }

  function saveUser(user) {
    var accounts = readAccounts();
    accounts[user.email] = user;
    writeAccounts(accounts);
    localStorage.setItem(SESSION_KEY, user.email);
  }

  function signInLocal(profile) {
    var accounts = readAccounts();
    var existing = accounts[profile.email] || {};
    saveUser({
      firstName: existing.firstName || profile.firstName,
      lastName: existing.lastName || profile.lastName,
      email: profile.email,
      phone: existing.phone || profile.phone || "",
      savedRoles: existing.savedRoles || [],
      documents: existing.documents || { passport: false, cv: false, certificates: false, photo: false },
      enquiries: existing.enquiries || [],
      applications: existing.applications || []
    });
  }

  function postJson(url, payload) {
    var controller = typeof AbortController === "function" ? new AbortController() : null;
    var timer = setTimeout(function () {
      if (controller) controller.abort();
    }, 30000);
    return fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Euroza-Request": "1" },
      body: JSON.stringify(payload),
      signal: controller ? controller.signal : undefined
    }).then(function (response) {
      clearTimeout(timer);
      return response.json().then(function (body) {
        return { ok: response.ok, status: response.status, body: body && typeof body === "object" ? body : {} };
      }, function () {
        return { ok: false, status: response.status, body: {} };
      });
    }).catch(function () {
      clearTimeout(timer);
      return { ok: false, status: 0, body: {} };
    });
  }

  function accountError(result, fallback) {
    var body = result && result.body;
    if (body && typeof body.error === "string" && body.error) return body.error;
    return fallback;
  }

  function sendToOffice(payload) {
    var controller = typeof AbortController === "function" ? new AbortController() : null;
    var timer = setTimeout(function () {
      if (controller) controller.abort();
    }, 20000);
    return fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Euroza-Request": "1" },
      body: JSON.stringify(payload),
      signal: controller ? controller.signal : undefined
    }).then(function (response) {
      clearTimeout(timer);
      return response.json().then(function (body) {
        return { ok: response.ok, emailed: Boolean(body && body.emailed) };
      }, function () {
        return { ok: response.ok, emailed: false };
      });
    }).catch(function () {
      clearTimeout(timer);
      return { ok: false, emailed: false };
    });
  }

  function roleFromQuery() {
    return new URLSearchParams(window.location.search).get("role") || "";
  }

  function findJob(id) {
    var data = window.EUROZA;
    if (!data || !data.jobs || !id) return null;
    for (var i = 0; i < data.jobs.length; i++) {
      if (data.jobs[i].id === id) return data.jobs[i];
    }
    return null;
  }

  function findCountry(id) {
    var data = window.EUROZA;
    if (!data || !data.countries || !id) return null;
    for (var i = 0; i < data.countries.length; i++) {
      if (data.countries[i].id === id) return data.countries[i];
    }
    return null;
  }

  function readChecks() {
    try {
      var saved = JSON.parse(localStorage.getItem("euroza-checks") || "{}");
      return saved && typeof saved === "object" ? saved : {};
    } catch (error) {
      return {};
    }
  }

  function metCount(job) {
    var checks = readChecks();
    var count = 0;
    (job.requirements || []).forEach(function (id) {
      if (checks[id]) count += 1;
    });
    return count;
  }

  function rememberRole(roleId) {
    var user = currentUser();
    var job = findJob(roleId);
    if (!user || !job) return false;
    if (user.savedRoles.indexOf(job.id) === -1) user.savedRoles.push(job.id);
    saveUser(user);
    return true;
  }

  function rememberEnquiry(entry) {
    var user = currentUser();
    if (!user) return;
    user.enquiries.unshift(entry);
    user.enquiries = user.enquiries.slice(0, 8);
    saveUser(user);
  }

  var APP_STATUSES = [
    ["started", "Started"],
    ["documents", "Documents in progress"],
    ["ready", "Ready for the team"],
    ["sent", "Message prepared"]
  ];

  function statusLabel(id) {
    for (var i = 0; i < APP_STATUSES.length; i++) {
      if (APP_STATUSES[i][0] === id) return APP_STATUSES[i][1];
    }
    return "Started";
  }

  function countryRoutes(country) {
    return (country.routes || []).map(function (route) {
      return { id: route.id, title: route.title };
    });
  }

  function routeTitle(country, routeId) {
    var routes = countryRoutes(country);
    for (var i = 0; i < routes.length; i++) {
      if (routes[i].id === routeId) return routes[i].title;
    }
    return "";
  }

  function nextApplicationNumber() {
    var current = parseInt(localStorage.getItem("euroza-app-seq") || "26000", 10);
    if (!current || current < 26000) current = 26000;
    current += 1;
    localStorage.setItem("euroza-app-seq", String(current));
    return "EZ-" + current;
  }

  function findApplication(user, countryId, routeId) {
    var list = user && user.applications ? user.applications : [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].countryId === countryId && list[i].route === routeId) return list[i];
    }
    return null;
  }

  function openApplication(user, countryId, routeId, roleId) {
    if (!user.applications) user.applications = [];
    var country = findCountry(countryId);
    if (!country || !routeTitle(country, routeId)) return null;
    var existing = findApplication(user, countryId, routeId);
    var job = findJob(roleId);
    if (existing) {
      if (job && job.country === countryId && !existing.roleId) existing.roleId = job.id;
      existing.updatedAt = new Date().toISOString();
      saveUser(user);
      return existing;
    }
    var now = new Date().toISOString();
    var application = {
      number: nextApplicationNumber(),
      countryId: countryId,
      route: routeId,
      roleId: job && job.country === countryId ? job.id : "",
      status: "started",
      createdAt: now,
      updatedAt: now
    };
    user.applications.unshift(application);
    saveUser(user);
    return application;
  }

  function paintAccountNav() {
    var user = currentUser();
    document.querySelectorAll(".login-link, .nav-login").forEach(function (link) {
      if (user) {
        link.textContent = user.firstName;
        link.setAttribute("href", "/dashboard");
        if (document.body.getAttribute("data-page") === "dashboard") link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
      }
    });
    var start = document.querySelector(".nav-actions .btn");
    if (user && start) {
      start.setAttribute("href", "/dashboard");
      if (start.firstChild && start.firstChild.nodeType === 3) start.firstChild.textContent = "Dashboard ";
    }
  }

  function caseHome() {
    var token = localStorage.getItem(CASE_TOKEN_KEY) || "";
    try {
      var part = token.split(".")[1] || "";
      var payload = JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/")));
      if (payload.role === "admin") return "/admin";
    } catch (error) {
      return "/dashboard";
    }
    return "/dashboard";
  }

  function finishAuth(roleId) {
    if (roleId) rememberRole(roleId);
    if (!localStorage.getItem(CASE_TOKEN_KEY)) {
      if (document.body.getAttribute("data-page") !== "login") window.location.href = "login.html";
      return;
    }
    window.location.href = caseHome();
  }

  paintAccountNav();

  var loginForm = document.getElementById("login-form");
  var loginNote = document.getElementById("login-note");
  var forgotForm = document.getElementById("forgot-form");
  var forgotNote = document.getElementById("forgot-note");
  var resetForm = document.getElementById("reset-form");
  var resetNote = document.getElementById("reset-note");
  var loginTitle = document.getElementById("login-title");
  var loginCopy = document.getElementById("login-copy");
  if (loginForm && loginNote && !document.getElementById("dashboard-root")) {
    var authParams = new URLSearchParams(window.location.search);
    var verifyToken = authParams.get("verify") || "";
    var resetToken = authParams.get("reset") || "";
    if (currentUser() && !verifyToken && !resetToken && document.body.getAttribute("data-page") === "login") {
      finishAuth(roleFromQuery());
    }

    function showPane(which) {
      loginForm.hidden = which !== "login";
      if (forgotForm) forgotForm.hidden = which !== "forgot";
      if (resetForm) resetForm.hidden = which !== "reset";
      if (loginTitle) {
        loginTitle.textContent = which === "forgot" ? "Forgot password" : which === "reset" ? "Choose a new password" : "Log in";
      }
      if (loginCopy) {
        if (which === "forgot") {
          loginCopy.textContent = "Enter the email on your account. If it is registered, Euroza sends a reset link to that address. The link works once and expires after 30 minutes.";
        } else if (which === "reset") {
          loginCopy.textContent = "Choose a new password for your Euroza account. This link works once. If it has expired, ask for another from the sign-in page.";
        } else {
          loginCopy.innerHTML = "Sign in with the email and password for your Euroza account. Open the verification link in your email before the first sign-in. If it is not in your inbox, check the <strong class=\"spam-mark\">spam folder</strong>. You can see your application numbers, the status of each file, and the work permits you can start.";
        }
      }
    }

    var forgotOpen = document.getElementById("forgot-open");
    var forgotClose = document.getElementById("forgot-close");
    if (forgotOpen && forgotForm) {
      forgotOpen.addEventListener("click", function () {
        showPane("forgot");
        if (forgotNote) forgotNote.textContent = "";
        var field = forgotForm.querySelector("[name=email]");
        if (field) field.focus();
      });
    }
    if (forgotClose) {
      forgotClose.addEventListener("click", function () {
        showPane("login");
      });
    }
    if (resetToken && resetForm) showPane("reset");
    if (verifyToken) {
      showPane("login");
      loginNote.textContent = "Checking the verification link.";
      postJson("/api/account", { action: "verify", token: verifyToken }).then(function (result) {
        loginNote.textContent = result.ok
          ? "Your email is verified. Sign in with your password."
          : accountError(result, "This verification link is not valid or it has expired.");
      });
    }

    loginForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var data = new FormData(loginForm);
      var email = String(data.get("email") || "").trim().toLowerCase();
      var password = String(data.get("password") || "");
      if (!emailPattern.test(email) || !password) {
        loginNote.textContent = "Enter the email and password for your account.";
        return;
      }
      var submit = loginForm.querySelector("button[type=submit]");
      if (submit) submit.disabled = true;
      loginNote.textContent = "Checking your email and password.";
      postJson("/api/account", { action: "login", email: email, password: password }).then(function (result) {
        if (submit) submit.disabled = false;
        var passwordField = loginForm.querySelector("[name=password]");
        if (passwordField) passwordField.value = "";
        if (!result.ok || !result.body.user || !result.body.user.email) {
          loginNote.textContent = accountError(result, "That email or password is not right.");
          return null;
        }
        signInLocal(result.body.user);
        loginNote.textContent = "Signed in. Opening your dashboard.";
        return postJson("/api/auth/login", { email: email, password: password });
      }).then(function (auth) {
        if (!auth) return;
        if (auth.ok && auth.body && typeof auth.body.token === "string") {
          localStorage.setItem(CASE_TOKEN_KEY, auth.body.token);
          finishAuth(roleFromQuery());
          return;
        }
        loginNote.textContent = accountError(auth, "That email or password is not right.");
      });
    });

    if (forgotForm && forgotNote) {
      forgotForm.addEventListener("submit", function (event) {
        event.preventDefault();
        var data = new FormData(forgotForm);
        var email = String(data.get("email") || "").trim().toLowerCase();
        if (!emailPattern.test(email)) {
          forgotNote.textContent = "Enter the email on the account.";
          return;
        }
        var submit = forgotForm.querySelector("button[type=submit]");
        if (submit) submit.disabled = true;
        forgotNote.textContent = "Sending the reset email.";
        postJson("/api/account", { action: "forgot", email: email }).then(function (result) {
          if (submit) submit.disabled = false;
          if (!result.ok) {
            forgotNote.textContent = accountError(result, "The reset email was not sent. Your password is unchanged.");
            return;
          }
          forgotForm.reset();
          forgotNote.textContent = "If an account uses that email, a reset link is on its way. It works once and then expires.";
        });
      });
    }

    if (resetForm && resetNote) {
      resetForm.addEventListener("submit", function (event) {
        event.preventDefault();
        var data = new FormData(resetForm);
        var password = String(data.get("password") || "");
        var confirm = String(data.get("confirm") || "");
        if (password.length < 8 || password.length > 200 || password !== confirm) {
          resetNote.textContent = "Use 8 to 200 characters, and enter the same password twice.";
          return;
        }
        var submit = resetForm.querySelector("button[type=submit]");
        if (submit) submit.disabled = true;
        resetNote.textContent = "Saving the new password.";
        postJson("/api/account", {
          action: "reset",
          token: resetToken,
          password: password,
          confirm: confirm
        }).then(function (result) {
          if (submit) submit.disabled = false;
          resetForm.reset();
          if (!result.ok) {
            resetNote.textContent = accountError(result, "This reset link is not valid or it has expired. Your password is unchanged.");
            return;
          }
          localStorage.removeItem(SESSION_KEY);
          localStorage.removeItem(CASE_TOKEN_KEY);
          showPane("login");
          loginNote.textContent = "Your password is saved. Sign in with the new password.";
        });
      });
    }
  }

  var registerForm = document.getElementById("register-form");
  var registerNote = document.getElementById("register-note");
  if (registerForm && registerNote) {
    var pendingRole = findJob(roleFromQuery());
    var registerBanner = document.getElementById("register-role");
    if (pendingRole && registerBanner) {
      var pendingCountry = findCountry(pendingRole.country);
      registerBanner.hidden = false;
      registerBanner.textContent = "This account will keep the sample role " + pendingRole.title + " — " + pendingRole.city + (pendingCountry ? ", " + pendingCountry.name : "") + " on your dashboard.";
    }
    if (currentUser()) finishAuth(roleFromQuery());
    registerForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var data = new FormData(registerForm);
      var firstName = String(data.get("first_name") || "").trim();
      var lastName = String(data.get("last_name") || "").trim();
      var email = String(data.get("email") || "").trim().toLowerCase();
      var phone = String(data.get("phone") || "").trim();
      var password = String(data.get("password") || "");
      var confirm = String(data.get("confirm") || "");
      var phoneDigits = phone.replace(/\D/g, "");
      var submit = registerForm.querySelector("button[type=submit]");
      if (!firstName || !lastName || !emailPattern.test(email)) {
        registerNote.textContent = "First name, last name, and email are required. Phone can be left empty.";
        return;
      }
      if (phone && phoneDigits.length < 6) {
        registerNote.textContent = "Add a phone number we can read, or leave the phone field empty.";
        return;
      }
      if (password.length < 8 || password.length > 200 || password !== confirm) {
        registerNote.textContent = "Use 8 to 200 characters, and enter the same password twice.";
        return;
      }
      if (submit) submit.disabled = true;
      registerNote.textContent = "Sending a verification email to " + email + ".";
      var localLink = "";
      postJson("/api/account", {
        action: "register",
        firstName: firstName,
        lastName: lastName,
        email: email,
        phone: phone,
        password: password,
        confirm: confirm,
        website: String(data.get("website") || "")
      }).then(function (result) {
        if (!result.ok) {
          showRegisterResult(false, accountError(result, "The verification email could not be sent. Please try again."));
          if (submit) submit.disabled = false;
          return null;
        }
        localLink = result.body && typeof result.body.verifyLink === "string" ? result.body.verifyLink : "";
        return sendToOffice({
          kind: "account",
          firstName: firstName,
          lastName: lastName,
          name: firstName + " " + lastName,
          email: email,
          phone: phone,
          topic: "New account",
          message: "First name: " + firstName + "\nLast name: " + lastName,
          website: String(data.get("website") || "")
        });
      }).then(function (saved) {
        if (saved == null) return;
        registerForm.reset();
        if (localLink) {
          showRegisterResult(true, "Email is not connected on this computer. The account stays closed until you open the verification link.", localLink);
          return;
        }
        showRegisterResult(true, "A verification link was sent to " + email + ". Open it before you sign in. If it is not in your inbox, check the spam folder. The account and dashboard stay closed until you open the link." + (saved && saved.ok ? "" : " The office did not receive your name, so use the contact page if you still need a reply."));
        if (submit) submit.disabled = false;
      });
    });
    var registerCard = document.getElementById("register-card");
    var registerResult = document.getElementById("register-result");
    var registerKicker = document.getElementById("register-result-kicker");
    var registerTitle = document.getElementById("register-result-title");
    var registerCopy = document.getElementById("register-result-copy");
    var registerAgain = document.getElementById("register-again");
    function showRegisterResult(sent, copy, link) {
      if (!registerCard || !registerResult) {
        registerNote.textContent = copy;
        return;
      }
      if (registerKicker) registerKicker.textContent = link ? "VERIFY ON THIS COMPUTER" : (sent ? "CHECK YOUR EMAIL" : "EMAIL NOT SENT");
      if (registerTitle) registerTitle.textContent = sent ? "Open the verification link" : "The email was not sent";
      if (registerCopy) {
        registerCopy.textContent = copy;
        var old = document.getElementById("register-verify-link");
        if (old) old.remove();
        if (link && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/login\.html\?verify=/.test(link)) {
          var anchor = document.createElement("a");
          anchor.id = "register-verify-link";
          anchor.href = link;
          anchor.textContent = "Open the verification link";
          registerCopy.appendChild(document.createElement("br"));
          registerCopy.appendChild(anchor);
        }
      }
      registerNote.textContent = "";
      registerCard.hidden = true;
      registerResult.hidden = false;
      registerResult.scrollIntoView({ block: "nearest" });
    }
    if (registerAgain) {
      registerAgain.addEventListener("click", function () {
        registerResult.hidden = true;
        registerCard.hidden = false;
        var emailInput = registerForm.querySelector("[name=email]");
        if (emailInput) emailInput.focus();
      });
    }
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
    var dateField = enquiryForm.querySelector("[name=date]");
    var prepareButton = document.getElementById("prepare-email");
    var contactTitle = document.getElementById("contact-title");
    var contactLead = document.getElementById("contact-lead");
    var contactKicker = document.getElementById("contact-kicker");
    var kindButtons = document.querySelectorAll(".kind-switch button");
    var emailDefault = "I would like to talk with the team about the services and the process.";
    var appointmentDefault = "I have my information and attested documents ready, and I would like to schedule an appointment.";
    if (dateField) {
      var today = new Date();
      var month = String(today.getMonth() + 1);
      var day = String(today.getDate());
      if (month.length < 2) month = "0" + month;
      if (day.length < 2) day = "0" + day;
      dateField.min = today.getFullYear() + "-" + month + "-" + day;
    }

    function setKind(kind) {
      kind = kind === "appointment" ? "appointment" : "email";
      enquiryForm.dataset.kind = kind;
      var appointmentFields = enquiryForm.querySelectorAll(".appointment-only");
      for (var i = 0; i < appointmentFields.length; i++) appointmentFields[i].hidden = kind !== "appointment";
      for (var j = 0; j < kindButtons.length; j++) {
        kindButtons[j].setAttribute("aria-selected", kindButtons[j].getAttribute("data-kind") === kind ? "true" : "false");
      }
      if (prepareButton) prepareButton.textContent = kind === "appointment" ? "Send the appointment request" : "Send to Euroza";
      var phoneOptional = document.getElementById("phone-optional");
      if (phoneOptional) phoneOptional.textContent = kind === "appointment" ? "so we can confirm" : "optional";
      if (contactKicker) contactKicker.lastChild.textContent = kind === "appointment" ? " BOOK A TIME" : " WRITE TO THE TEAM";
      if (contactTitle) contactTitle.textContent = kind === "appointment" ? "Ask for an appointment." : "Tell us what you want to know.";
      if (contactLead) {
        contactLead.textContent = kind === "appointment"
          ? "Use this when you already have your information and attested documents. Choose a date and a time. Euroza receives the request, and the team replies to confirm. Nothing is booked until that reply."
          : "Ask about the services and the process. Euroza receives your name, email, and message.";
      }
      if (topicField && (topicField.value === "Services and the process" || topicField.value === "Appointment" || !topicField.value)) {
        topicField.value = kind === "appointment" ? "Appointment" : "Services and the process";
      }
      if (messageField && (!messageField.value || messageField.value === emailDefault || messageField.value === appointmentDefault)) {
        messageField.value = kind === "appointment" ? appointmentDefault : emailDefault;
      }
      if (messageField) {
        messageField.placeholder = kind === "appointment" ? "Anything the team should know before the appointment?" : "What should the team explain?";
      }
      var next = new URL(window.location.href);
      next.searchParams.set("kind", kind);
      history.replaceState(null, "", next.pathname + next.search);
    }

    for (var b = 0; b < kindButtons.length; b++) {
      kindButtons[b].addEventListener("click", function () {
        setKind(this.getAttribute("data-kind"));
      });
    }
    setKind(params.get("kind") === "appointment" ? "appointment" : "email");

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
      if (messageField && (!messageField.value || messageField.value === emailDefault || messageField.value === appointmentDefault)) {
        messageField.value = "I would like to ask about the sample role " + roleLabel + ".";
      }
    } else if (linkedCountry) {
      if (countrySelect) countrySelect.value = linkedCountry.name;
      if (topicField) topicField.value = "A country";
      if (roleBanner) {
        roleBanner.hidden = false;
        roleBanner.textContent = "This note is about " + linkedCountry.name + ".";
      }
      if (messageField && (!messageField.value || messageField.value === emailDefault || messageField.value === appointmentDefault)) {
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
      var kind = enquiryForm.dataset.kind === "appointment" ? "appointment" : "email";
      var when = String(data.get("date") || "").trim();
      var slot = String(data.get("time") || "").trim();
      var documentsReady = enquiryForm.querySelector("[name=documents]");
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
      if (kind === "appointment") {
        var chosen = new Date(when + "T00:00:00");
        var startOfToday = new Date();
        startOfToday.setHours(0, 0, 0, 0);
        if (!when || isNaN(chosen.getTime()) || chosen < startOfToday || !slot) {
          enquiryNote.textContent = "Choose today or a later date, and a time for the appointment.";
          return;
        }
        if (!documentsReady || !documentsReady.checked) {
          enquiryNote.textContent = "Confirm that your information and attested documents are already with you.";
          return;
        }
        if (phoneDigits.length < 6) {
          enquiryNote.textContent = "Add a phone number so the team can confirm the appointment.";
          return;
        }
      }
      var lines = ["Name: " + name, "Email: " + email];
      if (phone) lines.push("Phone: " + phone);
      if (topic) lines.push("Topic: " + topic);
      if (country) lines.push("Country: " + country);
      if (role) lines.push("Sample role: " + role);
      var linkedApp = null;
      var signed = currentUser();
      if (signed) {
        if (!signed.applications) signed.applications = [];
        var requestedNumber = params.get("app") || "";
        signed.applications.forEach(function (item) {
          if (requestedNumber && item.number === requestedNumber) linkedApp = item;
        });
        if (!linkedApp && country && window.EUROZA && window.EUROZA.countries) {
          var matchedCountry = null;
          window.EUROZA.countries.forEach(function (item) {
            if (item.name === country) matchedCountry = item;
          });
          if (matchedCountry) {
            signed.applications.forEach(function (item) {
              if (!linkedApp && item.countryId === matchedCountry.id) linkedApp = item;
            });
          }
        }
        if (linkedApp) {
          linkedApp.status = "sent";
          linkedApp.updatedAt = new Date().toISOString();
          saveUser(signed);
          lines.push("Application number: " + linkedApp.number);
          lines.push("Dashboard status: Message prepared");
        }
      }
      if (kind === "appointment") {
        lines.push("Request: Appointment");
        lines.push("Preferred date: " + when);
        lines.push("Preferred time: " + slot + " (sender's local time)");
        lines.push("Attested documents: with the sender, not attached");
      }
      lines.push("", message);
      var body = lines.join("\n");
      var subject = kind === "appointment" ? "Euroza appointment request from " + name : "Euroza question from " + name;
      draft = {
        subject: subject,
        body: body,
        mailto: "mailto:info.eurozaglobal@gmail.com?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body)
      };
      sendSubject.textContent = subject;
      messagePreview.textContent = body;
      openMail.setAttribute("href", draft.mailto);
      rememberEnquiry({
        at: new Date().toISOString(),
        subject: subject,
        body: body,
        roleId: params.get("role") || "",
        roleLabel: role
      });
      enquiryNote.textContent = kind === "appointment" ? "Sending the appointment request." : "Sending this to the Euroza office.";
      if (prepareButton) prepareButton.disabled = true;
      sendToOffice({
        kind: kind === "appointment" ? "appointment" : "question",
        name: name,
        email: email,
        phone: phone,
        topic: topic,
        country: country,
        roleLabel: role,
        message: body,
        website: String(data.get("website") || "")
      }).then(function (saved) {
        if (prepareButton) prepareButton.disabled = false;
        var stored = Boolean(saved && saved.ok);
        var emailed = Boolean(saved && saved.emailed);
        draft.emailed = emailed;
        var panelTitle = sendPanel.querySelector("h2");
        var panelCopy = sendPanel.querySelector(".detail-copy");
        var eyebrow = sendPanel.querySelector(".eyebrow");
        if (kind === "appointment" && emailed) {
          if (eyebrow) eyebrow.textContent = "SENT";
          if (panelTitle) panelTitle.textContent = "The office has your appointment request.";
          if (panelCopy) panelCopy.textContent = "Euroza emailed this request to info.eurozaglobal@gmail.com. The team will reply to confirm the time. Nothing is booked until that reply. Do not attach passport scans.";
          openMail.hidden = true;
        } else {
          if (eyebrow) eyebrow.textContent = "READY TO SEND";
          if (panelTitle) panelTitle.textContent = stored ? (kind === "appointment" ? "The office has your appointment request." : "The office has your message.") : (kind === "appointment" ? "Your appointment request is ready to email." : "Your message is ready to email.");
          if (panelCopy) {
            panelCopy.textContent = kind === "appointment"
              ? (stored
                ? "Euroza saved the request, but the email did not go out. Open your email app to send the same note to info.eurozaglobal@gmail.com."
                : "The office did not receive it from the site. Open your email app to send the same note to info.eurozaglobal@gmail.com.")
              : (stored
                ? "Euroza can read this on the staff page. You can also email a copy to info.eurozaglobal@gmail.com. Do not attach passport scans."
                : "The office did not receive it from the site. Open your email app to send the same note to info.eurozaglobal@gmail.com.");
          }
          openMail.hidden = false;
        }
        enquiryNote.textContent = "";
        if (sendNote) sendNote.textContent = "";
        enquiryForm.hidden = true;
        sendPanel.hidden = false;
        sendPanel.scrollIntoView({ block: "nearest" });
      });
    });

    if (writeAnother) {
      writeAnother.addEventListener("click", function () {
        sendPanel.hidden = true;
        enquiryForm.hidden = false;
        openMail.hidden = false;
        if (sendNote) sendNote.textContent = "";
        var nameInput = enquiryForm.querySelector("[name=name]");
        if (nameInput) nameInput.focus();
      });
    }

    if (copyMessage) {
      copyMessage.addEventListener("click", function () {
        if (!draft || !sendNote) return;
        var text = "To: info.eurozaglobal@gmail.com\nSubject: " + draft.subject + "\n\n" + draft.body;
        function copied() {
          sendNote.textContent = draft.emailed ? "Copied." : "Copied. Paste it into your email. Nothing has been sent yet.";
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

  var saveButton = document.getElementById("save-role");
  if (saveButton) {
    var saveId = saveButton.getAttribute("data-role");
    function paintSave() {
      var user = currentUser();
      if (user && user.savedRoles.indexOf(saveId) !== -1) saveButton.textContent = "Saved — open dashboard";
      else if (!user) saveButton.textContent = "Save to my account";
      else saveButton.textContent = "Save to my dashboard";
    }
    paintSave();
    saveButton.addEventListener("click", function () {
      var user = currentUser();
      if (!user) {
        window.location.href = "register.html?role=" + encodeURIComponent(saveId);
        return;
      }
      if (user.savedRoles.indexOf(saveId) !== -1) {
        window.location.href = "file.html";
        return;
      }
      rememberRole(saveId);
      paintSave();
    });
  }

  var dashboardRoot = document.getElementById("dashboard-root");
  if (dashboardRoot) {
    var user = currentUser();
    if (!user) {
      document.title = "Your dashboard | Euroza";
      var returnQuery = window.location.search || "";
      dashboardRoot.innerHTML = '<div class="eb-auth"><aside class="eb-auth-brand"><span class="eyebrow">YOUR FILE</span><h1>Welcome back.</h1><p>Sign in to track your application, read the office note, and keep your payment notes.</p><ul><li>Live file timeline, stage by stage</li><li>A note from the office on your file</li><li>Documents and payment notes in one place</li></ul></aside><div class="eb-auth-main"><h2>Sign in to your file</h2><p>The account opens after you verify the email you typed.</p><div class="hero-buttons"><a class="btn" href="login.html' + escapeHtml(returnQuery) + '">Log in</a><a class="btn btn-light" href="register.html' + escapeHtml(returnQuery) + '">Create an account</a></div></div></div>';
    } else {
      if (!user.applications) user.applications = [];
      var startParams = new URLSearchParams(window.location.search);
      if (startParams.get("start")) {
        var opened = openApplication(user, startParams.get("start"), startParams.get("route") || "work", startParams.get("role") || "");
        if (startParams.get("role")) rememberRole(startParams.get("role"));
        if (opened) {
          window.location.replace("file.html#app-" + opened.number);
          return;
        }
      }
      user = currentUser();
      if (!user.applications) user.applications = [];
      if (!user.savedRoles) user.savedRoles = [];
      if (!user.enquiries) user.enquiries = [];
      if (!user.documents) user.documents = { passport: false, cv: false, certificates: false, photo: false };
      document.title = user.firstName + "’s dashboard | Euroza";
      var checks = readChecks();
      var metTotal = Object.keys(checks).filter(function (id) { return checks[id]; }).length;
      var docLabels = [
        ["passport", "Passport with at least 18 months left"],
        ["cv", "A CV or a short work history"],
        ["certificates", "Certificates, if you have any"],
        ["photo", "A photo ID"]
      ];
      var docsMarked = docLabels.filter(function (item) { return user.documents[item[0]]; }).length;

      function roleCard(job, saved) {
        var country = findCountry(job.country);
        var met = metCount(job);
        var asked = user.enquiries.some(function (item) { return item.roleId === job.id; });
        var action = saved
          ? '<button class="btn btn-light" type="button" data-remove-role="' + escapeHtml(job.id) + '">Remove</button>'
          : '<button class="btn btn-light" type="button" data-keep-role="' + escapeHtml(job.id) + '">Save</button>';
        return '<article class="dash-role"><div class="job-shot"><img src="' + job.image + '" alt="">' +
          (country && country.flag ? '<span class="flag-badge" aria-hidden="true">' + country.flag + '</span>' : '') +
          '</div><div><h3>' + escapeHtml(job.title) + '</h3><p>' +
          escapeHtml(job.city) + (country ? ", " + escapeHtml(country.name) : "") + '</p><p class="dash-meta">' + met + " of " +
          (job.requirements || []).length + " requirements met" + (asked ? " · Message prepared" : "") + '</p><div class="hero-buttons"><a class="text-link" href="job.html?id=' +
          encodeURIComponent(job.id) + '">Open the role</a><a class="text-link" href="contact.html?role=' + encodeURIComponent(job.id) +
          '">Ask about it</a></div></div>' + action + '</article>';
      }

      var saved = user.savedRoles.map(findJob).filter(Boolean);
      var started = (window.EUROZA && window.EUROZA.jobs ? window.EUROZA.jobs : []).filter(function (job) {
        return metCount(job) > 0 && user.savedRoles.indexOf(job.id) === -1;
      });
      var applications = user.applications || [];
      var inProgress = applications.filter(function (item) {
        return item.status === "started" || item.status === "documents";
      }).length;
      var countries = window.EUROZA && window.EUROZA.countries ? window.EUROZA.countries : [];
      var workVisaIds = { driving: true, warehouse: true, labour: true, construction: true };
      var workOpen = 0;
      countries.forEach(function (country) {
        countryRoutes(country).forEach(function (route) {
          if (workVisaIds[route.id] && !findApplication(user, country.id, route.id)) workOpen += 1;
        });
      });

      function openedOn(iso) {
        var when = new Date(iso);
        return isNaN(when.getTime()) ? "" : when.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
      }

      function applicationRow(app) {
        var country = findCountry(app.countryId);
        var title = (country ? country.name : "Country") + " · " + (country ? routeTitle(country, app.route) || app.route : app.route);
        var job = findJob(app.roleId);
        var options = APP_STATUSES.map(function (item) {
          return '<option value="' + item[0] + '"' + (app.status === item[0] ? " selected" : "") + ">" + item[1] + "</option>";
        }).join("");
        return '<article class="app-row" id="app-' + escapeHtml(app.number) + '"><p class="app-number">' + escapeHtml(app.number) +
          '</p><div><h3>' + escapeHtml(title) + "</h3><p>" + (country && country.flag ? escapeHtml(country.flag) + " " : "") +
          (job ? escapeHtml(job.title + ", " + job.city) + " · " : "") + "Opened " + escapeHtml(openedOn(app.createdAt)) +
          '</p></div><label>Status<select data-app-status="' + escapeHtml(app.number) + '">' + options +
          '</select></label><div class="app-actions"><a class="text-link" href="contact.html?country=' + encodeURIComponent(app.countryId) +
          "&app=" + encodeURIComponent(app.number) + '">Prepare a message</a><button type="button" class="app-remove" data-remove-app="' +
          escapeHtml(app.number) + '">Remove</button></div></article>';
      }

      function permitCard(country) {
        var buttons = countryRoutes(country).map(function (route) {
          var note = route.id === "study" ? '<p class="permit-next">Second priority</p>' : "";
          var existing = findApplication(user, country.id, route.id);
          if (existing) {
            return note + '<a class="permit-state" href="#app-' + escapeHtml(existing.number) + '"><b>' + escapeHtml(route.title) +
              "</b><span>" + escapeHtml(existing.number) + " · " + escapeHtml(statusLabel(existing.status)) + "</span></a>";
          }
          return note + '<button type="button" data-start-app="' + escapeHtml(country.id) + "|" + escapeHtml(route.id) + '"><b>' +
            escapeHtml(route.title) + "</b><span>Start application</span></button>";
        }).join("");
        return '<article class="permit-card"><h3>' + (country.flag ? '<span aria-hidden="true">' + country.flag + "</span> " : "") +
          escapeHtml(country.name) + "</h3><p>" + escapeHtml(country.authority) + '</p><div class="permit-actions">' + buttons + "</div></article>";
      }

      var FILE_STAGES = [
        ["started", "Application received", "The file number is open on this device."],
        ["documents", "Documents marked", "Tick the papers you already hold. Do not upload scans."],
        ["ready", "Ready for the office", "The checklist is the one you want the office to see."],
        ["sent", "Message prepared", "A prepared message is not a permit filing."]
      ];
      var focusNumber = (location.hash || "").indexOf("#app-") === 0 ? location.hash.slice(5) : "";
      var primary = null;
      applications.forEach(function (app) {
        if (!primary && app.number === focusNumber) primary = app;
      });
      if (!primary) primary = applications[0] || null;
      function stageAt(status) {
        for (var i = 0; i < FILE_STAGES.length; i++) {
          if (FILE_STAGES[i][0] === status) return i;
        }
        return 0;
      }
      var stageNow = primary ? stageAt(primary.status) : -1;
      var advisorCopy = [
        "Tick the documents you already have. The list stays on this device.",
        "When the ticks match what you hold, move the file to Ready for the office.",
        "Write to the office with this file number. There is no chat inside this page.",
        "The office can read the message you prepared. A permit is filed only when they tell you it was."
      ];
      function stageRows() {
        var rows = FILE_STAGES.map(function (stage, index) {
          var state = index < stageNow ? "is-done" : (index === stageNow ? "is-now" : "");
          var label = index < stageNow ? "Done" : (index === stageNow ? "In progress" : "Upcoming");
          return '<li><button type="button" class="stage ' + state + '" data-set-stage="' + stage[0] + '"><i class="stage-dot" aria-hidden="true"></i><span><b>' +
            stage[1] + '</b><em>' + stage[2] + '</em></span><span class="stage-state">' + label + '</span></button></li>';
        });
        rows.push('<li><div class="stage"><i class="stage-dot" aria-hidden="true"></i><span><b>Decision recorded</b><em>Euroza does not grant the permit. This stays open until you are told the result.</em></span><span class="stage-state">Upcoming</span></div></li>');
        return rows.join("");
      }
      var primaryCountry = primary ? findCountry(primary.countryId) : null;
      var primaryJob = primary ? findJob(primary.roleId) : null;
      var primaryTitle = primary
        ? (primaryCountry ? primaryCountry.name : "Country") + " · " + (primaryCountry ? routeTitle(primaryCountry, primary.route) || primary.route : primary.route)
        : "No file yet";
      var pay = primary && primary.payments ? primary.payments : { invoice: false, part: false, balance: false };
      var meter = stageNow < 0 ? 0 : Math.round((stageNow / 4) * 100);
      function activityItems() {
        var items = FILE_STAGES.map(function (stage, index) {
          var kind = index < stageNow ? "done" : (index === stageNow ? "now" : "wait");
          return { title: stage[1], kind: kind, key: stage[0], order: index };
        });
        items.push({ title: "Permit decision", kind: "wait", key: "", order: 99 });
        var rank = { now: 0, done: 1, wait: 2 };
        items.sort(function (a, b) {
          if (rank[a.kind] !== rank[b.kind]) return rank[a.kind] - rank[b.kind];
          if (a.kind === "wait") return a.order - b.order;
          return b.order - a.order;
        });
        return items;
      }
      var activityHtml = primary ? activityItems().map(function (item) {
        var label = item.kind === "now" ? "In progress" : (item.kind === "done" ? "Done" : "Upcoming");
        var cls = item.kind === "now" ? "p" : (item.kind === "wait" ? "w" : "");
        if (!item.key) {
          return '<li class="' + cls + '"><div class="eb-line"><span>' + item.title + '</span><small>' + label + '</small></div></li>';
        }
        return '<li class="' + cls + '"><button type="button" data-set-stage="' + item.key + '"><span>' + item.title + '</span><small>' + label + '</small></button></li>';
      }).join("") : '<li class="w"><span>Application received</span><small>Upcoming</small></li>';
      var fileBoard = '<section class="eb-device" aria-label="My application"><div class="eb-device-head"><b>My application</b><button type="button" class="eb-bell" id="file-bell" aria-label="File updates"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/></svg>' +
        (primary ? '<i></i>' : '') + '</button></div><div class="eb-card"><div class="eb-row"><strong>' + escapeHtml(primaryTitle) + '</strong><span>' +
        (primary ? escapeHtml(primary.number) : "No file yet") + '</span></div><div class="eb-prog" aria-hidden="true"><i style="width:' + meter + '%"></i></div><div class="eb-row"><span>Overall progress</span><strong>' +
        (stageNow < 0 ? "Not started" : (stageNow + 1) + " of 5") + '</strong></div>' +
        (primaryJob ? '<p class="eb-job">' + escapeHtml(primaryJob.title + ", " + primaryJob.city) + '</p>' : '') +
        '</div><div class="eb-card"><div class="eb-row"><strong>Activity</strong><span>Latest first</span></div><ul class="eb-tl">' + activityHtml +
        '</ul></div><div class="eb-chat"><small>OFFICE</small>' + escapeHtml(primary ? advisorCopy[stageNow] : "Open a file from a country below. The stages appear after the number exists.") + '</div></section>';
      var others = applications.filter(function (app) { return !primary || app.number !== primary.number; });
      dashboardRoot.innerHTML = '<div class="container"><div id="country-focus" class="country-focus" hidden></div><div id="dash-home"><p class="crumb"><a href="home.html">Home</a> <span>/</span> Dashboard</p>' +
        '<div class="dash-head"><div><span class="eyebrow">YOUR FILE</span><h1 class="detail-title">Hello, ' + escapeHtml(user.firstName) + '.</h1>' +
        '<p class="detail-copy">Follow one file from the number you opened to the message you prepared. Euroza does not grant the permit, and this page does not take a payment.</p></div>' +
        '<button class="btn btn-light" type="button" id="log-out">Log out</button></div>' +
        '<div class="glance"><article><span>Open files</span><strong>' + applications.length + '</strong></article><article><span>In progress</span><strong>' +
        inProgress + '</strong></article><article><span>Documents marked</span><strong>' + docsMarked + ' of 4</strong></article><article><span>Saved roles</span><strong>' +
        saved.length + '</strong></article></div>' +
        '<div class="file-desk">' + fileBoard +
        '<div class="file-side"><section class="advisor-card" id="file-updates"><span class="eyebrow">UPDATES</span><h2>On this device</h2><p class="detail-copy">' +
        escapeHtml(primary ? advisorCopy[stageNow] : "Open a file from a country, then mark the documents you already hold.") +
        ' This note stays on the page. It is not a separate email.</p>' +
        (primary ? '<a class="btn" href="contact.html?country=' + encodeURIComponent(primary.countryId) + '&app=' + encodeURIComponent(primary.number) + '">Write to the office</a>' : '<a class="btn" href="#countries">Choose a country</a>') +
        '</section><section class="form-card"><h2>Documents you have</h2><p class="detail-copy">Mark what is already in your hands. Do not upload passport scans here.</p><div class="doc-list">' +
        docLabels.map(function (item) {
          return '<label><input type="checkbox" data-doc="' + item[0] + '"' + (user.documents[item[0]] ? " checked" : "") + '> <span>' + item[1] + '</span></label>';
        }).join("") + '</div></section>' +
        '<section class="form-card"><h2>Payment notes</h2><p class="detail-copy">These ticks are yours. This page does not take money, and a tick is not a receipt.</p><div class="pay-list">' +
        (primary
          ? '<label><input type="checkbox" data-pay="invoice"' + (pay.invoice ? " checked" : "") + '> <span>I have seen an invoice for ' + escapeHtml(primary.number) + '</span></label>' +
            '<label><input type="checkbox" data-pay="part"' + (pay.part ? " checked" : "") + '> <span>I marked the first part as paid</span></label>' +
            '<label><input type="checkbox" data-pay="balance"' + (pay.balance ? " checked" : "") + '> <span>I marked the balance as paid</span></label>'
          : '<p class="detail-copy">Open a file before you keep payment notes.</p>') +
        '</div></section></div></div>' +
        (others.length ? '<section class="dash-apps"><h2>Other files</h2><div class="app-list">' + others.map(applicationRow).join("") + '</div></section>' : '') +
        '<section class="dash-permits" id="countries"><h2>Open another file</h2><p class="detail-copy">Driving, warehouse, labour, and construction come first where a country lists them. A student visa is the next route where it is listed. France lists a student visa and a visit visa only. Euroza does not decide the visa.</p><div class="country-grid">' +
        countries.map(function (country) {
          var routes = countryRoutes(country);
          var work = routes.filter(function (route) { return workVisaIds[route.id]; }).length;
          var line = work ? work + " work visa" + (work === 1 ? "" : "s") + (routes.length > work ? " · more routes inside" : "") : routes.map(function (route) { return route.title; }).join(" · ");
          return '<button type="button" class="country-card dash-country" data-pick-country="' + escapeHtml(country.id) + '"><img src="' +
            country.image + '" alt="' + escapeHtml(country.imageAlt || country.name) + '"><div><h3>' +
            (country.flag ? escapeHtml(country.flag) + " " : "") + escapeHtml(country.name) + "</h3><p>" + escapeHtml(line) + "</p></div></button>";
        }).join("") + '</div><div id="country-desk" class="country-desk" hidden></div></section>' +
        '<div class="dash-grid"><section><h2>Roles on your dashboard</h2>' +
        (saved.length ? '<div class="dash-list">' + saved.map(function (job) { return roleCard(job, true); }).join("") + '</div>' : '<p class="detail-copy">You have not saved a role yet. Open a sample job and choose Save to my dashboard.</p><a class="btn" href="jobs.html">Browse jobs</a>') +
        (started.length ? '<h2 class="related-title">Checks already started</h2><p class="detail-copy">These roles share the requirement ticks in this browser. They are not saved to the account until you choose Save.</p><div class="dash-list">' + started.map(function (job) { return roleCard(job, false); }).join("") + '</div>' : '') +
        '</section><aside class="dash-side"><section class="form-card"><h2>Your details</h2><form id="profile-form" class="login-fields"><label>First name<input name="first_name" value="' +
        escapeHtml(user.firstName) + '" required></label><label>Last name<input name="last_name" value="' + escapeHtml(user.lastName) +
        '" required></label><label>Phone <span class="optional">optional</span><input name="phone" value="' + escapeHtml(user.phone) +
        '"></label><p class="detail-copy">' + escapeHtml(user.email) + '</p><button class="btn" type="submit">Save details</button><p class="form-note" id="profile-note" role="status"></p></form></section></aside></div>' +
        '<section class="dash-messages"><h2>Messages you prepared</h2>' +
        (user.enquiries.length ? user.enquiries.map(function (item) {
          var when = new Date(item.at);
          var whenText = isNaN(when.getTime()) ? "" : when.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
          return '<article class="dash-message"><strong>' + escapeHtml(item.subject) + '</strong><span>' + escapeHtml(whenText) +
            '</span><pre>' + escapeHtml(item.body) + '</pre></article>';
        }).join("") : '<p class="detail-copy">When you prepare an email while you are signed in, a copy appears here. Euroza still does not send or store it on a server.</p>') +
        '</section></div></div>';

      var fileBell = document.getElementById("file-bell");
      if (fileBell) {
        fileBell.addEventListener("click", function () {
          var updates = document.getElementById("file-updates");
          if (updates) updates.scrollIntoView({ block: "nearest" });
        });
      }

      document.getElementById("log-out").addEventListener("click", function () {
        localStorage.removeItem(SESSION_KEY);
        localStorage.removeItem(CASE_TOKEN_KEY);
        window.location.href = "home.html";
      });

      dashboardRoot.querySelectorAll("[data-remove-role]").forEach(function (button) {
        button.addEventListener("click", function () {
          var id = button.getAttribute("data-remove-role");
          var fresh = currentUser();
          fresh.savedRoles = fresh.savedRoles.filter(function (roleId) { return roleId !== id; });
          saveUser(fresh);
          window.location.reload();
        });
      });

      dashboardRoot.querySelectorAll("[data-keep-role]").forEach(function (button) {
        button.addEventListener("click", function () {
          rememberRole(button.getAttribute("data-keep-role"));
          window.location.reload();
        });
      });

      function bindStart(button) {
        button.addEventListener("click", function () {
          var parts = button.getAttribute("data-start-app").split("|");
          var created = openApplication(currentUser(), parts[0], parts[1], "");
          if (!created) return;
          location.hash = "country-" + parts[0];
          location.reload();
        });
      }

      function showCountry(id) {
        var country = findCountry(id);
        var focus = document.getElementById("country-focus");
        var home = document.getElementById("dash-home");
        if (!country || !focus || !home) return;
        var mine = (currentUser().applications || []).filter(function (app) { return app.countryId === country.id; });
        var started = {};
        mine.forEach(function (app) { started[app.route] = app; });
        var remaining = countryRoutes(country).filter(function (route) { return !started[route.id]; });
        home.hidden = true;
        focus.hidden = false;
        focus.innerHTML = '<button type="button" class="btn btn-light" id="country-back">Back</button>' +
          '<article class="country-focus-hero"><img src="' + country.image + '" alt="' + escapeHtml(country.imageAlt || country.name) + '"><div><p class="eyebrow">' +
          escapeHtml(country.capital || "") + "</p><h1>" + (country.flag ? escapeHtml(country.flag) + " " : "") + escapeHtml(country.name) +
          "</h1><p>" + escapeHtml(country.salaryNote || country.authority || "") + "</p></div></article>" +
          "<section><h2>Applications for " + escapeHtml(country.name) + "</h2><p class=\"detail-copy\">Only this country is open. Euroza does not decide the visa.</p>" +
          (mine.length ? '<div class="app-list">' + mine.map(applicationRow).join("") + "</div>" : "<p class=\"detail-copy\">You have not started a file for " + escapeHtml(country.name) + " yet.</p>") +
          "</section>" +
          (remaining.length ? "<section><h2>Visas you can open</h2><div class=\"permit-actions\">" +
          remaining.map(function (route) {
            var note = route.id === "study" ? '<p class="permit-next">Second priority</p>' : "";
            return note + '<button type="button" data-start-app="' + escapeHtml(country.id) + "|" + escapeHtml(route.id) + '"><b>' +
              escapeHtml(route.title) + "</b><span>Start application</span></button>";
          }).join("") + "</div></section>" : "");
        document.getElementById("country-back").addEventListener("click", function () {
          history.replaceState(null, "", location.pathname + location.search);
          focus.hidden = true;
          home.hidden = false;
          window.scrollTo(0, 0);
        });
        focus.querySelectorAll("[data-start-app]").forEach(bindStart);
        focus.querySelectorAll("[data-app-status]").forEach(function (select) {
          select.addEventListener("change", function () {
            var number = select.getAttribute("data-app-status");
            var fresh = currentUser();
            (fresh.applications || []).forEach(function (app) {
              if (app.number === number) {
                app.status = select.value;
                app.updatedAt = new Date().toISOString();
              }
            });
            saveUser(fresh);
            location.hash = "country-" + country.id;
            location.reload();
          });
        });
        window.scrollTo(0, 0);
      }

      dashboardRoot.querySelectorAll("[data-pick-country]").forEach(function (button) {
        button.addEventListener("click", function () {
          var id = button.getAttribute("data-pick-country");
          location.hash = "country-" + id;
          showCountry(id);
        });
      });
      var openedCountry = (location.hash || "").match(/^#country-([a-z]+)$/);
      if (openedCountry) showCountry(openedCountry[1]);

      dashboardRoot.querySelectorAll("[data-app-status]").forEach(function (select) {
        select.addEventListener("change", function () {
          var number = select.getAttribute("data-app-status");
          var fresh = currentUser();
          (fresh.applications || []).forEach(function (app) {
            if (app.number === number) {
              app.status = select.value;
              app.updatedAt = new Date().toISOString();
            }
          });
          saveUser(fresh);
          location.hash = "app-" + number;
          location.reload();
        });
      });

      dashboardRoot.querySelectorAll("[data-remove-app]").forEach(function (button) {
        button.addEventListener("click", function () {
          var number = button.getAttribute("data-remove-app");
          var fresh = currentUser();
          fresh.applications = (fresh.applications || []).filter(function (app) { return app.number !== number; });
          saveUser(fresh);
          location.hash = "applications";
          location.reload();
        });
      });

      dashboardRoot.querySelectorAll("[data-doc]").forEach(function (box) {
        box.addEventListener("change", function () {
          var fresh = currentUser();
          fresh.documents[box.getAttribute("data-doc")] = box.checked;
          saveUser(fresh);
          var marked = docLabels.filter(function (item) { return fresh.documents[item[0]]; }).length;
          if (primary && marked === docLabels.length && fresh.applications) {
            fresh.applications.forEach(function (app) {
              if (app.number === primary.number && app.status === "started") app.status = "documents";
            });
            saveUser(fresh);
            location.hash = "app-" + primary.number;
            location.reload();
          }
        });
      });

      dashboardRoot.querySelectorAll("[data-set-stage]").forEach(function (button) {
        button.addEventListener("click", function () {
          if (!primary) return;
          var fresh = currentUser();
          (fresh.applications || []).forEach(function (app) {
            if (app.number === primary.number) {
              app.status = button.getAttribute("data-set-stage");
              app.updatedAt = new Date().toISOString();
            }
          });
          saveUser(fresh);
          location.hash = "app-" + primary.number;
          location.reload();
        });
      });

      dashboardRoot.querySelectorAll("[data-pay]").forEach(function (box) {
        box.addEventListener("change", function () {
          if (!primary) return;
          var fresh = currentUser();
          (fresh.applications || []).forEach(function (app) {
            if (app.number !== primary.number) return;
            if (!app.payments) app.payments = { invoice: false, part: false, balance: false };
            app.payments[box.getAttribute("data-pay")] = box.checked;
            app.updatedAt = new Date().toISOString();
          });
          saveUser(fresh);
        });
      });

      document.getElementById("profile-form").addEventListener("submit", function (event) {
        event.preventDefault();
        var data = new FormData(event.target);
        var fresh = currentUser();
        var firstName = String(data.get("first_name") || "").trim();
        var lastName = String(data.get("last_name") || "").trim();
        var phone = String(data.get("phone") || "").trim();
        var note = document.getElementById("profile-note");
        if (!firstName || !lastName) {
          note.textContent = "Keep both your first name and your last name.";
          return;
        }
        if (phone && phone.replace(/\D/g, "").length < 6) {
          note.textContent = "Add a phone number we can read, or leave it empty.";
          return;
        }
        fresh.firstName = firstName;
        fresh.lastName = lastName;
        fresh.phone = phone;
        saveUser(fresh);
        note.textContent = "Saved on this device.";
        paintAccountNav();
      });
    }
  }

  var enquiryName = document.querySelector("#enquiry-form [name=name]");
  var signedIn = currentUser();
  if (signedIn && enquiryName && !enquiryName.value) {
    enquiryName.value = (signedIn.firstName + " " + signedIn.lastName).trim();
    var enquiryEmail = document.querySelector("#enquiry-form [name=email]");
    var enquiryPhone = document.querySelector("#enquiry-form [name=phone]");
    if (enquiryEmail && !enquiryEmail.value) enquiryEmail.value = signedIn.email;
    if (enquiryPhone && !enquiryPhone.value && signedIn.phone) enquiryPhone.value = signedIn.phone;
  }

  var header = document.querySelector(".site-header");
  function paintHeader() {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 8);
  }
  paintHeader();
  window.addEventListener("scroll", paintHeader, { passive: true });

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var canReveal = !reduceMotion && "IntersectionObserver" in window;
  if (!canReveal) return;

  var observed = new Set();
  var groups = new WeakMap();
  var revealObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      var target = entry.target;
      revealObserver.unobserve(target);
      observed.delete(target);
      var reveal = target._eurozaReveal;
      if (reveal) reveal();
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -10% 0px" });

  function watch(element, reveal) {
    element._eurozaReveal = reveal;
    observed.add(element);
    revealObserver.observe(element);
  }

  function forgetTree(node) {
    if (!node || node.nodeType !== 1) return;
    if (observed.has(node)) {
      revealObserver.unobserve(node);
      observed.delete(node);
    }
    Array.prototype.forEach.call(node.children || [], forgetTree);
  }

  function blocked(element) {
    return Boolean(element.closest("header, footer, .hero-cover, .listing-bar, .theme-switch, .whatsapp, .skip-link"));
  }

  function kids(parent) {
    return Array.prototype.filter.call(parent.children, function (node) { return node.nodeType === 1; });
  }

  function slot(index) {
    return window.matchMedia("(max-width: 900px)").matches ? Math.min(index, 5) : index;
  }

  function onDashboard(element) {
    return Boolean(element.closest(".dash-page"));
  }

  function settle(element) {
    function done(event) {
      if (event.target !== element) return;
      if (event.propertyName !== "opacity" && event.propertyName !== "transform") return;
      element.classList.add("reveal-settled");
      element.removeEventListener("transitionend", done);
    }
    element.addEventListener("transitionend", done);
  }

  function startCount(element) {
    if (!element || element.dataset.counted || !element.dataset.count) return;
    element.dataset.counted = "1";
    var target = parseInt(element.dataset.count, 10);
    var suffix = element.dataset.suffix || "";
    var duration = 1600;
    var started = performance.now();
    function frame(now) {
      var progress = Math.min(1, (now - started) / duration);
      var eased = 1 - Math.pow(1 - progress, 3);
      element.textContent = String(Math.round(target * eased)) + suffix;
      if (progress < 1) requestAnimationFrame(frame);
      else element.textContent = String(target) + suffix;
    }
    requestAnimationFrame(frame);
  }

  function show(element) {
    if (!element || element.classList.contains("reveal-show")) return;
    element.classList.add("reveal-show");
    settle(element);
    if (element.dataset.count) startCount(element);
    element.querySelectorAll("[data-count]").forEach(startCount);
  }

  function showSoon(elements) {
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { elements.forEach(show); });
    });
  }

  function prepare(element, variant, index) {
    if (!element || element.dataset.revealBound || blocked(element)) return false;
    element.dataset.revealBound = "1";
    element.dataset.reveal = variant;
    element.style.setProperty("--i", String(index));
    element.style.setProperty("--reveal-delay", "0ms");
    element.classList.add("reveal-hide");
    return true;
  }

  function arm(element, variant) {
    if (!element || element.dataset.revealBound || blocked(element)) return;
    var parent = element.parentElement;
    while (parent) {
      if (parent.dataset && parent.dataset.revealBound) return;
      parent = parent.parentElement;
    }
    if (!prepare(element, variant, 0)) return;
    if (onDashboard(element)) showSoon([element]);
    else watch(element, function () { show(element); });
  }

  function armGroup(parent, variant) {
    if (!parent || blocked(parent)) return;
    var state = groups.get(parent);
    if (!state) {
      state = { variant: variant, onLoad: onDashboard(parent), revealed: false };
      groups.set(parent, state);
      if (!state.onLoad) {
        watch(parent, function () {
          state.revealed = true;
          kids(parent).forEach(show);
        });
      }
    }
    var fresh = [];
    kids(parent).forEach(function (child, index) {
      if (prepare(child, state.variant, slot(index))) fresh.push(child);
    });
    if (fresh.length && (state.onLoad || state.revealed)) showSoon(fresh);
  }

  function markCounts(root) {
    root.querySelectorAll(".stats-strip .stats-grid strong").forEach(function (element) {
      if (element.dataset.count) return;
      var match = (element.textContent || "").trim().match(/^(\d+)([+%]?)$/);
      if (!match) return;
      element.dataset.count = match[1];
      element.dataset.suffix = match[2] || "";
    });
  }

  function scan(root) {
    markCounts(root);
    [
      [".country-grid", "up"],
      [".job-grid", "up"],
      [".listing-grid", "up"],
      [".category-grid", "up"],
      [".benefit-grid", "up"],
      [".faq-list", "up"],
      [".process-list", "up"],
      [".info-grid", "up"],
      [".safety-art", "up"],
      [".testimonial-grid", "up"],
      [".glance", "fade"],
      [".route-grid", "up"],
      [".stats-grid", "up"],
      [".lifestyle-grid", "zoom"],
      [".works-line", "up"],
      [".dash-list", "fade"],
      [".salary-bars", "up"],
      [".cost-list", "fade"],
      [".contact-scenes", "zoom"],
      [".about-mosaic", "zoom"],
      [".req-list", "up"]
    ].forEach(function (pair) {
      root.querySelectorAll(pair[0]).forEach(function (parent) { armGroup(parent, pair[1]); });
    });
    root.querySelectorAll(".works-step figure, .salary-photo, .detail-hero .shot, .trust-images img").forEach(function (photo) {
      arm(photo, "zoom");
    });
    root.querySelectorAll(".works-step").forEach(function (step, index) {
      arm(step, index % 2 === 0 ? "left" : "right");
    });
    root.querySelectorAll(".split, .contact-layout, .detail-split").forEach(function (row) {
      kids(row).forEach(function (column, index) {
        arm(column, index % 2 === 0 ? "left" : "right");
      });
    });
    root.querySelectorAll(".section-heading, .process-copy, .payment-card, .payment-inner > .eyebrow, .payment-inner > h2, .payment-inner > p, .final-cta .container, .works-cta .container, .works-timeline h2, .works-lead, .related-title").forEach(function (block) {
      arm(block, "up");
    });
  }

  var queued = false;
  new MutationObserver(function (mutations) {
    var structural = false;
    mutations.forEach(function (mutation) {
      Array.prototype.forEach.call(mutation.removedNodes, function (node) {
        if (node.nodeType === 1) {
          structural = true;
          forgetTree(node);
        }
      });
      Array.prototype.forEach.call(mutation.addedNodes, function (node) {
        if (node.nodeType === 1) structural = true;
      });
    });
    if (!structural || queued) return;
    queued = true;
    requestAnimationFrame(function () {
      queued = false;
      scan(document);
    });
  }).observe(document.body, { childList: true, subtree: true });
  scan(document);
})();
