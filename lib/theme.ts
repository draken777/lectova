// Dark mode. The choice lives in localStorage (per phone), not the database: no login needed,
// and the inline script below can read it before the first paint, so there's no white flash.
export const THEMES = ["system", "light", "dark"] as const;
export type Theme = (typeof THEMES)[number];
export const THEME_KEY = "lectova-theme";
export const THEME_COLORS = { light: "#f6f5f1", dark: "#121219" } as const;

/** Sets <html data-theme> + the phone's status bar colour. Runs in <head> and on every change. */
function applyTheme(key: string, colors: { light: string; dark: string }) {
  let pref: string | null = null;
  try {
    pref = localStorage.getItem(key);
  } catch {}
  const dark = pref === "dark" || (pref !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);
  const root = document.documentElement;
  root.dataset.theme = dark ? "dark" : "light";
  root.style.colorScheme = dark ? "dark" : "light";
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", dark ? colors.dark : colors.light));
}

/** Inline <script> for app/layout.tsx: applies the theme now and follows the phone's setting live. */
export const themeScript = `(function(){var a=${applyTheme.toString()};var k=${JSON.stringify(THEME_KEY)},c=${JSON.stringify(THEME_COLORS)};a(k,c);window.__applyTheme=function(){a(k,c)};matchMedia("(prefers-color-scheme: dark)").addEventListener("change",window.__applyTheme);})()`;

export function readTheme(): Theme {
  try {
    const v = localStorage.getItem(THEME_KEY);
    if (v === "light" || v === "dark") return v;
  } catch {}
  return "system";
}

export function saveTheme(theme: Theme) {
  try {
    if (theme === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, theme);
  } catch {}
  (window as unknown as { __applyTheme?: () => void }).__applyTheme?.();
}
