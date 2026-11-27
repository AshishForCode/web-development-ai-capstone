"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ApiError, errorMessage } from "@/lib/api";
import { useSession } from "@/components/session-provider";

export default function LoginPage() {
  const { login, user } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login(email, password);
      window.location.assign("/dashboard");
    } catch (reason) {
      setError(reason instanceof ApiError && reason.status === 401
        ? "That email and password don’t match. Please try again."
        : errorMessage(reason));
    } finally {
      setBusy(false);
    }
  }

  if (user) {
    return <div className="public-wrap login-wrap"><section className="login-card"><p className="eyebrow">YOU’RE ALREADY IN</p><h1>Welcome back,<br /><span>{user.name}.</span></h1><Link className="button button-dark" href="/dashboard">Open workspace <span>↗</span></Link></section></div>;
  }

  return (
    <div className="public-wrap login-wrap">
      <div className="login-aside"><p className="eyebrow"><span className="eyebrow-dot" /> YOUR SPACE IS WAITING</p><h1>Come on in.<br /><span>Your next idea is here.</span></h1><p>One workspace for words, questions, and visual sparks.</p><div className="login-doodle" aria-hidden="true">✳</div></div>
      <section className="login-card">
        <p className="eyebrow">WELCOME BACK</p><h2>Log in to Aster</h2><p className="login-intro">Pick up right where your curiosity left off.</p>
        <form onSubmit={submit}>
          <label className="field" htmlFor="login-email">Email address<input id="login-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <label className="field" htmlFor="login-password">Password<input id="login-password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
          {error && <p className="inline-error" role="alert">{error}</p>}
          <button className="button button-dark login-submit" type="submit" disabled={busy}>{busy ? "Opening your workspace…" : "Log in"} <span>↗</span></button>
        </form>
        <p className="login-footnote">New to Aster? <Link href="/register">Create an account</Link></p>
      </section>
    </div>
  );
}
