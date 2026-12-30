"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { MessageSquare, Send } from "lucide-react";
import { api } from "@/lib/api-client";
import type { RideBooking, RideMessage } from "@/types";
import { Card } from "@/components/ui/card";
import { EmptyState, CardSkeleton, ErrorState } from "@/components/ui/states";
import { StatusBadge } from "@/components/ui/badge";
import { toast } from "@/components/ui/toast-store";
import { prettyDateTime, timeAgo } from "@/lib/format";
import { clsx } from "clsx";

interface Thread {
  bookingId: string;
  withUser: string;
  rideLabel: string;
  status: string;
  lastMessage: string;
  lastAt: string;
}

interface ThreadDetail {
  booking: RideBooking;
  messages: RideMessage[];
  counterpart: string;
}

function MessagesInner() {
  const sp = useSearchParams();
  const qc = useQueryClient();
  const [activeThread, setActiveThread] = useState<string | null>(sp.get("thread"));
  const [input, setInput] = useState("");
  const scroller = useRef<HTMLDivElement>(null);

  const { data: threads, isLoading: threadsLoading } = useQuery({
    queryKey: ["threads"],
    queryFn: () => api.get<Thread[]>("/rides/threads"),
  });

  const { data: detail, isLoading: detailLoading, isError } = useQuery({
    queryKey: ["thread", activeThread],
    queryFn: () => api.get<ThreadDetail>(`/rides/messages/${activeThread}`),
    enabled: !!activeThread,
    refetchInterval: 10_000,
  });

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [detail?.messages.length]);

  const send = useMutation({
    mutationFn: (text: string) => api.post(`/rides/messages/${activeThread}`, { text }),
    onSuccess: () => {
      setInput("");
      qc.invalidateQueries({ queryKey: ["thread", activeThread] });
      qc.invalidateQueries({ queryKey: ["threads"] });
    },
    onError: (err) => toast.error("Message failed", err instanceof Error ? err.message : undefined),
  });

  const list = threads ?? [];

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">Messages</h1>

      {threadsLoading && <CardSkeleton />}
      {!threadsLoading && list.length === 0 && (
        <EmptyState
          icon={<MessageSquare className="h-6 w-6" />}
          title="No conversations yet"
          description="Chat threads open automatically with drivers and passengers once a ride booking is made — no phone numbers needed."
        />
      )}

      {list.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
          {/* Thread list */}
          <div className="space-y-2" role="list" aria-label="Conversations">
            {list.map((t) => (
              <button
                key={t.bookingId}
                role="listitem"
                onClick={() => setActiveThread(t.bookingId)}
                aria-current={activeThread === t.bookingId}
                className={clsx(
                  "w-full rounded-xl border-2 p-3 text-left transition-colors",
                  activeThread === t.bookingId ? "border-brand-500 bg-brand-50/50" : "border-slate-200 bg-white hover:border-brand-200",
                )}
              >
                <p className="flex items-center justify-between text-sm font-bold text-slate-800">
                  {t.withUser} <StatusBadge status={t.status} />
                </p>
                <p className="mt-0.5 text-xs text-slate-400">{t.rideLabel}</p>
                <p className="mt-1.5 line-clamp-1 text-xs text-slate-500">{t.lastMessage}</p>
                <p className="mt-1 text-[10px] text-slate-400">{timeAgo(t.lastAt)}</p>
              </button>
            ))}
          </div>

          {/* Chat panel */}
          <Card padded={false} className="flex min-h-[28rem] flex-col overflow-hidden">
            {!activeThread ? (
              <div className="flex flex-1 items-center justify-center text-sm text-slate-400">Pick a conversation</div>
            ) : detailLoading ? (
              <div className="flex flex-1 items-center justify-center">
                <span className="h-6 w-6 animate-spin rounded-full border-2 border-slate-300 border-t-brand-600" role="status" />
              </div>
            ) : isError ? (
              <div className="p-4"><ErrorState message="Could not load this conversation." /></div>
            ) : detail ? (
              <>
                <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="text-sm font-bold text-slate-800">{detail.counterpart}</p>
                  <p className="text-xs text-slate-400">
                    {detail.booking.pickupPoint.split(",")[0]} → {detail.booking.dropPoint.split(",")[0]} · {detail.booking.seats} seat{detail.booking.seats > 1 ? "s" : ""}
                  </p>
                </div>
                <div ref={scroller} className="flex-1 space-y-3 overflow-y-auto bg-slate-50/50 p-4 scrollbar-thin">
                  {detail.messages.length === 0 && (
                    <p className="py-8 text-center text-sm text-slate-400">Say hi and coordinate your pickup 👋</p>
                  )}
                  {detail.messages.map((m) => (
                    <div key={m.id} className={clsx("flex", m.senderName === detail.counterpart ? "justify-start" : "justify-end")}>
                      <div
                        className={clsx(
                          "max-w-[75%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
                          m.senderName === detail.counterpart ? "rounded-bl-md border border-slate-200 bg-white" : "rounded-br-md bg-brand-600 text-white",
                        )}
                      >
                        <p className="whitespace-pre-wrap">{m.text}</p>
                        <p className={clsx("mt-1 text-[10px]", m.senderName === detail.counterpart ? "text-slate-400" : "text-brand-100")}>
                          {prettyDateTime(m.createdAt)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (input.trim()) send.mutate(input.trim());
                  }}
                  className="flex items-end gap-2 border-t border-slate-200 p-3"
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
                    placeholder="Type a message…"
                    aria-label="Message"
                    className="max-h-24 flex-1 resize-none rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                  />
                  <button
                    type="submit"
                    disabled={!input.trim() || send.isPending}
                    aria-label="Send"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white transition-colors hover:bg-brand-700 disabled:opacity-40"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </>
            ) : null}
          </Card>
        </div>
      )}
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense>
      <MessagesInner />
    </Suspense>
  );
}
