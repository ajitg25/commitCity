"use client";

import emailjs from "@emailjs/browser";
import { useRef, useState } from "react";
import { Loader2, Send } from "lucide-react";

type Status = "idle" | "sending" | "success" | "error";

const SERVICE_ID = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID;
const TEMPLATE_ID = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID;
const PUBLIC_KEY = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY;

const fieldClass =
  "w-full rounded-xl border border-slate-400/20 bg-slate-900/90 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400/40";

export function ContactForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<Status>("idle");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === "sending" || !formRef.current) return;
    const form = formRef.current;
    // Honeypot: bots fill the hidden field, humans never see it.
    if ((form.elements.namedItem("website") as HTMLInputElement | null)?.value) return;
    if (!SERVICE_ID || !TEMPLATE_ID || !PUBLIC_KEY) {
      setStatus("error");
      return;
    }
    setStatus("sending");
    try {
      const data = new FormData(form);
      const email = String(data.get("email") ?? "");
      await emailjs.send(
        SERVICE_ID,
        TEMPLATE_ID,
        {
          title: `Gitropolis · ${email}`,
          name: data.get("name"),
          email,
          message: data.get("message"),
          time: new Date().toLocaleString(),
        },
        PUBLIC_KEY
      );
      form.reset();
      setStatus("success");
    } catch {
      setStatus("error");
    }
    setTimeout(() => setStatus("idle"), 6000);
  };

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      className="space-y-3 rounded-2xl border border-slate-400/20 bg-[#091224]/88 p-4 shadow-2xl backdrop-blur-xl"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-xs font-semibold text-slate-200">
          Name
          <input name="name" required maxLength={80} placeholder="Your name" className={fieldClass} />
        </label>
        <label className="space-y-1 text-xs font-semibold text-slate-200">
          Email
          <input name="email" type="email" required maxLength={120} placeholder="you@example.com" className={fieldClass} />
        </label>
      </div>
      <label className="block space-y-1 text-xs font-semibold text-slate-200">
        Message
        <textarea name="message" required maxLength={2000} rows={4} placeholder="Bug, idea or collab pitch..." className={`${fieldClass} resize-y`} />
      </label>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />

      <button
        type="submit"
        disabled={status === "sending"}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-sky-500 text-sm font-bold text-slate-950 transition hover:bg-sky-400 disabled:cursor-wait disabled:opacity-80"
      >
        {status === "sending" ? (
          <><Loader2 className="h-4 w-4 animate-spin" /><span>Sending...</span></>
        ) : (
          <><Send className="h-4 w-4" /><span>Send Message</span></>
        )}
      </button>

      <p role="status" className="min-h-4 text-xs">
        {status === "success" && <span className="text-emerald-300">Message sent. Thanks, I&apos;ll get back to you.</span>}
        {status === "error" && <span className="text-rose-300">Couldn&apos;t send. Please email or DM on X instead.</span>}
      </p>
    </form>
  );
}
