import { loadSupabase } from '../lazy';

export const dailyMissionsRepository = {
  async createDailyMissions(missions) {
    const { data, error } = await (await loadSupabase())
      .from('daily_missions')
      .upsert(missions, { onConflict: 'user_id,date' })
      .select()
      .single();
    if (error) throw error;
    return data;
  },
};
