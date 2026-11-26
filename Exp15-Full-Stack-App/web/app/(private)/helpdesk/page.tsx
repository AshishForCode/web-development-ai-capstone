"use client";

import { useEffect, useState, type FormEvent } from "react";
import { api, errorMessage } from "@/lib/api";

interface ChatMessage { role: "user" | "assistant"; text: string }
interface ChatConfig { provider: string; demo: boolean; assistantName: string }
interface ChatResponse { reply: string; sessionId: string; provider: string; demo: boolean }

export default function HelpdeskPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: "assistant", text: "Hi, I’m your Aster Guide. Ask me a question and we’ll work through it together." }
  ]);
  const [message, setMessage] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [config, setConfig] = useState<ChatConfig | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    api.get<ChatConfig>("/chat/config").then(setConfig).catch((reason) => setError(errorMessage(reason)));
  }, []);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = message.trim();
    if (!text || busy) return;
    setMessages((current) => [...current, { role: "user", text }]);
    setMessage("");
    setBusy(true);
    setError("");
    try {
      const response = await api.post<ChatResponse>("/chat", { message: text, ...(sessionId ? { sessionId } : {}) });
      setSessionId(response.sessionId);
      setMessages((current) => [...current, { role: "assistant", text: response.reply }]);
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="workspace-page chat-page">
      <div className="workspace-heading"><div><p className="eyebrow">A FRIENDLY PLACE TO ASK</p><h1>Helpdesk chat</h1><p>Curious about something? Let’s figure it out.</p></div><span className={`provider-pill ${config?.demo ? "is-demo" : ""}`}><span className="online-dot" />{config ? `${config.provider}${config.demo ? " · demo" : ""}` : "Checking provider…"}</span></div>
      <section className="chat-panel panel">
        <div className="chat-top"><div className="assistant-avatar">✦</div><div><strong>{config?.assistantName || "Aster Guide"}</strong><span>Your helpful AI companion</span></div><span className="chat-online"><i /> Here to help</span></div>
        <div className="chat-transcript" aria-live="polite">
          {messages.map((item, index) => <div className={`message-row ${item.role}`} key={`${item.role}-${index}`}><span className="message-avatar">{item.role === "assistant" ? "a" : "you"}</span><p>{item.text}</p></div>)}
          {busy && <div className="message-row assistant"><span className="message-avatar">a</span><p className="typing-indicator"><i /><i /><i /></p></div>}
        </div>
        {error && <p className="inline-error chat-error" role="alert">{error}</p>}
        <form className="chat-compose" onSubmit={send}><label className="visually-hidden" htmlFor="chat-message">Your message</label><input id="chat-message" value={message} maxLength={2000} placeholder="Write what’s on your mind…" onChange={(event) => setMessage(event.target.value)} /><button className="send-button" type="submit" disabled={busy || !message.trim()} aria-label="Send message">↗</button></form>
        <p className="chat-disclaimer">AI can make mistakes. Please double-check important details.</p>
      </section>
    </div>
  );
}
