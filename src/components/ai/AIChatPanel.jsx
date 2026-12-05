"use client";

import { useState, useRef, useEffect } from "react";
import { Bot, X } from "lucide-react";
import { parseAIResponse, formatParsedResponse } from "@/lib/ai/parseResponse";
import { useAuth } from "@/contexts/AuthContext";
import { ChatComposer, ChatError, ChatMessage, ChatWelcome, PersonalityPicker } from "@/components/ai/ChatParts";
import { analyticsService } from "@/lib/analytics/analytics.service";
import { useModalAccessibility } from "@/hooks/useModalAccessibility";
import { aiConversationsRepository } from "@/lib/supabase/repositories/ai-conversations.repository";

const AI_DATA_CONSENT_KEY = "ai-data-sharing-consent-v1";

const SUGGESTED_PROMPTS = [
  { icon: "💡", label: "Hint", prompt: "Give me a hint for this question." },
  {
    icon: "📖",
    label: "Explain Paragraph",
    prompt: "Explain the paragraph that contains the evidence.",
  },
  {
    icon: "🎯",
    label: "Find Evidence",
    prompt: "Which sentence contains the evidence for the correct answer?",
  },
  {
    icon: "📚",
    label: "Vocabulary",
    prompt: "Explain the difficult vocabulary in this passage.",
  },
  {
    icon: "🧠",
    label: "Strategy",
    prompt: "What strategy should I use for this type of question?",
  },
  {
    icon: "📝",
    label: "Summary",
    prompt: "Summarize the main point of this passage.",
  },
  {
    icon: "🔁",
    label: "Explain Simpler",
    prompt: "Explain this in simpler terms.",
  },
  {
    icon: "🔥",
    label: "Roast Me",
    prompt: "Roast my answer and tell me what I did wrong.",
    personality: "savage",
  },
];

function normalizeConversationMessages(value) {
  if (!Array.isArray(value)) return [];

  return value
    .filter(
      (message) =>
        message &&
        (message.role === "user" || message.role === "assistant") &&
        typeof message.content === "string" &&
        message.content.trim().length > 0,
    )
    .slice(-49)
    .map((message) => ({
      id:
        typeof message.id === "string"
          ? message.id
          : `${Date.now()}-${Math.random()}`,
      role: message.role,
      content: message.content.trim().slice(0, 10000),
      timestamp:
        typeof message.timestamp === "number" ? message.timestamp : Date.now(),
    }));
}

export default function AIChatPanel({
  isOpen,
  onClose,
  context,
  personality,
  onPersonalityChange,
}) {
  const { user, isGuest } = useAuth();
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const [lastFailedPrompt, setLastFailedPrompt] = useState(null);
  const [panelWidth, setPanelWidth] = useState(370);
  const [isResizing, setIsResizing] = useState(false);
  const [copiedMessageId, setCopiedMessageId] = useState(null);
  const [showAIDataConsent, setShowAIDataConsent] = useState(false);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const aiConsentAcceptedRef = useRef(false);
  const pendingConsentPromptRef = useRef("");
  const modalRef = useModalAccessibility(isOpen, onClose, inputRef);
  const isLoadingRef = useRef(false);
  const conversationKey = `ai-conversation-${context.passage.title}`;

  useEffect(() => {
    try {
      aiConsentAcceptedRef.current = localStorage.getItem(AI_DATA_CONSENT_KEY) === "accepted";
    } catch {
      aiConsentAcceptedRef.current = false;
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      analyticsService.trackAICoachOpened(
        user?.id ?? null,
        context.passage.title,
      );
    }
  }, [isOpen, user?.id, context.passage.title]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem(conversationKey);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Date.now() - parsed.timestamp < 24 * 60 * 60 * 1000) {
            setMessages(normalizeConversationMessages(parsed.messages));
          }
        }
      } catch (e) {}
    }
  }, [conversationKey]);

  useEffect(() => {
    if (messages.length > 0 && typeof window !== "undefined") {
      try {
        localStorage.setItem(
          conversationKey,
          JSON.stringify({
            messages,
            timestamp: Date.now(),
          }),
        );
      } catch (e) {
        try {
          localStorage.clear();
        } catch (clearError) {}
      }
    }
  }, [messages, conversationKey]);

  useEffect(() => {
    setMessages([]);
    setError(null);
  }, [context.passage.title]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, streamingContent]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isResizing) return;

    const handleMove = (event) => {
      const newWidth = window.innerWidth - event.clientX;
      const clamped = Math.min(500, Math.max(320, newWidth));
      setPanelWidth(clamped);
    };

    const stopResize = () => {
      setIsResizing(false);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };

    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", stopResize);

    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", stopResize);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [isResizing]);

  const handleSend = async (prompt) => {
    if (!prompt.trim() || isLoadingRef.current) return;

    if (!user || isGuest || user.is_anonymous) {
      setNeedsSignIn(true);
      setError("Sign in to chat with the AI Coach.");
      return;
    }

    if (!aiConsentAcceptedRef.current) {
      pendingConsentPromptRef.current = prompt.trim();
      setShowAIDataConsent(true);
      return;
    }

    isLoadingRef.current = true;

    const userMessage = {
      id: Date.now().toString(),
      role: "user",
      content: prompt.trim(),
      timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setError(null);
    setIsLoading(true);
    setStreamingContent("");
    setLastFailedPrompt(prompt.trim());

    analyticsService.trackAIMessageSent(
      user?.id ?? null,
      context.passage.title,
      {
        prompt: prompt.trim(),
      },
    );

    let assistantMessageId = null;

    try {
      const response = await fetch("/api/ai-chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: [
            ...normalizeConversationMessages(messages),
            userMessage,
          ],
          context,
          personality,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to get AI response");
      }


      const assistantMessage = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: "",
        timestamp: Date.now(),
      };
      assistantMessageId = assistantMessage.id;

      setMessages((prev) => [...prev, assistantMessage]);

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let fullContent = "";
      let pending = "";

      const processLine = (line) => {
        if (!line.startsWith("data: ")) return;

        const data = line.slice(6).trim();
        if (!data || data === "[DONE]") return;

        let parsed;
        try {
          parsed = JSON.parse(data);
        } catch {
          return;
        }

        if (parsed.error) throw new Error(parsed.error);

        if (typeof parsed.chunk === "string") {
          fullContent += parsed.chunk;
          setStreamingContent(fullContent);
        }

        if (parsed.done) {
          const content =
            typeof parsed.content === "string" ? parsed.content : fullContent;
          fullContent = content;
          setMessages((prev) =>
            prev.map((message) =>
              message.id === assistantMessage.id
                ? { ...message, content }
                : message,
            ),
          );
        }
      };

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          pending += decoder.decode(value, { stream: true });
          const lines = pending.split("\n");
          pending = lines.pop() || "";

          for (const line of lines) {
            processLine(line.trimEnd());
          }
        }

        pending += decoder.decode();
        if (pending) processLine(pending.trimEnd());
      } else {
        throw new Error("The AI response stream was empty. Please try again.");
      }

      if (!fullContent.trim()) {
        throw new Error("The AI returned an empty response. Please try again.");
      }

      if (user?.id) {
        const savedMessages = [
          ...normalizeConversationMessages(messages),
          userMessage,
          { ...assistantMessage, content: fullContent },
        ];
        try {
          await aiConversationsRepository.saveConversation({
            userId: user.id,
            title: context.passage.title,
            messages: savedMessages,
          });
        } catch (saveError) {
          console.error("AI reply completed, but conversation history could not be saved:", saveError);
        }
      }

      setRetryCount(0);
      setLastFailedPrompt(null);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to get AI response";

      setNeedsSignIn(/sign in/i.test(errorMessage));
      setError(errorMessage);

      if (assistantMessageId) {
        setMessages((prev) =>
          prev.filter((message) => message.id !== assistantMessageId),
        );
      }
    } finally {
      isLoadingRef.current = false;
      setIsLoading(false);
      setStreamingContent("");
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend(input);
    }
  };

  const formatMessage = (content) => {
    const sanitized = content
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#x27;")
      .replace(/\//g, "&#x2F;");

    const parsed = parseAIResponse(sanitized);
    const formatted = formatParsedResponse(parsed);

    return formatted
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.*?)\*/g, "<em>$1</em>")
      .replace(
        /`(.*?)`/g,
        '<code class="bg-fg/10 px-1 py-0.5 rounded text-sm">$1</code>',
      )
      .replace(/\n/g, "<br />");
  };

  const handleCopy = (content, messageId) => {
    if (typeof window !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(content);
      setCopiedMessageId(messageId);
      setTimeout(() => setCopiedMessageId(null), 2000);
    }
  };

  const handleRegenerate = () => {
    if (messages.length >= 2) {
      const lastUserMessage = messages[messages.length - 2];
      if (lastUserMessage.role === "user") {
        setMessages((prev) => prev.slice(0, -1));
        handleSend(lastUserMessage.content);
      }
    }
  };

  const handleRetry = () => {
    if (lastFailedPrompt && retryCount < 3) {
      setRetryCount((prev) => prev + 1);
      setError(null);
      handleSend(lastFailedPrompt);
    }
  };

  const acceptAIDataConsent = () => {
    aiConsentAcceptedRef.current = true;
    try {
      localStorage.setItem(AI_DATA_CONSENT_KEY, "accepted");
    } catch {}
    const pendingPrompt = pendingConsentPromptRef.current;
    pendingConsentPromptRef.current = "";
    setShowAIDataConsent(false);
    if (pendingPrompt) void handleSend(pendingPrompt);
  };

  const declineAIDataConsent = () => {
    pendingConsentPromptRef.current = "";
    setShowAIDataConsent(false);
  };

  if (!isOpen) return null;

  const suggestions = SUGGESTED_PROMPTS.filter((p) => !p.personality || p.personality === personality).slice(0, 4);

  return (
    <>
      <div
        className="fixed top-0 z-[61] -ml-1.5 hidden h-full w-1.5 cursor-col-resize transition-colors hover:bg-brand-500/30 sm:block"
        onMouseDown={() => setIsResizing(true)}
        style={{ left: `calc(100% - ${panelWidth}px)` }}
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize AI panel"
      />
      <div
        ref={modalRef}
        className="fixed inset-0 z-[60] flex min-h-0 animate-slide-in-right flex-col overflow-hidden overscroll-y-contain bg-surface shadow-lift sm:left-auto sm:w-[var(--panel-w)] sm:border-l sm:border-fg/10"
        style={{ "--panel-w": `${panelWidth}px` }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ai-reading-coach-title"
        data-modal-focus-scope="ai-reading-coach"
        tabIndex={-1}
      >
        <div className="flex items-center justify-between border-b border-fg/10 bg-gradient-to-r from-brand-500/10 via-transparent to-transparent p-4">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-500/15 text-ink-brand">
              <Bot size={18} aria-hidden="true" />
            </span>
            <div>
              <h2 id="ai-reading-coach-title" className="text-sm font-semibold text-fg">AI Reading Coach</h2>
              <p className="text-[11px] text-fg-subtle">Think like an examiner</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="grid h-10 w-10 place-items-center rounded-xl text-fg-subtle transition hover:bg-fg/10 hover:text-fg" aria-label="Close chat">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <PersonalityPicker value={personality} onChange={onPersonalityChange} />

        <div className="min-h-0 flex-1 touch-pan-y space-y-4 overflow-y-auto overscroll-y-contain p-4">
          {messages.length === 0 && <ChatWelcome suggestions={suggestions} onPick={handleSend} disabled={isLoading} />}
          {messages.map((message) => (
            <ChatMessage
              key={message.id}
              message={message}
              html={formatMessage(message.content)}
              copied={copiedMessageId === message.id}
              onCopy={() => handleCopy(message.content, message.id)}
              onRegenerate={isLoading ? null : handleRegenerate}
            />
          ))}
          {isLoading && streamingContent && (
            <ChatMessage message={{ role: "assistant" }} html={formatMessage(streamingContent)} streaming />
          )}
          <ChatError message={error} needsSignIn={needsSignIn} canRetry={retryCount < 3} attempt={retryCount + 1} onRetry={handleRetry} />
          <div ref={messagesEndRef} />
        </div>

        <ChatComposer inputRef={inputRef} value={input} onChange={setInput} onKeyDown={handleKeyDown} onSend={() => handleSend(input)} disabled={isLoading} />
      </div>
      {showAIDataConsent && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-4" role="presentation">
          <section role="dialog" aria-modal="true" aria-labelledby="ai-data-consent-title" className="w-full max-w-lg rounded-2xl border border-fg/15 bg-surface p-6 text-fg shadow-2xl">
            <h2 id="ai-data-consent-title" className="text-xl font-bold text-fg">Before using the AI Coach</h2>
            <p className="mt-3 text-sm leading-6 text-fg-muted">If you continue, your message, this conversation, the relevant passage and question, and answer context from an active test may be sent to Google Gemini to prepare a reply. Successful conversations are also saved in this browser and, when you are signed in, to your account. We do not automatically delete saved AI conversations.</p>
            <p className="mt-3 text-sm text-fg-muted">This choice is saved in this browser. You can reset it in Settings. Read the <a href="/privacy" className="text-ink-brand underline">Privacy Policy</a>.</p>
            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button type="button" onClick={declineAIDataConsent} className="min-h-11 rounded-lg border border-fg/20 px-4 text-sm font-semibold text-fg hover:bg-fg/5">Not now</button>
              <button type="button" onClick={acceptAIDataConsent} className="min-h-11 rounded-lg bg-brand-500 px-4 text-sm font-bold text-white hover:bg-brand-600">I understand and continue</button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
