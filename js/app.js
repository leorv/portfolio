/* ==========================================================================
   Leonardo R. Vendramini — portfolio interactions
   No dependencies. Everything progressive: the page works without JS,
   the interactive layers only add depth.
   ========================================================================== */
(function () {
  "use strict";

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const EMAIL = "leonardo_vendramini@hotmail.com";
  const CV_EN = "assets/resume/Leonardo-English.pdf";
  const CV_PT = "assets/resume/Leonardo-PT-BR.pdf";

  const clamp = (n, min, max) => Math.min(Math.max(n, min), max);

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[ch]));
  }

  function scrollToEl(el) {
    if (!el) return;
    el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  }

  /* ----------------------------------------------------------------------
     Language layer
  ---------------------------------------------------------------------- */
  const I18N = window.LRV_I18N;
  const LANG_KEY = "lrv-lang";
  let currentLang = "en";
  const textRecords = [];
  const attrRecords = [];

  function tUI() {
    return I18N.ui[currentLang];
  }

  function readLang() {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      if (saved === "pt" || saved === "en") return saved;
    } catch {
      // Fall back to the browser preference when storage is disabled.
    }
    return /^pt(-|$)/i.test(navigator.language) ? "pt" : "en";
  }

  function writeLang(lang) {
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch (error) {
      /* storage may be unavailable; the toggle still works for this visit */
    }
  }

  function collectStaticTranslations() {
    if (!I18N || !document.body) return;

    // Only translate the direct text, preserving emphasis, icons and child controls.
    $$("[data-i18n]").forEach((element) => {
      const node = Array.from(element.childNodes).find(
        (child) => child.nodeType === Node.TEXT_NODE && child.nodeValue.trim()
      );
      const pt = I18N.text[element.dataset.i18n];
      if (!node || !pt) return;
      const raw = node.nodeValue;
      textRecords.push({ node, raw, pt, lead: raw.match(/^\s*/)[0], tail: raw.match(/\s*$/)[0] });
    });

    ["aria-label", "title", "placeholder", "alt"].forEach((attr) => {
      const key = "data-i18n-" + attr;
      $$("[" + key + "]").forEach((element) => {
        const pt = I18N.text[element.getAttribute(key)];
        if (pt) attrRecords.push({ element, attr, en: element.getAttribute(attr), pt });
      });
    });
  }

  function applyMeta() {
    const meta = I18N.meta[currentLang];
    if (!meta) return;

    document.title = meta.title;
    const setMeta = (selector, value) => {
      const element = document.head.querySelector(selector);
      if (element) element.setAttribute("content", value);
    };

    setMeta('meta[name="description"]', meta.description);
    setMeta('meta[property="og:title"]', meta.ogTitle);
    setMeta('meta[property="og:description"]', meta.ogDescription);
    setMeta('meta[property="og:locale"]', meta.locale);
    setMeta('meta[property="og:image:alt"]', meta.imageAlt);
    setMeta('meta[name="twitter:title"]', meta.twitterTitle);
    setMeta('meta[name="twitter:description"]', meta.twitterDescription);
    setMeta('meta[name="twitter:image:alt"]', meta.imageAlt);
  }

  function updateLangButtons() {
    $$("[data-set-lang]").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.getAttribute("data-set-lang") === currentLang));
    });
  }

  function applyLanguage(lang, persist) {
    currentLang = lang === "pt" ? "pt" : "en";
    document.documentElement.lang = currentLang === "pt" ? "pt-BR" : "en";
    document.documentElement.dataset.lang = currentLang;

    textRecords.forEach((record) => {
      record.node.nodeValue = currentLang === "pt" ? record.lead + record.pt + record.tail : record.raw;
    });
    attrRecords.forEach((record) => {
      record.element.setAttribute(record.attr, currentLang === "pt" ? record.pt : record.en);
    });

    applyMeta();
    updateLangButtons();
    updateMenuLabel();
    refreshRailLabel();

    const heroCv = $("#hero-cv");
    if (heroCv) heroCv.setAttribute("href", currentLang === "pt" ? CV_PT : CV_EN);

    updatePreviews();
    if (gallery.open) loadGallery(galleryKey, slideIndex);
    if (palette && palette.open && paletteInput) renderPalette(paletteInput.value);
    if (caseDialog && caseDialog.open && activeCaseKey) renderCase(activeCaseKey);

    requestScrollUI();
    if (persist) writeLang(currentLang);
  }

  /* ----------------------------------------------------------------------
     Toast
  ---------------------------------------------------------------------- */
  const toastEl = $("#toast");
  let toastTimer;

  function toast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastEl.classList.remove("is-on"), 2400);
  }

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(EMAIL);
      toast(tUI().copied);
      return true;
    } catch (err) {
      const area = document.createElement("textarea");
      area.value = EMAIL;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      let ok = false;
      try {
        ok = document.execCommand("copy");
      } catch (e) {
        ok = false;
      }
      document.body.removeChild(area);
      toast(ok ? tUI().copied : tUI().copyFail + EMAIL);
      return ok;
    }
  }

  document.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-copy-email]");
    if (trigger) copyEmail();
  });

  /* ----------------------------------------------------------------------
     Header, clock, scroll progress, sheet rail
  ---------------------------------------------------------------------- */
  const header = $("#site-header");
  const progressBar = $("#progress-bar");
  const railIdx = $("#rail-idx");
  const railLabel = $("#rail-label");
  const railFill = $("#rail-fill");
  const sections = $$("main section[data-sheet]");
  const navLinks = $$("[data-nav]");
  const mobileMenu = $("#mobile-menu");
  const menuToggle = $("[data-menu-toggle]");

  function updateClock() {
    const el = $("#clock");
    if (!el) return;
    try {
      el.textContent = new Intl.DateTimeFormat("en-GB", {
        timeZone: "America/Sao_Paulo",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(new Date());
    } catch (err) {
      const now = new Date();
      el.textContent = String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
    }
  }

  let currentSection = null;

  function refreshRailLabel() {
    if (!railLabel) return;
    const active = currentSection || sections[0];
    const label = active ? active.getAttribute("data-label") || "" : "";
    const labels = I18N.ui[currentLang] && I18N.ui[currentLang].rail;
    railLabel.textContent = (labels && labels[label]) || label;
  }

  function updateScrollUI() {
    const y = window.scrollY || document.documentElement.scrollTop;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? clamp(y / max, 0, 1) : 0;

    header.classList.toggle("is-scrolled", y > 8);
    if (progressBar) progressBar.style.transform = "scaleX(" + ratio + ")";
    if (railFill) railFill.style.transform = "scaleY(" + Math.max(ratio, 0.035) + ")";

    const marker = window.innerHeight * 0.34;
    let active = sections[0];
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= marker) active = section;
    }
    if (active === currentSection) return;
    currentSection = active;

    const sheet = active.getAttribute("data-sheet") || "01";
    if (railIdx) railIdx.textContent = sheet;
    refreshRailLabel();

    navLinks.forEach((link) => {
      const isActive = link.getAttribute("data-nav") === active.id;
      link.classList.toggle("is-active", isActive);
      if (isActive) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }

  let ticking = false;
  function requestScrollUI() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(() => {
      updateScrollUI();
      ticking = false;
    });
  }

  window.addEventListener("scroll", requestScrollUI, { passive: true });
  window.addEventListener("resize", requestScrollUI);
  updateClock();
  window.setInterval(updateClock, 30000);
  updateScrollUI();

  /* ----------------------------------------------------------------------
     Mobile menu
  ---------------------------------------------------------------------- */
  function updateMenuLabel() {
    if (!menuToggle) return;
    const open = menuToggle.getAttribute("aria-expanded") === "true";
    const labels = currentLang === "pt"
      ? { open: "Abrir menu", close: "Fechar menu" }
      : { open: "Open menu", close: "Close menu" };
    menuToggle.setAttribute("aria-label", open ? labels.close : labels.open);
  }

  function closeMenu() {
    if (!mobileMenu) return;
    const wasOpen = !mobileMenu.hidden;
    mobileMenu.hidden = true;
    menuToggle?.setAttribute("aria-expanded", "false");
    updateMenuLabel();
    if (wasOpen) document.body.classList.remove("menu-open");
  }

  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener("click", () => {
      const open = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", String(!open));
      mobileMenu.hidden = open;
      document.body.classList.toggle("menu-open", !open);
      updateMenuLabel();
    });

    mobileMenu.addEventListener("click", (event) => {
      if (event.target.closest("a")) closeMenu();
    });

    document.addEventListener("pointerdown", (event) => {
      if (mobileMenu.hidden) return;
      if (event.target.closest("#mobile-menu") || event.target.closest("[data-menu-toggle]")) return;
      closeMenu();
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 1024) closeMenu();
    });
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu();
  });

  /* ----------------------------------------------------------------------
     Reveal on scroll
  ---------------------------------------------------------------------- */
  const revealEls = $$(".reveal");
  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -6% 0px" }
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-in"));
  }

  /* ----------------------------------------------------------------------
     Portrait drawing: hover to inspect, or use the native range on touch
     and keyboard. The photo and its filtered copy share the same source.
  ---------------------------------------------------------------------- */
  const portrait = $(".portrait-plate");
  if (portrait) {
    const control = $(".plate-control", portrait);
    const readout = $(".plate-readout", portrait);
    const digits = (n) => String(n).padStart(3, "0");
    control.hidden = false;

    function scan(level = 50) {
      const cut = control.valueAsNumber;
      portrait.style.setProperty("--cut", cut + "%");
      portrait.style.setProperty("--level", level + "%");
      readout.textContent = "X " + digits(cut) + " Y " + digits(level);
      portrait.classList.toggle("is-scanning", cut < 100);
    }

    function closeScan() {
      control.value = "100";
      scan();
    }

    let pointerLevel = 50;
    function trackPointer(event) {
      const rect = control.getBoundingClientRect();
      pointerLevel = clamp(Math.round(100 * (event.clientY - rect.top) / rect.height), 0, 100);
      // Range inputs already handle dragging. Only hover needs a manual value.
      if (event.pointerType === "mouse" && !event.buttons) {
        control.value = String(100 * (event.clientX - rect.left) / rect.width);
      }
      scan(pointerLevel);
    }
    control.addEventListener("pointerdown", trackPointer);
    control.addEventListener("pointermove", trackPointer);
    control.addEventListener("pointerleave", (event) => {
      if (event.pointerType === "mouse") closeScan();
    });
    control.addEventListener("input", () => scan(pointerLevel));
    control.addEventListener("blur", closeScan);
    control.addEventListener("keydown", (event) => {
      pointerLevel = 50;
      if (event.key === "Escape") closeScan();
    });
  }

  /* ----------------------------------------------------------------------
     Systems: accessible tabs
  ---------------------------------------------------------------------- */
  const tabs = $$(".layer[role='tab']");
  const panels = $$(".layer-panel");
  if (tabs.length) {
    function selectTab(index, moveFocus) {
      tabs.forEach((tab, i) => {
        const selected = i === index;
        tab.setAttribute("aria-selected", String(selected));
        tab.tabIndex = selected ? 0 : -1;
        const panel = $("#" + tab.getAttribute("aria-controls"));
        if (panel) panel.classList.toggle("is-active", selected);
      });
      if (moveFocus) tabs[index].focus();
    }

    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => selectTab(index, false));
      tab.addEventListener("keydown", (event) => {
        const last = tabs.length - 1;
        let next = null;
        if (event.key === "ArrowDown" || event.key === "ArrowRight") next = index === last ? 0 : index + 1;
        if (event.key === "ArrowUp" || event.key === "ArrowLeft") next = index === 0 ? last : index - 1;
        if (event.key === "Home") next = 0;
        if (event.key === "End") next = last;
        if (next === null) return;
        event.preventDefault();
        selectTab(next, true);
      });
    });
  }

  /* ----------------------------------------------------------------------
     Dialogs: shared body lock
  ---------------------------------------------------------------------- */
  function lockBody(lock) {
    document.body.classList.toggle("modal-open", lock || !!$("dialog[open]"));
  }

  function openDialog(dialog) {
    if (!dialog) return;
    lockBody(true);
    if (typeof dialog.showModal === "function") {
      try {
        dialog.showModal();
        return;
      } catch (err) {
        /* fall through */
      }
    }
    dialog.setAttribute("open", "");
  }

  function closeDialog(dialog) {
    if (!dialog) return;
    if (typeof dialog.close === "function" && dialog.open) dialog.close();
    else dialog.removeAttribute("open");
    lockBody(false);
  }

  $$("dialog").forEach((dialog) => {
    dialog.addEventListener("close", () => lockBody(false));
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) closeDialog(dialog);
    });
  });

  /* ----------------------------------------------------------------------
     Case files
  ---------------------------------------------------------------------- */
  const caseDialog = $("#case-dialog");
  const caseContent = $("#case-dialog-content");
  const cards = $$(".work-list .case");
  let activeCaseKey = null;

  function renderCase(key) {
    const card = document.getElementById(key);
    const project = window.LRV_CASES[key];
    const copy = project[currentLang];
    const pt = currentLang === "pt";
    $("#case-dialog-title").textContent = $("h3", card).textContent;
    $(".case-dialog-meta", caseDialog).replaceChildren(
      ...$$(".case-top span", card).map((span) => span.cloneNode(true))
    );
    const images = projectMedia(key);

    function figure(index) {
      const { src, alt, caption, video } = images[index];
      return '<button type="button" class="preview case-image" data-slide="' + index + '" aria-haspopup="dialog">' +
        '<img src="' + src + '" alt="' + escapeHtml(alt) + '" />' +
        '<span class="fig-caption">' + escapeHtml(caption) + '<span class="preview-action">' +
        (video ? (pt ? "Ver vídeo" : "Watch video") : (pt ? "Ampliar" : "Enlarge")) + '</span></span></button>';
    }

    const sections = [
      '<p class="case-dialog-lead">' + escapeHtml(copy.lead) + '</p>',
    ];

    if (key === "clips") {
      sections.push('<img class="mascot" src="' + images[0].src + '" alt="" />');
    } else {
      sections.push(figure(0));
    }
    copy.sections.forEach((section, index) => {
      sections.push('<div class="case-detail"><h3><span>0' + (index + 1) + '</span>' +
        escapeHtml(section.title) + '</h3><p>' + escapeHtml(section.text) + '</p>');
      if (section.evidence) sections.push('<p class="case-evidence">' + escapeHtml(section.evidence) + '</p>');
      if (section.demo === "bdi") {
        sections.push('<div class="bdi-demo">' +
          '<label for="bdi-rate">' + (pt ? "Simular BDI" : "Try a markup") + '</label>' +
          '<input id="bdi-rate" type="range" min="0" max="40" step="1" value="20" />' +
          '<output for="bdi-rate"></output></div>');
      }
      sections.push('</div>');
    });
    for (let i = 1; i < images.length; i++) sections.push(figure(i));
    sections.push('<ul class="chips">' +
      project.stack.map((name) => '<li class="chip">' + escapeHtml(name) + '</li>').join("") + '</ul>');
    sections.push('<div class="case-dialog-actions"><button class="btn btn-sm" type="button" data-close-case>' +
      (pt ? "Voltar" : "Back") + '</button></div>');
    caseContent.innerHTML = sections.join("");
    const rate = $("#bdi-rate", caseContent);
    if (rate) {
      const money = new Intl.NumberFormat(pt ? "pt-BR" : "en-US", { style: "currency", currency: "BRL" });
      const updateTotal = () => {
        const percent = rate.valueAsNumber;
        rate.setAttribute("aria-valuetext", percent + "%");
        // Illustrative fixture: two units at R$15 each. Keep the calculation in cents.
        const base = 2 * 1500;
        const total = base + base * percent / 100;
        $(".bdi-demo output", caseContent).value =
          money.format(base / 100) + " + " + percent + "% → " + money.format(total / 100);
      };
      rate.addEventListener("input", updateTotal);
      updateTotal();
    }
    const actions = $(".case-dialog-actions", caseContent);
    const external = $(".case-actions a", card);
    if (external) actions.prepend(external.cloneNode(true));
    if (key === "clips") {
      const releases = external.cloneNode(false);
      releases.href += "/releases";
      releases.textContent = pt ? "Versões ↗" : "Releases ↗";
      actions.prepend(releases);
    }
  }

  function openCase(key) {
    activeCaseKey = key;
    renderCase(key);
    openDialog(caseDialog);
    $(".case-sheet", caseDialog).scrollTop = 0;
  }

  document.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-case]");
    if (trigger) openCase(trigger.dataset.case);
    if (event.target.closest("[data-close-case]")) closeDialog(caseDialog);
  });

  caseDialog.addEventListener("close", () => { activeCaseKey = null; });

  /* ----------------------------------------------------------------------
     Project media. Use the same sequence for the cards and case studies.
  ---------------------------------------------------------------------- */
  function projectMedia(key) {
    const card = document.getElementById(key);
    const image = $(".case-visual img", card);
    const project = window.LRV_CASES[key];
    const images = [{
      src: image.getAttribute("src"),
      alt: image.alt || $(".app-plate", card)?.getAttribute("aria-label") || "",
      caption: $(".fig-caption [data-i18n]", card).textContent,
    }];
    if (project.extraImage) {
      const caption = project[currentLang].extraCaption;
      images.push({ src: "assets/img/projects/" + project.extraImage, alt: caption, caption });
    }
    if (project.video) {
      const caption = currentLang === "pt" ? "Mascotes em ação" : "Mascots in action";
      images.push({ src: "assets/img/projects/" + project.poster, alt: caption, caption, video: "assets/img/projects/" + project.video });
    }
    return images;
  }

  function updatePreviews() {
    const pt = currentLang === "pt";
    cards.forEach((card) => {
      const media = projectMedia(card.id);
      const count = media.length;
      $(".preview", card).classList.toggle("has-gallery", count > 1);
      $(".preview-action", card).textContent = media.some((slide) => slide.video)
        ? (pt ? "Ver vídeo" : "Watch video")
        : count > 1
          ? (pt ? "Ver " + count + " telas" : "View " + count + " screens")
          : (pt ? "Estudo de caso" : "Case study");
    });
  }

  const gallery = $("#gallery");
  const stage = $(".gallery-stage", gallery);
  const photo = $(".gallery-photo", gallery);
  const player = $(".gallery-video", gallery);
  gallery.addEventListener("close", () => player.pause());
  const guide = $(".gallery-guide", gallery);
  const thumbs = $(".gallery-thumbs", gallery);
  const zoomSteps = [1, 1.5, 2, 3, 4, 6];
  let galleryKey;
  let slides = [];
  let slideIndex = 0;
  let zoomIndex = 0;
  let drag = null;

  function updateGuide() {
    const room = stage.clientHeight - stage.clientWidth * photo.naturalHeight / photo.naturalWidth;
    guide.hidden = photo.hidden || !photo.naturalWidth || room < 110 || zoomIndex > 0 || slides.length < 2;
    $(".gallery-size", guide).textContent = photo.naturalWidth + " × " + photo.naturalHeight + " px";
  }
  photo.addEventListener("load", updateGuide);

  function showSlide(index) {
    slideIndex = (index + slides.length) % slides.length;
    const slide = slides[slideIndex];
    const number = (value) => String(value).padStart(2, "0");
    $(".gallery-index", gallery).textContent = number(slideIndex + 1) + " / " + number(slides.length);
    $(".gallery-description", gallery).textContent = slide.caption;
    Array.from(thumbs.children).forEach((item, i) => {
      item.setAttribute("aria-pressed", String(i === slideIndex));
    });
    player.pause();
    player.hidden = !slide.video;
    photo.hidden = Boolean(slide.video);
    $(".gallery-zoom", gallery).hidden = photo.hidden;
    if (slide.video) {
      player.setAttribute("aria-label", slide.caption);
      player.poster = slide.src;
      player.src = slide.video;
      if (!reduceMotion) player.play().catch(() => {}); // Native controls remain available.
    } else {
      photo.alt = slide.alt;
      photo.src = slide.src;
    }
    setZoom(0);
    if (!reduceMotion && stage.animate) {
      stage.animate([
        { clipPath: "inset(0 49%)", opacity: .5 },
        { clipPath: "inset(0 0)", opacity: 1 },
      ], { duration: 320, easing: "cubic-bezier(.2,.7,.3,1)" });
    }
  }

  function loadGallery(key, index = 0) {
    galleryKey = key;
    slides = projectMedia(key);
    $("#gallery-title").textContent = $("h3", document.getElementById(key)).textContent;
    $(".gallery-nav", gallery).hidden = slides.length < 2;
    $(".gallery-study", gallery).hidden = caseDialog.open;
    thumbs.replaceChildren(...slides.map((slide, i) => {
      const button = document.createElement("button");
      button.type = "button";
      const thumb = new Image();
      thumb.src = slide.src;
      thumb.alt = slide.caption;
      const map = document.createElement("span");
      map.className = "gallery-map";
      map.append(thumb);
      if (slide.video) map.classList.add("video-thumb");
      button.append(map);
      button.addEventListener("click", (event) => {
        if (i !== slideIndex || !zoomIndex || !event.detail) {
          showSlide(i);
          return;
        }
        const rect = map.getBoundingClientRect();
        stage.scrollLeft = (event.clientX - rect.left) / rect.width * stage.scrollWidth - stage.clientWidth / 2;
        stage.scrollTop = (event.clientY - rect.top) / rect.height * stage.scrollHeight - stage.clientHeight / 2;
      });
      return button;
    }));
    if (!gallery.open) openDialog(gallery);
    showSlide(index);
  }

  // The selected thumbnail doubles as a map of the visible area.
  function updateMap() {
    if (!zoomIndex || !gallery.open || slides.length < 2) return;
    const style = thumbs.style;
    style.setProperty("--map-x", 100 * stage.scrollLeft / stage.scrollWidth + "%");
    style.setProperty("--map-y", 100 * stage.scrollTop / stage.scrollHeight + "%");
    style.setProperty("--map-w", 100 * stage.clientWidth / stage.scrollWidth + "%");
    style.setProperty("--map-h", 100 * stage.clientHeight / stage.scrollHeight + "%");
  }
  stage.addEventListener("scroll", updateMap);

  // Preserve the point under the cursor when enlarging a screenshot.
  function setZoom(index, x = stage.clientWidth / 2, y = stage.clientHeight / 2) {
    if (index > 0 && (photo.hidden || !photo.complete || !photo.naturalWidth)) return;
    const oldScale = zoomSteps[zoomIndex];
    zoomIndex = clamp(index, 0, zoomSteps.length - 1);
    const scale = zoomSteps[zoomIndex];
    const dx = stage.scrollLeft + x - stage.scrollWidth / 2;
    const dy = stage.scrollTop + y - stage.scrollHeight / 2;
    const fit = Math.min(stage.clientWidth / photo.naturalWidth, stage.clientHeight / photo.naturalHeight);
    photo.style.width = scale > 1 ? photo.naturalWidth * fit * scale + "px" : "";
    photo.style.height = scale > 1 ? photo.naturalHeight * fit * scale + "px" : "";
    stage.scrollLeft = stage.scrollWidth / 2 + dx * scale / oldScale - x;
    stage.scrollTop = stage.scrollHeight / 2 + dy * scale / oldScale - y;
    stage.classList.toggle("is-zoomed", scale > 1);
    $('[data-zoom="0"]', gallery).textContent = Math.round(scale * 100) + "%";
    $('[data-zoom="-1"]', gallery).disabled = zoomIndex === 0;
    $('[data-zoom="1"]', gallery).disabled = zoomIndex === zoomSteps.length - 1;
    updateMap();
    updateGuide();
  }

  $$("[data-zoom]", gallery).forEach((button) => {
    const change = Number(button.dataset.zoom);
    button.addEventListener("click", () => setZoom(change ? zoomIndex + change : 0));
  });
  $$("[data-step]", gallery).forEach((button) => {
    button.addEventListener("click", () => showSlide(slideIndex + Number(button.dataset.step)));
  });
  $("[data-gallery-close]", gallery).addEventListener("click", () => closeDialog(gallery));
  $(".gallery-study", gallery).addEventListener("click", () => {
    closeDialog(gallery);
    openCase(galleryKey);
  });
  gallery.addEventListener("keydown", (event) => {
    if (event.target === player || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      if (slides.length < 2) return;
      showSlide(slideIndex + (event.key === "ArrowLeft" ? -1 : 1));
    } else if (["+", "=", "-", "0"].includes(event.key)) {
      setZoom(event.key === "0" ? 0 : zoomIndex + (event.key === "-" ? -1 : 1));
    } else return;
    event.preventDefault();
  });
  window.addEventListener("resize", () => {
    if (gallery.open) setZoom(0);
  });

  stage.addEventListener("pointerdown", (event) => {
    if (photo.hidden || !event.isPrimary || event.button !== 0) return;
    stage.setPointerCapture(event.pointerId);
    drag = { x: event.clientX, y: event.clientY, left: stage.scrollLeft, top: stage.scrollTop };
  });
  stage.addEventListener("pointermove", (event) => {
    if (!drag || !event.isPrimary || !zoomIndex || event.pointerType === "touch") return;
    stage.scrollLeft = drag.left + drag.x - event.clientX;
    stage.scrollTop = drag.top + drag.y - event.clientY;
  });
  stage.addEventListener("pointerup", (event) => {
    if (!drag || !event.isPrimary) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!zoomIndex && slides.length > 1 && Math.abs(dx) > Math.max(40, Math.abs(dy))) {
      showSlide(slideIndex + (dx < 0 ? 1 : -1));
    } else if (Math.hypot(dx, dy) < 6) {
      const bounds = stage.getBoundingClientRect();
      const detail = stage.clientWidth < 600 ? 3 : 2;
      setZoom(zoomIndex ? 0 : detail, event.clientX - bounds.left, event.clientY - bounds.top);
    }
    drag = null;
  });
  stage.addEventListener("lostpointercapture", () => { drag = null; });

  cards.forEach((card) => {
    $(".case-visual .preview", card).addEventListener("click", () => {
      const media = projectMedia(card.id);
      if (media.length > 1) loadGallery(card.id, Math.max(0, media.findIndex((slide) => slide.video)));
      else openCase(card.id);
    });
  });
  caseContent.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-slide]");
    if (trigger) loadGallery(activeCaseKey, Number(trigger.dataset.slide));
  });

  /* ----------------------------------------------------------------------
     Command palette
  ---------------------------------------------------------------------- */
  const palette = $("#palette");
  const paletteInput = $("#palette-input");
  const paletteList = $("#palette-list");

  function paletteItems() {
    return (I18N.palette && I18N.palette[currentLang]) || [];
  }

  let paletteActive = 0;
  let paletteVisible = [];

  function renderPalette(query) {
    if (!paletteList) return;
    const q = query.trim().toLowerCase();
    paletteVisible = paletteItems().filter((item) => {
      if (!q) return true;
      return (item.label + " " + item.meta + " " + item.group).toLowerCase().includes(q);
    });

    if (!paletteVisible.length) {
      paletteList.innerHTML = '<p class="palette-empty">' +
        escapeHtml(tUI().paletteEmpty.replace("%s", query)) + "</p>";
      paletteActive = -1;
      paletteInput?.removeAttribute("aria-activedescendant");
      return;
    }

    paletteActive = clamp(paletteActive, 0, paletteVisible.length - 1);
    let html = "";
    let group = "";
    paletteVisible.forEach((item, index) => {
      if (item.group !== group) {
        group = item.group;
        html += '<p class="palette-group-label">' + escapeHtml(group) + "</p>";
      }
      html +=
        '<button class="palette-item' + (index === paletteActive ? " is-active" : "") +
        '" type="button" role="option" aria-selected="' + (index === paletteActive) + '" data-palette-index="' + index + '" id="palette-item-' + index + '">' +
        '<span class="pi-icon" aria-hidden="true">' + item.icon + "</span>" +
        '<span class="pi-label">' + escapeHtml(item.label) + "</span>" +
        '<span class="pi-meta">' + escapeHtml(item.meta) + "</span></button>";
    });
    paletteList.innerHTML = html;
    if (paletteInput && paletteActive >= 0) {
      paletteInput.setAttribute("aria-activedescendant", "palette-item-" + paletteActive);
    }
  }

  function focusPaletteActive() {
    const el = paletteList?.querySelector('[data-palette-index="' + paletteActive + '"]');
    if (el) el.scrollIntoView({ block: "nearest" });
  }

  function openPalette() {
    if (!palette) return;
    closeMenu();
    renderPalette("");
    openDialog(palette);
    window.setTimeout(() => paletteInput?.focus(), 30);
  }

  function runPaletteItem(item) {
    if (!item) return;
    closeDialog(palette);
    if (item.action === "copy") {
      copyEmail();
      return;
    }
    if (item.action === "mail") {
      const a = document.createElement("a");
      a.href = "mailto:" + EMAIL;
      a.click();
      return;
    }
    if (item.action === "cv") {
      const a = document.createElement("a");
      a.href = item.file === "CV_PT" ? CV_PT : CV_EN;
      a.download = "";
      a.click();
      return;
    }
    if (item.href) {
      window.open(item.href, "_blank", "noopener");
      return;
    }
    if (item.target) {
      const el = $(item.target);
      window.setTimeout(() => {
        scrollToEl(el);
        if (item.focusTerminal) window.setTimeout(() => $("#terminal-input")?.focus(), 550);
      }, 60);
    }
  }

  if (paletteInput) {
    paletteInput.setAttribute("role", "combobox");
    paletteInput.setAttribute("aria-expanded", "true");
    paletteInput.setAttribute("aria-autocomplete", "list");
    paletteInput.addEventListener("input", () => {
      paletteActive = 0;
      renderPalette(paletteInput.value);
    });
    paletteInput.addEventListener("keydown", (event) => {
      if (!paletteVisible.length) return;
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const dir = event.key === "ArrowDown" ? 1 : -1;
        paletteActive = (paletteActive + dir + paletteVisible.length) % paletteVisible.length;
        renderPalette(paletteInput.value);
        focusPaletteActive();
      } else if (event.key === "Home") {
        event.preventDefault();
        paletteActive = 0;
        renderPalette(paletteInput.value);
        focusPaletteActive();
      } else if (event.key === "End") {
        event.preventDefault();
        paletteActive = paletteVisible.length - 1;
        renderPalette(paletteInput.value);
        focusPaletteActive();
      } else if (event.key === "Enter") {
        event.preventDefault();
        runPaletteItem(paletteVisible[paletteActive]);
      }
    });
  }

  $$("[data-palette-open]").forEach((btn) => {
    btn.addEventListener("click", openPalette);
  });

  document.addEventListener("click", (event) => {
    const item = event.target.closest("[data-palette-index]");
    if (item) {
      const index = Number(item.getAttribute("data-palette-index"));
      runPaletteItem(paletteVisible[index]);
    }
  });

  document.addEventListener("mouseover", (event) => {
    const item = event.target.closest("[data-palette-index]");
    if (!item || !paletteList) return;
    const index = Number(item.getAttribute("data-palette-index"));
    if (index === paletteActive) return;
    paletteActive = index;
    $$("[data-palette-index]", paletteList).forEach((el) => {
      const on = Number(el.getAttribute("data-palette-index")) === index;
      el.classList.toggle("is-active", on);
      el.setAttribute("aria-selected", String(on));
    });
    if (paletteInput) paletteInput.setAttribute("aria-activedescendant", "palette-item-" + index);
  });

  palette?.addEventListener("close", () => {
    if (paletteInput) paletteInput.value = "";
  });

  document.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if ((event.metaKey || event.ctrlKey) && key === "k") {
      event.preventDefault();
      if (palette?.open) closeDialog(palette);
      else if (!caseDialog.open && !gallery.open) openPalette();
    }
  });

  /* ----------------------------------------------------------------------
     Terminal
  ---------------------------------------------------------------------- */
  const terminalForm = $("#terminal-form");
  const terminalInput = $("#terminal-input");
  const terminalOutput = $("#terminal-output");
  const history = [];
  let historyIndex = -1;

  function listProjects() {
    return cards.map((card, index) =>
      '<span class="t-key">0' + (index + 1) + '</span>  ' +
      escapeHtml($("h3", card).textContent) + ' · ' + escapeHtml($(".case-cat", card).textContent)
    ).join("\n") + (currentLang === "pt" ? "\nDigite project 1 para ver detalhes." : "\nType project 1 for details.");
  }

  function showStudies() {
    return [
      '<span class="t-key">' + escapeHtml($("#ai h3").textContent) + '</span>',
      ...$$("#ai summary").map((summary) =>
        '<span class="t-key">' + escapeHtml($("small", summary).textContent) + '</span>  ' +
        escapeHtml($("span", summary).textContent)
      ),
      '<a href="#ai">' + (currentLang === "pt" ? "Ver estudos de IA ↑" : "Read AI studies ↑") + '</a>',
    ].join("\n");
  }

  function describeProject(arg) {
    const card = cards[Number(arg) - 1];
    if (!card) return (currentLang === "pt" ? "Use " : "Try ") + "project 1–" + cards.length;
    return [
      '<span class="t-key">' + escapeHtml($("h3", card).textContent) + '</span>',
      escapeHtml($(".case-summary", card).textContent),
      escapeHtml(window.LRV_CASES[card.id].stack.join(" · ")),
      '<button class="terminal-case" type="button" data-case="' + card.id + '">' +
        (currentLang === "pt" ? "Ver estudo de caso" : "View case study") + ' ↗</button>',
    ].join("\n");
  }

  const COMMANDS = {
    help() {
      return [
        '<span class="t-key">help</span>          this list',
        '<span class="t-key">whoami</span>        the short version',
        '<span class="t-key">now</span>           what I am doing today',
        '<span class="t-key">stack</span>         tools, by layer',
        '<span class="t-key">experience</span>    work history',
        '<span class="t-key">projects</span>      selected work (then <span class="t-key">project 1</span>)',
        '<span class="t-key">certs</span>         certifications',
        '<span class="t-key">education</span>     degrees and where',
        '<span class="t-key">ai</span>            applied AI studies',
        '<span class="t-key">languages</span>     spoken',
        '<span class="t-key">contact</span>       how to reach me',
        '<span class="t-key">email</span>         copy my email',
        '<span class="t-key">cv</span>            download the PDF (<span class="t-key">cv pt</span> for Portuguese)',
        '<span class="t-key">github</span> / <span class="t-key">linkedin</span>',
        '<span class="t-key">ls</span>            list the sheets',
        '<span class="t-key">date</span>          local time in Marília',
        '<span class="t-key">clear</span>         clear the screen',
        "",
        '<span class="t-dim">There are a couple of easter eggs. Type carefully.</span>',
      ].join("\n");
    },
    whoami() {
      return [
        "<span class=\"t-key\">Leonardo Ruoso Vendramini</span> — full-stack software engineer.",
        "Building software professionally since 2021, alongside civil engineering until 2025.",
        "Most recently at e.Mix, in Campinas. Based in Marília, Brazil. Open to new roles.",
        "",
        "I build APIs, automate integrations and tune SQL queries.",
      ].join("\n");
    },
    now() {
      return [
        "<span class=\"t-key\">Open to work</span> — backend and full-stack roles · remote or hybrid",
        "Based in Marília, SP · UTC−3",
        "",
        "<span class=\"t-key\">Most recently</span>  e.Mix · Mid-level .NET Developer · Dec 2025 – Nov 2026",
        "<span class=\"t-key\">Studying</span>       AI Systems Development and Management · ESIC / CODERS · in progress",
        "",
        "I focus on .NET, SQL performance, APIs and legacy modernization.",
        "I cut a reporting query from ~25 minutes to ~5 seconds.",
      ].join("\n");
    },
    stack() {
      return [
        "<span class=\"t-key\">LANGUAGES</span>   C# · TypeScript · JavaScript · SQL · Java · Ruby · Go",
        "<span class=\"t-key\">SERVICES</span>    .NET 8 / Framework / Core · ASP.NET · MVC · WebForms · REST APIs",
        "<span class=\"t-key\">INTERFACE</span>   Angular · Vue.js · RxJS · HTML/CSS · Bootstrap",
        "<span class=\"t-key\">DATA</span>        SQL Server · MySQL · PostgreSQL · EF Core · Dapper",
        "<span class=\"t-key\">PLATFORM</span>    Git · Docker · GitLab CI/CD · Azure Pipelines · Linux · DigitalOcean",
        "",
        "<span class=\"t-dim\">Details per layer: scroll to Sheet 05, or open the Technologies section.</span>",
      ].join("\n");
    },
    experience() {
      return [
        "<span class=\"t-key\">Dec 2025 — Nov 2026</span> e.Mix · Mid-level .NET Developer",
        "                        .NET 8, COMEX automation, SQL performance",
        "<span class=\"t-key\">Jan 2021 — Nov 2025</span> Freelance · Software Developer",
        "                        REST APIs, Angular/Vue, SQL Server/MySQL/PostgreSQL",
        "<span class=\"t-key\">Jul 2014 — May 2025</span> Prefeitura de Fernão · Civil Engineer",
        "                        public works, budgets, compliance reporting",
        "<span class=\"t-key\">2006 — 2014</span>       Surveyor, trainee, technical assistant",
        "",
        "<span class=\"t-dim\">Full history with details: Sheet 04.</span>",
      ].join("\n");
    },
    projects: listProjects,
    project: describeProject,
    ai: showStudies,
    contact() {
      return [
        '<span class="t-key">Email</span>     <a href="mailto:' + EMAIL + '">' + EMAIL + "</a>",
        '<span class="t-key">LinkedIn</span>  <a href="https://www.linkedin.com/in/leorv/" target="_blank" rel="noopener noreferrer">in/leorv ↗</a>',
        '<span class="t-key">GitHub</span>    <a href="https://github.com/leorv" target="_blank" rel="noopener noreferrer">github.com/leorv ↗</a>',
        '<span class="t-key">CV</span>        <a href="' + CV_EN + '" download>English ↓</a> · <a href="' + CV_PT + '" download>Português ↓</a>',
        "",
        "Marília · SP · Brazil · UTC−3 · remote or hybrid",
      ].join("\n");
    },
    certs() {
      return [
        "Angular with ASP.NET Core — 2022 · e-commerce with Angular, ASP.NET Core, MySQL and Docker",
        ".NET Developer Bootcamp — DIO · 2022",
        "Angular Full Course — Loiane Groner · 2022",
        "C# Complete Course — Udemy · 2018",
      ].join("\n");
    },
    education() {
      return [
        "<span class=\"t-key\">Postgraduate specialization in AI Systems Development and Management</span> — ESIC / CODERS · in progress",
        "<span class=\"t-key\">B.Sc. Computer Engineering</span> — Univesp · 2018–2022",
        "<span class=\"t-key\">B.Sc. Civil Engineering</span>    — UNIMAR · 2009–2013",
      ].join("\n");
    },
    languages() {
      return [
        "Portuguese — native",
        "English — full professional",
      ].join("\n");
    },
    email() {
      copyEmail();
      return [
        "<span class=\"t-key\">" + EMAIL + "</span>",
        '<span class="t-dim">Copied to the clipboard when the browser allows it. Select it if not.</span>',
      ].join("\n");
    },
    cv(arg) {
      const pt = String(arg || "").toLowerCase() === "pt";
      const a = document.createElement("a");
      a.href = pt ? CV_PT : CV_EN;
      a.download = "";
      a.click();
      return "Opening the " + (pt ? "Portuguese" : "English") + " CV…";
    },
    github() {
      window.open("https://github.com/leorv", "_blank", "noopener");
      return "Opening github.com/leorv ↗";
    },
    linkedin() {
      window.open("https://www.linkedin.com/in/leorv/", "_blank", "noopener");
      return "Opening linkedin.com/in/leorv ↗";
    },
    ls() {
      return [
        "<span class=\"t-key\">01</span> hero/        <span class=\"t-dim\">APIs and integrations</span>",
        "<span class=\"t-key\">02</span> profile/     <span class=\"t-dim\">about me</span>",
        "<span class=\"t-key\">03</span> work/        <span class=\"t-dim\">selected projects</span>",
        "<span class=\"t-key\">04</span> experience/  <span class=\"t-dim\">work history</span>",
        "<span class=\"t-key\">05</span> systems/     <span class=\"t-dim\">tools and technologies</span>",
        "<span class=\"t-key\">06</span> console/     <span class=\"t-dim\">you are here</span>",
        "<span class=\"t-key\">07</span> contact/     <span class=\"t-dim\">contact details</span>",
      ].join("\n");
    },
    date() {
      let formatted;
      try {
        formatted = new Intl.DateTimeFormat("en-GB", {
          timeZone: "America/Sao_Paulo",
          dateStyle: "full",
          timeStyle: "short",
        }).format(new Date());
      } catch (err) {
        formatted = new Date().toString();
      }
      return formatted + " · America/Sao_Paulo (UTC−3)";
    },
    clear() {
      if (terminalOutput) terminalOutput.innerHTML = "";
      return "";
    },
    coffee() {
      return [
        "      ( (",
        "       ) )",
        "    ........",
        "    |      |]",
        "    \\      /",
        "     `----'",
        "",
        "Brewed. Now back to the query plan.",
      ].join("\n");
    },
    "sudo hire-me"() {
      window.setTimeout(() => scrollToEl($("#contact")), 700);
      return [
        "<span class=\"t-ok\">Permission granted.</span>",
        "Opening contact details…",
        "",
        "I’m available for backend and full-stack roles.",
      ].join("\n");
    },
    "rm -rf /"() {
      return [
        "<span class=\"t-err\">Nice try.</span>",
        "This portfolio is static. There is nothing to delete — and no server to blame.",
      ].join("\n");
    },
  };

  const COMMANDS_PT = {
    help() {
      return [
        '<span class="t-key">help</span>          esta lista',
        '<span class="t-key">whoami</span>        a versão curta',
        '<span class="t-key">now</span>           o que estou fazendo hoje',
        '<span class="t-key">stack</span>         ferramentas, por camada',
        '<span class="t-key">experience</span>    trajetória profissional',
        '<span class="t-key">projects</span>      projetos em destaque (depois <span class="t-key">project 1</span>)',
        '<span class="t-key">certs</span>         certificações e cursos',
        '<span class="t-key">education</span>     formação acadêmica',
        '<span class="t-key">ai</span>            estudos de IA aplicada',
        '<span class="t-key">languages</span>     idiomas',
        '<span class="t-key">contact</span>       como falar comigo',
        '<span class="t-key">email</span>         copiar meu e-mail',
        '<span class="t-key">cv</span>            baixar o PDF (<span class="t-key">cv en</span> para inglês)',
        '<span class="t-key">github</span> / <span class="t-key">linkedin</span>',
        '<span class="t-key">ls</span>            listar as pranchas',
        '<span class="t-key">date</span>          hora local em Marília',
        '<span class="t-key">clear</span>         limpar a tela',
        "",
        '<span class="t-dim">Há alguns easter eggs. Digite com cuidado.</span>',
      ].join("\n");
    },
    whoami() {
      return [
        "<span class=\"t-key\">Leonardo Ruoso Vendramini</span> — engenheiro de software full-stack.",
        "Desenvolvo software profissionalmente desde 2021. Até 2025, também atuei na engenharia civil.",
        "Minha experiência mais recente foi na e.Mix. Moro em Marília e busco novas oportunidades.",
        "",
        "Desenvolvo APIs, automatizo integrações e otimizo consultas SQL.",
      ].join("\n");
    },
    now() {
      return [
        "<span class=\"t-key\">Aberto a oportunidades</span> — backend e full-stack · remoto ou híbrido",
        "Marília, SP · UTC−3",
        "",
        "<span class=\"t-key\">Mais recente</span>  e.Mix · Desenvolvedor .NET Pleno · Dez 2025 – Nov 2026",
        "<span class=\"t-key\">Estudando</span>     Desenvolvimento e Gestão de Sistemas de IA · ESIC / CODERS · em andamento",
        "",
        "Meu foco é .NET, desempenho de consultas SQL, APIs e modernização de sistemas legados.",
        "Reduzi uma consulta de relatório de cerca de 25 minutos para 5 segundos.",
      ].join("\n");
    },
    stack() {
      return [
        "<span class=\"t-key\">LINGUAGENS</span>  C# · TypeScript · JavaScript · SQL · Java · Ruby · Go",
        "<span class=\"t-key\">SERVIÇOS</span>     .NET 8 / Framework / Core · ASP.NET · MVC · WebForms · APIs REST",
        "<span class=\"t-key\">INTERFACE</span>    Angular · Vue.js · RxJS · HTML/CSS · Bootstrap",
        "<span class=\"t-key\">DADOS</span>        SQL Server · MySQL · PostgreSQL · EF Core · Dapper",
        "<span class=\"t-key\">PLATAFORMA</span>   Git · Docker · GitLab CI/CD · Azure Pipelines · Linux · DigitalOcean",
        "",
        "<span class=\"t-dim\">Detalhes por camada: role até a Prancha 05 ou abra a seção Tecnologias.</span>",
      ].join("\n");
    },
    experience() {
      return [
        "<span class=\"t-key\">Dez 2025 — Nov 2026</span> e.Mix · Desenvolvedor .NET Pleno",
        "                        .NET 8, automação de COMEX, otimização de consultas SQL",
        "<span class=\"t-key\">Jan 2021 — Nov 2025</span> Freelance · Desenvolvedor de Software",
        "                        APIs REST, Angular/Vue, SQL Server/MySQL/PostgreSQL",
        "<span class=\"t-key\">Jul 2014 — Mai 2025</span> Prefeitura de Fernão · Engenheiro Civil",
        "                        obras públicas, orçamentos, relatórios de conformidade",
        "<span class=\"t-key\">2006 — 2014</span>       Topógrafo, estagiário e assistente técnico",
        "",
        "<span class=\"t-dim\">Histórico completo com detalhes: Prancha 04.</span>",
      ].join("\n");
    },
    projects: listProjects,
    project: describeProject,
    ai: showStudies,
    contact() {
      return [
        '<span class="t-key">E-mail</span>    <a href="mailto:' + EMAIL + '">' + EMAIL + "</a>",
        '<span class="t-key">LinkedIn</span>  <a href="https://www.linkedin.com/in/leorv/" target="_blank" rel="noopener noreferrer">in/leorv ↗</a>',
        '<span class="t-key">GitHub</span>    <a href="https://github.com/leorv" target="_blank" rel="noopener noreferrer">github.com/leorv ↗</a>',
        '<span class="t-key">CV</span>        <a href="' + CV_EN + '" download>English ↓</a> · <a href="' + CV_PT + '" download>Português ↓</a>',
        "",
        "Marília · SP · Brasil · UTC−3 · remoto ou híbrido",
      ].join("\n");
    },
    certs() {
      return [
        "Angular com ASP.NET Core — 2022 · e-commerce com Angular, ASP.NET Core, MySQL e Docker",
        ".NET Developer Bootcamp — DIO · 2022",
        "Curso completo de Angular — Loiane Groner · 2022",
        "Curso completo de C# — Udemy · 2018",
      ].join("\n");
    },
    education() {
      return [
        "<span class=\"t-key\">Master em Desenvolvimento e Gestão de Sistemas de IA</span> — pós-graduação lato sensu · ESIC / CODERS · em andamento",
        "<span class=\"t-key\">Bacharelado em Engenharia da Computação</span> — Univesp · 2018–2022",
        "<span class=\"t-key\">Bacharelado em Engenharia Civil</span> — UNIMAR · 2009–2013",
      ].join("\n");
    },
    languages() {
      return [
        "Português — nativo",
        "Inglês — profissional pleno",
      ].join("\n");
    },
    email() {
      copyEmail();
      return [
        "<span class=\"t-key\">" + EMAIL + "</span>",
        '<span class="t-dim">Copiado para a área de transferência quando o navegador permite. Selecione se não funcionar.</span>',
      ].join("\n");
    },
    cv(arg) {
      const en = String(arg || "").toLowerCase() === "en";
      const a = document.createElement("a");
      a.href = en ? CV_EN : CV_PT;
      a.download = "";
      a.click();
      return "Abrindo o currículo em " + (en ? "inglês" : "português") + "…";
    },
    github() {
      window.open("https://github.com/leorv", "_blank", "noopener");
      return "Abrindo github.com/leorv ↗";
    },
    linkedin() {
      window.open("https://www.linkedin.com/in/leorv/", "_blank", "noopener");
      return "Abrindo linkedin.com/in/leorv ↗";
    },
    ls() {
      return [
        "<span class=\"t-key\">01</span> hero/        <span class=\"t-dim\">APIs e integrações</span>",
        "<span class=\"t-key\">02</span> profile/     <span class=\"t-dim\">minha trajetória</span>",
        "<span class=\"t-key\">03</span> work/        <span class=\"t-dim\">projetos em destaque</span>",
        "<span class=\"t-key\">04</span> experience/  <span class=\"t-dim\">experiência profissional</span>",
        "<span class=\"t-key\">05</span> systems/     <span class=\"t-dim\">tecnologias</span>",
        "<span class=\"t-key\">06</span> console/     <span class=\"t-dim\">você está aqui</span>",
        "<span class=\"t-key\">07</span> contact/     <span class=\"t-dim\">fale comigo</span>",
      ].join("\n");
    },
    date() {
      let formatted;
      try {
        formatted = new Intl.DateTimeFormat("pt-BR", {
          timeZone: "America/Sao_Paulo",
          dateStyle: "full",
          timeStyle: "short",
        }).format(new Date());
      } catch (err) {
        formatted = new Date().toString();
      }
      return formatted + " · America/Sao_Paulo (UTC−3)";
    },
    clear() {
      if (terminalOutput) terminalOutput.innerHTML = "";
      return "";
    },
    coffee() {
      return [
        "      ( (",
        "       ) )",
        "    ........",
        "    |      |]",
        "    \\      /",
        "     `----'",
        "",
        "Passado. Agora de volta ao plano de execução.",
      ].join("\n");
    },
    "sudo hire-me"() {
      window.setTimeout(() => scrollToEl($("#contact")), 700);
      return [
        "<span class=\"t-ok\">Permissão concedida.</span>",
        "Abrindo meus contatos…",
        "",
        "Busco oportunidades em backend e full-stack.",
      ].join("\n");
    },
    "rm -rf /"() {
      return [
        "<span class=\"t-err\">Boa tentativa.</span>",
        "Este portfólio é estático. Não há nada para apagar — e nenhum servidor para culpar.",
      ].join("\n");
    },
  };

  function addTerminalLine(html, className) {
    if (!terminalOutput) return;
    const div = document.createElement("div");
    div.className = "t-line" + (className ? " " + className : "");
    div.innerHTML = html;
    terminalOutput.appendChild(div);
  }

  function printOutput(text) {
    const lines = String(text).split("\n");
    lines.forEach((line) => {
      if (line === "") {
        const gap = document.createElement("div");
        gap.className = "t-gap";
        terminalOutput.appendChild(gap);
      } else {
        addTerminalLine(line);
      }
    });
    while (terminalOutput.children.length > 220) terminalOutput.removeChild(terminalOutput.firstChild);
    terminalOutput.scrollTop = terminalOutput.scrollHeight;
  }

  function runCommand(raw) {
    if (!terminalOutput) return;
    const command = raw.trim();
    if (!command) return;

    addTerminalLine('<span class="t-prompt">$</span> <span class="t-cmd">' + escapeHtml(command) + "</span>");

    const normalized = command.toLowerCase().replace(/\s+/g, " ");
    const [name, ...rest] = normalized.split(" ");
    const twoWord = normalized.startsWith("sudo ") || normalized === "rm -rf /" ? normalized : null;
    const key = twoWord || (name === "ia" ? "ai" : name);

    if (key === "clear") {
      terminalOutput.innerHTML = "";
      addTerminalLine(currentLang === "pt"
        ? '<span class="t-dim">Tela limpa. Digite <span class="t-key">help</span> para começar de novo.</span>'
        : '<span class="t-dim">Screen cleared. Type <span class="t-key">help</span> to begin again.</span>');
      return;
    }

    const commands = currentLang === "pt" ? COMMANDS_PT : COMMANDS;
    const fn = Object.hasOwn(commands, key) ? commands[key] : null;
    if (!fn) {
      printOutput(
        (currentLang === "pt"
          ? '<span class="t-err">comando não encontrado:</span> '
          : '<span class="t-err">command not found:</span> ') + escapeHtml(name) +
        (currentLang === "pt"
          ? "\nDigite <span class=\"t-key\">help</span> para ver os comandos disponíveis."
          : "\nType <span class=\"t-key\">help</span> for the available commands.")
      );
      return;
    }

    try {
      const output = fn.call(null, rest[0]);
      if (output) printOutput(output);
    } catch (err) {
      printOutput(currentLang === "pt"
        ? '<span class="t-err">Algo falhou em silêncio.</span> Tente <span class="t-key">help</span>.'
        : '<span class="t-err">Something failed quietly.</span> Try <span class="t-key">help</span>.');
    }
  }

  if (terminalForm) {
    terminalForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const value = terminalInput.value;
      if (!value.trim()) return;
      history.unshift(value);
      if (history.length > 40) history.pop();
      historyIndex = -1;
      runCommand(value);
      terminalInput.value = "";
    });
  }

  const commandNames = Object.keys(COMMANDS);
  const argumentsByCommand = {
    project: cards.map((_, index) => String(index + 1)),
    cv: ["en", "pt"],
  };

  function completeTerminalInput() {
    const raw = terminalInput.value;
    const prefix = raw.trimStart().toLowerCase().replace(/\s+/g, " ");
    const [command] = prefix.split(" ");
    let options = commandNames;
    if (!prefix) {
      options = commandNames.filter((name) => !name.includes(" ") && name !== "coffee");
    } else if (prefix.includes(" ") && Object.hasOwn(argumentsByCommand, command)) {
      options = argumentsByCommand[command].map((arg) => command + " " + arg);
    }
    const matches = options.filter((name) => name.startsWith(prefix));
    if (!matches.length) return;
    if (matches.length === 1 || matches.includes(prefix)) {
      terminalInput.value = (matches.includes(prefix) ? prefix : matches[0]) + " ";
      return;
    }

    // Extend the shared prefix without guessing between ambiguous commands.
    let common = matches[0];
    while (!matches.every((name) => name.startsWith(common))) common = common.slice(0, -1);
    if (common.length > prefix.length) terminalInput.value = common;
    addTerminalLine('<span class="t-prompt">$</span> <span class="t-cmd">' + escapeHtml(raw) + "</span>");
    printOutput('<span class="t-dim">' + escapeHtml(matches.join("   ")) + "</span>");
  }

  if (terminalInput) {
    terminalInput.addEventListener("keydown", (event) => {
      if (event.key === "ArrowUp") {
        event.preventDefault();
        if (!history.length) return;
        historyIndex = Math.min(historyIndex + 1, history.length - 1);
        terminalInput.value = history[historyIndex];
        terminalInput.setSelectionRange(terminalInput.value.length, terminalInput.value.length);
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        historyIndex = Math.max(historyIndex - 1, -1);
        terminalInput.value = historyIndex === -1 ? "" : history[historyIndex];
      } else if (event.key === "Escape") {
        event.preventDefault();
        $(".console-submit", terminalForm).focus();
      } else if (event.key === "Tab" && !event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey) {
        event.preventDefault();
        if (!event.repeat) completeTerminalInput();
      }
    });
  }

  $$("[data-cmd]").forEach((button) => {
    button.addEventListener("click", () => {
      const cmd = button.getAttribute("data-cmd");
      if (!cmd) return;
      history.unshift(cmd);
      historyIndex = -1;
      runCommand(cmd);
      terminalInput?.focus();
    });
  });

  const terminal = $("#terminal");
  const resizeHandle = $(".console-resize");
  if (terminal && terminalOutput && resizeHandle) {
    const wrap = terminal.closest(".console-wrap");
    let drag = null;

    function resizeTerminal(width, height) {
      const atEnd = terminalOutput.scrollHeight - terminalOutput.clientHeight - terminalOutput.scrollTop <= 1;
      wrap.style.setProperty("--console-width", width == null ? "" : width + "px");
      terminalOutput.style.setProperty("--output-height", height == null ? "" : height + "px");
      if (atEnd) terminalOutput.scrollTop = terminalOutput.scrollHeight;
    }

    resizeHandle.addEventListener("pointerdown", (event) => {
      if (!event.isPrimary || event.button !== 0 || drag) return;
      event.preventDefault();
      resizeHandle.setPointerCapture(event.pointerId);
      drag = {
        id: event.pointerId,
        moved: false,
        x: event.clientX, y: event.clientY,
        width: terminal.offsetWidth, height: terminalOutput.offsetHeight,
      };
    });

    resizeHandle.addEventListener("pointermove", (event) => {
      if (drag?.id !== event.pointerId) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 3) return;
      drag.moved = true;
      resizeTerminal(drag.width + dx, drag.height + dy);
    });

    resizeHandle.addEventListener("pointerup", (event) => {
      if (drag?.id === event.pointerId && !drag.moved) resizeTerminal();
    });

    resizeHandle.addEventListener("lostpointercapture", (event) => {
      if (drag?.id === event.pointerId) drag = null;
    });

    resizeHandle.addEventListener("keydown", (event) => {
      const step = 20;
      const dx = event.key === "ArrowLeft" ? -step : event.key === "ArrowRight" ? step : 0;
      const dy = event.key === "ArrowUp" ? -step : event.key === "ArrowDown" ? step : 0;
      if (!dx && !dy) return;
      event.preventDefault();
      resizeTerminal(terminal.offsetWidth + dx, terminalOutput.offsetHeight + dy);
    });

    resizeHandle.addEventListener("click", (event) => {
      // Pointer taps are handled on release. Keep keyboard and assistive activation.
      if (event.detail === 0) resizeTerminal();
    });
  }

  if (terminal && terminalInput) {
    terminal.addEventListener("click", (event) => {
      if (event.target.closest("a, button")) return;
      const selection = window.getSelection();
      if (selection && String(selection).length) return;
      terminalInput.focus();
    });
  }

  /* ----------------------------------------------------------------------
     Misc
  ---------------------------------------------------------------------- */
  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ----------------------------------------------------------------------
     Language startup
  ---------------------------------------------------------------------- */
  function initLanguage() {
    collectStaticTranslations();
    applyLanguage(readLang(), false);

    $$("[data-set-lang]").forEach((button) => {
      button.addEventListener("click", () => {
        const lang = button.getAttribute("data-set-lang");
        if (lang === currentLang) return writeLang(lang);
        applyLanguage(lang, true);
      });
    });

    window.addEventListener("storage", (event) => {
      if (event.key === LANG_KEY) applyLanguage(readLang(), false);
    });
  }

  if (/Mac|iPhone|iPad/.test(navigator.platform)) $("#palette-shortcut").textContent = "⌘K";
  initLanguage();
})();
