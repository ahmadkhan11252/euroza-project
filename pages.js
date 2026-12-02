(function () {
  var data = window.EUROZA;
  if (!data) return;

  var page = document.body.getAttribute("data-page");
  var root = document.getElementById("page");
  if (!page || !root) return;

  var storeKey = "euroza-checks";

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function countryById(id) {
    return data.countries.find(function (country) { return country.id === id; });
  }

  function jobById(id) {
    return data.jobs.find(function (job) { return job.id === id; });
  }

  function jobsForCountry(id) {
    return data.jobs.filter(function (job) { return job.country === id; });
  }

  function readChecks() {
    try {
      var saved = JSON.parse(localStorage.getItem(storeKey) || "{}");
      return saved && typeof saved === "object" ? saved : {};
    } catch (error) {
      return {};
    }
  }

  function writeCheck(id, met) {
    var saved = readChecks();
    saved[id] = Boolean(met);
    localStorage.setItem(storeKey, JSON.stringify(saved));
  }

  function clearChecks(ids) {
    var saved = readChecks();
    ids.forEach(function (id) { delete saved[id]; });
    localStorage.setItem(storeKey, JSON.stringify(saved));
  }

  function query() {
    return new URLSearchParams(window.location.search);
  }

  function flagBadge(flag) {
    return flag ? '<span class="flag-badge" aria-hidden="true">' + flag + '</span>' : '';
  }

  function shot(src, alt, flag) {
    return '<div class="shot"><img src="' + src + '" alt="' + alt + '">' + flagBadge(flag) + '</div>';
  }

  function jobCard(job) {
    var country = countryById(job.country);
    return '<article class="job-card"><div class="job-shot"><img src="' + job.image + '" alt="">' + flagBadge(country.flag) +
      '</div><div class="job-body"><span class="job-type">' +
      escapeHtml(job.type.toUpperCase()) + '</span><h3>' + escapeHtml(job.title) + '</h3><p>' +
      escapeHtml(job.city) + ', ' + escapeHtml(country.name) + '</p><div class="job-meta"><strong>' +
      escapeHtml(job.salary) + ' <small>/ month*</small></strong><a href="job.html?id=' + encodeURIComponent(job.id) +
      '">Details</a></div></div></article>';
  }

  function countryCard(country) {
    var count = jobsForCountry(country.id).length;
    var label = country.label ? '<span class="country-label">' + escapeHtml(country.label.toUpperCase()) + '</span>' : '';
    return '<article class="country-card"><img src="' + country.image + '" alt="' + escapeHtml(country.imageAlt) + '">' +
      label + flagBadge(country.flag) + '<div><h3>' + escapeHtml(country.name) + '</h3><p>' + count + ' sample roles</p><a href="country.html?id=' +
      encodeURIComponent(country.id) + '">Explore country →</a></div></article>';
  }

  function missing(title, href, label) {
    document.title = title + " | Euroza";
    root.innerHTML = '<div class="container narrow"><span class="eyebrow">NOT ON THIS LIST</span><h1 class="detail-title">' +
      escapeHtml(title) + '</h1><p class="detail-copy">The link does not match a page in the Euroza sample library.</p><a class="btn" href="' +
      href + '">' + label + '</a></div>';
  }

  function renderCountries() {
    document.title = "Countries | Euroza";
    root.innerHTML = '<div class="container"><div class="section-heading"><span class="eyebrow">FIND YOUR DESTINATION</span><h1>Choose your country</h1><p>' +
      data.countries.length + ' European destinations. Open one to read how work, living costs, and permits are usually described, then see the sample roles stored for that country.</p></div><div class="country-grid">' +
      data.countries.map(countryCard).join("") + '</div><p class="disclaimer">Living costs and pay notes are indicative ranges for planning. They are not quotes, contracts, or visa advice.</p></div>';
  }

  function routeCards(country) {
    return (country.routes || []).map(function (route) {
      return '<article><span class="eyebrow">' + escapeHtml(route.kicker) + '</span><h2>' + escapeHtml(route.title) +
        '</h2><p class="detail-copy">' + escapeHtml(route.body) + '</p><ul class="check-list">' +
        route.checks.map(function (item) { return '<li>' + escapeHtml(item) + '</li>'; }).join("") +
        '</ul><p><a class="text-link" href="file.html?start=' + encodeURIComponent(country.id) + '&route=' + encodeURIComponent(route.id) + '">Start this application →</a></p></article>';
    }).join("");
  }

  function renderCountry() {
    var country = countryById(query().get("id"));
    if (!country) {
      missing("That country is not listed", "countries.html", "All countries");
      return;
    }
    var offersWork = (country.services || []).indexOf("driving") !== -1;
    document.title = (offersWork ? "Work in " : "Routes for ") + country.name + " | Euroza";
    var roles = jobsForCountry(country.id);
    var facts = [
      ["Capital", country.capital],
      ["Currency", country.currency],
      ["Language", country.language],
      ["Climate", country.climate],
      ["Working time", country.hours],
      ["Paid leave", country.leave]
    ];
    function cell(label, value) {
      return '<div><dt>' + escapeHtml(label) + '</dt><dd>' + value + '</dd></div>';
    }
    root.innerHTML = '<div class="container guide-page">' +
      '<p class="crumb"><a href="countries.html">Countries</a> <span>/</span> ' + escapeHtml(country.name) + '</p>' +
      '<div class="guide-hero"><figure class="guide-photo"><img src="' + country.image + '" alt="' + escapeHtml(country.imageAlt) + '"><figcaption>' + escapeHtml(country.name) + '</figcaption></figure>' +
      '<div class="guide-copy"><span class="eyebrow">COUNTRY GUIDE</span><h1 class="detail-title">' + (offersWork ? "Work in " : "Routes for ") + escapeHtml(country.name) +
      '</h1><p class="guide-meta">' + escapeHtml(country.capital) + ' · ' + escapeHtml(country.currency) + '</p><p class="detail-copy">' + escapeHtml(country.lifestyle) +
      '</p><p class="detail-copy">' + escapeHtml(country.salaryNote) + '</p><div class="guide-actions">' +
      (roles.length ? '<a class="btn" href="jobs.html?country=' + encodeURIComponent(country.id) + '">See ' + roles.length + ' work visas</a>' : '') +
      '<a class="btn btn-light" href="file.html">Open applications</a><a class="btn btn-light" href="contact.html?country=' + encodeURIComponent(country.id) + '">Ask about ' + escapeHtml(country.name) + '</a></div></div></div>' +
      '<section class="guide-panel"><span class="eyebrow">THE COUNTRY</span><h2>Facts for ' + escapeHtml(country.name) + '</h2><dl class="guide-facts">' +
      facts.map(function (fact) { return cell(fact[0], escapeHtml(fact[1])); }).join("") + '</dl></section>' +
      '<section class="guide-panel"><span class="eyebrow">THE OFFICE</span><h2>Ask Euroza about ' + escapeHtml(country.name) + '</h2><dl class="guide-facts guide-office">' +
      cell("Email", '<a href="mailto:info.eurozaglobal@gmail.com">info.eurozaglobal@gmail.com</a>') +
      cell("Phone", '<a href="tel:+393280496165">+39 328 049 6165</a>') +
      cell("WhatsApp", '<a href="https://wa.me/393280496165?text=Hello%20Euroza%20Global%20Consultant%2C%20I%20would%20like%20to%20know%20more%20about%20your%20services." target="_blank" rel="noopener noreferrer">+39 328 049 6165</a>') +
      cell("Office", "Via Vicolo Moia, Iseo BS, Italy") +
      cell("TikTok", '<a href="https://www.tiktok.com/@euroza1" target="_blank" rel="noopener noreferrer">tiktok.com/@euroza1</a>') +
      '</dl></section>' +
      '<div class="route-grid">' + routeCards(country) + '</div>' +
      '<div class="guide-split"><section class="guide-panel"><h2>Food, rent, and getting around</h2><p class="detail-copy">These are ranges people often quote. Your own costs will differ.</p><div class="cost-list">' +
      country.costs.map(function (row) {
        return '<div><b>' + escapeHtml(row[0]) + '</b><span>' + escapeHtml(row[1]) + '</span></div>';
      }).join("") + '</div></section><section class="guide-panel"><h2>What this page is for</h2><p class="detail-copy">' +
      (offersWork
        ? 'Use it to compare the work route, the study route, everyday costs, and the sample roles stored for '
        : 'Use it to compare the routes listed here and everyday costs for ') +
      escapeHtml(country.name) + '. It is not an application and it is not a government decision.</p><ul class="check-list">' +
      '<li>Only the routes listed on this page</li>' +
      (country.routes || []).map(function (route) { return '<li>' + escapeHtml(route.title) + '</li>'; }).join("") +
      '<li>Sample work visas only where this country offers them</li></ul></section></div>' +
      (roles.length ? '<div class="section-heading heading-row"><div><span class="eyebrow">WORK VISAS</span><h2>Work visas for ' + escapeHtml(country.name) +
      '</h2></div><a class="text-link" href="jobs.html?country=' + encodeURIComponent(country.id) + '">Open the list →</a></div><div class="job-grid">' +
      roles.map(jobCard).join("") + '</div><p class="disclaimer">*Pay is not stated on these samples. They are not vacancies or offers.</p>' : '') + '</div>';
  }

  function listingCard(job) {
    var place = countryById(job.country);
    var label = job.categoryLabel || "Role";
    return '<article class="listing-card"><a class="listing-photo" href="job.html?id=' + encodeURIComponent(job.id) + '"><img src="' +
      job.image + '" alt="' + escapeHtml(job.title + " in " + job.city) + '"><span class="listing-pills"><span>' +
      escapeHtml(label) + '</span><span class="listing-sample">Sample</span></span></a><div class="listing-body"><div class="listing-head"><h3>' +
      escapeHtml(job.title) + '</h3><span class="listing-pay">' + escapeHtml(job.salary) + '/mo</span></div><p class="listing-place"><span aria-hidden="true">' +
      (place.flag || "") + '</span>' + escapeHtml(job.city + ", " + place.name) + '</p><p class="listing-about">' + escapeHtml(job.about) +
      '</p><div class="listing-foot"><div><p>Contract</p><strong>' + escapeHtml(job.type) + '</strong><small>Sample listing</small></div><div class="listing-actions"><a class="listing-apply" href="contact.html?role=' +
      encodeURIComponent(job.id) + '">Ask the team →</a><a class="listing-more" href="job.html?id=' + encodeURIComponent(job.id) + '">More details</a></div></div></div></article>';
  }

  function renderJobs() {
    document.title = "Find your job in Europe | Euroza";
    var params = query();
    var category = params.get("category") || "";
    var country = params.get("country") || "";
    var search = (params.get("q") || "").trim().toLowerCase();
    var page = parseInt(params.get("page") || "1", 10);
    if (!page || page < 1) page = 1;
    var pageSize = 12;
    var jobCountries = data.countries.filter(function (item) {
      return data.jobs.some(function (job) { return job.country === item.id; });
    });
    var categories = [];
    data.jobs.forEach(function (job) {
      if (categories.indexOf(job.category) === -1) categories.push(job.category);
    });
    var filtered = data.jobs.filter(function (job) {
      if (category && job.category !== category) return false;
      if (country && job.country !== country) return false;
      if (search) {
        var place = countryById(job.country);
        var haystack = (job.title + " " + job.city + " " + place.name + " " + (job.categoryLabel || "") + " " + job.about).toLowerCase();
        if (haystack.indexOf(search) === -1) return false;
      }
      return true;
    });
    var pages = Math.max(1, Math.ceil(filtered.length / pageSize));
    if (page > pages) page = pages;
    var start = (page - 1) * pageSize;
    var visibleJobs = filtered.slice(start, start + pageSize);
    var visibleCountries = jobCountries;

    function option(value, label, selected) {
      return '<option value="' + escapeHtml(value) + '"' + (selected ? ' selected' : '') + '>' + escapeHtml(label) + '</option>';
    }

    function pill(id, label, active) {
      return '<button type="button" class="hero-pill' + (active ? ' is-active' : '') + '" data-kind="country" data-id="' +
        escapeHtml(id) + '" aria-pressed="' + (active ? 'true' : 'false') + '">' + label + '</button>';
    }

    var pills = pill("", "All countries", !country) + visibleCountries.map(function (item) {
      return pill(item.id, (item.flag ? item.flag + " " : "") + escapeHtml(item.name), country === item.id);
    }).join("");

    var range = filtered.length ? (start + 1) + '–' + Math.min(start + pageSize, filtered.length) : '0';
    var emptyCopy = country && !data.jobs.some(function (job) { return job.country === country; })
      ? "Euroza does not offer a work visa for this country. Open the country page for the visa that is available."
      : "No sample roles match this search. Clear a filter and try again.";
    var cards = visibleJobs.length ? visibleJobs.map(listingCard).join("") : '<p class="listing-empty">' + emptyCopy + '</p>';
    var pageLinks = '';
    if (pages > 1) {
      pageLinks = '<nav class="listing-pages" aria-label="Pages">';
      for (var n = 1; n <= pages; n++) {
        pageLinks += '<button type="button" class="hero-pill' + (n === page ? ' is-active' : '') + '" data-kind="page" data-id="' + n + '">' + n + '</button>';
      }
      pageLinks += '</nav>';
    }

    root.innerHTML = '<section class="jobs-hero"><img src="https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?auto=format&fit=crop&w=1800&q=80" alt="A European city skyline"><div class="jobs-hero-copy"><p>' +
      data.jobs.length + ' sample roles</p><h1>Find your job<br>in Europe</h1><p class="jobs-hero-lead">Each card opens its own page, with the country notes and a requirement check. These are samples, not vacancies you can accept today.</p><div class="hero-pills" aria-label="Filter by country">' +
      pills + '</div></div></section><section class="listing-bar"><form class="container listing-filters" id="job-filters"><select name="country" aria-label="Country">' +
      option("", "All countries", !country) + jobCountries.map(function (item) { return option(item.id, item.name, country === item.id); }).join("") +
      '</select><select name="category" aria-label="Category">' + option("", "All categories", !category) +
      categories.map(function (id) { return option(id, data.categoryName[id], category === id); }).join("") +
      '</select><label class="listing-search"><span class="sr-only">Search positions</span><input name="q" type="search" value="' +
      escapeHtml(params.get("q") || "") + '" placeholder="Search positions..."></label><button class="btn" type="submit">Filter</button></form></section><section class="listing-board"><div class="container"><p class="listing-count">Showing ' +
      range + ' of <strong>' + filtered.length + ' sample roles</strong></p><div class="listing-grid">' + cards + '</div>' + pageLinks +
      '<p class="disclaimer">Titles, cities, and pay are sample content, not verified vacancies or offers.</p></div></section>';

    function go(kind, id) {
      var next = new URL(window.location.href);
      if (kind === "list") {
        if (id) next.searchParams.set("list", id);
        else next.searchParams.delete("list");
      } else if (kind === "page") {
        if (id && id !== "1") next.searchParams.set("page", id);
        else next.searchParams.delete("page");
      } else if (id) {
        next.searchParams.set(kind, id);
        next.searchParams.delete("page");
      } else {
        next.searchParams.delete(kind);
        next.searchParams.delete("page");
      }
      window.location.href = next.pathname + next.search;
    }

    root.querySelectorAll(".hero-pill").forEach(function (chip) {
      chip.addEventListener("click", function () {
        go(chip.getAttribute("data-kind"), chip.getAttribute("data-id") || "");
      });
    });

    var form = document.getElementById("job-filters");
    if (form) {
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        var next = new URL(window.location.href);
        ["country", "category", "q"].forEach(function (key) {
          var value = String(new FormData(form).get(key) || "").trim();
          if (value) next.searchParams.set(key, value);
          else next.searchParams.delete(key);
        });
        next.searchParams.delete("page");
        window.location.href = next.pathname + next.search;
      });
    }
  }

  function renderJob() {
    var job = jobById(query().get("id"));
    if (!job) {
      missing("That role is not listed", "jobs.html", "All sample jobs");
      return;
    }
    var country = countryById(job.country);
    document.title = job.title + " in " + job.city + " | Euroza";
    var saved = readChecks();
    var reqs = job.requirements.map(function (id) { return data.requirements[id]; });
    var related = jobsForCountry(job.country).filter(function (item) { return item.id !== job.id; });

    function requirementItem(item) {
      var met = Boolean(saved[item.id]);
      return '<li class="req-item ' + (met ? 'met' : 'gap') + '" data-req-row="' + item.id + '"><label><input type="checkbox" data-req="' +
        item.id + '"' + (met ? ' checked' : '') + '> <span>' + escapeHtml(item.label) + '</span></label><strong class="req-state">' +
        (met ? 'You meet this' : 'Not yet') + '</strong></li>';
    }

    function scoreText() {
      var metCount = reqs.filter(function (item) { return readChecks()[item.id]; }).length;
      if (metCount === reqs.length) {
        return 'You meet all ' + reqs.length + ' listed requirements for this sample role. An employer can still ask for more.';
      }
      return 'You meet ' + metCount + ' of ' + reqs.length + ' requirements. ' + (reqs.length - metCount) + ' still show as not yet.';
    }

    root.innerHTML = '<div class="container"><p class="crumb"><a href="jobs.html">Jobs</a> <span>/</span> <a href="country.html?id=' +
      encodeURIComponent(country.id) + '">' + escapeHtml(country.name) + '</a> <span>/</span> ' + escapeHtml(job.title) + '</p>' +
      '<div class="detail-hero">' + shot(job.image, "", country.flag) + '<div><span class="eyebrow">' + escapeHtml((job.categoryLabel || "Role").toUpperCase()) +
      '</span><h1 class="detail-title">' + escapeHtml(job.title) + '</h1><p class="detail-copy">' + escapeHtml(job.about) + '</p><p class="detail-copy"><strong>' +
      escapeHtml(job.salary) + ' / month*</strong> · ' + escapeHtml(job.city) + ', ' + escapeHtml(country.name) + '</p><div class="hero-buttons"><a class="btn" href="file.html?start=' + encodeURIComponent(country.id) + '&route=' + encodeURIComponent(job.route || job.category) + '&role=' + encodeURIComponent(job.id) + '">Start this work visa application</a><button class="btn btn-light" type="button" id="save-role" data-role="' + escapeHtml(job.id) + '">Save to my account</button></div></div></div>' +
      '<div class="glance"><article><span>Country</span><strong>' + escapeHtml(country.name) + '</strong></article><article><span>City</span><strong>' +
      escapeHtml(job.city) + '</strong></article><article><span>Hours</span><strong>' + escapeHtml(job.hours) + '</strong></article><article><span>Contract</span><strong>' +
      escapeHtml(job.contract) + '</strong></article><article><span>Accommodation</span><strong>' + escapeHtml(job.accommodation) + '</strong></article><article><span>Flight</span><strong>' +
      escapeHtml(job.flight) + '</strong></article><article><span>Work permit</span><strong>Decided by ' + escapeHtml(country.authority) + '</strong></article><article><span>Status</span><strong>Sample listing</strong></article><article><span>Email</span><strong><a href="mailto:info.eurozaglobal@gmail.com">info.eurozaglobal@gmail.com</a></strong></article><article><span>Phone</span><strong><a href="tel:+393280496165">+39 328 049 6165</a></strong></article><article><span>Office</span><strong>Via Vicolo Moia, Iseo BS, Italy</strong></article><article><span>TikTok</span><strong><a href="https://www.tiktok.com/@euroza1" target="_blank" rel="noopener noreferrer">tiktok.com/@euroza1</a></strong></article><article><span>WhatsApp</span><strong><a href="https://wa.me/393280496165?text=Hello%20Euroza%20Global%20Consultant%2C%20I%20would%20like%20to%20know%20more%20about%20your%20services." target="_blank" rel="noopener noreferrer">+39 328 049 6165</a></strong></article><article><span>Gmail</span><strong><a href="https://mail.google.com/mail/?view=cm&fs=1&to=info.eurozaglobal@gmail.com&su=Hello%20Euroza" target="_blank" rel="noopener noreferrer">info.eurozaglobal@gmail.com</a></strong></article></div>' +
      '<div class="detail-split"><section><h2>What the work involves</h2><ul class="check-list">' + job.duties.map(function (duty) {
        return '<li>' + escapeHtml(duty) + '</li>';
      }).join("") + '</ul><p class="detail-copy"><a class="text-link" href="country.html?id=' + encodeURIComponent(country.id) + '">Read the ' +
      escapeHtml(country.name) + ' country page →</a></p></section><section><h2>Check your requirements</h2><p class="detail-copy">Tick what you already have. Euroza keeps the ticks in this browser only, so you can see what you meet and what is still missing. This is not an application and it is not a decision.</p><ul class="req-list" id="req-list">' +
      reqs.map(requirementItem).join("") + '</ul><p class="req-score" id="req-score" role="status">' + scoreText() +
      '</p><button class="btn btn-light" type="button" id="clear-checks">Clear my answers for this role</button></section></div>' +
      (related.length ? '<h2 class="related-title">Other sample roles in ' + escapeHtml(country.name) + '</h2><div class="job-grid">' + related.map(jobCard).join("") + '</div>' : '') +
      '<p class="disclaimer">*Illustrative sample. Not a verified vacancy, wage, or offer. Euroza does not guarantee a visa, a permit, or employment.</p></div>';

    function paint() {
      var current = readChecks();
      root.querySelectorAll("[data-req-row]").forEach(function (row) {
        var id = row.getAttribute("data-req-row");
        var met = Boolean(current[id]);
        row.classList.toggle("met", met);
        row.classList.toggle("gap", !met);
        row.querySelector(".req-state").textContent = met ? "You meet this" : "Not yet";
      });
      root.querySelector("#req-score").textContent = scoreText();
    }

    root.querySelector("#req-list").addEventListener("change", function (event) {
      var input = event.target.closest("input[data-req]");
      if (!input) return;
      writeCheck(input.getAttribute("data-req"), input.checked);
      paint();
    });
    root.querySelector("#clear-checks").addEventListener("click", function () {
      clearChecks(job.requirements);
      root.querySelectorAll("input[data-req]").forEach(function (input) { input.checked = false; });
      paint();
    });
  }

  var views = { countries: renderCountries, country: renderCountry, jobs: renderJobs, job: renderJob };
  if (views[page]) views[page]();
})();
