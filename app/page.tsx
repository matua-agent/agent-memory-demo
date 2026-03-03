"use client";

import { useState, useRef, useEffect, useCallback } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────

type MemoryCategory = "About You" | "Preferences" | "Goals" | "Context";

interface Memory {
  id: string;
  text: string;
  category: MemoryCategory;
  timestamp: number;
  triggeredBy: string;
  isNew?: boolean;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  isStreaming?: boolean;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const STORAGE_KEY = "agent_memory_v1";
const FIRST_VISIT_KEY = "agent_memory_first_visit";

const CATEGORY_STYLES: Record<MemoryCategory, { badge: string; dot: string }> = {
  "About You": {
    badge: "bg-blue-500/20 text-blue-300 border border-blue-500/30",
    dot: "bg-blue-400",
  },
  Preferences: {
    badge: "bg-violet-500/20 text-violet-300 border border-violet-500/30",
    dot: "bg-violet-400",
  },
  Goals: {
    badge: "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30",
    dot: "bg-emerald-400",
  },
  Context: {
    badge: "bg-amber-500/20 text-amber-300 border border-amber-500/30",
    dot: "bg-amber-400",
  },
};

const EXAMPLE_MEMORIES: Memory[] = [
  {
    id: "ex-1",
    text: "Lives in Vancouver, Canada",
    category: "About You",
    timestamp: Date.now() - 86400000,
    triggeredBy: "Example memory",
    isNew: false,
  },
  {
    id: "ex-2",
    text: "Prefers dark mode interfaces",
    category: "Preferences",
    timestamp: Date.now() - 86400000,
    triggeredBy: "Example memory",
    isNew: false,
  },
  {
    id: "ex-3",
    text: "Interested in AI engineering",
    category: "Goals",
    timestamp: Date.now() - 86400000,
    triggeredBy: "Example memory",
    isNew: false,
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function genId(): string {
  return Math.random().toString(36).slice(2, 10);
}

function timeAgo(ts: number): string {
  const diff = Math.floor((Date.now() - ts) / 1000);
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function loadMemories(): Memory[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as Memory[];
  } catch {
    return [];
  }
}

function saveMemories(memories: Memory[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(memories));
}

function isFirstVisit(): boolean {
  if (typeof window === "undefined") return true;
  return !localStorage.getItem(FIRST_VISIT_KEY);
}

function markVisited() {
  if (typeof window === "undefined") return;
  localStorage.setItem(FIRST_VISIT_KEY, "1");
}

// ─── MemoryCard ───────────────────────────────────────────────────────────────

function MemoryCard({
  memory,
  isExample,
}: {
  memory: Memory;
  isExample?: boolean;
}) {
  const style = CATEGORY_STYLES[memory.category];
  const [hovered, setHovered] = useState(false);

  return (
    <div
      className={`relative rounded-lg border p-3 transition-all duration-300 ${
        isExample
          ? "border-zinc-700/50 bg-zinc-800/30 opacity-50"
          : memory.isNew
          ? "border-indigo-500/40 bg-zinc-800/80 fact-card-new"
          : "border-zinc-700/60 bg-zinc-800/60 hover:border-zinc-600"
      }`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="flex items-start gap-2">
        <div className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${style.dot}`} />
        <div className="flex-1 min-w-0">
          <p className={`text-sm leading-snug ${isExample ? "text-zinc-500" : "text-zinc-200"}`}>
            {memory.text}
          </p>
          <div className="mt-1.5 flex items-center gap-2 flex-wrap">
            <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${style.badge}`}>
              {memory.category}
            </span>
            <span className="text-xs text-zinc-600">{timeAgo(memory.timestamp)}</span>
          </div>
        </div>
      </div>
      {hovered && memory.triggeredBy && !isExample && (
        <div className="absolute bottom-full left-0 mb-1 z-10 max-w-xs rounded-md bg-zinc-700 px-2 py-1 text-xs text-zinc-300 shadow-lg">
          From: &ldquo;{memory.triggeredBy.slice(0, 60)}{memory.triggeredBy.length > 60 ? "…" : ""}&rdquo;
        </div>
      )}
    </div>
  );
}

// ─── MessageBubble ────────────────────────────────────────────────────────────

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";
  return (
    <div className={`flex message-enter ${isUser ? "justify-end" : "justify-start"}`}>
      {!isUser && (
        <div className="mr-2 mt-1 shrink-0 h-7 w-7 rounded-full bg-indigo-600 flex items-center justify-center text-xs font-bold text-white">
          A
        </div>
      )}
      <div
        className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
          isUser
            ? "bg-indigo-600 text-white rounded-tr-sm"
            : "bg-zinc-800 text-zinc-100 rounded-tl-sm border border-zinc-700/50"
        }`}
      >
        {message.content}
        {message.isStreaming && <span className="cursor-blink" />}
      </div>
      {isUser && (
        <div className="ml-2 mt-1 shrink-0 h-7 w-7 rounded-full bg-zinc-700 flex items-center justify-center text-xs font-bold text-zinc-300">
          U
        </div>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function Home() {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [showExamples, setShowExamples] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [, setTick] = useState(0); // for timeAgo updates

  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const hasRealMessages = useRef(false);

  // Load memories from localStorage on mount
  useEffect(() => {
    const stored = loadMemories();
    setMemories(stored);
    if (stored.length === 0 && isFirstVisit()) {
      setShowExamples(true);
    }
    markVisited();
  }, []);

  // Auto-scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Tick for relative timestamps
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 30000);
    return () => clearInterval(t);
  }, []);

  const handleClearMemory = useCallback(() => {
    setMemories([]);
    saveMemories([]);
    setShowClearConfirm(false);
    setShowExamples(false);
  }, []);

  const sendMessage = useCallback(async () => {
    const text = input.trim();
    if (!text || isLoading) return;

    // On first real message, clear examples
    if (showExamples) {
      setShowExamples(false);
      hasRealMessages.current = true;
    }

    setInput("");
    setIsLoading(true);

    const userMsg: ChatMessage = { id: genId(), role: "user", content: text };
    const assistantMsg: ChatMessage = {
      id: genId(),
      role: "assistant",
      content: "",
      isStreaming: true,
    };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);

    const currentMemories = memories;
    const chatHistory: ChatMessage[] = [...messages, userMsg];

    // ── Two concurrent calls ──
    const chatPromise = (async () => {
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: chatHistory.map((m) => ({ role: m.role, content: m.content })),
            memories: currentMemories,
          }),
        });

        if (!res.ok || !res.body) throw new Error("Chat API error");

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let fullText = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              const data = line.slice(6).trim();
              if (data === "[DONE]") continue;
              try {
                const parsed = JSON.parse(data);
                if (parsed.text) {
                  fullText += parsed.text;
                  setMessages((prev) =>
                    prev.map((m) =>
                      m.id === assistantMsg.id
                        ? { ...m, content: fullText }
                        : m
                    )
                  );
                }
              } catch {
                // skip
              }
            }
          }
        }

        // Mark as done streaming
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsg.id ? { ...m, isStreaming: false } : m
          )
        );
      } catch (err) {
        console.error("Chat error:", err);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsg.id
              ? {
                  ...m,
                  content: "Sorry, something went wrong. Please try again.",
                  isStreaming: false,
                }
              : m
          )
        );
      }
    })();

    const extractPromise = (async () => {
      try {
        const res = await fetch("/api/extract", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: text,
            existingMemories: currentMemories,
          }),
        });
        if (!res.ok) return;
        const data = await res.json();
        const newFacts = (data.facts ?? []) as {
          text: string;
          category: MemoryCategory;
        }[];

        if (newFacts.length > 0) {
          const newMemories: Memory[] = newFacts.map((f) => ({
            id: genId(),
            text: f.text,
            category: f.category,
            timestamp: Date.now(),
            triggeredBy: text,
            isNew: true,
          }));

          setMemories((prev) => {
            const updated = [...newMemories, ...prev];
            saveMemories(updated);
            return updated;
          });

          // Clear isNew after animation
          setTimeout(() => {
            setMemories((prev) =>
              prev.map((m) =>
                newMemories.some((nm) => nm.id === m.id)
                  ? { ...m, isNew: false }
                  : m
              )
            );
          }, 2500);
        }
      } catch (err) {
        console.error("Extract error:", err);
      }
    })();

    await Promise.all([chatPromise, extractPromise]);
    setIsLoading(false);
    inputRef.current?.focus();
  }, [input, isLoading, memories, messages, showExamples]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    },
    [sendMessage]
  );

  const displayedMemories = showExamples ? EXAMPLE_MEMORIES : memories;
  const memoryCount = memories.length;

  return (
    <div className="flex flex-col h-screen bg-zinc-950 overflow-hidden">
      {/* ── Header ── */}
      <header className="shrink-0 border-b border-zinc-800/80 bg-zinc-900/80 backdrop-blur-sm px-4 sm:px-6 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold text-zinc-100 tracking-tight">
              Agent Memory
            </h1>
            <p className="text-xs text-zinc-500 mt-0.5">An AI that actually remembers you</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline text-xs text-zinc-600">
              by Harrison Dudley-Rode
            </span>
            <a
              href="https://dudleyrode.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors px-2 py-1 rounded border border-zinc-700/60 hover:border-zinc-600"
            >
              Portfolio →
            </a>
          </div>
        </div>
      </header>

      {/* ── Main Layout ── */}
      <div className="flex flex-1 overflow-hidden max-w-7xl mx-auto w-full">
        {/* ── Chat Panel (60%) ── */}
        <div className="flex flex-col flex-1 min-w-0 border-r border-zinc-800/60">
          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-3">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full text-center py-16">
                <div className="w-12 h-12 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center mb-4">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.5}
                    className="w-6 h-6 text-indigo-400"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M8.625 9.75a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375m-13.5 3.01c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184-4.183a1.14 1.14 0 01.778-.332 48.294 48.294 0 005.83-.498c1.585-.233 2.708-1.626 2.708-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z"
                    />
                  </svg>
                </div>
                <h2 className="text-base font-medium text-zinc-300 mb-1">
                  Start a conversation
                </h2>
                <p className="text-sm text-zinc-500 max-w-xs">
                  Tell me about yourself. I&apos;ll remember what you share and build a persistent
                  memory graph — watch the right panel as I learn.
                </p>
                <p className="text-xs text-zinc-600 mt-3 italic">
                  Try: &ldquo;I&apos;m Harrison, I&apos;m from New Zealand, I love cycling&rdquo;
                </p>
              </div>
            )}

            {messages.map((msg) => (
              <MessageBubble key={msg.id} message={msg} />
            ))}
            <div ref={chatEndRef} />
          </div>

          {/* Input */}
          <div className="shrink-0 border-t border-zinc-800/60 bg-zinc-900/40 px-4 sm:px-6 py-3">
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  e.target.style.height = "auto";
                  e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px";
                }}
                onKeyDown={handleKeyDown}
                placeholder="Message the AI… (Enter to send, Shift+Enter for newline)"
                rows={1}
                className="flex-1 resize-none rounded-xl bg-zinc-800 border border-zinc-700/60 px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/30 transition-all"
                style={{ minHeight: "42px", maxHeight: "120px" }}
                disabled={isLoading}
              />
              <button
                onClick={sendMessage}
                disabled={isLoading || !input.trim()}
                className="shrink-0 h-10 w-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white transition-all hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                    />
                  </svg>
                ) : (
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="w-4 h-4"
                  >
                    <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
                  </svg>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* ── Memory Panel (40%) ── */}
        <div className="hidden sm:flex flex-col w-80 xl:w-96 shrink-0 bg-zinc-900/40">
          {/* Panel Header */}
          <div className="shrink-0 px-4 py-3 border-b border-zinc-800/60 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
                className="w-4 h-4 text-zinc-400"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3.75 12h16.5m-16.5 3.75h16.5M3.75 19.5h16.5M5.625 4.5h12.75a1.875 1.875 0 010 3.75H5.625a1.875 1.875 0 010-3.75z"
                />
              </svg>
              <span className="text-sm font-medium text-zinc-300">Memory</span>
              {memoryCount > 0 && (
                <span className="text-xs bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 rounded-full px-1.5 py-0.5 font-medium">
                  {memoryCount}
                </span>
              )}
            </div>
            {memoryCount > 0 && (
              <div>
                {showClearConfirm ? (
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-zinc-500">Sure?</span>
                    <button
                      onClick={handleClearMemory}
                      className="text-xs text-red-400 hover:text-red-300 font-medium transition-colors"
                    >
                      Yes
                    </button>
                    <button
                      onClick={() => setShowClearConfirm(false)}
                      className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
                    >
                      No
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowClearConfirm(true)}
                    className="text-xs text-zinc-600 hover:text-zinc-400 transition-colors"
                  >
                    Clear all
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Legend */}
          <div className="shrink-0 px-4 py-2 border-b border-zinc-800/40 flex flex-wrap gap-x-3 gap-y-1">
            {(Object.keys(CATEGORY_STYLES) as MemoryCategory[]).map((cat) => (
              <div key={cat} className="flex items-center gap-1">
                <div className={`h-1.5 w-1.5 rounded-full ${CATEGORY_STYLES[cat].dot}`} />
                <span className="text-xs text-zinc-600">{cat}</span>
              </div>
            ))}
          </div>

          {/* Memory list */}
          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
            {displayedMemories.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center py-8">
                <div className="w-8 h-8 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center mb-3">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.5}
                    className="w-4 h-4 text-zinc-600"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
                    />
                  </svg>
                </div>
                <p className="text-xs text-zinc-600 max-w-[160px]">
                  No memories yet. Send a message to start building your memory graph.
                </p>
              </div>
            ) : (
              <>
                {showExamples && (
                  <p className="text-xs text-zinc-600 italic px-1 pb-1">
                    Example memories — start chatting to build real ones
                  </p>
                )}
                {displayedMemories.map((mem) => (
                  <MemoryCard
                    key={mem.id}
                    memory={mem}
                    isExample={showExamples}
                  />
                ))}
              </>
            )}
          </div>

          {/* Panel footer */}
          <div className="shrink-0 px-4 py-2 border-t border-zinc-800/40">
            <p className="text-xs text-zinc-700">
              Stored in <code className="text-zinc-600">localStorage</code>
            </p>
          </div>
        </div>
      </div>

      {/* ── Footer ── */}
      <footer className="shrink-0 border-t border-zinc-800/60 bg-zinc-900/60 px-4 py-2">
        <div className="max-w-7xl mx-auto flex items-center justify-between text-xs text-zinc-600">
          <span>Agent Memory Demo — Harrison Dudley-Rode, 2026</span>
          <a
            href="https://dudleyrode.com"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-zinc-400 transition-colors"
          >
            dudleyrode.com
          </a>
        </div>
      </footer>
    </div>
  );
}
