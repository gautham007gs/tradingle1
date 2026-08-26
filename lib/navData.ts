// Server-only module.
import { getServerApiBase } from "./site";

export type NavChild = { id: string; label: string; href: string };

export type NavItem = {
  id: string;
  label: string;
  href: string;
  /** "link" = plain nav link, "section" = has dropdown/mega-menu children, "live" = live badge */
  type: "link" | "section" | "live";
  showInDesktopInline: boolean;
  children: NavChild[];
};

export type FooterColumn = {
  id: string;
  title: string;
  links: { id: string; label: string; href: string }[];
};

export type FooterLegalLink = { id: string; label: string; href: string };
export type SocialLink = { id: string; name: string; url: string };

export type NavigationData = {
  primaryNav: NavItem[];
  footerColumns: FooterColumn[];
  footerLegalLinks: FooterLegalLink[];
  socialLinks: SocialLink[];
};

/**
 * Reads nav data from the PHP backend (site_settings table), falling back to
 * static defaults if the request fails or nothing has been saved yet.
 *
 * Previously read from a local JSON file (data/navigation.json) that isn't
 * part of the deployed source and gets wiped on redeploy. Cached and tied to
 * the "navigation" tag so admin saves (which call revalidateTag("navigation"))
 * take effect immediately instead of waiting for the cache to expire.
 */
export async function readNavData(): Promise<NavigationData> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(`${getServerApiBase()}/navigation.php`, {
      headers: {
        Accept: "application/json",
        ...(process.env.API_SECRET_KEY ? { "X-API-Key": process.env.API_SECRET_KEY } : {}),
      },
      next: { revalidate: 300, tags: ["navigation"] },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) return getDefaultNavData();
    const { data } = await res.json();
    return data ?? getDefaultNavData();
  } catch {
    return getDefaultNavData();
  }
}

export function getDefaultNavData(): NavigationData {
  return {
    primaryNav: [
      { id: "latest", label: "Latest", href: "/", type: "link", showInDesktopInline: true, children: [] },
      { id: "live-tv", label: "Live TV", href: "/", type: "live", showInDesktopInline: false, children: [] },
      {
        id: "india", label: "India", href: "/india", type: "section", showInDesktopInline: true,
        children: [
          { id: "politics", label: "Politics", href: "/politics" },
          { id: "elections", label: "Elections", href: "/elections" },
          { id: "cities", label: "Cities", href: "/cities" },
          { id: "education", label: "Education", href: "/education" },
        ],
      },
      {
        id: "world", label: "World", href: "/world", type: "section", showInDesktopInline: true,
        children: [
          { id: "middle-east", label: "Middle East", href: "/middle-east" },
          { id: "us-americas", label: "US & Americas", href: "/us-americas" },
          { id: "europe", label: "Europe", href: "/europe" },
          { id: "asia-pacific", label: "Asia Pacific", href: "/asia-pacific" },
        ],
      },
      {
        id: "tech-business", label: "Tech & Business", href: "/business", type: "section", showInDesktopInline: true,
        children: [
          { id: "technology", label: "Technology", href: "/technology" },
          { id: "business", label: "Business", href: "/business" },
          { id: "startups", label: "Startups", href: "/startups" },
          { id: "ai-ml", label: "AI & ML", href: "/ai-ml" },
        ],
      },
      {
        id: "sports", label: "Sports", href: "/sports", type: "section", showInDesktopInline: true,
        children: [
          { id: "cricket", label: "Cricket", href: "/cricket" },
          { id: "football", label: "Football", href: "/football" },
        ],
      },
      { id: "opinion", label: "Opinion", href: "/opinion", type: "link", showInDesktopInline: true, children: [] },
    ],
    footerColumns: [
      {
        id: "col-sections", title: "Sections",
        links: [
          { id: "f-latest", label: "Latest", href: "/" },
          { id: "f-india", label: "India", href: "/india" },
          { id: "f-world", label: "World", href: "/world" },
          { id: "f-business", label: "Business", href: "/business" },
          { id: "f-politics", label: "Politics", href: "/politics" },
          { id: "f-sports", label: "Sports", href: "/sports" },
          { id: "f-finance", label: "Finance", href: "/finance" },
        ],
      },
      {
        id: "col-tech-living", title: "Tech & Living",
        links: [
          { id: "f-technology", label: "Technology", href: "/technology" },
          { id: "f-science", label: "Science", href: "/science" },
          { id: "f-entertainment", label: "Entertainment", href: "/entertainment" },
          { id: "f-lifestyle", label: "Lifestyle", href: "/lifestyle" },
          { id: "f-cities", label: "Cities", href: "/cities" },
        ],
      },
      {
        id: "col-company", title: "Company",
        links: [
          { id: "f-about", label: "About Us", href: "/about" },
          { id: "f-careers", label: "Careers", href: "/careers" },
          { id: "f-write", label: "Write For Us", href: "/write-for-us" },
          { id: "f-advertise", label: "Advertise", href: "/advertise" },
          { id: "f-contact", label: "Contact / Tip Us", href: "/contact" },
        ],
      },
      {
        id: "col-more", title: "More from Tradingle",
        links: [
          { id: "f-editors-picks", label: "Editors' Picks", href: "/editors-picks" },
          { id: "f-archive", label: "Archive", href: "/archive" },
          { id: "f-location", label: "Location News", href: "/location" },
          { id: "f-rss", label: "RSS Feed", href: "/rss" },
          { id: "f-sitemap", label: "Sitemap", href: "/sitemap-index.xml" },
        ],
      },
    ],
    footerLegalLinks: [
      { id: "l-privacy", label: "Privacy Policy", href: "/privacy" },
      { id: "l-terms", label: "Terms of Use", href: "/terms" },
      { id: "l-cookies", label: "Cookie Preferences", href: "/cookies" },
      { id: "l-editorial-policy", label: "Editorial Policy", href: "/editorial-policy" },
      { id: "l-corrections", label: "Corrections Policy", href: "/corrections-policy" },
      { id: "l-ownership", label: "Ownership & Funding", href: "/ownership" },
      { id: "l-editorial", label: "Editorial Standards", href: "/editorial-standards" },
    ],
    socialLinks: [
      { id: "twitter", name: "Twitter", url: "https://twitter.com/tradinglenews" },
      { id: "facebook", name: "Facebook", url: "https://facebook.com/tradinglenews" },
      { id: "instagram", name: "Instagram", url: "https://instagram.com/tradinglenews" },
      { id: "linkedin", name: "LinkedIn", url: "https://linkedin.com/company/tradingle" },
      { id: "youtube", name: "YouTube", url: "https://youtube.com/@tradinglenews" },
    ],
  };
}
