"use client";

import { useEffect, useState, type FormEvent } from "react";
import { api, errorMessage } from "@/lib/api";

type Format = "blog" | "email" | "instagram" | "x" | "linkedin";
type Tone = "professional" | "casual" | "friendly" | "witty" | "persuasive";
type Length = "short" | "medium" | "long";
interface GeneratedContent {
  text: string;
  provider: string;
  model: string;
  demo: boolean;
  type: Format;
}
interface ProviderConfig { provider: string; model: string; demo: boolean }

const formats: { id: Format; label: string; icon: string }[] = [
  { id: "blog", label: "Blog post", icon: "▤" },
  { id: "email", label: "Email", icon: "✉" },
  { id: "instagram", label: "Instagram", icon: "◎" },
  { id: "x", label: "X thread", icon: "𝕏" },
  { id: "linkedin", label: "LinkedIn", icon: "in" }
];

export default function StudioPage() {
  const [type, setType] = useState<Format>("blog");
  const [topic, setTopic] = useState("");
  const [tone, setTone] = useState<Tone>("friendly");
  const [length, setLength] = useState<Length>("medium");
  const [keyPoints, setKeyPoints] = useState("");
  const [result, setResult] = useState<GeneratedContent | null>(null);
  const [config, setConfig] = useState<ProviderConfig | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get<ProviderConfig>("/ai/config").then(setConfig).catch((reason) => setError(errorMessage(reason)));
  }, []);

  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const generated = await api.post<GeneratedContent>("/content/generate", { type, topic, tone, length, keyPoints });
      setResult(generated);
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="workspace-page">
      <div className="workspace-heading"><div><p className="eyebrow">WORDS IN THE MAKING</p><h1>Content studio</h1><p>A first draft is just a place to begin.</p></div><span className={`provider-pill ${config?.demo ? "is-demo" : ""}`}><span className="online-dot" />{config ? `${config.provider}${config.demo ? " · demo" : ""}` : "Checking provider…"}</span></div>
      <div className="studio-layout">
        <form className="studio-form panel" onSubmit={generate}>
          <div className="panel-title"><span className="step-index">01</span><div><h2>Choose your format</h2><p>What would you like to create?</p></div></div>
          <div className="format-grid">{formats.map((format) => <button key={format.id} type="button" className={`format-choice ${type === format.id ? "selected" : ""}`} onClick={() => setType(format.id)} aria-pressed={type === format.id}><span>{format.icon}</span>{format.label}</button>)}</div>
          <label className="field" htmlFor="content-topic">Your topic<input id="content-topic" value={topic} minLength={3} maxLength={1000} required placeholder="e.g. Making space for focused work" onChange={(event) => setTopic(event.target.value)} /><small>Give us a thought to start from. {topic.length}/1000</small></label>
          <div className="form-row">
            <label className="field" htmlFor="content-tone">Tone<select id="content-tone" value={tone} onChange={(event) => setTone(event.target.value as Tone)}><option value="professional">Professional</option><option value="casual">Casual</option><option value="friendly">Friendly</option><option value="witty">Witty</option><option value="persuasive">Persuasive</option></select></label>
            <label className="field" htmlFor="content-length">Length<select id="content-length" value={length} onChange={(event) => setLength(event.target.value as Length)}><option value="short">Short</option><option value="medium">Medium</option><option value="long">Long</option></select></label>
          </div>
          <label className="field" htmlFor="content-points">Key points <em>(optional)</em><textarea id="content-points" rows={3} maxLength={1000} value={keyPoints} placeholder="Details you’d like included" onChange={(event) => setKeyPoints(event.target.value)} /></label>
          {error && <p className="inline-error" role="alert">{error}</p>}
          <button className="button button-dark full-width" type="submit" disabled={busy}>{busy ? "Finding the words…" : "Create a first draft"} <span>✦</span></button>
        </form>
        <section className="output-panel panel" aria-live="polite">
          <div className="panel-title"><span className="step-index">02</span><div><h2>Your draft</h2><p>Keep what works. Make it yours.</p></div></div>
          {result ? <><div className="result-meta"><span className={`provider-pill ${result.demo ? "is-demo" : ""}`}>{result.provider}{result.demo ? " · demo" : ""}</span><button className="quiet-button" type="button" onClick={() => navigator.clipboard.writeText(result.text).then(() => setError("Draft copied to clipboard."))}>Copy text ↗</button></div><pre className="generated-copy">{result.text}</pre></> : <div className="output-empty"><div className="empty-spark">✳</div><h3>Your next words are waiting.</h3><p>Choose a format, share a topic, and let’s see where it goes.</p></div>}
        </section>
      </div>
    </div>
  );
}
