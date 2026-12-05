'use client';

import { useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { hasSupabaseConfig, loadSupabase } from '@/lib/supabase/lazy';
import { flushReadingAttemptOutbox } from '@/lib/reading/reading-attempt-outbox.mjs';

export default function ReadingAttemptOutboxSync() {
  const { user } = useAuth();

  useEffect(() => {
    if (!user?.id || !hasSupabaseConfig) return undefined;
    const flush = async () => {
      const supabase = await loadSupabase();
      if (supabase) await flushReadingAttemptOutbox(window.localStorage, user.id, supabase);
    };
    void flush();
    window.addEventListener('online', flush);
    const interval = window.setInterval(flush, 3 * 60 * 1000);
    return () => {
      window.removeEventListener('online', flush);
      window.clearInterval(interval);
    };
  }, [user?.id]);

  return null;
}
