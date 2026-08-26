"use client";

import { Search, Menu, ChevronDown, Moon, Sun, X, LayoutGrid, ArrowRight } from "lucide-react";
import { useState, useRef, useEffect, useCallback } from "react";
import { usePathname } from "next/navigation";
import { useTheme } from "@/hooks/useTheme";
import Link from "next/link";
import Logo from "./Logo";
import UserMenu from "./UserMenu";
import { hostingerApi } from "@/lib/hostingerApi";
import { formatArticleTime } from "@/lib/articleMapper";
import { desktopInlineNav, menuNavSections, type NavSection } from "@/lib/navConfig";
import { articlePath } from "@/lib/articlePaths";
import ClientOnly from "@/components/ui/ClientOnly";
import { rafThrottle } from "@/lib/rafThrottle";

type DynamicNavItem = {
  id?: string;
  label: string;
  href: string;
  type?: string;
  showInDesktopInline?: boolean;
  children?: { label: string; href: string }[];
};
type DynamicNavData = {
  primaryNav: DynamicNavItem[];
  footerColumns: unknown[];
  footerLegalLinks: unknown[];
  socialLinks: unknown[];
};

const TopNav = ({ navData }: { navData?: DynamicNavData | null } = {}) => {
  const pathname = usePathname();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [cmsSearchResults, setCmsSearchResults] = useState<Array<{ title: string; category: string; slug?: string; timestamp?: string }>>([]);
  const [selectedResultIndex, setSelectedResultIndex] = useState(-1);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [mobileExpanded, setMobileExpanded] = useState<string | null>(null);
  const { theme, toggle } = useTheme();
  const [navHidden, setNavHidden] = useState(false);
  const [navScrolled, setNavScrolled] = useState(false);
  const lastScrollY = useRef(0);
  const dropdownTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const navRef = useRef<HTMLElement>(null);

  // Resolved nav arrays — use server-fetched dynamic data if provided, else fall back to static navConfig
  const resolvedDesktopNav: NavSection[] = navData
    ? navData.primaryNav
        .filter((i) => i.showInDesktopInline)
        .map((i) => ({
          label: i.label,
          href: i.href,
          isLive: i.type === "live",
          children: i.children?.map((c) => ({ label: c.label, href: c.href })),
        }))
    : desktopInlineNav;
  const resolvedMegaMenuSections: NavSection[] = navData
    ? navData.primaryNav
        .filter((i) => i.type === "section")
        .map((i) => ({
          label: i.label,
          href: i.href,
          children: i.children?.map((c) => ({ label: c.label, href: c.href })),
        }))
    : menuNavSections;

  // Reset selected result when results change
  useEffect(() => {
    setSelectedResultIndex(-1);
  }, [cmsSearchResults]);

  const closeAllMenus = useCallback(() => {
    setMegaMenuOpen(false);
    setOpenDropdown(null);
    setMobileMenuOpen(false);
    setMobileExpanded(null);
  }, []);

  const handleMouseEnter = (label: string) => {
    if (dropdownTimeout.current) clearTimeout(dropdownTimeout.current);
    setOpenDropdown(label);
    setMegaMenuOpen(false);
  };

  const handleMouseLeave = () => {
    dropdownTimeout.current = setTimeout(() => setOpenDropdown(null), 160);
  };

  const navigateTo = (href: string) => {
    if (href.startsWith("#")) {
      if (window.location.pathname !== "/") {
        window.location.assign("/" + href);
        return;
      }
      document.getElementById(href.slice(1))?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      window.location.assign(href);
    }
    closeAllMenus();
  };
  const submitSearch = () => {
    const q = searchQuery.trim();
    if (!q) return;
    window.location.assign(`/search?q=${encodeURIComponent(q)}`);
    setSearchOpen(false);
    setSearchQuery("");
  };

  useEffect(() => {
    return () => {
      if (dropdownTimeout.current) clearTimeout(dropdownTimeout.current);
    };
  }, []);

  useEffect(() => {
    closeAllMenus();
    setSearchOpen(false);
    setSearchQuery("");
  }, [pathname, closeAllMenus]);

  useEffect(() => {
    const onScroll = rafThrottle(() => {
      const currentY = window.scrollY;
      setNavScrolled(currentY > 60);

      if (searchOpen || mobileMenuOpen || megaMenuOpen) {
        setNavHidden(false);
        lastScrollY.current = currentY;
        return;
      }
      const delta = currentY - lastScrollY.current;
      if (currentY < 80 || delta < -10) {
        setNavHidden(false);
      } else if (delta > 10 && currentY > 160) {
        setNavHidden(true);
        setOpenDropdown(null);
        setMegaMenuOpen(false);
      }
      lastScrollY.current = currentY;
    });

    setNavHidden(false);
    lastScrollY.current = window.scrollY;
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname, searchOpen, mobileMenuOpen, megaMenuOpen]);

  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    const lock = mobileMenuOpen || megaMenuOpen;
    document.body.style.overflow = lock ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen, megaMenuOpen]);

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setCmsSearchResults([]);
      return;
    }
    const timer = window.setTimeout(() => {
      hostingerApi
        .articles(`?q=${encodeURIComponent(q)}&limit=8`)
        .then(({ data }) => {
          setCmsSearchResults(
            data.map((article: { title: string; slug: string; category_name?: string; published_at?: string; updated_at?: string }) => ({
              title: article.title,
              slug: article.slug,
              category: article.category_name || "Latest",
              timestamp: formatArticleTime(article.published_at || article.updated_at),
            })),
          );
        })
        .catch(() => setCmsSearchResults([]));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSearchOpen(false);
        setSearchQuery("");
        setCmsSearchResults([]);
        closeAllMenus();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [closeAllMenus]);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(href + "/");
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      if (selectedResultIndex >= 0 && cmsSearchResults[selectedResultIndex]) {
        const r = cmsSearchResults[selectedResultIndex];
        const href = r.slug
          ? articlePath({ slug: r.slug, title: r.title })
          : `/search?q=${encodeURIComponent(searchQuery.trim())}`;
        window.location.assign(href);
        setSearchOpen(false);
        setSearchQuery("");
        setCmsSearchResults([]);
      } else {
        submitSearch();
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedResultIndex((i) => Math.min(i + 1, cmsSearchResults.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedResultIndex((i) => Math.max(i - 1, -1));
    }
  };

  const renderNavLink = (item: NavSection, variant: "desktop" | "mega" | "mobile") => {
    const hasChildren = Boolean(item.children?.length);
    const active = isActive(item.href);

    if (variant === "desktop") {
      return (
        <div
          key={item.label}
          className="relative flex-shrink-0"
          onMouseEnter={() => hasChildren && handleMouseEnter(item.label)}
          onMouseLeave={hasChildren ? handleMouseLeave : undefined}
        >
          <button
            type="button"
            onClick={() => navigateTo(item.href)}
            className={`top-nav-link ${active ? "top-nav-link--active" : ""}`}
            aria-expanded={hasChildren ? openDropdown === item.label : undefined}
            aria-haspopup={hasChildren ? "true" : undefined}
          >
            {item.isLive && <span className="trd-live-dot" aria-hidden />}
            <span>{item.label}</span>
            {hasChildren && (
              <ChevronDown
                size={12}
                className={`top-nav-chevron ${openDropdown === item.label ? "top-nav-chevron--open" : ""}`}
                aria-hidden
              />
            )}
          </button>
          {hasChildren && openDropdown === item.label && (
            <div
              className="top-nav-dropdown"
              onMouseEnter={() => handleMouseEnter(item.label)}
              onMouseLeave={handleMouseLeave}
              role="menu"
            >
              {item.children!.map((child) => (
                <button
                  key={child.label}
                  type="button"
                  role="menuitem"
                  className="top-nav-dropdown-item"
                  onClick={() => navigateTo(child.href)}
                >
                  {child.label}
                </button>
              ))}
              <button
                type="button"
                className="top-nav-dropdown-item top-nav-dropdown-item--parent"
                onClick={() => navigateTo(item.href)}
              >
                All {item.label} →
              </button>
            </div>
          )}
        </div>
      );
    }

    if (variant === "mega") {
      return (
        <div key={item.label} className="top-nav-mega-col">
          <button
            type="button"
            className="top-nav-mega-heading"
            onClick={() => navigateTo(item.href)}
          >
            {item.isLive && <span className="trd-live-dot" aria-hidden />}
            {item.label}
            <ArrowRight size={10} className="top-nav-mega-heading-arrow" aria-hidden />
          </button>
          {item.children && (
            <ul className="top-nav-mega-list">
              {item.children.map((child) => (
                <li key={child.label}>
                  <button type="button" className="top-nav-mega-link" onClick={() => navigateTo(child.href)}>
                    {child.label}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      );
    }

    const expanded = mobileExpanded === item.label;
    return (
      <div key={item.label} className="top-nav-mobile-group">
        <div className="top-nav-mobile-row">
          <button
            type="button"
            className={`top-nav-mobile-link ${active ? "top-nav-mobile-link--active" : ""}`}
            onClick={() => {
              if (hasChildren) setMobileExpanded(expanded ? null : item.label);
              else navigateTo(item.href);
            }}
          >
            <span className="flex items-center gap-2">
              {item.isLive && <span className="trd-live-dot" aria-hidden />}
              {item.label}
            </span>
            {hasChildren && (
              <ChevronDown
                size={16}
                className={`top-nav-chevron ${expanded ? "top-nav-chevron--open" : ""}`}
                aria-hidden
              />
            )}
          </button>
        </div>
        {hasChildren && expanded && (
          <div className="top-nav-mobile-sub">
            {item.children!.map((child) => (
              <button
                key={child.label}
                type="button"
                className="top-nav-mobile-sublink"
                onClick={() => navigateTo(child.href)}
              >
                {child.label}
              </button>
            ))}
            <button type="button" className="top-nav-mobile-sublink top-nav-mobile-sublink--all" onClick={() => navigateTo(item.href)}>
              View all {item.label}
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <header
        ref={navRef}
        className={`top-nav${navHidden ? " top-nav--hidden" : ""}${navScrolled ? " top-nav--scrolled" : ""}`}
        suppressHydrationWarning
      >
        <div className="top-nav-bar">
          <div className="trd-container top-nav-inner">
            <div className="top-nav-row-brand">
              <button
                type="button"
                className="top-nav-util-btn md:hidden top-nav-mobile-menu-btn"
                onClick={() => {
                  setMobileMenuOpen((v) => !v);
                  setMegaMenuOpen(false);
                }}
                aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>

              <div className="top-nav-brand">
                <Logo size="lg" variant="footer" />
              </div>

              <nav className="top-nav-primary hidden md:flex" aria-label="Primary">
                {resolvedDesktopNav.map((item) => renderNavLink(item, "desktop"))}
              </nav>

              <div className="top-nav-utils">
                <button
                  type="button"
                  className={`top-nav-util-btn hidden md:inline-flex ${megaMenuOpen ? "top-nav-util-btn--active" : ""}`}
                  onClick={() => {
                    setMegaMenuOpen((v) => !v);
                    setOpenDropdown(null);
                    setMobileMenuOpen(false);
                  }}
                  aria-label={megaMenuOpen ? "Close sections menu" : "Browse all sections"}
                  aria-expanded={megaMenuOpen}
                  title="Browse all sections"
                >
                  {megaMenuOpen ? <X size={18} /> : <LayoutGrid size={18} />}
                </button>

                <button
                  type="button"
                  onClick={toggle}
                  className="top-nav-util-btn"
                  title={theme === "dark" ? "Light mode" : "Dark mode"}
                  aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                  suppressHydrationWarning
                >
                  <ClientOnly fallback={<Sun size={18} aria-hidden />}>
                    {theme === "dark" ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />}
                  </ClientOnly>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen((v) => !v);
                    setSearchQuery("");
                    setCmsSearchResults([]);
                    setMegaMenuOpen(false);
                  }}
                  className={`top-nav-util-btn ${searchOpen ? "top-nav-util-btn--active" : ""}`}
                  aria-label={searchOpen ? "Close search" : "Search"}
                  aria-expanded={searchOpen}
                >
                  {searchOpen ? <X size={18} /> : <Search size={18} />}
                </button>

                <UserMenu />
              </div>
            </div>
          </div>
        </div>

        {/* Expandable search panel */}
        <div
          className={`top-nav-search ${searchOpen ? "top-nav-search--open" : ""}`}
          aria-hidden={!searchOpen}
          role="search"
        >
          <div className="trd-container">
            <div className="top-nav-search-inner" suppressHydrationWarning>
              <Search size={18} className="top-nav-search-icon" aria-hidden />
              <input
                ref={searchInputRef}
                type="text"
                role="combobox"
                aria-expanded={searchQuery.trim().length > 0 && cmsSearchResults.length > 0}
                aria-haspopup="listbox"
                aria-autocomplete="list"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search news, topics, people…"
                className="top-nav-search-input"
                aria-label="Search news"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck="false"
                aria-activedescendant={selectedResultIndex >= 0 ? `search-result-${selectedResultIndex}` : undefined}
                aria-controls="search-results-list"
              />
              {searchQuery.trim() && (
                <>
                  <button
                    type="button"
                    className="top-nav-search-clear"
                    onClick={() => { setSearchQuery(""); setCmsSearchResults([]); searchInputRef.current?.focus(); }}
                    aria-label="Clear search"
                  >
                    <X size={14} />
                  </button>
                  <button type="button" className="top-nav-search-submit" onClick={submitSearch}>
                    Search
                  </button>
                </>
              )}
            </div>

            {searchQuery.trim() && (
              <div className="top-nav-search-results" role="listbox" id="search-results-list" aria-label="Search suggestions">
                {cmsSearchResults.length > 0 ? (
                  <>
                    <div className="top-nav-search-results-header">
                      <span>Suggestions</span>
                    </div>
                    {cmsSearchResults.map((r, i) => (
                      <Link
                        key={i}
                        id={`search-result-${i}`}
                        href={r.slug ? articlePath({ slug: r.slug, title: r.title }) : `/search?q=${encodeURIComponent(searchQuery.trim())}`}
                        onClick={() => {
                          setSearchOpen(false);
                          setSearchQuery("");
                          setCmsSearchResults([]);
                        }}
                        className={`top-nav-search-result ${i === selectedResultIndex ? "top-nav-search-result--selected" : ""}`}
                        aria-selected={i === selectedResultIndex}
                      >
                        <span className="top-nav-search-tag">{r.category}</span>
                        <span className="top-nav-search-title">
                          <span>{r.title}</span>
                          {r.timestamp && <span className="top-nav-search-time">{r.timestamp}</span>}
                        </span>
                      </Link>
                    ))}
                    <Link
                      href={`/search?q=${encodeURIComponent(searchQuery.trim())}`}
                      className="top-nav-search-view-all"
                      onClick={() => { setSearchOpen(false); setSearchQuery(""); setCmsSearchResults([]); }}
                    >
                      <Search size={13} />
                      See all results for &ldquo;{searchQuery.trim()}&rdquo;
                    </Link>
                  </>
                ) : (
                  <div className="top-nav-search-empty">
                    <Search size={20} opacity={0.3} />
                    <span>No results for &ldquo;{searchQuery}&rdquo;</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Desktop mega-menu — Browse all desks */}
        <div
          className={`top-nav-mega ${megaMenuOpen ? "top-nav-mega--open" : ""}`}
          aria-hidden={!megaMenuOpen}
        >
          <div className="trd-container">
            <div className="top-nav-mega-header">
              <div className="top-nav-mega-header-left">
                <p className="top-nav-mega-kicker">Browse all desks</p>
                <p className="top-nav-mega-subtitle">In-depth coverage across every beat</p>
              </div>
              <button type="button" className="top-nav-mega-close" onClick={() => setMegaMenuOpen(false)} aria-label="Close sections menu">
                <X size={18} />
              </button>
            </div>
            <div className="top-nav-mega-grid">
              {resolvedMegaMenuSections.map((item) => renderNavLink(item, "mega"))}
            </div>
          </div>
        </div>
      </header>

      {/* Overlays */}
      {(searchOpen || megaMenuOpen) && (
        <button
          type="button"
          className="top-nav-overlay"
          aria-label="Close menu"
          onClick={() => {
            setSearchOpen(false);
            setSearchQuery("");
            setCmsSearchResults([]);
            setMegaMenuOpen(false);
          }}
        />
      )}

      {/* Mobile drawer */}
      <aside
        className={`top-nav-drawer ${mobileMenuOpen ? "top-nav-drawer--open" : ""}`}
        aria-hidden={!mobileMenuOpen}
        aria-label="Mobile navigation"
      >
        <div className="top-nav-drawer-header">
          <p className="top-nav-drawer-title">All sections</p>
          <button type="button" className="top-nav-util-btn" onClick={() => setMobileMenuOpen(false)} aria-label="Close menu">
            <X size={20} />
          </button>
        </div>

        <nav className="top-nav-drawer-nav">
          {resolvedMegaMenuSections.map((item) => renderNavLink(item, "mobile"))}
        </nav>
      </aside>

      {mobileMenuOpen && (
        <button type="button" className="top-nav-drawer-backdrop" aria-label="Close menu" onClick={() => setMobileMenuOpen(false)} />
      )}
    </>
  );
};

export default TopNav;





