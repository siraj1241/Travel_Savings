"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Sparkles, X, Send, Copy, Check, Trash2, MessageSquareText } from "lucide-react";
import { clsx } from "clsx";
import { api } from "@/lib/api-client";
import { toast } from "@/components/ui/toast-store";
import type { ChatMessage, ChatSession } from "@/types";

/**
 * Ask Meel — the violet AI assistant, available across the application.
 * Sessions and replies come from /api/v1/chat; the provider and its
 * credentials live entirely on the server. Full-screen sheet on mobile,
 * docked panel on desktop, per the reference mobile chat experience.
 */

const WELCOME =
  "Hi, I'm Meel 👋 Ask me anything about travel — buses, trains, flights, shared rides, budgets or your bookings. Plain English, typos and all.";

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState<ChatSession | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const ensureSessionRef = useRef<(() => Promise<ChatSession | null>) | null>(null);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [messages, open]);

  // "Plan with the assistant" buttons across the site open the chat.
  useEffect(() => {
    const openChat = () => {
      setOpen(true);
      void ensureSessionRef.current?.();
    };
    window.addEventListener("meel:open-chat", openChat);
    return () => window.removeEventListener("meel:open-chat", openChat);
  }, []);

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
  ensureSessionRef.current = ensureSession;

  function welcomeAsMessage(sessionId: string): ChatMessage[] {
    return [
      {
        id: "welcome",
        sessionId,
        role: "ASSISTANT",
        content: WELCOME,
        suggestions: [
          "i want bus bangalore to chennai",
          "find car ride tomorrow",
          "plan goa trip 3 days",
          "how cancel my ticket",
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
      {/* Floating trigger — Ask Meel (violet per reference) */}
      <button
        onClick={() => {
          setOpen((v) => !v);
          if (!open) void ensureSession();
        }}
        aria-label={open ? "Close Ask Meel" : "Ask Meel — travel assistant"}
        className="fixed bottom-[84px] right-4 z-[80] flex h-14 items-center gap-2 rounded-pill bg-meel-violet px-5 text-paper-card shadow-pop transition-transform hover:scale-105 active:scale-95 lg:bottom-6 lg:right-6"
      >
        {open ? <X className="h-5 w-5" /> : <Sparkles className="h-5 w-5" />}
        <span className="hidden text-small font-bold sm:inline">Ask Meel</span>
        {!open && <span className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 animate-pulse-dot rounded-full bg-meel-emerald ring-2 ring-paper" aria-hidden />}
      </button>

      {/* Panel */}
      {open && (
        <div
          role="dialog"
          aria-label="Ask Meel travel assistant"
          className="fixed inset-x-0 bottom-0 top-12 z-[79] flex flex-col bg-paper animate-fade-up sm:inset-auto sm:bottom-24 sm:right-6 sm:top-auto sm:h-[34rem] sm:w-96 sm:rounded-card sm:border sm:border-stone-line sm:shadow-pop"
        >
          {/* Header */}
          <div className="flex items-center gap-3 border-b border-stone-line bg-meel-violet px-4 py-3.5 text-paper-card sm:rounded-t-card">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15">
              <Sparkles className="h-5 w-5" />
            </span>
            <div className="flex-1">
              <p className="text-[15px] font-bold">Ask Meel</p>
              <p className="text-tiny opacity-80">Understands plain English — typos welcome</p>
            </div>
            <button onClick={clearChat} aria-label="Clear conversation" className="rounded-field p-2 transition-colors hover:bg-white/10">
              <Trash2 className="h-4 w-4" />
            </button>
            <button onClick={() => setOpen(false)} aria-label="Close chat" className="rounded-field p-2 transition-colors hover:bg-white/10 sm:hidden">
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Messages */}
          <div ref={scroller} className="flex-1 space-y-3 overflow-y-auto bg-paper px-4 py-4 scrollbar-thin">
            {messages.map((m) => (
              <div key={m.id} className={clsx("flex flex-col", m.role === "USER" ? "items-end" : "items-start")}>
                <div
                  className={clsx(
                    "max-w-[85%] whitespace-pre-wrap rounded-[16px] px-4 py-2.5 text-body leading-relaxed",
                    m.role === "USER"
                      ? "rounded-br-[4px] bg-ink text-paper-card"
                      : "rounded-bl-[4px] border border-stone-line bg-paper-card text-ink shadow-card",
                  )}
                >
                  {m.content}
                </div>
                <div className="num mt-1 flex items-center gap-2 text-[10px] text-ink-faint">
                  <time>{new Date(m.createdAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}</time>
                  {m.role === "ASSISTANT" && (
                    <button
                      onClick={() => copyMessage(m)}
                      className="flex items-center gap-1 rounded px-1 py-0.5 transition-colors hover:bg-stone-chip hover:text-ink"
                      aria-label="Copy response"
                    >
                      {copied === m.id ? <Check className="h-3 w-3 text-meel-emerald" /> : <Copy className="h-3 w-3" />}
                      {copied === m.id ? "Copied" : "Copy"}
                    </button>
                  )}
                </div>
                {/* Suggested follow-ups — only under the latest assistant reply */}
                {m.role === "ASSISTANT" && m.id === messages[messages.length - 1]?.id && (m as { suggestions?: string[] }).suggestions?.length ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {(m as { suggestions?: string[] }).suggestions!.map((s) => (
                      <button
                        key={s}
                        onClick={() => send.mutate(s)}
                        className="flex items-center gap-1 rounded-pill border border-meel-violet/30 bg-meel-violetSoft px-3 py-1.5 text-small font-semibold text-[#5b3bbf] transition-colors hover:bg-meel-violet/15"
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
                <div className="flex items-center gap-1.5 rounded-[16px] rounded-bl-[4px] border border-stone-line bg-paper-card px-4 py-3.5 shadow-card">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="h-1.5 w-1.5 rounded-full bg-meel-violet" style={{ animation: `typing 1.2s ease-in-out ${i * 0.15}s infinite` }} />
                  ))}
                  <span className="sr-only">Meel is typing</span>
                </div>
              </div>
            )}
            {!send.isPending && messages.length === 0 && (
              <div className="flex flex-col items-center gap-2 py-10 text-center">
                <MessageSquareText className="h-8 w-8 text-meel-violet" />
                <p className="text-body font-semibold text-ink">Ask Meel anything</p>
                <p className="text-small text-ink-faint">Buses · trains · flights · car rides · budgets · refunds</p>
              </div>
            )}
          </div>

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (input.trim()) send.mutate(input.trim());
            }}
            className="flex items-end gap-2 border-t border-stone-line bg-paper-card p-3"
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
              placeholder="i want bus bangalore to chennai…"
              aria-label="Message Meel"
              className="max-h-28 min-h-[44px] flex-1 resize-none rounded-field border border-stone-line bg-white/70 px-3.5 py-3 text-body outline-none transition-colors focus:border-meel-violet focus:bg-white"
            />
            <button
              type="submit"
              disabled={!input.trim() || send.isPending}
              aria-label="Send message"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-field bg-meel-violet text-paper-card transition-colors hover:brightness-95 disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
