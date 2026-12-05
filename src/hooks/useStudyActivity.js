"use client";

import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { getAllProgress } from "@/lib/progressTracker";
import { useListeningHistory } from "@/hooks/useListeningHistory";
import { useWritingHistory } from "@/hooks/useWritingHistory";
import { useReadingMockResults } from "@/hooks/useReadingMockResults";
import { estimateOverallBand, latestBand } from "@/lib/progress/overall-band.mjs";
import { readingTypeStats } from "@/lib/progress/weak-spots.mjs";
import { collectActivity } from "@/lib/progress/study-activity.mjs";
import { readDrillRounds } from "@/lib/missions/daily-missions.mjs";
import { readFullMock } from "@/lib/mock/full-mock.mjs";
import { readVocabulary } from "@/lib/vocabulary/vocabulary-notebook.mjs";
import { dueItems } from "@/lib/vocabulary/spaced-review.mjs";
import { getReviewedQuestionIds } from "@/lib/reading/answer-review";

const DAY = 24 * 60 * 60 * 1000;

function readLocal(userId) {
  const storage = window.localStorage;
  const safe = (read, fallback) => {
    try {
      return read();
    } catch {
      return fallback;
    }
  };
  return {
    drillRounds: safe(() => readDrillRounds(storage), []),
    fullMocks: safe(() => readFullMock(storage).history, []),
    vocabulary: safe(() => readVocabulary(storage, userId), []),
    reviewedIds: safe(() => getReviewedQuestionIds(userId), []),
  };
}

export function useStudyActivity() {
  const { user, isLoading } = useAuth();
  const userId = user?.id;
  const { history: listening, accountUserId, accountState } = useListeningHistory();
  const { history: writing, loaded: writingLoaded } = useWritingHistory();
  const { results: mockResults, loaded: mocksLoaded } = useReadingMockResults(accountUserId);
  const listeningLoaded = !accountUserId || accountState === "ready" || accountState === "error";
  const settled = writingLoaded && mocksLoaded && listeningLoaded;
  const [progress, setProgress] = useState(null);
  const [local, setLocal] = useState(null);

  useEffect(() => {
    if (isLoading) return undefined;
    let active = true;
    setLocal(readLocal(userId));
    getAllProgress(userId).catch(() => []).then((items) => {
      if (active) setProgress(items || []);
    });
    return () => { active = false; };
  }, [userId, isLoading]);

  const estimate = useMemo(() => estimateOverallBand({
    reading: latestBand(mockResults, (item) => item.band, (item) => item.completedAt),
    listening: latestBand(listening, (item) => item.band, (item) => item.completedAt),
    writing: latestBand(writing, (item) => item.overall, (item) => item.createdAt),
  }), [mockResults, listening, writing]);

  return useMemo(() => {
    if (progress == null || local == null || !settled) return { ready: false, estimate, typeStats: null, events: [] };
    const lastFullMock = Date.parse(local.fullMocks[0]?.completedAt || "");
    return {
      ready: true,
      estimate,
      typeStats: readingTypeStats({ progress, mockResults }),
      events: collectActivity({ progress, mockResults, listening, writing, drillRounds: local.drillRounds, fullMocks: local.fullMocks, vocabulary: local.vocabulary }),
      savedWords: local.vocabulary.length,
      dueWords: dueItems(local.vocabulary).length,
      daysSinceFullMock: Number.isFinite(lastFullMock) ? Math.floor((Date.now() - lastFullMock) / DAY) : null,
      reviewedIds: local.reviewedIds,
    };
  }, [progress, local, settled, mockResults, listening, writing, estimate]);
}
