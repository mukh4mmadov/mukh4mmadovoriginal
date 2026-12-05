import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AIProviderFactory } from "@/lib/ai/providers";
import { consumeAiQuota, releaseAiQuota } from "@/lib/ai/quota.mjs";

const PROVIDERS = [
  { name: "gemini", key: "GOOGLE_API_KEY", model: () => process.env.GOOGLE_MODEL || "gemini-3.5-flash-lite", fallback: () => process.env.GOOGLE_FALLBACK_MODEL || "gemini-3.8-flash", baseUrl: () => process.env.GOOGLE_API_BASE_URL },
  { name: "openai", key: "OPENAI_API_KEY", model: () => process.env.OPENAI_MODEL || "gpt-4o-mini" },
  { name: "openrouter", key: "OPENROUTER_API_KEY", model: () => process.env.OPENROUTER_MODEL || "openai/gpt-4o-mini" },
];

export const jsonError = (status, error, extra = {}) => NextResponse.json({ error, ...extra }, { status });

export function configuredProvider() {
  return PROVIDERS.find((item) => process.env[item.key]) || null;
}

export function createConfiguredAI(options = {}) {
  const provider = configuredProvider();
  if (!provider) return null;
  const fallback = provider.fallback?.();
  return {
    name: provider.name,
    ai: AIProviderFactory.create(provider.name, {
      apiKey: process.env[provider.key],
      baseUrl: provider.baseUrl?.() || undefined,
      model: provider.model(),
      fallbackModels: fallback ? [fallback] : [],
      ...options,
      responseMimeType: provider.name === "gemini" ? options.responseMimeType : undefined,
    }),
  };
}

export async function requireLearner(request, signInMessage) {
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return { response: jsonError(403, "Invalid origin") };
  }
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user || user.is_anonymous) {
    return { response: jsonError(401, signInMessage, { signInRequired: true }) };
  }
  return { supabase, user };
}

export async function takeQuota(supabase, user, kind, exhaustedMessage, countUsedToday) {
  try {
    const usage = await consumeAiQuota(supabase, user.id, kind, { countUsedToday });
    if (!usage.allowed) {
      return { response: jsonError(429, exhaustedMessage(usage.limit), { remainingToday: 0 }) };
    }
    return {
      usage,
      release: () => releaseAiQuota(supabase, user.id, kind, usage),
    };
  } catch (error) {
    console.error(`AI quota check failed for ${kind}:`, error);
    if (error?.code === "28000") return { response: jsonError(401, "Sign in with a full account to use AI features.", { signInRequired: true }) };
    return { response: jsonError(503, "AI features are temporarily unavailable. Please try again soon.") };
  }
}

export const isBusyError = (error) => error instanceof Error && /\b(429|503)\b/.test(error.message);
