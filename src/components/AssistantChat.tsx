"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { MessageCircle, X, Send, RotateCcw, Sparkles } from "lucide-react";
import { askAssistant } from "@/lib/api";
import { LogoMark } from "./Logo";
import { cn } from "@/lib/utils";

interface Msg { role: "user" | "assistant"; text: string }

function renderText(text: string) {
  const parts = text.split(/(\/properties\/[\w-]+)/g);
  return parts.map((part, i) =>
    /^\/properties\/[\w-]+$/.test(part)
      ? <Link key={i} href={part} className="font-bold text-wood underline decoration-2 underline-offset-2 hover:text-ink">{part.replace("/properties/", "View home: ")}</Link>
      : <span key={i} className="whitespace-pre-line">{part}</span>
  );
}

const QUICK = [
  "Family of 5, 3 nights, budget 30,000 BDT",
  "A villa in Uttara for 8 guests",
  "How does payment work?",
];

export default function AssistantChat() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSent, setLastSent] = useState("");
  const [messages, setMessages] = useState<Msg[]>([
    { role: "assistant", text: "Hello! I'm the NenyaHome Assistant. Tell me your purpose of stay, guests, nights, budget and preferred location — I'll search our real published homes and only recommend what's actually available." },
  ]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" }); }, [messages, loading, open]);
  useEffect(() => { if (open) inputRef.current?.focus(); }, [open ]);

  const send = async (raw: string) => {
    const text = raw.trim().slice(0, 800);
    if (!text || loading) return;
    setLastSent(text);
    setMessages((m) => [...m, { role: "user", text }]);
    setInput(""); setError(null); setLoading(true);
    try {
      const res = await askAssistant(text);
      setMessages((m) => [...m, { role: "assistant", text: res.reply }]);
    } catch {
      setError("The assistant could not reply right now. Please retry — or browse /properties directly.");
    } finally { setLoading(false); }
  };
  const onSubmit = (e: FormEvent) => { e.preventDefault(); void send(input); };

  return (
    <div className="fixed bottom-4 right-4 z-[95] flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      <AnimatePresence>
        {open && (
          <motion.section
            initial={{ opacity: 0, y: 24, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 180, damping: 24 }}
            className="flex h-[min(560px,78svh)] w-[min(390px,calc(100vw-2rem))] flex-col overflow-hidden rounded-[28px] bg-white shadow-lift ring-1 ring-black/10"
            aria-label="NenyaHome Assistant chat"
          >
            <header className="flex items-center gap-3 bg-ink px-5 py-4 text-white">
              <LogoMark className="h-9 w-9" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold leading-tight">NenyaHome Assistant</p>
                <p className="flex items-center gap-1.5 text-[11px] text-white/70"><span className="h-2 w-2 rounded-full bg-emerald-400" /> Online · searches live homes</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close assistant" className="grid h-9 w-9 place-items-center rounded-full bg-white/10 transition hover:bg-white/20"><X className="h-4 w-4" /></button>
            </header>

            <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-mist/60 px-4 py-4" aria-live="polite" aria-label="Conversation">
              {messages.map((m, i) => (
                <div key={i} className={cn("max-w-[88%] rounded-[20px] px-4 py-3 text-[13.5px] leading-relaxed shadow-sm", m.role === "user" ? "ml-auto rounded-br-md bg-ink text-white" : "mr-auto rounded-bl-md bg-white text-ink")}>
                  {renderText(m.text)}
                </div>
              ))}
              {loading && (
                <div className="mr-auto flex items-center gap-1.5 rounded-[20px] rounded-bl-md bg-white px-4 py-3.5 shadow-sm" role="status" aria-label="Assistant is typing">
                  {[0, 1, 2].map((d) => <span key={d} className="h-2 w-2 animate-typing-dot rounded-full bg-wood" style={{ animationDelay: `${d * 0.18}s` }} />)}
                  <span className="ml-1.5 text-xs font-semibold text-neutral-500">Searching real homes…</span>
                </div>
              )}
              {error && (
                <div className="mr-auto max-w-[88%] rounded-[20px] rounded-bl-md bg-red-50 px-4 py-3 text-[13px] leading-relaxed text-red-700 ring-1 ring-red-200">
                  <p>{error}</p>
                  <button type="button" onClick={() => void send(lastSent)} className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-red-700"><RotateCcw className="h-3.5 w-3.5" /> Retry</button>
                </div>
              )}
            </div>

            <div className="border-t border-neutral-100 bg-white px-4 pb-3 pt-2.5">
              <div className="mb-2.5 flex flex-wrap gap-1.5">
                {QUICK.map((q) => (
                  <button key={q} type="button" onClick={() => void send(q)} className="inline-flex items-center gap-1 rounded-full bg-mist px-3 py-1.5 text-[11px] font-semibold text-ink transition hover:bg-skyframe">
                    <Sparkles className="h-3 w-3 text-wood" /> {q}
                  </button>
                ))}
              </div>
              <form onSubmit={onSubmit} className="flex items-center gap-2">
                <label htmlFor="assistant-input" className="sr-only">Ask the NenyaHome Assistant</label>
                <input
                  ref={inputRef} id="assistant-input" value={input} onChange={(e) => setInput(e.target.value)}
                  maxLength={800} placeholder="e.g. Villa in Sylhet for 6, 2 nights, 20,000 BDT…"
                  className="h-11 min-w-0 flex-1 rounded-full border border-neutral-200 bg-mist/50 px-4 text-sm text-ink placeholder:text-neutral-400 focus:border-wood focus:bg-white"
                />
                <button type="submit" disabled={loading || !input.trim()} aria-label="Send message" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ink text-white shadow-soft transition enabled:hover:bg-wood disabled:opacity-40">
                  <Send className="h-[18px] w-[18px]" />
                </button>
              </form>
              <p className="mt-1.5 text-right text-[10px] tabular-nums text-neutral-400">{input.length}/800</p>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      <motion.button
        type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label={open ? "Close NenyaHome Assistant" : "Open NenyaHome Assistant"}
        whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}
        className="flex items-center gap-2.5 rounded-full bg-ink py-3 pl-4 pr-5 text-white shadow-lift transition hover:bg-wood"
      >
        {open ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
        <span className="text-sm font-bold">NenyaHome Assistant</span>
        <span className="relative flex h-2.5 w-2.5" aria-hidden>
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
        </span>
      </motion.button>
    </div>
  );
}
