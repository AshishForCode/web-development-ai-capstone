"use client";

import { useEffect, useState, type FormEvent } from "react";
import { api, errorMessage } from "@/lib/api";

interface ImageConfig { defaultProvider: string; demo: boolean; captionEnabled: boolean }
interface ImageResult { url: string; seed: number; provider: string; demo: boolean }
type ImageStyle = "photoreal" | "3d" | "watercolor" | "anime" | "neon" | "pixel";
type Aspect = "square" | "portrait" | "landscape";
type StudioTab = "generate" | "caption";

export default function ImagesPage() {
  const [tab, setTab] = useState<StudioTab>("generate");
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState<ImageStyle>("photoreal");
  const [aspect, setAspect] = useState<Aspect>("square");
  const [provider, setProvider] = useState("pollinations");
  const [config, setConfig] = useState<ImageConfig | null>(null);
  const [result, setResult] = useState<ImageResult | null>(null);
  const [upload, setUpload] = useState<{ image: string; mimeType: string } | null>(null);
  const [caption, setCaption] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get<ImageConfig>("/image/config").then((value) => {
      setConfig(value);
      setProvider(value.defaultProvider);
    }).catch((reason) => setError(errorMessage(reason)));
  }, []);

  async function createImage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const value = await api.post<ImageResult>("/image/generate", { prompt, style, aspect, provider });
      setResult(value);
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setBusy(false);
    }
  }

  async function enhancePrompt() {
    setError("");
    try {
      const value = await api.post<{ prompt: string }>("/image/enhance", { prompt });
      setPrompt(value.prompt);
    } catch (reason) {
      setError(errorMessage(reason));
    }
  }

  function chooseImage(file?: File) {
    setError("");
    setCaption("");
    setUpload(null);
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
      setError("Choose a JPEG, PNG, WebP, or GIF image.");
      return;
    }
    if (file.size > 7 * 1024 * 1024) {
      setError("Choose an image that is 7 MB or smaller.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setUpload({ image: reader.result, mimeType: file.type });
      else setError("The selected image could not be read.");
    };
    reader.onerror = () => setError("The selected image could not be read.");
    reader.readAsDataURL(file);
  }

  async function createCaption() {
    if (!upload) return;
    setBusy(true);
    setError("");
    try {
      const value = await api.post<{ caption: string }>("/image/caption", upload);
      setCaption(value.caption);
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="workspace-page">
      <div className="workspace-heading"><div><p className="eyebrow">A PICTURE TAKES SHAPE</p><h1>Image studio</h1><p>Start with a few words. Follow the color of the idea.</p></div><span className={`provider-pill ${provider === "demo" ? "is-demo" : ""}`}><span className="online-dot" />{provider === "demo" ? "local demo" : provider}</span></div>
      <div className="studio-layout image-layout">
        <div className="image-controls">
          <div className="studio-tabs" role="tablist" aria-label="Image studio tools">
            <button type="button" role="tab" aria-selected={tab === "generate"} className={tab === "generate" ? "selected" : ""} onClick={() => setTab("generate")}>Generate</button>
            <button type="button" role="tab" aria-selected={tab === "caption"} className={tab === "caption" ? "selected" : ""} onClick={() => setTab("caption")}>Caption</button>
          </div>
          {tab === "generate" ? <form className="studio-form panel" onSubmit={createImage}>
          <div className="panel-title"><span className="step-index">01</span><div><h2>Describe your image</h2><p>Specific details make a lovely starting point.</p></div></div>
          <label className="field" htmlFor="image-prompt">Your prompt<textarea id="image-prompt" rows={5} minLength={3} maxLength={1000} required value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="A tiny greenhouse glowing at dusk, surrounded by wildflowers…" /><small>{prompt.length}/1000 characters</small></label>
          <button className="text-link enhance-link" type="button" disabled={prompt.trim().length < 3} onClick={enhancePrompt}>✦ Help me add detail</button>
          <label className="field" htmlFor="image-style">Visual style<select id="image-style" value={style} onChange={(event) => setStyle(event.target.value as ImageStyle)}><option value="photoreal">Photoreal</option><option value="3d">3D render</option><option value="watercolor">Watercolor</option><option value="anime">Anime</option><option value="neon">Neon</option><option value="pixel">Pixel art</option></select></label>
          <div className="form-row"><label className="field" htmlFor="image-aspect">Shape<select id="image-aspect" value={aspect} onChange={(event) => setAspect(event.target.value as Aspect)}><option value="square">Square</option><option value="portrait">Portrait</option><option value="landscape">Landscape</option></select></label><label className="field" htmlFor="image-provider">Provider<select id="image-provider" value={provider} onChange={(event) => setProvider(event.target.value)}><option value="pollinations">Pollinations · keyless</option><option value="demo">Local demo</option><option value="openai">OpenAI</option></select></label></div>
          {error && <p className="inline-error" role="alert">{error}</p>}
          <button className="button button-dark full-width" type="submit" disabled={busy}>{busy ? "Dreaming up your image…" : "Create image"} <span>✦</span></button>
          <p className="caption-note">{config?.captionEnabled ? "Image captioning is available with the configured Gemini provider." : "Prompt-to-image is ready. Image captioning needs a server-side Gemini key."}</p>
        </form>
          : <section className="studio-form panel">
            <div className="panel-title"><span className="step-index">01</span><div><h2>Caption a picture</h2><p>Describe what you can see, not what you can only guess.</p></div></div>
            <label className="upload-zone" htmlFor="caption-upload">
              <span className="upload-symbol">↑</span><strong>{upload ? "Choose a different image" : "Choose an image to caption"}</strong><small>JPEG, PNG, WebP, or GIF · up to 7 MB</small>
              <input id="caption-upload" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => chooseImage(event.target.files?.[0])} />
            </label>
            <button className="button button-dark full-width" type="button" disabled={!config?.captionEnabled || !upload || busy} onClick={createCaption}>{busy ? "Writing a caption…" : "Generate caption"} <span>✦</span></button>
            {!config?.captionEnabled && <p className="caption-note">Captioning is unavailable until a server-side GEMINI_API_KEY is configured.</p>}
            {caption && <div className="caption-result"><span>CAPTION</span><p>{caption}</p></div>}
          </section>}
        </div>
        <section className="image-preview panel" aria-live="polite">
          <div className="panel-title"><span className="step-index">02</span><div><h2>Your visual idea</h2><p>{result ? `${result.provider}${result.demo ? " · demo" : ""} · seed ${result.seed}` : "Your image will appear here."}</p></div></div>
          {tab === "caption" && upload ? <div className="image-result"><img src={upload.image} alt="Selected image to caption" />{caption && <p className="caption-result">{caption}</p>}</div> : result && tab === "generate" ? <div className="image-result"><img src={result.url} alt={`Generated image: ${prompt}`} /><a className="button button-light download-image" href={result.url} download={`aster-image-${result.seed}.png`}>Download image ↗</a></div> : <div className="image-empty"><div className="image-empty-shape"><span>✳</span><i /><b /></div><p>{tab === "caption" ? "Your selected image will appear here." : "A blank canvas is full of possibility."}</p></div>}
        </section>
      </div>
    </div>
  );
}
