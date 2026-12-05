import { supabase } from '../client';

export const usersRepository = {
  async getAllUsers() {
    const { data, error } = await supabase.rpc('get_admin_user_reading_metrics');

    if (error) throw error;
    return data || [];
  },
};
