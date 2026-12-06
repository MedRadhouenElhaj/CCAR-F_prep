// Inlined before styles at build time: resolve appearance before the first paint.
(() => {
  const valid = (value) => ["light", "dark", "system"].includes(value);
  const query = matchMedia("(prefers-color-scheme: dark)");
  const backgrounds = __THEME_BACKGROUNDS__;
  const readPreference = () => {
    try {
      const saved = localStorage.getItem("ccarf-theme");
      if (valid(saved)) return saved;
      const legacy = JSON.parse(localStorage.getItem("ccarf-v1"));
      if (legacy?.version === 1 && valid(legacy.theme)) return legacy.theme;
    } catch {
      /* Storage can be disabled or contain malformed JSON. */
    }
    return "system";
  };
  let preference = readPreference();
  const apply = () => {
    const resolved =
      preference === "system" ? (query.matches ? "dark" : "light") : preference;
    const root = document.documentElement;
    root.dataset.theme = resolved;
    root.dataset.themePreference = preference;
    root.style.colorScheme = resolved;
    root.style.backgroundColor = backgrounds[resolved];
    if (document.body) document.body.dataset.theme = resolved;
    document.querySelector('meta[name="theme-color"]').content =
      backgrounds[resolved];
    window.dispatchEvent(
      new CustomEvent("ccarf-theme-change", {
        detail: { preference, resolved },
      }),
    );
  };
  window.CCARTheme = {
    get preference() {
      return preference;
    },
    get resolved() {
      return document.documentElement.dataset.theme;
    },
    setPreference(value) {
      if (!valid(value)) return;
      preference = value;
      try {
        localStorage.setItem("ccarf-theme", preference);
      } catch {
        /* App shows persistence errors. */
      }
      apply();
    },
  };
  query.addEventListener("change", () => {
    if (preference === "system") apply();
  });
  window.addEventListener("storage", (event) => {
    if (event.key === "ccarf-theme" || event.key === null) {
      preference = readPreference();
      apply();
    }
  });
  document.addEventListener("DOMContentLoaded", apply, { once: true });
  apply();
})();
