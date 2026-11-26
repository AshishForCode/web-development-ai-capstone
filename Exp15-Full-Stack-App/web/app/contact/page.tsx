"use client";

import { useState, type FormEvent } from "react";
import { validateContact } from "../../../../Exp04-Multi-Page-Website/validation.js";

const fields = ["name", "email", "phone", "subject", "message"] as const;
type ContactField = typeof fields[number];
type FormValues = Record<ContactField, string>;

const initialValues: FormValues = { name: "", email: "", phone: "", subject: "", message: "" };

export default function ContactPage() {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<Partial<Record<ContactField, string>>>({});
  const [status, setStatus] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateContact(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      setStatus("");
      const firstInvalid = fields.find((field) => nextErrors[field]);
      if (firstInvalid) {
        event.currentTarget.querySelector<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(`[name="${firstInvalid}"]`)?.focus();
      }
      return;
    }
    setStatus("Thanks for your note. This demo doesn’t send messages, but your form is looking good.");
    setValues(initialValues);
  }

  function update(field: ContactField, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  return (
    <div className="public-wrap subpage">
      <section className="subpage-hero contact-top">
        <p className="eyebrow"><span className="eyebrow-dot" /> WE’RE ALL EARS</p>
        <h1>Good things start<br />with <span>hello.</span></h1>
        <p className="hero-lede">A question, an idea, or a note to say hello. We’d love to hear what’s on your mind.</p>
      </section>
      <section className="contact-layout">
        <aside className="contact-aside"><p className="eyebrow">SAY IT YOUR WAY</p><h2>Real people.<br /><span>Real replies.</span></h2><p>Send a note with the form. It’ll validate your details here in the browser; this coursework demo does not transmit or store contact messages.</p><div className="contact-detail"><span>EMAIL</span><a href="mailto:hello@aster.studio">hello@aster.studio ↗</a></div><div className="contact-detail"><span>WHAT WE CAN HELP WITH</span><p>Product questions<br />Ideas and feedback<br />Accessibility support</p></div><div className="contact-scribble" aria-hidden="true">✳<span>NO PRESSURE.<br />JUST SAY HELLO.</span></div></aside>
        <form className="contact-form" noValidate onSubmit={submit}>
          <p className="eyebrow">DROP US A LINE</p>
          <div className="form-row">
            <label className="field" htmlFor="name">Your name <span>*</span><input id="name" name="name" autoComplete="name" value={values.name} onChange={(event) => update("name", event.target.value)} aria-invalid={Boolean(errors.name)} aria-describedby="name-error" /><small id="name-error">{errors.name || " "}</small></label>
            <label className="field" htmlFor="email">Email address <span>*</span><input id="email" name="email" type="email" autoComplete="email" value={values.email} onChange={(event) => update("email", event.target.value)} aria-invalid={Boolean(errors.email)} aria-describedby="email-error" /><small id="email-error">{errors.email || " "}</small></label>
          </div>
          <div className="form-row">
            <label className="field" htmlFor="phone">Phone <em>(optional)</em><input id="phone" name="phone" type="tel" autoComplete="tel" value={values.phone} onChange={(event) => update("phone", event.target.value)} aria-invalid={Boolean(errors.phone)} aria-describedby="phone-error" /><small id="phone-error">{errors.phone || " "}</small></label>
            <label className="field" htmlFor="subject">What’s this about? <span>*</span><select id="subject" name="subject" value={values.subject} onChange={(event) => update("subject", event.target.value)} aria-invalid={Boolean(errors.subject)} aria-describedby="subject-error"><option value="">Pick a subject</option><option>Product question</option><option>Accessibility support</option><option>Feedback</option><option>Something else</option></select><small id="subject-error">{errors.subject || " "}</small></label>
          </div>
          <label className="field" htmlFor="message">Your message <span>*</span><textarea id="message" name="message" rows={5} value={values.message} onChange={(event) => update("message", event.target.value)} aria-invalid={Boolean(errors.message)} aria-describedby="message-error" placeholder="Give us the short version, or the long one." /><small id="message-error">{errors.message || "Please enter at least 20 characters."}</small></label>
          <button className="button button-dark form-submit" type="submit">Check your note <span>↗</span></button><p className="form-status" role="status">{status}</p>
        </form>
      </section>
    </div>
  );
}
