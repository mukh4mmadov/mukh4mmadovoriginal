"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

const ThemeContext = createContext({ preference: "system", resolved: "dark", setPreference: () => {}, toggle: () => {} });

const QUERY = "(prefers-color-scheme: dark)";

function readPreference() {
  const stored = window.localStorage.getItem("themePreference");
  if (stored === "light" || stored === "dark" || stored === "system") return stored;
  const legacy = window.localStorage.getItem("darkMode");
  if (legacy !== null) return legacy === "true" ? "dark" : "light";
  return "system";
}

function apply(resolved) {
  const root = document.documentElement;
  root.classList.toggle("dark", resolved === "dark");
  root.style.colorScheme = resolved;
}

export function ThemeProvider({ children }) {
  const [preference, setPreferenceState] = useState("system");
  const [resolved, setResolved] = useState("dark");

  const sync = useCallback(() => {
    const next = readPreference();
    const dark = next === "dark" || (next === "system" && window.matchMedia(QUERY).matches);
    setPreferenceState(next);
    setResolved(dark ? "dark" : "light");
    if (!document.body.classList.contains("ielts-mock-active")) apply(dark ? "dark" : "light");
  }, []);

  useEffect(() => {
    sync();
    const media = window.matchMedia(QUERY);
    const onStorage = (event) => {
      if (event.key === "themePreference" || event.key === "darkMode") sync();
    };
    media.addEventListener("change", sync);
    window.addEventListener("app-theme-change", sync);
    window.addEventListener("storage", onStorage);
    return () => {
      media.removeEventListener("change", sync);
      window.removeEventListener("app-theme-change", sync);
      window.removeEventListener("storage", onStorage);
    };
  }, [sync]);

  const setPreference = useCallback((next) => {
    window.localStorage.setItem("themePreference", next);
    window.localStorage.removeItem("darkMode");
    sync();
  }, [sync]);

  const toggle = useCallback(() => {
    setPreference(resolved === "dark" ? "light" : "dark");
  }, [resolved, setPreference]);

  return (
    <ThemeContext.Provider value={{ preference, resolved, setPreference, toggle }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
