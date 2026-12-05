export const hasSupabaseConfig = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

let clientPromise = null;

export function loadSupabase() {
  if (!hasSupabaseConfig) return Promise.resolve(null);
  clientPromise ||= import("./client").then((module) => module.supabase);
  return clientPromise;
}

export const loadAuthService = () => import("./auth").then((module) => module.authService);

export const loadMigrationService = () => import("./services/migration.service").then((module) => module.migrationService);
