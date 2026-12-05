import { hasSupabaseConfig, loadSupabase } from '../lazy';

const TABLE = "vocabulary_items";

export class VocabularyRepository {
  async listForUser(userId) {
    if (!hasSupabaseConfig || !userId) return [];
    const { data, error } = await (await loadSupabase())
      .from(TABLE)
      .select("item_id, data, removed_at")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(1000);
    if (error) throw error;
    return data || [];
  }

  async upsertMany(userId, rows) {
    if (!hasSupabaseConfig || !userId || !Array.isArray(rows) || rows.length === 0) return;
    const now = new Date().toISOString();
    const { error } = await (await loadSupabase())
      .from(TABLE)
      .upsert(rows.map((row) => ({ ...row, user_id: userId, updated_at: now })), { onConflict: "user_id,item_id" });
    if (error) throw error;
  }

  async remove(userId, itemId) {
    if (!hasSupabaseConfig || !userId) return;
    const now = new Date().toISOString();
    const { error } = await (await loadSupabase())
      .from(TABLE)
      .update({ removed_at: now, updated_at: now })
      .eq("user_id", userId)
      .eq("item_id", itemId);
    if (error) throw error;
  }
}

export const vocabularyRepository = new VocabularyRepository();
