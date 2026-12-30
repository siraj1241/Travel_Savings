"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { MessageSquare, Send } from "lucide-react";
import { api } from "@/lib/api-client";
import type { RideBooking, RideMessage } from "@/types";
import { cityDisplay, prettyDateTime, timeAgo } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { EmptyState, CardSkeleton, ErrorState } from "@/components/ui/states";
import { StatusBadge } from "@/components/ui/badge";
import { toast } from "@/components/ui/toast-store";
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
      <div>
        <h1 className="text-h2 text-ink">Messages</h1>
        <p className="muted mt-1 text-body">Chats with your drivers and co-travellers — no phone numbers shared.</p>
      </div>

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
                  "w-full rounded-field border p-3 text-left transition-colors",
                  activeThread === t.bookingId
                    ? "border-l-2 border-l-honey-400 bg-honey-50"
                    : "border-stone-line bg-paper-card hover:bg-honey-50/50",
                )}
              >
                <p className="flex items-center justify-between gap-2 text-body font-bold text-ink">
                  <span className="truncate">{t.withUser}</span> <StatusBadge status={t.status} />
                </p>
                <p className="mt-0.5 truncate text-small text-ink-faint">{t.rideLabel}</p>
                <p className="mt-1.5 line-clamp-1 text-small text-ink-soft">{t.lastMessage}</p>
                <p className="num mt-1 text-tiny text-ink-faint">{timeAgo(t.lastAt)}</p>
              </button>
            ))}
          </div>

          {/* Chat panel */}
          <Card flush className="flex min-h-[28rem] flex-col">
            {!activeThread ? (
              <div className="flex flex-1 items-center justify-center text-body text-ink-faint">Pick a conversation</div>
            ) : detailLoading ? (
              <div className="flex flex-1 items-center justify-center">
                <span className="h-6 w-6 animate-spin rounded-pill border-2 border-stone-dark border-t-honey-500" role="status" />
              </div>
            ) : isError ? (
              <div className="p-4"><ErrorState message="Could not load this conversation." /></div>
            ) : detail ? (
              <>
                <div className="border-b border-stone-line bg-paper-deep px-4 py-3">
                  <p className="text-body font-bold text-ink">{detail.counterpart}</p>
                  <p className="num mt-0.5 text-small text-ink-soft">
                    {cityDisplay(detail.booking.pickupPoint.split(",")[0])} → {cityDisplay(detail.booking.dropPoint.split(",")[0])} ·{" "}
                    {detail.booking.seats} seat{detail.booking.seats > 1 ? "s" : ""}
                  </p>
                </div>
                <div ref={scroller} className="flex-1 space-y-3 overflow-y-auto bg-paper-deep/40 p-4 scrollbar-thin">
                  {detail.messages.length === 0 && (
                    <p className="py-8 text-center text-body text-ink-faint">Say hi and coordinate your pickup 👋</p>
                  )}
                  {detail.messages.map((m) => (
                    <div key={m.id} className={clsx("flex", m.senderName === detail.counterpart ? "justify-start" : "justify-end")}>
                      <div
                        className={clsx(
                          "max-w-[75%] px-3.5 py-2.5 text-body leading-relaxed",
                          m.senderName === detail.counterpart
                            ? "rounded-tl-[16px] rounded-tr-[16px] rounded-bl-[4px] rounded-br-[16px] border border-stone-line bg-paper-card"
                            : "rounded-tl-[16px] rounded-tr-[16px] rounded-bl-[16px] rounded-br-[4px] bg-ink text-paper-card",
                        )}
                      >
                        <p className="whitespace-pre-wrap">{m.text}</p>
                        <p className={clsx("num mt-1 text-tiny", m.senderName === detail.counterpart ? "text-ink-faint" : "text-paper-card/70")}>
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
                  className="flex items-end gap-2 border-t border-stone-line p-3"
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
                    className="mfield max-h-24 flex-1 resize-none"
                  />
                  <button
                    type="submit"
                    disabled={!input.trim() || send.isPending}
                    aria-label="Send"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-field bg-honey-400 text-ink shadow-card transition-colors hover:bg-honey-300 disabled:opacity-40"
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
