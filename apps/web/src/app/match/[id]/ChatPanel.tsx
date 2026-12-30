"use client";

import { useEffect, useRef, useState } from "react";
import type { Message } from "@rc/shared";
import { createClient } from "@/lib/supabase/client";
import { formatTimestamp } from "@/lib/format";

interface Props {
  matchId: string;
  myUserId: string;
  otherPartyName: string;
}

export function ChatPanel({ matchId, myUserId, otherPartyName }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    async function load() {
      const { data } = await supabase
        .from("messages")
        .select("*")
        .eq("match_id", matchId)
        .order("created_at", { ascending: true });
      if (active) setMessages((data as Message[]) ?? []);
    }
    load();

    // Supabase Realtime abonnement på nye chatbeskeder i dette match
    const channel = supabase
      .channel("match-chat-" + matchId)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: "match_id=eq." + matchId,
        },
        (payload) => {
          const incoming = payload.new as Message;
          setMessages((prev) =>
            prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
          );
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [matchId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = body.trim();
    if (!trimmed) return;
    setSending(true);
    const supabase = createClient();
    const { error } = await supabase.from("messages").insert({
      match_id: matchId,
      sender_id: myUserId,
      body: trimmed,
    });
    setSending(false);
    if (!error) setBody("");
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">Chat med {otherPartyName}</h2>
        <p className="text-xs text-slate-500">
          Live-opdateret via Supabase Realtime. Kun synlig for jer to.
        </p>
      </div>

      <div className="max-h-80 space-y-2.5 overflow-y-auto rounded-xl bg-slate-50 p-3">
        {messages.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">
            Ingen beskeder endnu. Skriv fx om mødetid eller påklædning.
          </p>
        ) : (
          messages.map((m) => {
            const mine = m.sender_id === myUserId;
            return (
              <div key={m.id} className={"flex flex-col " + (mine ? "items-end" : "items-start")}>
                <div
                  className={
                    "max-w-[85%] rounded-2xl px-3.5 py-2 text-sm " +
                    (mine
                      ? "bg-slate-900 text-white"
                      : "border border-slate-200 bg-white text-slate-800")
                  }
                >
                  <p className="whitespace-pre-wrap">{m.body}</p>
                </div>
                <span className="mt-0.5 text-[10px] text-slate-400">
                  {mine ? "Dig" : otherPartyName} · {formatTimestamp(m.created_at)}
                </span>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSend} className="flex gap-2">
        <input
          type="text"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Skriv en besked..."
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
        />
        <button
          type="submit"
          disabled={sending || !body.trim()}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </section>
  );
}
