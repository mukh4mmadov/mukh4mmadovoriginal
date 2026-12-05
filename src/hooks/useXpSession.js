"use client";

import { useCallback, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { getAccountUserId } from "@/lib/auth/account";
import { awardXpAction, awardXpSession, startXpSession } from "@/lib/gamification/xp-client";

export function useXpAccount() {
  const { user, profile, isLoading } = useAuth();
  return getAccountUserId(user, profile, isLoading);
}

export function useXpSession(kind, ref, active) {
  const accountUserId = useXpAccount();
  useEffect(() => {
    if (active && accountUserId && ref) startXpSession(accountUserId, kind, ref);
  }, [active, accountUserId, kind, ref]);
  return useCallback((scorePercent = null) => (accountUserId && ref ? awardXpSession(accountUserId, kind, ref, scorePercent) : Promise.resolve(null)), [accountUserId, kind, ref]);
}

export function useXpAction() {
  const accountUserId = useXpAccount();
  return useCallback((kind, ref = null) => (accountUserId ? awardXpAction(accountUserId, kind, ref) : Promise.resolve(null)), [accountUserId]);
}
