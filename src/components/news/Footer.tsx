"use client";

import MpaLink from "@/components/MpaLink";
import Logo from "./Logo";
import { footerColumns, footerLegalLinks, socialLinks } from "@/lib/navConfig";
import { Twitter, Facebook, Instagram, Linkedin, Youtube } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { usePublicSiteSettings } from "@/lib/usePublicSiteSettings";

const SOCIAL_ICONS: Record<string, LucideIcon> = {
  Twitter,
  Facebook,
  Instagram,
  LinkedIn: Linkedin,
  YouTube: Youtube,
};

const Footer = () => {
  const siteSettings = usePublicSiteSettings();

  return (
    <footer className="site-footer" aria-label="Site footer">
      {/* Main footer body */}
      <div className="site-footer-body">
        <div className="trd-container site-footer-grid">
          {/* Brand + social column */}
          <div className="site-footer-brand-col">
            <div className="site-footer-logo">
              <Logo size="lg" variant="footer" />
            </div>
            <p className="site-footer-tagline">
              {siteSettings.footer_tagline || "Breaking news, in-depth reporting and analysis on India, markets, technology and global affairs."}
            </p>

            {/* Social links */}
            <div className="site-footer-social-row">
              {socialLinks.map((social) => {
                const IconComponent = SOCIAL_ICONS[social.name];
                if (!IconComponent) return null;
                return (
                  <a
                    key={social.name}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`Follow us on ${social.name}`}
                    className="site-footer-social-link"
                    aria-label={`Follow Tradingle on ${social.name}`}
                  >
                    <IconComponent size={15} strokeWidth={1.8} />
                  </a>
                );
              })}
            </div>

            {/* Trust badges removed per editorial decision */}
          </div>

          {/* Link columns */}
          <div className="site-footer-links-area">
            {footerColumns.map((column) => (
              <div key={column.title} className="site-footer-link-col">
                <h4 className="site-footer-col-title">{column.title}</h4>
                <ul className="site-footer-link-list">
                  {column.links.map((link) => (
                    <li key={`${column.title}-${link.href}`}>
                      <MpaLink to={link.href} className="site-footer-link">
                        {link.label}
                      </MpaLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Legal bar */}
      <div className="site-footer-legal">
        <div className="trd-container site-footer-legal-inner">
          <p className="site-footer-copy">
            © {new Date().getFullYear()} Tradingle Media Pvt. Ltd. All Rights Reserved.
            <span className="site-footer-copy-dot" aria-hidden> · </span>
            Registered in India.
          </p>
          <nav className="site-footer-legal-nav" aria-label="Legal links">
            {footerLegalLinks.map((l) => (
              <MpaLink key={l.href} to={l.href} className="site-footer-legal-link">
                {l.label}
              </MpaLink>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
