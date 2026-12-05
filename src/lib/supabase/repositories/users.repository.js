import { loadSupabase } from '../lazy';

export const usersRepository = {
  async getAllUsers() {
    const { data, error } = await (await loadSupabase()).rpc('get_admin_user_reading_metrics');

    if (error) throw error;
    return data || [];
  },
};
