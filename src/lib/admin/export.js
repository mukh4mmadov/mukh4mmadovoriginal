import { downloadCsv } from "@/lib/admin/csv.mjs";

export async function exportQuery(filename, query, columns) {
  const { data, error } = await query.limit(10000);
  if (error) throw error;
  downloadCsv(`${filename}-${new Date().toISOString().slice(0, 10)}.csv`, data || [], columns);
}
