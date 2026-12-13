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
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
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
      return localStorage.getItem(LANG_KEY) === "pt" ? "pt" : "en";
    } catch (error) {
      return "en";
    }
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

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        const parent = node.parentElement;
        if (!parent || parent.closest("script, style, noscript, textarea")) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });

    while (walker.nextNode()) {
      const node = walker.currentNode;
      const raw = node.nodeValue;
      const key = raw.trim().replace(/\s+/g, " ");
      const pt = I18N.text[key];
      if (typeof pt !== "string") continue;
      const lead = raw.match(/^\s*/)[0];
      const tail = raw.match(/\s*$/)[0];
      textRecords.push({ node, raw, lead, tail, pt });
    }

    ["aria-label", "title", "placeholder", "alt"].forEach((attr) => {
      document.body.querySelectorAll("[" + attr + "]").forEach((element) => {
        const en = element.getAttribute(attr);
        const pt = I18N.attrs[en];
        if (typeof pt === "string") attrRecords.push({ element, attr, en, pt });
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

    if (palette && palette.open && paletteInput) renderPalette(paletteInput.value);
    if (caseDialog && caseDialog.open && activeCaseKey) renderCase(getCase(activeCaseKey));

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
     Portrait parallax (subtle, pointer only)
  ---------------------------------------------------------------------- */
  const plate = $("[data-tilt]");
  if (plate && finePointer && !reduceMotion) {
    let frame = null;
    let mx = 0;
    let my = 0;
    plate.addEventListener("pointermove", (event) => {
      const rect = plate.getBoundingClientRect();
      mx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      my = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        plate.style.setProperty("--mx", mx.toFixed(3));
        plate.style.setProperty("--my", my.toFixed(3));
        frame = null;
      });
    });
    plate.addEventListener("pointerleave", () => {
      plate.style.setProperty("--mx", "0");
      plate.style.setProperty("--my", "0");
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
    document.body.classList.toggle("modal-open", lock);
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
  const CASES = {
    mais: {
      no: "Case 01",
      cat: "Full-stack · Construction",
      title: "Mais Construções",
      when: "Independent product",
      lead:
        "A construction budgeting and management platform: hierarchical budget sheets, SINAPI price references, cost compositions, BDI calculations and progress measurements — from the first estimate to the final measurement.",
      image: "assets/img/project-mais.webp",
      imageAlt: "Mais Construções landing page with a construction budget dashboard preview",
      problem:
        "Construction budgets live in spreadsheets until the number of works, price bases and measurements makes them impossible to trust. The platform had to connect budget sheets to SINAPI references, cost compositions and measured progress without losing the trail between them.",
      built: [
        "Workspaces and a portfolio view across multiple works.",
        "Hierarchical budget sheets with cost compositions, BDI calculations and price references.",
        "Progress measurements linked back to budget items.",
        "A layered .NET backend, an Angular/Ionic front end and PostgreSQL persistence.",
        "Docker-based delivery so the environment is part of the project, not a local ritual.",
      ],
      notes:
        "The backend is organised around CQRS, with a data layer that uses EF Core and Dapper. The domain is the hard part: a budget is a tree of items and every total has to be reproducible. Getting that right matters more than any screen.",
      stack: [".NET / C#", "CQRS", "EF Core", "Dapper", "Angular", "Ionic", "PostgreSQL", "Docker"],
      links: [
        { label: "Visit live site", href: "https://mais-construcoes-dev.netlify.app/" },
      ],
    },
    financas: {
      no: "Case 02",
      cat: "Front-end · Offline-first",
      title: "Finanças Pessoais",
      when: "Personal project",
      lead:
        "A personal finance app that never sends your data anywhere: accounts, transactions, credit cards, budgets and goals live on the device, with charts, PDF reports and import/export.",
      problem:
        "Most finance apps ask you to trust them with your data. This one starts from the opposite constraint: the data belongs to the device, and the product has to be useful anyway.",
      built: [
        "Accounts, transactions, credit cards, budgets and financial goals.",
        "Charts and PDF reports built from local data.",
        "Import and export so the user can own the file as well as the record.",
        "An Angular interface with Angular Material and ECharts.",
        "An offline-first flow that works without a network and survives a reload.",
      ],
      notes:
        "Without a backend there is no server-side validation to lean on: the client carries the invariants. That makes local persistence, explicit import/export and honest UI states part of the architecture — not features added later.",
      stack: ["Angular", "TypeScript", "Angular Material", "ECharts", "PDF export", "Local-first"],
      links: [{ label: "View repository", href: "https://github.com/leorv/app-financas" }],
    },
    clips: {
      no: "Case 03",
      cat: "Open source · Desktop",
      title: "Clips · Desktop Mascots",
      when: "v1.0 released",
      lead:
        "An offline desktop companion: eight hand-drawn characters that follow your cursor with their eyes, react to clicks and fall asleep when you stop moving.",
      image: "assets/img/projects/clips.png",
      imageAlt: "Clippy, the paperclip mascot, over a blue folder",
      imageSmall: true,
      problem:
        "A desktop companion should feel alive without reading a single keystroke or opening a socket. It also had to be simple to install on Linux and Windows, for people who do not have a Python environment.",
      built: [
        "Eight characters: Clippy, Pretí, Marla, Mochi, Louro José, Zoe, Mixo and Mixi.",
        "Eyes that follow the cursor; click reactions and idle animations.",
        "Sleep mode after 35 seconds without mouse movement.",
        "Draggable mascots, saved preferences, autostart and system-tray controls.",
        "Single-executable builds for Windows 10/11 and Debian/Ubuntu (X11), released through GitHub Actions.",
      ],
      notes:
        "PyQt5 gives the app transparent windows above the desktop, a sprite animation loop and cursor tracking without capturing the screen. Packaging includes Python, PyQt5 and the artwork, so the download is one file — the hard part is usually the distribution, not the mascot.",
      stack: ["Python", "PyQt5", "PyInstaller", "GitHub Actions", "Linux", "Windows"],
      links: [
        { label: "View repository", href: "https://github.com/leorv/mascotes-desktop" },
        { label: "Releases", href: "https://github.com/leorv/mascotes-desktop/releases" },
      ],
    },
  };

  const caseDialog = $("#case-dialog");
  const caseContent = $("#case-dialog-content");
  let caseTrigger = null;

  const CASES_PT = {
    mais: {
      no: "Caso 01",
      cat: "Full-stack · Construção civil",
      title: "Mais Construções",
      when: "Produto independente",
      lead:
        "Uma plataforma de orçamento e gestão de obras: planilhas orçamentárias hierárquicas, referências de preços SINAPI, composições de custo personalizadas, cálculo de BDI e medições de avanço — do primeiro orçamento à última medição.",
      image: "assets/img/project-mais.webp",
      imageAlt: "Página inicial da Mais Construções com prévia do painel de orçamento de obras",
      problem:
        "Orçamentos de obra vivem em planilhas até o momento em que o número de obras, bases de preço e medições torna impossível confiar neles. A plataforma precisava conectar planilhas orçamentárias a referências SINAPI, composições de custo e avanço medido sem perder o rastro entre eles.",
      built: [
        "Workspaces e uma visão de portfólio entre várias obras.",
        "Planilhas orçamentárias hierárquicas com composições de custo, cálculo de BDI e referências de preço.",
        "Medições de avanço ligadas aos itens do orçamento.",
        "Backend .NET em camadas, front-end Angular/Ionic e persistência em PostgreSQL.",
        "Entrega com Docker para que o ambiente faça parte do projeto, não seja um ritual local.",
      ],
      notes:
        "O backend é organizado em torno de CQRS, com uma camada de dados que usa EF Core e Dapper. O domínio é a parte difícil: um orçamento é uma árvore de itens e cada total precisa ser reproduzível. Acertar isso importa mais do que qualquer tela.",
      stack: [".NET / C#", "CQRS", "EF Core", "Dapper", "Angular", "Ionic", "PostgreSQL", "Docker"],
      links: [
        { label: "Visitar site", href: "https://mais-construcoes-dev.netlify.app/" },
      ],
    },
    financas: {
      no: "Caso 02",
      cat: "Front-end · Offline-first",
      title: "Finanças Pessoais",
      when: "Projeto pessoal",
      lead:
        "Um app de finanças pessoais que nunca envia seus dados para lugar nenhum: contas, transações, cartões de crédito, orçamentos e metas ficam no dispositivo, com gráficos, relatórios em PDF e importação/exportação.",
      problem:
        "A maioria dos apps de finanças pede que você confie seus dados a eles. Este parte da restrição oposta: os dados pertencem ao dispositivo, e o produto precisa ser útil de qualquer forma.",
      built: [
        "Contas, transações, cartões de crédito, orçamentos e metas financeiras.",
        "Gráficos e relatórios em PDF gerados a partir dos dados locais.",
        "Importação e exportação para o usuário ser dono do arquivo e do registro.",
        "Uma interface Angular com Angular Material e ECharts.",
        "Um fluxo offline-first que funciona sem rede e sobrevive a um recarregamento.",
      ],
      notes:
        "Sem backend, não há validação no servidor para se apoiar: o cliente carrega as invariantes. Isso faz da persistência local, da importação/exportação explícita e dos estados honestos de UI parte da arquitetura — não features adicionadas depois.",
      stack: ["Angular", "TypeScript", "Angular Material", "ECharts", "PDF export", "Local-first"],
      links: [{ label: "Ver repositório", href: "https://github.com/leorv/app-financas" }],
    },
    clips: {
      no: "Caso 03",
      cat: "Código aberto · Desktop",
      title: "Clips · Mascotes de Desktop",
      when: "v1.0 lançada",
      lead:
        "Um companheiro de desktop offline: oito personagens desenhados à mão que seguem o cursor com os olhos, reagem a cliques e adormecem quando você para de mexer.",
      image: "assets/img/projects/clips.png",
      imageAlt: "Clippy, o clipe mascote, sobre uma pasta azul",
      imageSmall: true,
      problem:
        "Um companheiro de desktop deveria parecer vivo sem ler uma tecla ou abrir um socket. Também precisava ser simples de instalar no Linux e no Windows, para quem não tem um ambiente Python.",
      built: [
        "Oito personagens: Clippy, Pretí, Marla, Mochi, Louro José, Zoe, Mixo e Mixi.",
        "Olhos que seguem o cursor; reações a cliques e animações de ócio.",
        "Modo soneca após 35 segundos sem movimento do mouse.",
        "Mascotes arrastáveis, preferências salvas, inicialização automática e controles na bandeja do sistema.",
        "Executáveis únicos para Windows 10/11 e Debian/Ubuntu (X11), publicados pelo GitHub Actions.",
      ],
      notes:
        "O PyQt5 dá ao app janelas transparentes sobre o desktop, um loop de animação de sprites e rastreamento do cursor sem capturar a tela. O pacote inclui Python, PyQt5 e as artes, então o download é um arquivo só — a parte difícil costuma ser a distribuição, não o mascote.",
      stack: ["Python", "PyQt5", "PyInstaller", "GitHub Actions", "Linux", "Windows"],
      links: [
        { label: "Ver repositório", href: "https://github.com/leorv/mascotes-desktop" },
        { label: "Releases", href: "https://github.com/leorv/mascotes-desktop/releases" },
      ],
    },
  };

  function getCase(key) {
    const collection = currentLang === "pt" ? CASES_PT : CASES;
    return collection[key];
  }

  let activeCaseKey = null;

  function renderCase(data) {
    if (!caseDialog || !caseContent) return;
    const sections = [];
    const labels = I18N.ui[currentLang].case;

    sections.push(
      '<div class="case-dialog-meta"><b>' + escapeHtml(data.no) + "</b><span>" +
        escapeHtml(data.cat) + "</span><span>" + escapeHtml(data.when) + "</span></div>"
    );
    sections.push('<h2 id="case-dialog-title">' + escapeHtml(data.title) + "</h2>");
    sections.push('<p class="case-dialog-lead">' + escapeHtml(data.lead) + "</p>");
    if (data.image) {
      sections.push(
        '<img class="case-dialog-img' + (data.imageSmall ? " case-dialog-img--small" : "") +
        '" src="' + data.image + '" alt="' + escapeHtml(data.imageAlt || "") + '" loading="lazy" />'
      );
    }
    sections.push("<h3>" + escapeHtml(labels.problem) + "</h3><p>" + escapeHtml(data.problem) + "</p>");
    sections.push(
      "<h3>" + escapeHtml(labels.built) + "</h3><ul>" +
        data.built.map((item) => "<li>" + escapeHtml(item) + "</li>").join("") +
        "</ul>"
    );
    sections.push("<h3>" + escapeHtml(labels.notes) + "</h3><p>" + escapeHtml(data.notes) + "</p>");
    sections.push(
      '<ul class="chips">' +
        data.stack.map((item) => '<li class="chip">' + escapeHtml(item) + "</li>").join("") +
        "</ul>"
    );
    const links = data.links
      .map(
        (link) =>
          '<a class="btn btn-sm" href="' + link.href + '" target="_blank" rel="noopener noreferrer">' +
          escapeHtml(link.label) +
          '<svg class="ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 11.5 11.5 4.5M5.5 4.5h6v6" fill="none" stroke="currentColor" stroke-width="1.2"/></svg></a>'
      )
      .join("");
    sections.push(
      '<div class="case-dialog-actions">' + links +
        '<button class="btn btn-sm" type="button" data-close-case-inner>' + escapeHtml(labels.back) + '</button></div>'
    );

    caseContent.innerHTML = sections.join("");
    const inner = $("[data-close-case-inner]", caseContent);
    if (inner) inner.addEventListener("click", () => closeDialog(caseDialog));
  }

  document.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-case]");
    if (trigger) {
      const key = trigger.getAttribute("data-case");
      const data = getCase(key);
      if (data) {
        activeCaseKey = key;
        caseTrigger = trigger;
        renderCase(data);
        openDialog(caseDialog);
        const closeBtn = $("[data-close-case]", caseDialog);
        if (closeBtn) window.setTimeout(() => closeBtn.focus(), 30);
      }
      return;
    }
    if (event.target.closest("[data-close-case]")) closeDialog(caseDialog);
  });

  if (caseDialog) {
    caseDialog.addEventListener("close", () => {
      if (caseTrigger) caseTrigger.focus();
      caseTrigger = null;
      activeCaseKey = null;
    });
  }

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
      else openPalette();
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

  const COMMAND_NAMES = [
    "help", "whoami", "now", "stack", "experience", "projects", "project",
    "contact", "certs", "education", "languages", "email", "cv", "github",
    "linkedin", "ls", "date", "clear", "coffee", "sudo hire-me", "rm -rf /",
  ];

  const COMMANDS = {
    help() {
      return [
        '<span class="t-key">help</span>          this list',
        '<span class="t-key">whoami</span>        the short version',
        '<span class="t-key">now</span>           what I am doing today',
        '<span class="t-key">stack</span>         tools, by layer',
        '<span class="t-key">experience</span>    the load history',
        '<span class="t-key">projects</span>      selected work (then <span class="t-key">project 1</span>)',
        '<span class="t-key">certs</span>         certifications',
        '<span class="t-key">education</span>     degrees and where',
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
        "Civil engineer for 11 years. Writing software since 2018, professionally since 2021.",
        "Most recently at e.Mix, in Campinas. Based in Marília, Brazil. Open to new roles.",
        "",
        "The through-line: understand the load, respect the constraints, document the decision.",
      ].join("\n");
    },
    now() {
      return [
        "<span class=\"t-key\">Open to work</span> — backend and full-stack roles · remote or hybrid",
        "Based in Marília, SP · UTC−3",
        "",
        "<span class=\"t-key\">Most recently</span>  e.Mix · Mid-level .NET Developer · Dec 2025 – Nov 2026",
        "<span class=\"t-key\">Studying</span>       postgraduate in AI systems · ESIC · in progress",
        "",
        "Focus: .NET systems, SQL performance, APIs and legacy modernization.",
        "Recent: a critical report query from ~25 minutes to ~5 seconds; >90% less duplicate storage.",
      ].join("\n");
    },
    stack() {
      return [
        "<span class=\"t-key\">LANGUAGES</span>   C# · TypeScript · JavaScript · SQL · Java · Ruby · Go",
        "<span class=\"t-key\">SERVICES</span>    .NET 8 / Framework / Core · ASP.NET · MVC · WebForms · REST APIs",
        "<span class=\"t-key\">INTERFACE</span>   Angular · Vue.js · RxJS · HTML/CSS · Bootstrap",
        "<span class=\"t-key\">DATA</span>        SQL Server · MySQL · PostgreSQL · EF Core · Dapper",
        "<span class=\"t-key\">PLATFORM</span>    Git · Docker · GitLab CI/CD · Linux · DigitalOcean",
        "",
        "<span class=\"t-dim\">Details per layer: scroll to Sheet 05, or open the Systems section.</span>",
      ].join("\n");
    },
    experience() {
      return [
        "<span class=\"t-key\">Dec 2025 — Nov 2026</span> e.Mix · Mid-level .NET Developer",
        "                        .NET ecosystem, SQL performance, legacy systems",
        "<span class=\"t-key\">Jan 2021 — Nov 2025</span> Freelance · Software Developer",
        "                        REST APIs, Angular/Vue, SQL Server/MySQL/PostgreSQL",
        "<span class=\"t-key\">Jul 2014 — May 2025</span> Prefeitura de Fernão · Civil Engineer",
        "                        public works, budgets, compliance reporting",
        "<span class=\"t-key\">2006 — 2014</span>       Surveyor, trainee, technical assistant",
        "",
        "<span class=\"t-dim\">Full history with details: Sheet 04.</span>",
      ].join("\n");
    },
    projects() {
      return [
        "<span class=\"t-key\">01</span>  Mais Construções     full-stack · .NET / Angular / PostgreSQL",
        "<span class=\"t-key\">02</span>  Finanças Pessoais    front-end · Angular · offline-first",
        "<span class=\"t-key\">03</span>  Clips                open source · Python / PyQt5",
        "",
        "<span class=\"t-dim\">Type</span> <span class=\"t-key\">project 1</span> <span class=\"t-dim\">for the details, or scroll to Sheet 03.</span>",
      ].join("\n");
    },
    project(arg) {
      const index = parseInt(arg, 10);
      const data = [
        {
          title: "Mais Construções",
          text: "Construction budgeting and management. Hierarchical budget sheets, SINAPI price references, cost compositions, BDI and progress measurements. .NET + CQRS + EF Core/Dapper, Angular/Ionic, PostgreSQL, Docker.",
          href: "https://mais-construcoes-dev.netlify.app/",
          label: "Live site",
        },
        {
          title: "Finanças Pessoais",
          text: "Offline-first personal finance: accounts, transactions, cards, budgets and goals kept on the device. Angular + TypeScript + Angular Material + ECharts, with charts, PDF reports and import/export.",
          href: "https://github.com/leorv/app-financas",
          label: "Repository",
        },
        {
          title: "Clips · Desktop Mascots",
          text: "Open-source desktop companion with eight characters, cursor tracking, click reactions and sleep mode. Python + PyQt5, packaged for Linux and Windows with PyInstaller and GitHub Actions.",
          href: "https://github.com/leorv/mascotes-desktop",
          label: "Repository",
        },
      ];
      if (!index || index < 1 || index > data.length) {
        return "<span class=\"t-err\">Usage:</span> project 1 · project 2 · project 3";
      }
      const item = data[index - 1];
      return [
        "<span class=\"t-key\">" + item.title + "</span>",
        "",
        item.text,
        "",
        '<span class="t-dim">Link:</span> <a href="' + item.href + '" target="_blank" rel="noopener noreferrer">' + item.label + " ↗</a>",
      ].join("\n");
    },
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
        "<span class=\"t-key\">Postgraduate, AI Systems</span> — ESIC · in progress",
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
        "<span class=\"t-key\">01</span> hero/        <span class=\"t-dim\">software that carries weight</span>",
        "<span class=\"t-key\">02</span> profile/     <span class=\"t-dim\">two engineering careers</span>",
        "<span class=\"t-key\">03</span> work/        <span class=\"t-dim\">selected systems</span>",
        "<span class=\"t-key\">04</span> experience/  <span class=\"t-dim\">load history</span>",
        "<span class=\"t-key\">05</span> systems/     <span class=\"t-dim\">stack with a load path</span>",
        "<span class=\"t-key\">06</span> console/     <span class=\"t-dim\">you are here</span>",
        "<span class=\"t-key\">07</span> contact/     <span class=\"t-dim\">let's build</span>",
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
        "Opening a channel to the contact sheet…",
        "",
        "Summary: .NET / Angular / SQL, five years shipping, eleven years engineering,",
        "and a healthy suspicion of anything that only works on the happy path.",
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
        '<span class="t-key">experience</span>    o histórico de carga',
        '<span class="t-key">projects</span>      trabalhos selecionados (depois <span class="t-key">project 1</span>)',
        '<span class="t-key">certs</span>         certificações e cursos',
        '<span class="t-key">education</span>     formação e onde',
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
        "Engenheiro civil por 11 anos. Programando desde 2018, profissionalmente desde 2021.",
        "Mais recentemente na e.Mix, em Campinas. Baseado em Marília, Brasil. Aberto a novas oportunidades.",
        "",
        "O fio condutor: entender a carga, respeitar as restrições e documentar a decisão.",
      ].join("\n");
    },
    now() {
      return [
        "<span class=\"t-key\">Aberto a oportunidades</span> — backend e full-stack · remoto ou híbrido",
        "Baseado em Marília, SP · UTC−3",
        "",
        "<span class=\"t-key\">Mais recente</span>  e.Mix · Desenvolvedor .NET Pleno · Dez 2025 – Nov 2026",
        "<span class=\"t-key\">Estudando</span>     pós-graduação em sistemas de IA · ESIC · em andamento",
        "",
        "Foco: sistemas .NET, performance de SQL, APIs e modernização de legado.",
        "Recente: um relatório crítico de ~25 minutos para ~5 segundos; >90% menos armazenamento duplicado.",
      ].join("\n");
    },
    stack() {
      return [
        "<span class=\"t-key\">LINGUAGENS</span>  C# · TypeScript · JavaScript · SQL · Java · Ruby · Go",
        "<span class=\"t-key\">SERVIÇOS</span>     .NET 8 / Framework / Core · ASP.NET · MVC · WebForms · APIs REST",
        "<span class=\"t-key\">INTERFACE</span>    Angular · Vue.js · RxJS · HTML/CSS · Bootstrap",
        "<span class=\"t-key\">DADOS</span>        SQL Server · MySQL · PostgreSQL · EF Core · Dapper",
        "<span class=\"t-key\">PLATAFORMA</span>   Git · Docker · GitLab CI/CD · Linux · DigitalOcean",
        "",
        "<span class=\"t-dim\">Detalhes por camada: role até a Prancha 05 ou abra a seção Sistemas.</span>",
      ].join("\n");
    },
    experience() {
      return [
        "<span class=\"t-key\">Dez 2025 — Nov 2026</span> e.Mix · Desenvolvedor .NET Pleno",
        "                        ecossistema .NET, performance de SQL, sistemas legados",
        "<span class=\"t-key\">Jan 2021 — Nov 2025</span> Freelance · Desenvolvedor de Software",
        "                        APIs REST, Angular/Vue, SQL Server/MySQL/PostgreSQL",
        "<span class=\"t-key\">Jul 2014 — Mai 2025</span> Prefeitura de Fernão · Engenheiro Civil",
        "                        obras públicas, orçamentos, relatórios de conformidade",
        "<span class=\"t-key\">2006 — 2014</span>       Topógrafo, estagiário e assistente técnico",
        "",
        "<span class=\"t-dim\">Histórico completo com detalhes: Prancha 04.</span>",
      ].join("\n");
    },
    projects() {
      return [
        "<span class=\"t-key\">01</span>  Mais Construções     full-stack · .NET / Angular / PostgreSQL",
        "<span class=\"t-key\">02</span>  Finanças Pessoais    front-end · Angular · offline-first",
        "<span class=\"t-key\">03</span>  Clips                open source · Python / PyQt5",
        "",
        "<span class=\"t-dim\">Digite</span> <span class=\"t-key\">project 1</span> <span class=\"t-dim\">para os detalhes, ou role até a Prancha 03.</span>",
      ].join("\n");
    },
    project(arg) {
      const index = parseInt(arg, 10);
      const data = [
        {
          title: "Mais Construções",
          text: "Orçamento e gestão de obras. Planilhas orçamentárias hierárquicas, referências SINAPI, composições de custo, BDI e medições. .NET + CQRS + EF Core/Dapper, Angular/Ionic, PostgreSQL, Docker.",
          href: "https://mais-construcoes-dev.netlify.app/",
          label: "Site ao vivo",
        },
        {
          title: "Finanças Pessoais",
          text: "Finanças pessoais offline-first: contas, transações, cartões, orçamentos e metas no dispositivo. Angular + TypeScript + Angular Material + ECharts, com gráficos, relatórios em PDF e importação/exportação.",
          href: "https://github.com/leorv/app-financas",
          label: "Repositório",
        },
        {
          title: "Clips · Mascotes de Desktop",
          text: "Companheiro de desktop open source com oito personagens, rastreamento do cursor, reações a cliques e modo soneca. Python + PyQt5, empacotado para Linux e Windows com PyInstaller e GitHub Actions.",
          href: "https://github.com/leorv/mascotes-desktop",
          label: "Repositório",
        },
      ];
      if (!index || index < 1 || index > data.length) {
        return "<span class=\"t-err\">Uso:</span> project 1 · project 2 · project 3";
      }
      const item = data[index - 1];
      return [
        "<span class=\"t-key\">" + item.title + "</span>",
        "",
        item.text,
        "",
        '<span class="t-dim">Link:</span> <a href="' + item.href + '" target="_blank" rel="noopener noreferrer">' + item.label + " ↗</a>",
      ].join("\n");
    },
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
        "<span class=\"t-key\">Pós-graduação em Sistemas de IA</span> — ESIC · em andamento",
        "<span class=\"t-key\">Bacharelado em Engenharia de Computação</span> — Univesp · 2018–2022",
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
        "<span class=\"t-key\">01</span> hero/        <span class=\"t-dim\">software que sustenta peso</span>",
        "<span class=\"t-key\">02</span> profile/     <span class=\"t-dim\">duas carreiras de engenharia</span>",
        "<span class=\"t-key\">03</span> work/        <span class=\"t-dim\">sistemas selecionados</span>",
        "<span class=\"t-key\">04</span> experience/  <span class=\"t-dim\">histórico de carga</span>",
        "<span class=\"t-key\">05</span> systems/     <span class=\"t-dim\">stack com caminho de carga</span>",
        "<span class=\"t-key\">06</span> console/     <span class=\"t-dim\">você está aqui</span>",
        "<span class=\"t-key\">07</span> contact/     <span class=\"t-dim\">vamos construir</span>",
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
        "Abrindo um canal para a prancha de contato…",
        "",
        "Resumo: .NET / Angular / SQL, cinco anos entregando software, onze anos de engenharia",
        "e uma saudável desconfiança de qualquer coisa que só funciona no caminho feliz.",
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
    const twoWord = normalized.startsWith("sudo ") ? normalized : null;
    const key = twoWord || name;

    if (key === "clear") {
      terminalOutput.innerHTML = "";
      addTerminalLine(currentLang === "pt"
        ? '<span class="t-dim">Tela limpa. Digite <span class="t-key">help</span> para começar de novo.</span>'
        : '<span class="t-dim">Screen cleared. Type <span class="t-key">help</span> to begin again.</span>');
      return;
    }

    const commands = currentLang === "pt" ? COMMANDS_PT : COMMANDS;
    const fn = commands[key];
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
      } else if (event.key === "Tab") {
        const value = terminalInput.value.trim().toLowerCase();
        if (!value) return;
        event.preventDefault();
        const matches = COMMAND_NAMES.filter((cmd) => cmd.startsWith(value));
        if (matches.length === 1) {
          terminalInput.value = matches[0] + (matches[0].includes(" ") ? "" : " ");
        } else if (matches.length > 1) {
          addTerminalLine('<span class="t-prompt">$</span> <span class="t-cmd">' + escapeHtml(terminalInput.value) + "</span>");
          printOutput('<span class="t-dim">' + matches.join("   ") + "</span>");
        }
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
  if (terminal && terminalInput) {
    terminal.addEventListener("click", (event) => {
      if (event.target.closest("a")) return;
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

  // Close the palette if the user clicks a link inside it (e.g. future content).
  document.addEventListener("keyup", (event) => {
    if (event.key === "Escape") {
      if (palette?.open) closeDialog(palette);
      if (caseDialog?.open) closeDialog(caseDialog);
    }
  });

  /* ----------------------------------------------------------------------
     Language startup
  ---------------------------------------------------------------------- */
  function initLanguage() {
    collectStaticTranslations();
    applyLanguage(readLang(), false);

    $$("[data-set-lang]").forEach((button) => {
      button.addEventListener("click", () => {
        const lang = button.getAttribute("data-set-lang");
        if (lang === currentLang) return;
        applyLanguage(lang, true);
      });
    });

    window.addEventListener("storage", (event) => {
      if (event.key === LANG_KEY) applyLanguage(readLang(), false);
    });
  }

  initLanguage();
})();
