"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, Loader2, MessageCircle, Send } from "lucide-react";
import PageHeader from "../components/PageHeader";

type Message = {
  id: number;
  text: string;
  role: "user" | "assistant";
  timestamp: Date;
};

const quickQuestions = [
  "Combien de bus sont actifs ?",
  "Quels chauffeurs sont en service ?",
  "Y a-t-il des retards aujourd'hui ?",
  "Combien de lignes existent ?",
  "Dernières notifications ?",
];

export default function ChatbotPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      text: "Bonjour. Je suis l'assistant FezMove. Comment puis-je vous aider ?",
      role: "assistant",
      timestamp: new Date(),
    },
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  

  async function sendMessage(text = inputValue) {
  if (!text.trim() || isLoading) return;

  const userMsg: Message = {
    id: Date.now(),
    role: "user",
    text: text.trim(),
    timestamp: new Date(),
  };

  setMessages((prev) => [...prev, userMsg]);
  setInputValue("");
  setIsLoading(true);

  try {
    const history = messages.map((m) => ({
      role: m.role,
      content: m.text,
    }));

    const res = await fetch("/api/chatbot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text.trim(), history }),
    });

    const data = await res.json();

    setMessages((prev) => [
      ...prev,
      {
        id: Date.now() + 1,
        role: "assistant",
        text: data.reply ?? "Désolé, je n'ai pas pu traiter votre demande.",
        timestamp: new Date(),
      },
    ]);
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
    setIsLoading(false);
  }
}

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);



  return (
    <div className="space-y-6">
      <PageHeader
        title="Assistant FezMove"
        description="Aide rapide pour les lignes, les arrets, les bus et les horaires."
        icon={MessageCircle}
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <section className="lg:col-span-3 flex h-155 flex-col rounded-lg border border-slate-200 border-l-4 border-l-[#FB923C] bg-white shadow-sm">
          <div className="flex-1 overflow-y-auto p-5 md:p-6 space-y-4">
            {messages.map((message) => (
              <div key={message.id} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-xs md:max-w-md lg:max-w-xl rounded-lg px-4 py-3 ${message.role === "user"
                      ? "rounded-br-none bg-[#062350] text-white"
                      : "rounded-bl-none bg-slate-100 text-slate-900"
                    }`}
                >
                  <p className="text-sm md:text-base">{message.text}</p>
                  <p className={`mt-1 text-xs ${message.role === "user" ? "text-blue-100" : "text-slate-500"}`}>
                    {message.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex justify-start">
                <div className="flex items-center gap-2 rounded-lg rounded-bl-none bg-slate-100 px-4 py-3 text-slate-900">
                  <Loader2 size={16} className="animate-spin" />
                  <span className="text-sm">L&apos;assistant ecrit...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="border-t border-slate-200 bg-slate-50 p-4 md:p-6">
            <div className="flex gap-3">
              <input
                type="text"
                value={inputValue}
                onChange={(event) => setInputValue(event.target.value)}
                onKeyDown={(event) => event.key === "Enter" && sendMessage()}
                placeholder="Ecrire une question..."
                className="flex-1 rounded-lg border-2 border-orange-200 px-4 py-3 text-black outline-none focus:border-[#FB923C]"
                disabled={isLoading}
              />
              <button
                onClick={() => sendMessage()}
                disabled={isLoading || !inputValue.trim()}
                className="rounded-lg bg-[#062350] px-5 py-3 font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send size={20} />
              </button>
            </div>
          </div>
        </section>

        <aside className="space-y-4">
          <section className="rounded-lg border border-slate-200 border-l-4 border-l-[#FB923C] bg-white p-5 shadow-sm">
            <h2 className="font-bold text-[#062350] mb-4">Questions rapides</h2>
            <div className="space-y-2">
              {quickQuestions.map((question) => (
                <button
                  key={question}
                  onClick={() => sendMessage(question)}
                  className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                >
                  {question}
                </button>
              ))}
            </div>
          </section>

          <section className="rounded-lg border border-blue-200 bg-blue-50 p-4">
            <div className="flex gap-3">
              <AlertCircle size={20} className="mt-1 shrink-0 text-blue-600" />
              <div>
                <p className="text-sm font-semibold text-blue-900">Besoin d&apos;aide ?</p>
                <p className="mt-1 text-xs text-blue-700">Contactez l&apos;equipe support FezMove.</p>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
