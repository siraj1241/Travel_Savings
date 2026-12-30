"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { MessageCircle, X, Send, Sparkles, Copy, Check, Trash2, Bot } from "lucide-react";
import { clsx } from "clsx";
import { api } from "@/lib/api-client";
import { toast } from "@/components/ui/toast-store";
import type { ChatMessage, ChatSession } from "@/types";

/**
 * Floating AI travel assistant. Sessions and replies come from
 * /api/v1/chat — the AI provider and its credentials live entirely
 * on the server; this widget only renders the conversation.
 */

const WELCOME = "Hi! I'm your TravelSaver assistant 🌏 Ask me to find buses, trains, flights or carpools, plan a trip, or help with bookings.";

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState<ChatSession | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [messages, open]);

  async function ensureSession(): Promise<ChatSession | null> {
    if (session) return session;
    try {
      const s = await api.post<ChatSession>("/chat/sessions");
      setSession(s);
      const history = await api.get<{ messages: ChatMessage[] }>(`/chat/sessions/${s.id}/messages`);
      setMessages(history.messages.length ? history.messages : welcomeAsMessage(s.id));
      return s;
    } catch {
      toast.error("Assistant unavailable", "Could not start a conversation. Please retry.");
      return null;
    }
  }

  function welcomeAsMessage(sessionId: string): ChatMessage[] {
    return [
      {
        id: "welcome",
        sessionId,
        role: "ASSISTANT",
        content: WELCOME,
        suggestions: [
          "Find me a bus from Bangalore to Chennai",
          "What is the cheapest way to travel to Goa?",
          "Plan a three-day trip to Coorg",
          "How can I cancel my booking?",
        ],
        createdAt: new Date().toISOString(),
      },
    ];
  }

  const send = useMutation({
    mutationFn: async (text: string) => {
      const s = session ?? (await ensureSession());
      if (!s) throw new Error("no-session");
      return api.post<{ message: ChatMessage }>(`/chat/sessions/${s.id}/messages`, { text });
    },
    onMutate: (text) => {
      setMessages((m) => [...m, { id: `tmp_${Date.now()}`, sessionId: session?.id ?? "", role: "USER", content: text, createdAt: new Date().toISOString() }]);
      setInput("");
    },
    onSuccess: (data) => {
      // Replace optimistic welcome + append the real reply.
      setMessages((m) => [...m.filter((x) => x.id !== "welcome"), data.message]);
    },
    onError: () => {
      toast.error("Message failed", "The assistant could not reply. Check your connection and try again.");
    },
  });

  async function clearChat() {
    if (!session) return;
    try {
      await api.post(`/chat/sessions/${session.id}/clear`);
      setMessages(welcomeAsMessage(session.id));
      toast.success("Conversation cleared");
    } catch {
      toast.error("Could not clear conversation");
    }
  }

  function copyMessage(m: ChatMessage) {
    navigator.clipboard.writeText(m.content).then(
      () => {
        setCopied(m.id);
        setTimeout(() => setCopied(null), 1500);
      },
      () => toast.error("Copy failed"),
    );
  }

  return (
    <>
      {/* Floating trigger */}
      <button
        onClick={() => {
          setOpen((v) => !v);
          if (!open) void ensureSession();
        }}
        aria-label={open ? "Close travel assistant" : "Open AI travel assistant"}
        className="fixed bottom-5 right-5 z-[80] flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-pop transition-transform hover:scale-105 active:scale-95"
      >
        {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
        {!open && <span className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 animate-pulse-dot rounded-full bg-emerald-400 ring-2 ring-white" aria-hidden />}
      </button>

      {/* Panel */}
      {open && (
        <div
          role="dialog"
          aria-label="AI travel assistant"
          className="fixed inset-x-0 bottom-0 top-14 z-[79] flex flex-col bg-white shadow-lifted animate-fade-up sm:inset-auto sm:bottom-24 sm:right-5 sm:top-auto sm:h-[32rem] sm:w-96 sm:rounded-2xl sm:border sm:border-slate-200"
        >
          {/* Header */}
          <div className="flex items-center gap-3 border-b border-slate-200 bg-brand-600 px-4 py-3.5 text-white sm:rounded-t-2xl">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15">
              <Bot className="h-5 w-5" />
            </span>
            <div className="flex-1">
              <p className="text-sm font-bold">Travel Assistant</p>
              <p className="text-[11px] text-brand-100">Quotes only live inventory</p>
            </div>
            <button onClick={clearChat} aria-label="Clear conversation" className="rounded-lg p-2 transition-colors hover:bg-white/10">
              <Trash2 className="h-4.5 h-4 w-4" />
            </button>
            <button onClick={() => setOpen(false)} aria-label="Close chat" className="rounded-lg p-2 transition-colors hover:bg-white/10 sm:hidden">
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Messages */}
          <div ref={scroller} className="flex-1 space-y-3 overflow-y-auto bg-slate-50 px-4 py-4 scrollbar-thin">
            {messages.map((m) => (
              <div key={m.id} className={clsx("flex flex-col", m.role === "USER" ? "items-end" : "items-start")}>
                <div
                  className={clsx(
                    "max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
                    m.role === "USER" ? "rounded-br-md bg-brand-600 text-white" : "rounded-bl-md border border-slate-200 bg-white text-slate-700 shadow-sm",
                  )}
                >
                  {m.content}
                </div>
                <div className="mt-1 flex items-center gap-2 text-[10px] text-slate-400">
                  <time>{new Date(m.createdAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}</time>
                  {m.role === "ASSISTANT" && (
                    <button
                      onClick={() => copyMessage(m)}
                      className="flex items-center gap-1 rounded px-1 py-0.5 transition-colors hover:bg-slate-200 hover:text-slate-600"
                      aria-label="Copy response"
                    >
                      {copied === m.id ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                      {copied === m.id ? "Copied" : "Copy"}
                    </button>
                  )}
                </div>
                {/* Suggested follow-ups */}
                {m.role === "ASSISTANT" && m.id === messages[messages.length - 1]?.id && (m as { suggestions?: string[] }).suggestions?.length ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {(m as { suggestions?: string[] }).suggestions!.map((s) => (
                      <button
                        key={s}
                        onClick={() => send.mutate(s)}
                        className="chip border border-brand-200 bg-brand-50 text-brand-700 transition-colors hover:bg-brand-100"
                      >
                        <Sparkles className="h-3 w-3" /> {s}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ))}

            {send.isPending && (
              <div className="flex items-start">
                <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-slate-200 bg-white px-4 py-3.5 shadow-sm">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="h-1.5 w-1.5 rounded-full bg-slate-400" style={{ animation: `typing 1.2s ease-in-out ${i * 0.15}s infinite` }} />
                  ))}
                  <span className="sr-only">Assistant is typing</span>
                </div>
              </div>
            )}
          </div>

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (input.trim()) send.mutate(input.trim());
            }}
            className="flex items-end gap-2 border-t border-slate-200 bg-white p-3"
          >
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  if (input.trim()) send.mutate(input.trim());
                }
              }}
              rows={1}
              placeholder="Ask about routes, prices, plans…"
              aria-label="Message the travel assistant"
              className="max-h-28 flex-1 resize-none rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            />
            <button
              type="submit"
              disabled={!input.trim() || send.isPending}
              aria-label="Send message"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white transition-colors hover:bg-brand-700 disabled:opacity-40"
            >
              <Send className="h-4.5 h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
