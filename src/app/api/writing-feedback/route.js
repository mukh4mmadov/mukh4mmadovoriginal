import { NextResponse } from "next/server";
import { buildDetailedSystemPrompt, buildWritingUserMessage } from "@/lib/ai/writing-prompts";
import { countWords, getWritingTask, WRITING_TASK_RULES } from "@/data/writingTasks";
import { parseDetailedFeedback } from "@/lib/writing/writing-feedback.mjs";
import { getTashkentTodayRange } from "@/lib/reading/metrics.mjs";
import { configuredProvider, createConfiguredAI, isBusyError, jsonError, requireLearner, takeQuota } from "@/lib/ai/server";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

const MIN_WORDS_FOR_FEEDBACK = 50;

export async function POST(request) {
  const learner = await requireLearner(request, "Sign in to get AI feedback on your writing.");
  if (learner.response) return learner.response;
  const { supabase, user } = learner;

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "Invalid request body");
  }

  const task = getWritingTask(typeof body?.taskSlug === "string" ? body.taskSlug : "");
  if (!task) return jsonError(400, "Unknown writing task.");
  const essay = typeof body?.essay === "string" ? body.essay.trim().slice(0, 12000) : "";
  const wordCount = countWords(essay);
  const rules = WRITING_TASK_RULES[task.task];
  if (wordCount < MIN_WORDS_FOR_FEEDBACK) {
    return jsonError(400, `Write at least ${MIN_WORDS_FOR_FEEDBACK} words before asking for feedback.`);
  }
  if (wordCount > rules.maxWords) {
    return jsonError(400, `Your response is too long. Keep it under ${rules.maxWords} words.`);
  }
  const timeSpentSeconds = Number.isFinite(Number(body?.timeSpentSeconds))
    ? Math.max(0, Math.min(4 * 60 * 60, Math.round(Number(body.timeSpentSeconds))))
    : null;

  if (!configuredProvider()) return jsonError(503, "AI feedback is not configured on the server yet.");

  const countSavedToday = async () => {
    const { count, error } = await supabase
      .from("writing_submissions")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .gte("created_at", getTashkentTodayRange().from);
    return error ? null : count || 0;
  };
  const quota = await takeQuota(supabase, user, "writing", (limit) => `You have used today's ${limit} feedback requests. Please come back tomorrow.`, countSavedToday);
  if (quota.response) return quota.response;

  const { name, ai } = createConfiguredAI({
    systemPrompt: buildDetailedSystemPrompt(task),
    temperature: 0.2,
    responseMimeType: "application/json",
  });
  const messages = [{ role: "user", content: buildWritingUserMessage(task, essay) }];

  let feedback = null;
  const startedAt = Date.now();
  try {
    for (let attempt = 0; attempt < 2 && !feedback; attempt += 1) {
      feedback = parseDetailedFeedback(await ai.sendMessage(messages, null, "friendly"));
    }
    console.info(`Writing feedback from ${name} took ${Date.now() - startedAt} ms`);
  } catch (error) {
    console.error("Writing feedback provider error:", error);
    await quota.release();
    return jsonError(isBusyError(error) ? 503 : 502, isBusyError(error)
      ? "The AI examiner is busy right now. Please wait a moment and try again."
      : "The AI examiner could not mark this response. Please try again.");
  }
  if (!feedback) {
    await quota.release();
    return jsonError(502, "The AI examiner returned an unreadable result. Please try again.");
  }

  let submission = null;
  const { data, error } = await supabase
    .from("writing_submissions")
    .insert({
      user_id: user.id,
      task_slug: task.slug,
      task_number: task.task,
      essay,
      word_count: wordCount,
      time_spent_seconds: timeSpentSeconds,
      overall_band: feedback.overall,
      feedback,
    })
    .select("id, created_at")
    .single();
  if (error) console.error("Writing submission could not be saved:", error);
  else submission = { id: data.id, createdAt: data.created_at };

  return NextResponse.json({
    feedback,
    wordCount,
    submission,
    remainingToday: quota.usage.remaining,
  });
}
