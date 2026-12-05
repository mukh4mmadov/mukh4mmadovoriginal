"use client";

import { useEffect, useState } from "react";
import { MOCK_STORAGE_KEY } from "@/lib/reading/mock-scoring.mjs";
import { readingMockAttemptsRepository } from "@/lib/supabase/repositories/reading-mock-attempts.repository";

export function useReadingMockResults(accountUserId) {
  const [state, setState] = useState({ results: [], loaded: false });
  useEffect(() => {
    let local = [];
    try {
      const saved = JSON.parse(window.localStorage.getItem(MOCK_STORAGE_KEY) || "null");
      local = Array.isArray(saved?.results) ? saved.results : [];
    } catch {
      local = [];
    }
    setState({ results: local, loaded: !accountUserId });
    if (!accountUserId) return undefined;
    let cancelled = false;
    readingMockAttemptsRepository.listForUser(accountUserId)
      .then((remote) => {
        if (cancelled) return;
        const byId = new Map([...local, ...remote].filter((item) => item?.id).map((item) => [item.id, item]));
        setState({ results: [...byId.values()], loaded: true });
      })
      .catch((error) => {
        console.warn("Reading mock results could not be loaded from the account:", error);
        if (!cancelled) setState({ results: local, loaded: true });
      });
    return () => { cancelled = true; };
  }, [accountUserId]);
  return state;
}
