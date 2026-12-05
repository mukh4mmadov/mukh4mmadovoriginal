import { configuredProvider, createConfiguredAI, isBusyError, jsonError, requireLearner, takeQuota } from "@/lib/ai/server";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

const MAX_MESSAGE_LENGTH = 10000;
const MAX_MESSAGES_PER_REQUEST = 50;
const MAX_TOTAL_MESSAGE_LENGTH = 40000;
const MAX_PARAGRAPHS = 40;
const MAX_PASSAGE_LENGTH = 40000;
const MAX_CONTEXT_LENGTH = 80000;
const ALLOWED_PERSONALITIES = ["friendly", "strict", "savage"];

function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validateMessages(messages) {
  if (!Array.isArray(messages)) return false;
  if (messages.length === 0 || messages.length > MAX_MESSAGES_PER_REQUEST) return false;
  const totalLength = messages.reduce(
    (total, message) => total + (typeof message?.content === "string" ? message.content.length : 0),
    0,
  );
  if (totalLength > MAX_TOTAL_MESSAGE_LENGTH) return false;

  return messages.every((message) => {
    if (!isRecord(message)) return false;
    if (typeof message.role !== "string" || !["user", "assistant"].includes(message.role)) return false;
    if (typeof message.content !== "string" || message.content.trim().length === 0) return false;
    if (message.id !== undefined && typeof message.id !== "string") return false;
    if (message.timestamp !== undefined && typeof message.timestamp !== "number") return false;
    return true;
  });
}

function validateContext(context) {
  if (!isRecord(context)) return false;
  const passage = context.passage;
  if (!isRecord(passage)) return false;
  if (typeof passage.title !== "string" || passage.title.trim().length === 0) return false;
  if (!Array.isArray(passage.paragraphs)) return false;
  const paragraphs = passage.paragraphs;
  if (paragraphs.length === 0 || paragraphs.length > MAX_PARAGRAPHS) return false;
  const hasValidParagraphs = paragraphs.every(
    (paragraph) => isRecord(paragraph) && typeof paragraph.label === "string" && typeof paragraph.text === "string",
  );
  if (!hasValidParagraphs) return false;
  const passageLength = paragraphs.reduce((total, paragraph) => total + paragraph.text.length, 0);
  if (passageLength > MAX_PASSAGE_LENGTH) return false;
  if (JSON.stringify(context).length > MAX_CONTEXT_LENGTH) return false;
  if (context.question !== undefined && !isRecord(context.question)) return false;
  return true;
}

function sanitizeMessage(message) {
  return {
    role: message.role,
    content: message.content
      .replace(/<script[^>]*>.*?<\/script>/gi, "")
      .replace(/<[^>]*>/g, "")
      .substring(0, MAX_MESSAGE_LENGTH),
  };
}

export async function POST(request) {
  const learner = await requireLearner(request, "Sign in to chat with the AI Coach.");
  if (learner.response) return learner.response;
  const { supabase, user } = learner;

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "Invalid JSON body");
  }
  if (!isRecord(body)) return jsonError(400, "Invalid request body");

  const { messages, context, personality } = body;
  if (!validateMessages(messages)) return jsonError(400, "Invalid messages format");
  if (!validateContext(context)) return jsonError(400, "Invalid context format");
  if (typeof personality !== "string" || !ALLOWED_PERSONALITIES.includes(personality)) {
    return jsonError(400, "Invalid personality");
  }
  if (!configuredProvider()) return jsonError(503, "AI service is not configured on the server.");

  const quota = await takeQuota(supabase, user, "coach", (limit) => `You have used today's ${limit} AI Coach messages. Please come back tomorrow.`);
  if (quota.response) return quota.response;

  const { ai } = createConfiguredAI();
  const sanitizedMessages = messages.map(sanitizeMessage);
  const encoder = new TextEncoder();
  const send = (controller, payload) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));

  const stream = new ReadableStream({
    async start(controller) {
      try {
        let fullContent = "";
        const providerResponse = await ai.sendMessage(sanitizedMessages, context, personality, (chunk) => {
          fullContent += chunk;
          send(controller, { chunk });
        });
        if (!fullContent && typeof providerResponse === "string") fullContent = providerResponse;
        send(controller, { done: true, content: fullContent, remainingToday: quota.usage.remaining });
      } catch (error) {
        console.error("AI provider error:", error);
        await quota.release();
        send(controller, {
          error: isBusyError(error)
            ? "The AI Coach is busy right now. Please wait a moment and try again."
            : "The AI Coach could not answer right now. Please try again.",
        });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
