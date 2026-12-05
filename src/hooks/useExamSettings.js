"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_EXAM_SETTINGS,
  defaultSchemeForSite,
  hasStoredExamScheme,
  isDarkScheme,
  readExamSettings,
  writeExamSettings,
} from "@/lib/exam/exam-settings.mjs";

export function useExamSettings() {
  const [settings, setSettings] = useState({ ...DEFAULT_EXAM_SETTINGS });
  const [ready, setReady] = useState(false);
  const schemeChosen = useRef(false);

  useEffect(() => {
    const storage = window.localStorage;
    schemeChosen.current = hasStoredExamScheme(storage);
    const siteIsDark = document.documentElement.classList.contains("dark");
    setSettings(readExamSettings(storage, defaultSchemeForSite(siteIsDark)));
    setReady(true);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const wasDark = root.classList.contains("dark");
    const previousScheme = root.style.colorScheme;
    return () => {
      root.classList.toggle("dark", wasDark);
      root.style.colorScheme = previousScheme;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    const dark = isDarkScheme(settings.scheme);
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
  }, [ready, settings.scheme]);

  const updateSettings = useCallback((changes) => {
    if (Object.prototype.hasOwnProperty.call(changes, "scheme")) schemeChosen.current = true;
    setSettings((current) => {
      const next = { ...current, ...changes };
      writeExamSettings(window.localStorage, next, { persistScheme: schemeChosen.current });
      return next;
    });
  }, []);

  return [settings, updateSettings];
}
