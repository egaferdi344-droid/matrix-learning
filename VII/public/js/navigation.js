/**
 * MATRIX LEARNING — Navigasi, Sidebar, Tema, Mode Fokus, Pencarian & Modal
 */

import { MODULES, SEARCH_INDEX } from "/data/learning-content.js";
import { getCompletionPercent, getLevelInfo } from "./progress.js";
import { isSoundEnabled, toggleSound } from "./fun.js";

const THEME_KEY = "matrix_learning_theme";
const VALID_THEMES = ["paper", "sage", "sunset", "dusk"];

export function initTheme() {
  let saved = window.localStorage.getItem(THEME_KEY);
  if (saved === "dark") saved = "dusk";
  if (saved === "light") saved = "paper";
  const theme = VALID_THEMES.includes(saved) ? saved : "paper";

  const trigger = document.getElementById("theme-toggle-btn");
  const menu = document.getElementById("theme-menu");

  const applyTheme = (name) => {
    const next = VALID_THEMES.includes(name) ? name : "paper";
    document.documentElement.setAttribute("data-theme", next);
    window.localStorage.setItem(THEME_KEY, next);
    menu?.querySelectorAll(".theme-option").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.setTheme === next);
    });
  };

  applyTheme(theme);

  const closeMenu = () => {
    if (!menu) return;
    menu.hidden = true;
    trigger?.setAttribute("aria-expanded", "false");
  };

  trigger?.addEventListener("click", (e) => {
    e.stopPropagation();
    if (!menu) return;
    const willOpen = menu.hidden;
    menu.hidden = !willOpen;
    trigger.setAttribute("aria-expanded", String(willOpen));
  });

  menu?.addEventListener("click", (e) => {
    const opt = e.target.closest(".theme-option");
    if (!opt) return;
    applyTheme(opt.dataset.setTheme);
    closeMenu();
  });

  document.addEventListener("click", (e) => {
    if (menu && !menu.hidden && !e.target.closest("#theme-picker-wrap")) {
      closeMenu();
    }
  });

  // Reading progress bar on scroll
  const progressBar = document.getElementById("reading-progress-bar");
  const updateScrollBar = () => {
    if (!progressBar) return;
    const doc = document.documentElement;
    const maxScroll = doc.scrollHeight - doc.clientHeight;
    const pct = maxScroll > 40 ? Math.min(100, Math.round((window.scrollY / maxScroll) * 100)) : 0;
    progressBar.style.width = `${pct}%`;
  };
  window.addEventListener("scroll", updateScrollBar, { passive: true });
  window.addEventListener("hashchange", () => setTimeout(updateScrollBar, 60));
}

export function initSoundToggle() {
  const apply = (enabled) => {
    document.documentElement.setAttribute("data-sound", enabled ? "on" : "off");
    const btn = document.getElementById("sound-toggle-btn");
    btn?.setAttribute("aria-pressed", String(enabled));
    btn?.setAttribute("aria-label", enabled ? "Matikan efek suara" : "Nyalakan efek suara");
  };
  apply(isSoundEnabled());
  document.getElementById("sound-toggle-btn")?.addEventListener("click", () => {
    apply(toggleSound());
  });
}

export function initSidebar() {
  const sidebar = document.getElementById("sidebar");
  const backdrop = document.getElementById("sidebar-backdrop");
  const openBtn = document.getElementById("mobile-menu-btn");
  const closeBtn = document.getElementById("sidebar-close");
  const appShell = document.getElementById("app-shell");
  const focusBtn = document.getElementById("focus-toggle-btn");

  const isMobile = () => window.matchMedia("(max-width: 960px)").matches;

  const syncAria = () => {
    const mobile = isMobile();
    const isExpanded = mobile
      ? Boolean(sidebar?.classList.contains("open"))
      : !appShell?.classList.contains("focus-mode");
    openBtn?.setAttribute("aria-expanded", String(isExpanded));
    const isFocus = Boolean(appShell?.classList.contains("focus-mode"));
    focusBtn?.setAttribute("aria-pressed", String(isFocus));
    focusBtn?.setAttribute("aria-label", isFocus ? "Keluar dari mode fokus" : "Aktifkan mode fokus");
  };

  const close = () => {
    if (isMobile()) {
      sidebar?.classList.remove("open");
      backdrop?.classList.remove("open");
    } else {
      appShell?.classList.add("focus-mode");
      sidebar?.classList.remove("open");
      backdrop?.classList.remove("open");
    }
    syncAria();
  };

  const open = () => {
    if (isMobile()) {
      appShell?.classList.remove("focus-mode");
      sidebar?.classList.add("open");
      backdrop?.classList.add("open");
    } else {
      appShell?.classList.remove("focus-mode");
      sidebar?.classList.remove("open");
      backdrop?.classList.remove("open");
    }
    syncAria();
  };

  const toggle = () => {
    if (isMobile()) {
      if (sidebar?.classList.contains("open")) close();
      else open();
    } else {
      if (appShell?.classList.contains("focus-mode")) open();
      else close();
    }
  };

  openBtn?.addEventListener("click", toggle);
  closeBtn?.addEventListener("click", close);
  backdrop?.addEventListener("click", () => {
    sidebar?.classList.remove("open");
    backdrop?.classList.remove("open");
    syncAria();
  });

  // Tutup drawer saat klik navigasi pada layar kecil saja
  sidebar?.addEventListener("click", (e) => {
    if (
      isMobile() &&
      (e.target.closest("a.nav-link") || e.target.closest("a.brand") || e.target.closest("a.sidebar-progress-card"))
    ) {
      close();
    }
  });

  // Mode fokus (desktop) tetap sinkron dengan tombol sidebar
  focusBtn?.addEventListener("click", () => {
    if (appShell?.classList.contains("focus-mode")) open();
    else close();
  });

  // Bersihkan state drawer saat ukuran layar berubah antara layar kecil & fullscreen
  window.addEventListener("resize", () => {
    if (!isMobile()) {
      sidebar?.classList.remove("open");
      backdrop?.classList.remove("open");
    } else if (appShell?.classList.contains("focus-mode")) {
      appShell.classList.remove("focus-mode");
    }
    syncAria();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isMobile() && sidebar?.classList.contains("open")) {
      close();
    }
  });

  syncAria();
  return { close, open, toggle };
}

export function updateSidebarProgressAndModules(progress, activeHash) {
  const list = document.getElementById("sidebar-modules-list");
  if (list) {
    list.innerHTML = MODULES.map((m) => {
      const done = progress.completedModules.includes(m.id);
      const isActive = activeHash === `#/materi/${m.id}`;
      return `
        <a href="#/materi/${m.id}" class="nav-link ${isActive ? "active" : ""} ${done ? "completed" : ""}" data-route="materi-${m.id}">
          <span class="nav-mod-num">${done ? "✓" : m.code}</span>
          <span class="nav-link-text">${m.shortTitle}</span>
        </a>`;
    }).join("");
  }

  // Update generic nav links & mobile bottom nav
  const baseHash = activeHash.split("?")[0];
  document.querySelectorAll(".sidebar-nav a.nav-link[data-route]").forEach((a) => {
    const route = a.dataset.route;
    if (route.startsWith("materi-")) return;
    a.classList.toggle("active", baseHash === `#/${route}`);
  });

  const activeSection = baseHash.replace(/^#\//, "").split("/")[0] || "beranda";
  document.querySelectorAll("#mobile-bottom-nav .mbn-item").forEach((item) => {
    item.classList.toggle("active", item.dataset.mbn === activeSection);
  });

  const pct = getCompletionPercent(progress);
  const doneCount = progress.completedModules.length;
  const lv = getLevelInfo(progress.xp || 0);
  const circ = 2 * Math.PI * 16; // 100.53
  const ringFill = document.getElementById("sidebar-ring-fill");
  const ringText = document.getElementById("sidebar-ring-text");
  const levelTitle = document.getElementById("sidebar-level-title");
  const progSub = document.getElementById("sidebar-progress-sub");
  const topText = document.getElementById("topbar-progress-text");
  const xpText = document.getElementById("topbar-xp-text");

  if (ringFill) ringFill.style.strokeDashoffset = (circ * (1 - pct / 100)).toFixed(2);
  if (ringText) ringText.textContent = `${pct}%`;
  if (levelTitle) levelTitle.textContent = `Lv. ${lv.level} · ${lv.title}`;
  if (progSub) progSub.textContent = `${lv.xp} XP · ${doneCount}/${MODULES.length} modul`;
  if (topText) topText.textContent = `${pct}% Selesai`;
  if (xpText) xpText.textContent = `Lv.${lv.level} · ${lv.xp} XP`;
}

export function initSearchModal() {
  const modal = document.getElementById("search-modal");
  const input = document.getElementById("search-input");
  const resultsEl = document.getElementById("search-results");
  const closeBtn = document.getElementById("close-search-modal");

  const renderResults = (query) => {
    const q = query.trim().toLowerCase();
    const matches = q
      ? SEARCH_INDEX.filter((item) => item.title.toLowerCase().includes(q) || item.keywords.includes(q) || item.snippet.toLowerCase().includes(q))
      : SEARCH_INDEX.slice(0, 7);

    if (!matches.length) {
      resultsEl.innerHTML = `<div style="padding:20px;text-align:center;font-size:0.86rem;color:var(--text-secondary);">Tidak ditemukan hasil untuk "<strong>${q.replace(/</g, "&lt;")}</strong>".</div>`;
      return;
    }

    resultsEl.innerHTML = matches
      .map(
        (m) => `
      <a href="${m.route}" class="search-result-item">
        <div class="search-result-title">
          <span class="badge badge-blue" style="font-size:0.65rem;padding:1px 6px;">${m.category}</span>
          <span>${m.title}</span>
        </div>
        <div class="search-result-snippet">${m.snippet}</div>
      </a>`
      )
      .join("");
  };

  const open = () => {
    modal.hidden = false;
    input.value = "";
    renderResults("");
    setTimeout(() => input.focus(), 20);
  };

  const close = () => {
    modal.hidden = true;
  };

  document.getElementById("open-search-sidebar")?.addEventListener("click", open);
  document.getElementById("open-search-topbar")?.addEventListener("click", open);
  closeBtn?.addEventListener("click", close);
  modal?.addEventListener("click", (e) => {
    if (e.target === modal) close();
  });
  resultsEl?.addEventListener("click", (e) => {
    if (e.target.closest("a.search-result-item")) close();
  });
  input?.addEventListener("input", () => renderResults(input.value));

  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (modal.hidden) open();
      else close();
    } else if (e.key === "Escape" && !modal.hidden) {
      close();
    }
  });
}

export function showConfirm(title, message) {
  return new Promise((resolve) => {
    const modal = document.getElementById("confirm-modal");
    const titleEl = document.getElementById("confirm-modal-title");
    const msgEl = document.getElementById("confirm-modal-message");
    const okBtn = document.getElementById("confirm-ok-btn");
    const cancelBtn = document.getElementById("confirm-cancel-btn");

    titleEl.textContent = title;
    msgEl.textContent = message;
    modal.hidden = false;
    cancelBtn.focus();

    const cleanup = (val) => {
      modal.hidden = true;
      okBtn.removeEventListener("click", onOk);
      cancelBtn.removeEventListener("click", onCancel);
      resolve(val);
    };
    const onOk = () => cleanup(true);
    const onCancel = () => cleanup(false);

    okBtn.addEventListener("click", onOk);
    cancelBtn.addEventListener("click", onCancel);
  });
}

export function showToast(message, type = "info") {
  const container = document.getElementById("toast-container");
  if (!container) return;
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transition = "opacity 200ms ease";
    setTimeout(() => el.remove(), 220);
  }, 2600);
}
