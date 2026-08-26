import Link from "next/link";
import Logo from "@/components/news/Logo";
import { footerColumns, footerLegalLinks, socialLinks } from "@/lib/navConfig";
import { Twitter, Facebook, Instagram, Linkedin, Youtube, Shield, Award, Globe } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { SiteSettings } from "../../lib/types";
import type { NavigationData } from "@/navData";
import FooterNewsletter from "./FooterNewsletter";
import BackToTop from "./BackToTop";

const SOCIAL_ICONS: Record<string, LucideIcon> = {
  Twitter,
  Facebook,
  Instagram,
  LinkedIn: Linkedin,
  YouTube: Youtube,
};

const CURRENT_YEAR = new Date().getFullYear();

export default function FooterServer({
  settings,
  navData,
}: {
  settings: SiteSettings;
  navData?: NavigationData | null;
}) {
  // Use dynamic nav data if available, else fall back to static config
  const resolvedFooterColumns = navData?.footerColumns ?? footerColumns;
  const resolvedFooterLegalLinks = navData?.footerLegalLinks ?? footerLegalLinks;
  const resolvedSocialLinks = navData?.socialLinks ?? socialLinks.map((s) => ({ name: s.name, url: s.url }));

  return (
    <footer className="site-footer" role="contentinfo" aria-label="Site footer">
      {/* ── Newsletter band ────────────────────────────────────────── */}
      <FooterNewsletter />

      {/* ── Main body ──────────────────────────────────────────────── */}
      <div className="site-footer-body">
        <div className="trd-container site-footer-grid">

          {/* Brand column */}
          <div className="site-footer-brand-col">
            <div className="site-footer-logo">
              <Logo size="lg" variant="footer" />
            </div>
            <p className="site-footer-tagline">
              {settings.footer_tagline ||
                "Breaking news, in-depth reporting and analysis on India, markets, technology and global affairs."}
            </p>

            {/* Social links */}
            <div className="site-footer-social-row" aria-label="Follow us on social media">
              {resolvedSocialLinks.map((social) => {
                const IconComponent = SOCIAL_ICONS[social.name];
                if (!IconComponent) return null;
                return (
                  <a
                    key={social.name}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`Follow Tradingle on ${social.name}`}
                    className="site-footer-social-link"
                    aria-label={`Follow on ${social.name}`}
                  >
                    <IconComponent size={16} strokeWidth={1.8} />
                  </a>
                );
              })}
            </div>

            {/* Trust badges */}
            <div className="site-footer-trust">
              <span className="site-footer-trust-badge">
                <Shield size={10} strokeWidth={2} aria-hidden />
                Independent
              </span>
              <span className="site-footer-trust-badge">
                <Award size={10} strokeWidth={2} aria-hidden />
                Fact-checked
              </span>
              <span className="site-footer-trust-badge">
                <Globe size={10} strokeWidth={2} aria-hidden />
                India Edition
              </span>
            </div>
          </div>

          {/* Navigation columns */}
          <div className="site-footer-links-area">
            {resolvedFooterColumns.map((column) => (
              <nav
                key={column.id ?? column.title}
                className="site-footer-link-col"
                aria-labelledby={`footer-col-${column.id ?? column.title}`}
              >
                <h2 id={`footer-col-${column.id ?? column.title}`} className="site-footer-col-title">
                  {column.title}
                </h2>
                <ul className="site-footer-link-list">
                  {column.links.map((link) => (
                    <li key={`${column.title}-${link.href}`}>
                      <Link href={link.href} className="site-footer-link">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>

        </div>
      </div>

      {/* ── Legal bar ──────────────────────────────────────────────── */}
      <div className="site-footer-legal">
        <div className="trd-container site-footer-legal-inner">
          <p className="site-footer-copy">
            © {CURRENT_YEAR} Tradingle Media Pvt. Ltd. All Rights Reserved.
            <span className="site-footer-copy-dot" aria-hidden> · </span>
            Registered in India.
          </p>
          <nav className="site-footer-legal-nav" aria-label="Legal links">
            {resolvedFooterLegalLinks.map((l) => (
              <Link key={l.href} href={l.href} className="site-footer-legal-link">
                {l.label}
              </Link>
            ))}
          </nav>
          <BackToTop />
        </div>
      </div>
    </footer>
  );
}
