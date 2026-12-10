const dialog = document.querySelector(".art-dialog");
const openArt = document.querySelector("[data-open-art]");

if (dialog && openArt && typeof dialog.showModal === "function") {
  openArt.addEventListener("click", (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
      return;
    event.preventDefault();
    dialog.showModal();
    document.body.classList.add("dialog-open");
  });

  dialog
    .querySelector("[data-close-art]")
    .addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (
      event.clientX < bounds.left ||
      event.clientX > bounds.right ||
      event.clientY < bounds.top ||
      event.clientY > bounds.bottom
    )
      dialog.close();
  });
  dialog.addEventListener("close", () => {
    document.body.classList.remove("dialog-open");
    openArt.focus({ preventScroll: true });
  });
}

const themeToggle = document.querySelector("[data-reading-theme-toggle]");

if (themeToggle) {
  const storageKey = "santis-book-reading-theme";
  const root = document.documentElement;

  const readStoredTheme = () => {
    try {
      return window.localStorage.getItem(storageKey);
    } catch {
      return null;
    }
  };

  const writeStoredTheme = (value) => {
    try {
      window.localStorage.setItem(storageKey, value);
    } catch {
      // Storage unavailable; keep working in-memory during this visit.
    }
  };

  const applyTheme = (theme) => {
    const isNight = theme === "night";
    if (isNight) {
      root.setAttribute("data-reading-theme", "night");
    } else {
      root.removeAttribute("data-reading-theme");
    }
    themeToggle.setAttribute("aria-pressed", String(isNight));
  };

  const initialTheme =
    root.getAttribute("data-reading-theme") === "night" ||
    readStoredTheme() === "night"
      ? "night"
      : "light";
  applyTheme(initialTheme);

  themeToggle.addEventListener("click", () => {
    const nextTheme =
      root.getAttribute("data-reading-theme") === "night" ? "light" : "night";
    applyTheme(nextTheme);
    writeStoredTheme(nextTheme);
  });

  window.addEventListener("pageshow", () => {
    const stored = readStoredTheme();
    if (stored === "night" || stored === "light") {
      applyTheme(stored);
    }
  });
}

const versionSwitcher = document.querySelector("[data-version-switcher]");

if (versionSwitcher) {
  const switchTrack = versionSwitcher.querySelector(".reading-version-switch");
  const tabs = [...versionSwitcher.querySelectorAll("[data-version-tab]")];
  const panels = [...document.querySelectorAll("[data-version-panel]")];
  const titleEl = document.querySelector("[data-version-title]");
  const nextBtn = document.querySelector("[data-version-switch-to]");
  const readingPage = document.querySelector(".reading-page");
  const defaultId = tabs[0]?.dataset.versionTab;
  const siteSuffix = document.title.includes(" · ")
    ? document.title.slice(document.title.indexOf(" · "))
    : "";

  const selectVersion = (
    versionId,
    { scroll = false, updateUrl = true, animate = true } = {},
  ) => {
    const activeIndex = tabs.findIndex(
      (tab) => tab.dataset.versionTab === versionId,
    );
    if (activeIndex === -1) return;

    const activeTab = tabs[activeIndex];
    if (switchTrack) {
      switchTrack.style.setProperty("--active-index", String(activeIndex));
    }

    tabs.forEach((tab, index) => {
      const selected = index === activeIndex;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });

    panels.forEach((panel) => {
      const isTarget = panel.dataset.versionPanel === versionId;
      panel.hidden = !isTarget;
      panel.classList.remove("is-entering");
      if (isTarget && animate) {
        void panel.offsetWidth;
        panel.classList.add("is-entering");
      }
    });

    if (titleEl && activeTab.dataset.versionTitle) {
      titleEl.textContent = activeTab.dataset.versionTitle;
      if (siteSuffix) {
        document.title = `${activeTab.dataset.versionTitle}${siteSuffix}`;
      }
    }

    if (nextBtn && tabs.length > 1) {
      const nextTab = tabs[(activeIndex + 1) % tabs.length];
      nextBtn.dataset.versionSwitchTo = nextTab.dataset.versionTab;
      const nextEm = nextBtn.querySelector("em");
      if (nextEm) {
        nextEm.textContent = nextTab.dataset.versionLabel || nextTab.textContent;
      }
    }

    if (updateUrl) {
      try {
        const url = new URL(window.location.href);
        if (versionId === defaultId) {
          url.searchParams.delete("version");
        } else {
          url.searchParams.set("version", versionId);
        }
        window.history.replaceState(null, "", url.toString());
      } catch {
        // Ignore history errors in restricted contexts.
      }
    }

    if (scroll && readingPage) {
      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      readingPage.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "start",
      });
    }
  };

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      if (tab.getAttribute("aria-selected") === "true") return;
      selectVersion(tab.dataset.versionTab);
    });
  });

  if (switchTrack) {
    switchTrack.addEventListener("keydown", (event) => {
      const currentIndex = tabs.indexOf(document.activeElement);
      if (currentIndex === -1) return;
      let targetIndex = -1;
      if (event.key === "ArrowRight") {
        targetIndex = (currentIndex + 1) % tabs.length;
      } else if (event.key === "ArrowLeft") {
        targetIndex = (currentIndex - 1 + tabs.length) % tabs.length;
      } else if (event.key === "Home") {
        targetIndex = 0;
      } else if (event.key === "End") {
        targetIndex = tabs.length - 1;
      }
      if (targetIndex !== -1) {
        event.preventDefault();
        tabs[targetIndex].focus();
        selectVersion(tabs[targetIndex].dataset.versionTab);
      }
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      const targetId = nextBtn.dataset.versionSwitchTo;
      if (targetId) {
        selectVersion(targetId, { scroll: true });
      }
    });
  }

  try {
    const requestedVersion = new URLSearchParams(window.location.search).get(
      "version",
    );
    if (
      requestedVersion &&
      requestedVersion !== defaultId &&
      tabs.some((tab) => tab.dataset.versionTab === requestedVersion)
    ) {
      selectVersion(requestedVersion, { updateUrl: false, animate: false });
    }
  } catch {
    // Ignore URL parsing errors.
  }
}
