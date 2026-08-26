"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { hostingerApi } from "@/lib/hostingerApi";

/**
 * Newsletter signup band rendered at the top of the site footer.
 * Posts to the existing public endpoint api/newsletters/subscribe.php
 * (rate-limited per IP server-side). Kept as a small client island —
 * everything else in the footer is server-rendered.
 */
export default function FooterNewsletter() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = email.trim();
    if (!value) {
      setError("Please enter your email address.");
      return;
    }
    setStatus("busy");
    setError("");
    try {
      await hostingerApi.subscribeNewsletter({ email: value, source: "footer" });
      setStatus("done");
      setEmail("");
    } catch (err: any) {
      setError(err?.message || "Could not subscribe right now. Please try again.");
      setStatus("idle");
    }
  };

  return (
    <div className="site-footer-newsletter">
      <div className="trd-container site-footer-newsletter-inner">
        <div className="site-footer-newsletter-copy">
          <h2 className="site-footer-newsletter-title">The Daily Briefing</h2>
          <p className="site-footer-newsletter-desc">
            Top stories, market moves and sharp analysis — in your inbox every morning. Free, unsubscribe anytime.
          </p>
        </div>

        {status === "done" ? (
          <p className="site-footer-newsletter-msg site-footer-newsletter-msg--success" role="status">
            <CheckCircle2 size={15} strokeWidth={2.2} aria-hidden />
            You&apos;re subscribed. Check your inbox to confirm.
          </p>
        ) : (
          <>
            <form className="site-footer-newsletter-form" onSubmit={handleSubmit} noValidate>
              <label htmlFor="footer-newsletter-email" className="sr-only">
                Email address
              </label>
              <input
                id="footer-newsletter-email"
                type="email"
                name="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError("");
                }}
                disabled={status === "busy"}
                className="site-footer-newsletter-input"
                aria-invalid={Boolean(error)}
                aria-describedby={error ? "footer-newsletter-error" : undefined}
              />
              <button type="submit" className="site-footer-newsletter-btn" disabled={status === "busy"}>
                {status === "busy" ? (
                  <>
                    <Loader2 size={14} className="animate-spin" aria-hidden />
                    Subscribing…
                  </>
                ) : (
                  <>
                    Subscribe
                    <ArrowRight size={14} strokeWidth={2.4} aria-hidden />
                  </>
                )}
              </button>
            </form>
            {error && (
              <p id="footer-newsletter-error" className="site-footer-newsletter-msg site-footer-newsletter-msg--error" role="alert">
                {error}
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
