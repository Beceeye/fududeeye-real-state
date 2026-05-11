(function () {
  "use strict";

  var STORAGE_THEME = "fre-theme";
  var STORAGE_LANG = "fre-lang";
  var STORAGE_FAV = "fre-favorites";
  var WHATSAPP_NUMBER = "252612345678";
  var AGENT_PHONE = "+252 61 234 5678";
  var AGENT_EMAIL = "info@fududeeye.com";

  function $(sel, root) {
    return (root || document).querySelector(sel);
  }

  function $$(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }

  function getFavorites() {
    try {
      var raw = localStorage.getItem(STORAGE_FAV);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function setFavorites(ids) {
    localStorage.setItem(STORAGE_FAV, JSON.stringify(ids));
  }

  function toggleFavorite(id) {
    var ids = getFavorites();
    var idx = ids.indexOf(id);
    if (idx === -1) ids.push(id);
    else ids.splice(idx, 1);
    setFavorites(ids);
    return ids.indexOf(id) !== -1;
  }

  function isFavorite(id) {
    return getFavorites().indexOf(id) !== -1;
  }

  function formatPrice(p, currency, type, period) {
    var sym = currency === "USD" ? "$" : currency + " ";
    var base = sym + p.toLocaleString("en-US");
    if (type === "rent") {
      base +=
        ' <span class="lang-so">/ bil</span><span class="lang-en">/ mo</span>';
    }
    return base;
  }

  function initTheme() {
    var stored = localStorage.getItem(STORAGE_THEME);
    var prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    var theme = stored || (prefersDark ? "dark" : "light");
    document.documentElement.setAttribute("data-theme", theme);
    updateThemeIcon(theme);
  }

  function updateThemeIcon(theme) {
    var btn = $("#theme-toggle");
    if (!btn) return;
    var sun = btn.querySelector(".icon-sun");
    var moon = btn.querySelector(".icon-moon");
    if (sun) sun.style.display = theme === "dark" ? "block" : "none";
    if (moon) moon.style.display = theme === "dark" ? "none" : "block";
  }

  function toggleTheme() {
    var cur = document.documentElement.getAttribute("data-theme") || "light";
    var next = cur === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem(STORAGE_THEME, next);
    updateThemeIcon(next);
  }

  function initLang() {
    var lang = localStorage.getItem(STORAGE_LANG) || "so";
    document.documentElement.setAttribute("data-lang", lang);
    document.documentElement.setAttribute("lang", lang === "so" ? "so" : "en");
    var btn = $("#lang-toggle");
    if (btn) btn.textContent = lang === "so" ? "EN" : "SO";
  }

  function toggleLang() {
    var cur = document.documentElement.getAttribute("data-lang") || "so";
    var next = cur === "so" ? "en" : "so";
    document.documentElement.setAttribute("data-lang", next);
    document.documentElement.setAttribute("lang", next === "so" ? "so" : "en");
    localStorage.setItem(STORAGE_LANG, next);
    var btn = $("#lang-toggle");
    if (btn) btn.textContent = next === "so" ? "EN" : "SO";
    document.dispatchEvent(new CustomEvent("fre:langchange", { detail: { lang: next } }));
  }

  function initMobileNav() {
    var toggle = $("#menu-toggle");
    var nav = $("#mobile-nav");
    if (!toggle || !nav) return;
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  function bindGlobalActions() {
    var themeBtn = $("#theme-toggle");
    if (themeBtn) themeBtn.addEventListener("click", toggleTheme);
    var langBtn = $("#lang-toggle");
    if (langBtn) langBtn.addEventListener("click", toggleLang);
  }

  function revealOnScroll() {
    var els = $$(".reveal");
    if (!els.length || !("IntersectionObserver" in window)) {
      els.forEach(function (el) {
        el.classList.add("is-visible");
      });
      return;
    }
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    els.forEach(function (el) {
      io.observe(el);
    });
  }

  function animateCounter(el, target, duration) {
    var startTime = null;
    function step(ts) {
      if (!startTime) startTime = ts;
      var p = Math.min((ts - startTime) / duration, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.floor(eased * target).toLocaleString("en-US");
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = target.toLocaleString("en-US");
    }
    requestAnimationFrame(step);
  }

  function initCounters() {
    var statValues = $$("[data-counter]");
    if (!statValues.length) return;
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          var el = e.target;
          var target = parseInt(el.getAttribute("data-counter"), 10);
          if (!isNaN(target)) animateCounter(el, target, 1600);
          io.unobserve(el);
        });
      },
      { threshold: 0.4 }
    );
    statValues.forEach(function (el) {
      io.observe(el);
    });
  }

  function propertyCardHTML(p, opts) {
    opts = opts || {};
    var favClass = isFavorite(p.id) ? "is-saved" : "";
    var priceHtml = formatPrice(p.price, p.currency, p.type, p.period);
    var title =
      document.documentElement.getAttribute("data-lang") === "en" ? p.titleEn || p.title : p.title;
    var loc =
      document.documentElement.getAttribute("data-lang") === "en"
        ? p.locationEn || p.location
        : p.location;
    var badge = p.type === "sale" ? "sale" : "rent";
    var badgeSo = p.type === "sale" ? "Iib" : "Kiray";
    var badgeEn = p.type === "sale" ? "Sale" : "Rent";
    return (
      '<article class="card reveal" data-id="' +
      p.id +
      '">' +
      '<div class="card-media">' +
      '<img src="' +
      p.images[0] +
      '" alt="' +
      title.replace(/"/g, "") +
      '" loading="lazy" width="600" height="450">' +
      '<span class="card-badge ' +
      badge +
      '"><span class="lang-so">' +
      badgeSo +
      "</span><span class=\"lang-en\">" +
      badgeEn +
      "</span></span>" +
      '<button type="button" class="fav-btn ' +
      favClass +
      '" data-fav="' +
      p.id +
      '" aria-label="Save property"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg></button>' +
      "</div>" +
      '<div class="card-body">' +
      '<div class="card-price">' +
      priceHtml +
      "</div>" +
      "<h3 class=\"card-title\">" +
      title +
      "</h3>" +
      '<div class="card-meta">' +
      "<span><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><path d=\"M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\"/></svg> " +
      loc +
      "</span>" +
      "<span><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><path d=\"M2 4h20v16H2zM6 8h4M14 8h4M6 12h4M14 12h4\"/></svg> " +
      p.beds +
      " bd · " +
      p.baths +
      " ba</span>" +
      "</div>" +
      '<a class="btn btn-primary" style="width:100%" href="property.html?id=' +
      p.id +
      '"><span class="lang-so">Arag Faahfaahin</span><span class="lang-en">View Details</span></a>' +
      "</div></article>"
    );
  }

  function bindFavoriteButtons(root) {
    (root || document).querySelectorAll(".fav-btn[data-fav]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        var id = btn.getAttribute("data-fav");
        var saved = toggleFavorite(id);
        btn.classList.toggle("is-saved", saved);
      });
    });
  }

  function loadProperties() {
    return fetch("data/properties.json")
      .then(function (r) {
        return r.json();
      })
      .catch(function () {
        return [];
      });
  }

  function filterProperties(list, filters) {
    return list.filter(function (p) {
      if (filters.type && filters.type !== "all" && p.type !== filters.type) return false;
      if (filters.listing && filters.listing !== "all" && p.type !== filters.listing) return false;
      if (filters.maxPrice && p.price > filters.maxPrice) return false;
      var q = (filters.location || "").toLowerCase();
      if (q) {
        var hay = (p.location + " " + (p.locationEn || "")).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function renderGrid(container, properties) {
    if (!container) return;
    if (!properties.length) {
      container.innerHTML =
        '<p class="empty-state"><span class="lang-so">Guryaha laga heli karo ma jiraan.</span><span class="lang-en">No properties match your filters.</span></p>';
      return;
    }
    container.innerHTML = properties.map(function (p) {
      return propertyCardHTML(p);
    }).join("");
    bindFavoriteButtons(container);
    revealOnScroll();
  }

  function initHome() {
    var grid = $("#featured-grid");
    var chips = $$(".filters-bar .chip");
    if (!grid) return;
    loadProperties().then(function (all) {
      var featured = all.filter(function (p) {
        return p.featured;
      });
      var state = { type: "all" };

      function apply() {
        var filtered = filterProperties(featured, {
          type: state.type === "all" ? null : state.type,
          location: "",
          maxPrice: null,
        });
        renderGrid(grid, filtered);
      }

      document.addEventListener("fre:langchange", apply);

      chips.forEach(function (chip) {
        chip.addEventListener("click", function () {
          chips.forEach(function (c) {
            c.classList.remove("is-active");
          });
          chip.classList.add("is-active");
          state.type = chip.getAttribute("data-filter") || "all";
          apply();
        });
      });

      var searchForm = $("#hero-search");
      if (searchForm) {
        searchForm.addEventListener("submit", function (e) {
          e.preventDefault();
          var type = $("#search-type") ? $("#search-type").value : "all";
          var url = type === "rent" ? "rent.html" : "buy.html";
          var params = new URLSearchParams();
          var loc = $("#search-location") && $("#search-location").value;
          var price = $("#search-price") && $("#search-price").value;
          if (loc) params.set("q", loc);
          if (price) params.set("max", price);
          window.location.href = url + (params.toString() ? "?" + params.toString() : "");
        });
      }

      apply();
    });
  }

  function initListingPage(listingType) {
    var grid = $("#listing-grid");
    if (!grid) return;
    var params = new URLSearchParams(window.location.search);
    var presetQ = params.get("q") || "";
    var presetMax = params.get("max") || "";
    var locInput = $("#filter-location");
    var maxInput = $("#filter-max");
    if (locInput) locInput.value = presetQ;
    if (maxInput) maxInput.value = presetMax;

    loadProperties().then(function (all) {
      function apply() {
        var list = all.filter(function (p) {
          return p.type === listingType;
        });
        var filtered = filterProperties(list, {
          location: locInput ? locInput.value.trim() : "",
          maxPrice: maxInput && maxInput.value ? parseInt(maxInput.value, 10) : null,
        });
        renderGrid(grid, filtered);
      }

      document.addEventListener("fre:langchange", apply);

      var form = $("#listing-filters");
      if (form) {
        form.addEventListener("submit", function (e) {
          e.preventDefault();
          apply();
        });
      }
      apply();
    });
  }

  function initPropertyDetail() {
    var params = new URLSearchParams(window.location.search);
    var id = params.get("id");
    var root = $("#property-detail-root");
    var statusEl = $("#property-status");
    var loadedEl = $("#property-loaded");

    if (!root || !id) {
      if (statusEl) {
        statusEl.innerHTML =
          '<span class="lang-so">Guri lama helin.</span><span class="lang-en">Property not found.</span> <a href="buy.html">Buy</a> · <a href="rent.html">Rent</a>';
      }
      if (loadedEl) loadedEl.hidden = true;
      return;
    }

    loadProperties().then(function (all) {
      var p = all.find(function (x) {
        return String(x.id) === String(id);
      });
      if (!p) {
        if (statusEl) {
          statusEl.innerHTML =
            '<span class="lang-so">Guri lama helin.</span><span class="lang-en">Property not found.</span>';
        }
        if (loadedEl) loadedEl.hidden = true;
        return;
      }
      if (statusEl) statusEl.hidden = true;
      if (loadedEl) loadedEl.hidden = false;
      var lang = document.documentElement.getAttribute("data-lang");
      var title = lang === "en" ? p.titleEn || p.title : p.title;
      var desc = lang === "en" ? p.descriptionEn || p.description : p.description;
      var loc = lang === "en" ? p.locationEn || p.location : p.location;
      document.title = title + " | Fududeeye Real Estate";

      var mainImg = $("#gallery-main-img");
      var thumbs = $("#gallery-thumbs");
      if (mainImg) {
        mainImg.src = p.images[0];
        mainImg.alt = title;
      }
      if (thumbs) {
        thumbs.innerHTML = p.images
          .map(function (src, i) {
            return (
              '<button type="button" class="' +
              (i === 0 ? "is-active" : "") +
              '" data-src="' +
              src +
              '"><img src="' +
              src +
              '" alt="" loading="lazy" width="120" height="80"></button>'
            );
          })
          .join("");
        thumbs.querySelectorAll("button").forEach(function (btn, i) {
          btn.addEventListener("click", function () {
            thumbs.querySelectorAll("button").forEach(function (b) {
              b.classList.remove("is-active");
            });
            btn.classList.add("is-active");
            if (mainImg) mainImg.src = btn.getAttribute("data-src");
          });
        });
      }

      $("#detail-title").textContent = title;
      $("#detail-price").innerHTML = formatPrice(p.price, p.currency, p.type, p.period);
      $("#detail-loc").textContent = loc;
      $("#detail-meta").innerHTML =
        p.beds +
        " <span class=\"lang-so\">qol · </span><span class=\"lang-en\">bed · </span>" +
        p.baths +
        " <span class=\"lang-so\">musqusha</span><span class=\"lang-en\">bath</span> · " +
        p.area +
        " m²";
      $("#detail-desc").textContent = desc;

      var favBtn = $("#detail-fav");
      if (favBtn) {
        favBtn.classList.toggle("is-saved", isFavorite(p.id));
        favBtn.onclick = function () {
          var saved = toggleFavorite(p.id);
          favBtn.classList.toggle("is-saved", saved);
        };
      }

      var waText =
        lang === "en"
          ? "Hello, I am interested in: " + title
          : "Salaan, waxaan xiiseynayaa: " + title;
      var waLink = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(waText);
      var waBtn = $("#btn-whatsapp");
      if (waBtn) waBtn.href = waLink;
      var callBtn = $("#btn-call");
      if (callBtn) callBtn.href = "tel:" + AGENT_PHONE.replace(/\s/g, "");

      function applyLang() {
        var l = document.documentElement.getAttribute("data-lang");
        var t = l === "en" ? p.titleEn || p.title : p.title;
        var d = l === "en" ? p.descriptionEn || p.description : p.description;
        var lc = l === "en" ? p.locationEn || p.location : p.location;
        $("#detail-title").textContent = t;
        $("#detail-price").innerHTML = formatPrice(p.price, p.currency, p.type, p.period);
        $("#detail-loc").textContent = lc;
        $("#detail-meta").innerHTML =
          p.beds +
          " <span class=\"lang-so\">qol · </span><span class=\"lang-en\">bed · </span>" +
          p.baths +
          " <span class=\"lang-so\">musqusha</span><span class=\"lang-en\">bath</span> · " +
          p.area +
          " m²";
        $("#detail-desc").textContent = d;
        if (mainImg) mainImg.alt = t;
        document.title = t + " | Fududeeye Real Estate";
        var waText2 =
          l === "en"
            ? "Hello, I am interested in: " + t
            : "Salaan, waxaan xiiseynayaa: " + t;
        if (waBtn) waBtn.href = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(waText2);
      }

      document.addEventListener("fre:langchange", applyLang);
    });
  }

  function initContactForm() {
    var form = $("#contact-form");
    if (!form) return;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      alert(
        document.documentElement.getAttribute("data-lang") === "en"
          ? "Thank you. Our team will contact you shortly."
          : "Waad ku mahadsan tahay. Kooxdeenu way kula soo xiriiri doontaa."
      );
      form.reset();
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initTheme();
    initLang();
    bindGlobalActions();
    initMobileNav();
    revealOnScroll();
    initCounters();

    var page = document.body.getAttribute("data-page");
    if (page === "home") initHome();
    else if (page === "buy") initListingPage("sale");
    else if (page === "rent") initListingPage("rent");
    else if (page === "property") initPropertyDetail();
    initContactForm();
  });

  window.FRE = {
    getFavorites: getFavorites,
    WHATSAPP_NUMBER: WHATSAPP_NUMBER,
    AGENT_PHONE: AGENT_PHONE,
    AGENT_EMAIL: AGENT_EMAIL,
  };
})();
