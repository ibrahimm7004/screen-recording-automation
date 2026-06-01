export type Theme = "light" | "dark";

export function applyTheme(theme: Theme): void {
  if (typeof document === "undefined") return;
  try {
    localStorage.setItem("theme", theme);
  } catch {
    /* ignore quota / private mode */
  }
  if (theme === "dark") {
    document.documentElement.classList.add("dark");
  } else {
    document.documentElement.classList.remove("dark");
  }
}

/** Default when opening RVU from OpenEMR handoff. */
export function applyLightTheme(): void {
  applyTheme("light");
}
