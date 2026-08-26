"use client";

import { ArrowUp } from "lucide-react";

/** Compact "Back to top" control rendered in the footer legal bar. */
export default function BackToTop() {
  return (
    <button
      type="button"
      className="site-footer-top-btn"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label="Back to top of page"
    >
      Back to top
      <ArrowUp size={13} strokeWidth={2.4} aria-hidden />
    </button>
  );
}
