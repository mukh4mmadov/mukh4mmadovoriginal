"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useXpAccount } from "@/hooks/useXpSession";
import { fetchMyXp } from "@/lib/gamification/xp-client";
import { XP_EVENT } from "@/lib/gamification/xp.mjs";

export function useMyXp() {
  const accountUserId = useXpAccount();
  const { isLoading } = useAuth();
  const [state, setState] = useState({ status: "idle", data: null });

  const load = useCallback(async () => {
    if (isLoading) return;
    if (!accountUserId) { setState({ status: "guest", data: null }); return; }
    setState((current) => ({ status: current.data ? "ready" : "loading", data: current.data }));
    try {
      const data = await fetchMyXp();
      setState(data ? { status: "ready", data } : { status: "unavailable", data: null });
    } catch {
      setState({ status: "unavailable", data: null });
    }
  }, [accountUserId, isLoading]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const onAward = (event) => { if (event.detail?.awarded) load(); };
    window.addEventListener(XP_EVENT, onAward);
    return () => window.removeEventListener(XP_EVENT, onAward);
  }, [load]);

  return { ...state, accountUserId, reload: load };
}
