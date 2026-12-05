import { loadSupabase } from '../lazy';

export const notificationsRepository = {
  async getUserNotifications(userId) {
    const { data, error } = await (await loadSupabase())
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) throw error;
    return data || [];
  },

  async getUnreadNotifications(userId) {
    const { data, error } = await (await loadSupabase())
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .eq('is_read', false)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async createNotification(userId, type, title, message, actionUrl = null) {
    const { data, error } = await (await loadSupabase()).rpc('create_notification', {
      p_user_id: userId,
      p_type: type,
      p_title: title,
      p_message: message,
      p_action_url: actionUrl,
    });

    if (error) throw error;
    return data;
  },

  async markAsRead(notificationId, userId) {
    const { error } = await (await loadSupabase()).rpc('mark_notification_read', {
      p_notification_id: notificationId,
      p_user_id: userId,
    });

    if (error) throw error;
  },

  async markAllAsRead(userId) {
    const { error } = await (await loadSupabase())
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', userId)
      .eq('is_read', false);

    if (error) throw error;
  },

  async getUnreadCount(userId) {
    const { count, error } = await (await loadSupabase())
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('is_read', false);

    if (error) throw error;
    return count || 0;
  }
};
