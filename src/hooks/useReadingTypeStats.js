"use client";

import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { getAccountUserId } from "@/lib/auth/account";
import { getAllProgress } from "@/lib/progressTracker";
import { useReadingMockResults } from "@/hooks/useOverallEstimate";
import { readingTypeStats } from "@/lib/progress/weak-spots.mjs";

export function useReadingTypeStats() {
  const { user, profile, isLoading } = useAuth();
  const userId = user?.id;
  const mockResults = useReadingMockResults(getAccountUserId(user, profile, isLoading));
  const [progress, setProgress] = useState(null);

  useEffect(() => {
    if (isLoading) return undefined;
    let active = true;
    getAllProgress(userId).catch(() => []).then((items) => {
      if (active) setProgress(items || []);
    });
    return () => { active = false; };
  }, [userId, isLoading]);

  return useMemo(() => (progress == null ? null : readingTypeStats({ progress, mockResults })), [progress, mockResults]);
}
