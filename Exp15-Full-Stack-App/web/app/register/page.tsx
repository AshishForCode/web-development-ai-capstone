"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ApiError, errorMessage } from "@/lib/api";
import { useSession } from "@/components/session-provider";

export default function RegisterPage() {
  const { register, user } = useSession();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await register(name, email, password);
      window.location.assign("/dashboard");
    } catch (reason) {
      const fields = reason instanceof ApiError ? reason.fields : undefined;
      setError(fields ? Object.values(fields).join(" ") : errorMessage(reason));
    } finally {
      setBusy(false);
    }
  }

  if (user) {
    return (
      <div className="public-wrap login-wrap">
        <section className="login-card">
          <p className="eyebrow">YOUR ACCOUNT IS READY</p>
          <h1>Welcome,<br /><span>{user.name}.</span></h1>
          <Link className="button button-dark" href="/dashboard">Open workspace <span>↗</span></Link>
        </section>
      </div>
    );
  }

  return (
    <div className="public-wrap login-wrap">
      <div className="login-aside">
        <p className="eyebrow"><span className="eyebrow-dot" /> A LITTLE SPACE FOR WHAT’S NEXT</p>
        <h1>Make room<br /><span>for your ideas.</span></h1>
        <p>Create an account to use Aster’s writing, helpdesk, and image tools.</p>
        <div className="login-doodle" aria-hidden="true">✳</div>
      </div>
      <section className="login-card">
        <p className="eyebrow">GET STARTED</p>
        <h2>Create your account</h2>
        <p className="login-intro">Your account is private by default. Registration never grants administrator access.</p>
        <form onSubmit={submit}>
          <label className="field" htmlFor="register-name">
            Your name
            <input id="register-name" type="text" autoComplete="name" maxLength={60} required value={name} onChange={(event) => setName(event.target.value)} />
          </label>
          <label className="field" htmlFor="register-email">
            Email address
            <input id="register-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
          </label>
          <label className="field" htmlFor="register-password">
            Password
            <input id="register-password" type="password" autoComplete="new-password" minLength={8} maxLength={72} required value={password} onChange={(event) => setPassword(event.target.value)} />
            <small>Use at least 8 characters.</small>
          </label>
          {error && <p className="inline-error" role="alert">{error}</p>}
          <button className="button button-dark login-submit" type="submit" disabled={busy}>
            {busy ? "Creating your account…" : "Create account"} <span>↗</span>
          </button>
        </form>
        <p className="login-footnote">Already have an account? <Link href="/login">Log in</Link></p>
      </section>
    </div>
  );
}
