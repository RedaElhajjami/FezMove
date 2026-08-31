"use client";

import { useEffect, useRef, useState } from "react";
import { MessageCircle, Send, X, Bus, Minimize2, BotMessageSquare } from "lucide-react";

const BLEU = "#062350";
const ORANGE = "#FB923C";

type Message = {
  id: number;
  role: "user" | "assistant";
  text: string;
  timestamp: Date;
};

const WELCOME: Message = {
  id: 0,
  role: "assistant",
  text: "Bonjour ! Je suis l'assistant FezMove 🚌\nJe peux vous aider à trouver vos lignes, horaires, ou arrêts. Comment puis-je vous aider ?",
  timestamp: new Date(),
};

const QUICK_REPLIES = [
  "Quelles lignes sont disponibles ?",
  "Comment trouver mon arrêt ?",
  "Horaires du bus ?",
];

export default function ChatbotWidget() {
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [messages, setMessages] = useState<Message[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [unread, setUnread] = useState(0);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setUnread(0);
      setMinimized(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open]);

  useEffect(() => {
    if (open && !minimized) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, open, minimized]);

  async function sendMessage(text: string) {
    if (!text.trim() || loading) return;

    const userMsg: Message = {
      id: Date.now(),
      role: "user",
      text: text.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const history = messages
        .filter((m) => m.id !== 0)
        .map((m) => ({ role: m.role, content: m.text }));

      const res = await fetch("/api/chatbot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text.trim(),
          history,
        }),
      });

      const data = await res.json();
      const reply = data.reply ?? "Désolé, je n'ai pas pu traiter votre demande.";

      const botMsg: Message = {
        id: Date.now() + 1,
        role: "assistant",
        text: reply,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, botMsg]);

      if (!open || minimized) {
        setUnread((n) => n + 1);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: "assistant",
          text: "Une erreur est survenue. Veuillez réessayer.",
          timestamp: new Date(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  }

  const formatTime = (d: Date) =>
    d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

  return (
    <>
      {/* Floating button */}
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label="Ouvrir le chatbot"
        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full shadow-lg flex items-center justify-center transition-transform hover:scale-105 active:scale-95"
        style={{ backgroundColor: BLEU }}
      >
        {open ? (
          <X size={22} color="white" />
        ) : (
          <>
            <BotMessageSquare size={24} color="white" />
            {unread > 0 && (
              <span
                className="absolute -top-1 -right-1 w-5 h-5 rounded-full text-white text-[11px] font-bold flex items-center justify-center"
                style={{ backgroundColor: ORANGE }}
              >
                {unread}
              </span>
            )}
          </>
        )}
      </button>

      {/* Chat window */}
      {open && (
        <div
          className="fixed bottom-24 right-4 sm:right-6 z-50 flex flex-col rounded-2xl shadow-2xl overflow-hidden"
          style={{
            width: "min(380px, calc(100vw - 32px))",
            height: minimized ? "auto" : "520px",
            border: `1.5px solid ${BLEU}`,
            backgroundColor: "white",
          }}
        >
          {/* Chat header */}
          <div
            className="flex items-center justify-between px-4 py-3 shrink-0"
            style={{ backgroundColor: BLEU }}
          >
            <div className="flex items-center gap-3">
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
                style={{ backgroundColor: ORANGE }}
              >
                <Bus size={18} color="white" />
              </div>
              <div>
                <p className="font-bold text-white text-sm leading-tight">Assistant FezMove</p>
                <p className="text-blue-200 text-xs">
                  {loading ? "En train d'écrire…" : "En ligne"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setMinimized((v) => !v)}
                className="text-blue-200 hover:text-white p-1.5 rounded transition"
                aria-label={minimized ? "Agrandir" : "Réduire"}
              >
                <Minimize2 size={16} />
              </button>
              <button
                onClick={() => setOpen(false)}
                className="text-blue-200 hover:text-white p-1.5 rounded transition"
                aria-label="Fermer"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {!minimized && (
            <>
              {/* Messages area */}
              <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-slate-50">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                        msg.role === "user"
                          ? "text-white rounded-br-sm"
                          : "text-slate-800 rounded-bl-sm border border-slate-200 bg-white"
                      }`}
                      style={
                        msg.role === "user" ? { backgroundColor: BLEU } : {}
                      }
                    >
                      <p className="whitespace-pre-wrap">{msg.text}</p>
                      <p
                        className={`text-[10px] mt-1 ${
                          msg.role === "user" ? "text-blue-200 text-right" : "text-slate-400"
                        }`}
                      >
                        {formatTime(msg.timestamp)}
                      </p>
                    </div>
                  </div>
                ))}

                {loading && (
                  <div className="flex justify-start">
                    <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-sm px-4 py-3">
                      <div className="flex gap-1.5 items-center">
                        {[0, 1, 2].map((i) => (
                          <span
                            key={i}
                            className="w-2 h-2 rounded-full animate-bounce"
                            style={{
                              backgroundColor: ORANGE,
                              animationDelay: `${i * 0.15}s`,
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                <div ref={bottomRef} />
              </div>

              {/* Quick replies */}
              {messages.length <= 2 && (
                <div className="px-4 py-2 flex gap-2 flex-wrap bg-white border-t border-slate-100">
                  {QUICK_REPLIES.map((q) => (
                    <button
                      key={q}
                      onClick={() => sendMessage(q)}
                      className="text-xs px-3 py-1.5 rounded-full border font-medium transition hover:opacity-80"
                      style={{
                        borderColor: ORANGE,
                        color: ORANGE,
                        backgroundColor: "#fff7f0",
                      }}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}

              {/* Input */}
              <div className="flex items-center gap-2 px-3 py-3 bg-white border-t border-slate-200 shrink-0">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Posez votre question…"
                  className="flex-1 text-sm px-4 py-2.5 rounded-full border border-slate-200 outline-none focus:border-blue-400 transition bg-slate-50"
                  disabled={loading}
                />
                <button
                  onClick={() => sendMessage(input)}
                  disabled={!input.trim() || loading}
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white transition disabled:opacity-40 hover:opacity-90 active:scale-95 shrink-0"
                  style={{ backgroundColor: ORANGE }}
                  aria-label="Envoyer"
                >
                  <Send size={16} />
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}