(function () {
  "use strict";

  var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* 1. Preloader & Hero Reveal */
  var hero = document.getElementById("top");
  var preloader = document.getElementById("preloader");

  function revealHero() {
    if (hero) {
      hero.classList.add("is-live", "in");
    }
  }

  if (preloader && hero) {
    var skipBtn = preloader.querySelector(".pl-skip");
    var wordEl = preloader.querySelector(".pl-word");
    var photos = preloader.querySelectorAll(".pl-photo");
    var seen = false;
    try { seen = sessionStorage.getItem("jws_pl_seen") === "1"; } catch (e) {}

    var finished = false;
    function finishPreloader() {
      if (finished) return;
      finished = true;
      document.documentElement.classList.remove("is-preloading");
      preloader.classList.add("is-done");
      try { sessionStorage.setItem("jws_pl_seen", "1"); } catch (e) {}
      revealHero();
      setTimeout(function () { preloader.hidden = true; }, 600);
    }

    if (reducedMotion || seen) {
      preloader.hidden = true;
      preloader.classList.add("is-done");
      revealHero();
    } else {
      document.documentElement.classList.add("is-preloading");
      if (skipBtn) skipBtn.addEventListener("click", finishPreloader);
      document.addEventListener("keydown", function (e) {
        if (!finished && e.key === "Escape") finishPreloader();
      });

      var frames = [
        { ms: 260, word: "CRAFT", photo: -1, cin: false },
        { ms: 220, word: "", photo: 0, cin: false },
        { ms: 200, word: "SITES", photo: -1, cin: false },
        { ms: 200, word: "", photo: 1, cin: false },
        { ms: 180, word: "THAT", photo: -1, cin: false },
        { ms: 180, word: "", photo: 2, cin: false },
        { ms: 180, word: "BOOK", photo: -1, cin: false },
        { ms: 180, word: "", photo: 3, cin: false },
        { ms: 260, word: "BRANDS", photo: -1, cin: true }
      ];

      var step = 0;
      function nextFrame() {
        if (finished) return;
        if (step >= frames.length) {
          finishPreloader();
          return;
        }
        var f = frames[step++];
        preloader.classList.toggle("is-cinnabar", !!f.cin);
        if (wordEl) wordEl.textContent = f.word || "";
        for (var i = 0; i < photos.length; i++) {
          photos[i].classList.toggle("is-active", i === f.photo);
        }
        setTimeout(nextFrame, f.ms);
      }

      nextFrame();
      setTimeout(finishPreloader, 2400);
    }
  } else {
    revealHero();
  }

  /* 2. Interactive First Name Slot in Hero */
  var strangerWrap = document.querySelector(".hero-word--stranger");
  var slotBtn = document.getElementById("heroNameBtn");
  if (strangerWrap && slotBtn) {
    var NAME_KEY = "jws_visitor_name";
    var savedName = "";
    try { savedName = (localStorage.getItem(NAME_KEY) || "").trim(); } catch (e) {}

    function fitStranger() {
      strangerWrap.style.setProperty("--fit", "1");
      var stage = strangerWrap.closest(".hero-stage") || document.body;
      var target = strangerWrap.querySelector(".hero-slot-btn, .hero-placeholder") || strangerWrap;
      var tRect = target.getBoundingClientRect();
      var sRect = stage.getBoundingClientRect();
      if (!tRect.width || !sRect.width) return;
      var maxW = window.innerWidth >= 1025 ? Math.max(120, sRect.right - tRect.left - 8) : sRect.width - 32;
      var ratio = Math.min(1, maxW / tRect.width);
      strangerWrap.style.setProperty("--fit", String(Math.max(0.38, ratio)));
    }

    function renderVisitor(name, animate) {
      if (name) {
        strangerWrap.classList.add("hero-word--merged");
        slotBtn.className = "hero-slot-btn tap hero-merged";
        slotBtn.setAttribute("aria-label", "change your name, " + name);
        slotBtn.innerHTML = '<span class="' + (animate ? "hero-merged__rise" : "") + '"></span>';
        slotBtn.firstChild.textContent = name.toUpperCase();
      } else {
        strangerWrap.classList.remove("hero-word--merged");
        slotBtn.className = "hero-slot-btn tap hero-placeholder";
        slotBtn.setAttribute("aria-label", "type your first name");
        slotBtn.innerHTML = '{{ first name<span class="hero-slot-caret" aria-hidden="true"></span> }}';
      }
      fitStranger();
    }

    function openNameInput() {
      var current = "";
      try { current = (localStorage.getItem(NAME_KEY) || "").trim(); } catch (e) {}
      var span = document.createElement("span");
      span.className = "hero-placeholder hero-placeholder--editing";
      span.appendChild(document.createTextNode("{{ "));
      var input = document.createElement("input");
      input.className = "hero-slot-input";
      input.type = "text";
      input.maxLength = 18;
      input.value = current;
      input.placeholder = "name";
      input.setAttribute("aria-label", "your first name");
      input.style.setProperty("--len", String(Math.max(current.length, 4)));
      span.appendChild(input);
      span.appendChild(document.createTextNode(" }}"));

      slotBtn.replaceWith(span);
      strangerWrap.classList.remove("hero-word--merged");
      fitStranger();
      input.focus();
      input.select();

      var canceled = false;
      function commit() {
        var val = canceled ? current : input.value.replace(/[^a-zA-Z0-9 .'-]/g, "").trim();
        try {
          if (val) localStorage.setItem(NAME_KEY, val);
          else localStorage.removeItem(NAME_KEY);
        } catch (e) {}
        span.replaceWith(slotBtn);
        renderVisitor(val, !canceled && !!val);
      }

      input.addEventListener("input", function () {
        input.style.setProperty("--len", String(Math.max(input.value.length, 4)));
        fitStranger();
      });
      input.addEventListener("blur", commit);
      input.addEventListener("keydown", function (e) {
        if (e.key === "Enter") input.blur();
        if (e.key === "Escape") { canceled = true; input.blur(); }
      });
    }

    slotBtn.addEventListener("click", openNameInput);
    if (savedName) renderVisitor(savedName, false);
    else fitStranger();
    window.addEventListener("resize", fitStranger);
  }

  /* 3. Navbar Auto-Hide & Takeover Menu */
  var nav = document.getElementById("site-nav");
  var burger = document.getElementById("nav-burger");
  var takeover = document.getElementById("nav-takeover");

  if (nav && burger && takeover) {
    function setMenu(open) {
      if (open) nav.classList.remove("away");
      nav.classList.toggle("open", open);
      burger.setAttribute("aria-expanded", String(open));
      if (open) {
        takeover.hidden = false;
        requestAnimationFrame(function () { takeover.classList.add("is-open"); });
      } else {
        takeover.classList.remove("is-open");
        setTimeout(function () {
          if (!nav.classList.contains("open")) takeover.hidden = true;
        }, 550);
      }
    }

    burger.addEventListener("click", function () {
      setMenu(!nav.classList.contains("open"));
    });

    takeover.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () { setMenu(false); });
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) setMenu(false);
    });

    var lastY = window.scrollY || 0;
    window.addEventListener("scroll", function () {
      if (nav.classList.contains("open")) return;
      var y = window.scrollY || 0;
      if (y > 120 && y > lastY + 8) nav.classList.add("away");
      else if (y < lastY - 8 || y < 80) nav.classList.remove("away");
      lastY = y;
    }, { passive: true });
  }

  /* 4. Reveal Sections on Scroll (with rAF fallback so nothing stays hidden) */
  var revealTargets = document.querySelectorAll(".bq, .wstrip, .faq, .hli, .site-footer");
  function markVisible(el) {
    el.classList.add("in");
    var scribbles = el.querySelector(".bq-scribbles");
    if (scribbles) scribbles.classList.add("in");
  }

  if ("IntersectionObserver" in window && revealTargets.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          markVisible(entry.target);
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.02, rootMargin: "120px 0px" });

    revealTargets.forEach(function (el) { io.observe(el); });
  } else {
    revealTargets.forEach(markVisible);
  }

  function checkScrollRevealFallback() {
    var vh = window.innerHeight || 800;
    revealTargets.forEach(function (el) {
      if (el.classList.contains("in")) return;
      var r = el.getBoundingClientRect();
      if (r.top < vh * 1.15) markVisible(el);
    });
  }

  /* 5. Services Focus Blur (.sfold-w) — rAF throttled */
  var sfoldSection = document.getElementById("person");
  var sfoldWords = document.querySelectorAll(".sfold-w");
  function updateBlur() {
    if (!sfoldWords.length || reducedMotion || !sfoldSection) return;
    var sr = sfoldSection.getBoundingClientRect();
    var vh = window.innerHeight || 800;
    if (sr.bottom < 0 || sr.top > vh) return;
    var center = vh * 0.52;
    var rects = Array.prototype.map.call(sfoldWords, function (w) {
      return w.getBoundingClientRect();
    });
    for (var i = 0; i < sfoldWords.length; i++) {
      var r = rects[i];
      var mid = r.top + r.height * 0.5;
      var dist = Math.abs(mid - center) / (vh * 0.55);
      var blur = Math.max(0, Math.min(3.5, (dist - 0.35) * 4.5));
      sfoldWords[i].style.setProperty("--sfold-blur", blur.toFixed(2));
    }
  }

  var scrollRaf = 0;
  function onScroll() {
    if (scrollRaf) return;
    scrollRaf = requestAnimationFrame(function () {
      scrollRaf = 0;
      checkScrollRevealFallback();
      updateBlur();
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", updateBlur);
  checkScrollRevealFallback();
  updateBlur();

  /* 6. Hire Section Tiled Lines (.hli) */
  var hliStage = document.querySelector(".hli-stage");
  var hliLines = document.querySelector(".hli-lines");
  var hliReds = document.querySelectorAll(".hli-red");
  var lineSrc = hliLines ? hliLines.getAttribute("data-line-src") : "";

  if (hliStage && hliLines && lineSrc) {
    var wordDims = {
      hire: [634, 246],
      your: [667, 280],
      unfair: [1038, 314],
      advantage: [1668, 345]
    };
    var wordKeys = ["hire", "your", "unfair", "advantage"];
    var posDesktop = [[0.06, 0.14, -5], [0.48, 0.22, 5], [0.08, 0.45, -3], [0.24, 0.65, 2]];
    var posMobile = [[0.06, 0.14, -5], [0.54, 0.28, 5], [0.06, 0.43, -3], [0.04, 0.61, 2]];

    function layoutHire() {
      hliLines.innerHTML = "";
      var w = hliStage.clientWidth;
      var h = hliStage.clientHeight;
      if (!w || !h) return;
      var wide = w > h;
      var pad = Math.max(16, 0.04 * w);
      var lineW = w - 2 * pad;
      var lineH = (307 * lineW) / 2152;
      var seed = 5;
      function rand() {
        seed = (seed + 0x6d2b79f5) >>> 0;
        var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      }

      var y = pad;
      var stepY = wide ? 0.2 : 0.08;
      var rotMax = wide ? 6 : 2;
      for (var i = 0; y + 0.6 * lineH < h - pad; i++) {
        var frac = Math.min(1, i / (wide ? 14 : 24));
        var img = document.createElement("img");
        img.src = lineSrc;
        img.alt = "";
        img.className = "hli-line";
        img.style.setProperty("--hd", (i * 22) + "ms");
        img.style.width = lineW + "px";
        img.style.left = (pad + (rand() - 0.5) * frac * w * 0.05) + "px";
        img.style.top = y + "px";
        img.style.rotate = ((rand() - 0.5) * (0.6 + frac * rotMax)) + "deg";
        img.style.scale = String(1 + (rand() - 0.3) * frac * (wide ? 0.18 : 0.06));
        hliLines.appendChild(img);
        y += lineH * (wide ? 0.5 - frac * stepY : 0.72 - frac * stepY);
      }

      var scale = ((wide ? 0.6 : 0.94) * w) / wordDims.advantage[0];
      var coords = wide ? posDesktop : posMobile;
      hliReds.forEach(function (el, idx) {
        var key = wordKeys[idx];
        if (!key) return;
        el.style.setProperty("--wi", String(idx));
        el.style.width = (wordDims[key][0] * scale) + "px";
        el.style.height = (wordDims[key][1] * scale) + "px";
        el.style.left = (coords[idx][0] * w) + "px";
        el.style.top = (coords[idx][1] * h) + "px";
        el.style.rotate = coords[idx][2] + "deg";
      });
    }

    layoutHire();
    var lastW = window.innerWidth;
    window.addEventListener("resize", function () {
      if (window.innerWidth !== lastW) {
        lastW = window.innerWidth;
        layoutHire();
      }
    });
  }

  /* 7. Desktop Custom Cursor (.tc) */
  var canHover = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (canHover && !reducedMotion) {
    var tc = document.createElement("div");
    tc.className = "tc";
    tc.setAttribute("aria-hidden", "true");
    tc.dataset.mode = "idle";
    tc.dataset.on = "false";
    tc.innerHTML =
      '<div class="tc-ball"><span class="tc-ball__in"><span class="tc-ball__dot"></span></span></div>' +
      '<div class="tc-verb"><span class="tc-verb__in"><span class="tc-verb__w"><span class="tc-verb__txt"></span><span class="tc-verb__arrow">↗</span></span></span></div>';
    document.body.appendChild(tc);
    document.documentElement.classList.add("has-tc");

    var ball = tc.querySelector(".tc-ball");
    var verb = tc.querySelector(".tc-verb");
    var verbTxt = tc.querySelector(".tc-verb__txt");
    var verbArrow = tc.querySelector(".tc-verb__arrow");
    var cx = -100, cy = -100, bx = -100, by = -100, raf = 0;

    function tickCursor() {
      bx += (cx - bx) * 0.28;
      by += (cy - by) * 0.28;
      ball.style.transform = "translate3d(" + bx + "px," + by + "px,0)";
      verb.style.transform = "translate3d(" + (bx + 14) + "px," + (by + 14) + "px,0)";
      raf = requestAnimationFrame(tickCursor);
    }

    document.addEventListener("pointermove", function (e) {
      cx = e.clientX;
      cy = e.clientY;
      tc.dataset.on = "true";
      if (!raf) { bx = cx; by = cy; raf = requestAnimationFrame(tickCursor); }
      var target = e.target && e.target.closest ? e.target.closest("[data-cursor]") : null;
      if (target) {
        var c = target.getAttribute("data-cursor");
        tc.dataset.mode = "word";
        tc.dataset.tone = target.getAttribute("data-cursor-tone") || "dark";
        verbTxt.textContent = c;
        verbArrow.textContent = c === "scroll" ? "↓" : "↗";
      } else {
        tc.dataset.mode = "idle";
        tc.dataset.tone = "";
      }
    }, { passive: true });

    document.addEventListener("pointerleave", function () {
      tc.dataset.on = "false";
    });
  }

  /* 8. Work Page Modal Preview */
  var modal = document.getElementById("workModal");
  if (modal) {
    var mTitle = document.getElementById("mTitle");
    var mTag = document.getElementById("mTag");
    var mImg = document.getElementById("mImg");
    var mDesc = document.getElementById("mDesc");
    var mLive = document.getElementById("mLive");
    var mClose = document.getElementById("mClose");

    function closeModal() {
      modal.hidden = true;
      document.body.style.overflow = "";
    }

    document.querySelectorAll("[data-preview-btn]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        mTitle.textContent = btn.dataset.title || "";
        mTag.textContent = btn.dataset.tag || "";
        mImg.src = btn.dataset.img || "";
        mImg.alt = btn.dataset.title || "";
        mDesc.textContent = btn.dataset.desc || "";
        if (btn.dataset.live) {
          mLive.href = btn.dataset.live;
          mLive.hidden = false;
        } else {
          mLive.hidden = true;
        }
        modal.hidden = false;
        document.body.style.overflow = "hidden";
      });
    });

    if (mClose) mClose.addEventListener("click", closeModal);
    modal.addEventListener("click", function (e) {
      if (e.target === modal) closeModal();
    });
    document.addEventListener("keydown", function (e) {
      if (!modal.hidden && e.key === "Escape") closeModal();
    });

    if (location.hash) {
      var hashCard = document.querySelector(location.hash + " [data-preview-btn]");
      if (hashCard) hashCard.click();
    }
  }

  /* 9. Contact Form WhatsApp / Email */
  var contactForm = document.getElementById("contactForm");
  if (contactForm) {
    var emailBtn = document.getElementById("emailSendBtn");
    function buildMsg() {
      var n = document.getElementById("cName").value.trim();
      var t = document.getElementById("cType").value.trim();
      var m = document.getElementById("cMsg").value.trim();
      return "Hi Jegatheesh Web Studio,\nName: " + n + "\nProject: " + t + "\nMessage: " + m;
    }
    contactForm.addEventListener("submit", function (e) {
      e.preventDefault();
      window.open("https://wa.me/917010254014?text=" + encodeURIComponent(buildMsg()), "_blank", "noopener");
    });
    if (emailBtn) {
      emailBtn.addEventListener("click", function () {
        if (!contactForm.reportValidity()) return;
        var subj = "Website Inquiry - " + document.getElementById("cName").value.trim();
        window.location.href = "mailto:founder@jegatheeshwebstudio.online?subject=" + encodeURIComponent(subj) + "&body=" + encodeURIComponent(buildMsg());
      });
    }
  }
})();
