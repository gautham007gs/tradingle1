export type NavChild = {
  label: string;
  href: string;
};

export type NavSection = {
  label: string;
  href: string;
  isLive?: boolean;
  children?: NavChild[];
};

/** Primary editorial desks — shared by TopNav mega-menu & mobile drawer */
export const primaryNavSections: NavSection[] = [
  { label: "Latest", href: "/" },
  { label: "Live TV", href: "/", isLive: true },
  {
    label: "India",
    href: "/india",
    children: [
      { label: "Politics", href: "/politics" },
      { label: "Elections", href: "/elections" },
      { label: "Cities", href: "/cities" },
      { label: "Education", href: "/education" },
      { label: "South India", href: "/south-india" },
      { label: "Defence", href: "/defence" },
    ],
  },
  {
    label: "World",
    href: "/world",
    children: [
      { label: "Middle East", href: "/middle-east" },
      { label: "US & Americas", href: "/us-americas" },
      { label: "Europe", href: "/europe" },
      { label: "Asia Pacific", href: "/asia-pacific" },
      { label: "Africa", href: "/africa" },
    ],
  },
  {
    label: "Tech & Business",
    href: "/business",
    children: [
      { label: "Technology", href: "/technology" },
      { label: "Business", href: "/business" },
      { label: "Startups", href: "/startups" },
      { label: "Companies", href: "/companies" },
      { label: "AI & ML", href: "/ai-ml" },
      { label: "Gadgets", href: "/gadgets" },
    ],
  },
  {
    label: "Markets & Crypto",
    href: "/markets",
    children: [
      { label: "Markets", href: "/markets" },
      { label: "Stocks", href: "/stocks" },
      { label: "Crypto", href: "/crypto" },
      { label: "Personal Finance", href: "/personal-finance" },
      { label: "Banking", href: "/banking" },
      { label: "Mutual Funds", href: "/mutual-funds" },
    ],
  },
  {
    label: "Lifestyle & Culture",
    href: "/lifestyle",
    children: [
      { label: "Entertainment", href: "/entertainment" },
      { label: "Bollywood", href: "/bollywood" },
      { label: "Hollywood", href: "/hollywood" },
      { label: "Food", href: "/food" },
      { label: "Travel", href: "/travel" },
      { label: "Fashion", href: "/fashion" },
    ],
  },
  {
    label: "Sports",
    href: "/sports",
    children: [
      { label: "Cricket", href: "/cricket" },
      { label: "Football", href: "/football" },
      { label: "Tennis", href: "/tennis" },
      { label: "F1 Racing", href: "/f1-racing" },
      { label: "Hockey", href: "/hockey" },
    ],
  },
  { label: "Opinion", href: "/opinion" },
  { label: "Science", href: "/science" },
  { label: "Videos", href: "/videos" },
];

/** Sections shown in mega-menu & mobile drawer (exclude home / live shortcuts) */
export const menuNavSections: NavSection[] = primaryNavSections.filter(
  (section) => section.label !== "Latest" && section.label !== "Live TV"
);

/** Compact links shown inline on desktop — full catalog in mega-menu */
export const desktopInlineNav: NavSection[] = [
  { label: "Latest", href: "/" },
  {
    label: "India",
    href: "/india",
    children: [
      { label: "Politics", href: "/politics" },
      { label: "Cities", href: "/cities" },
      { label: "Education", href: "/education" },
    ],
  },
  {
    label: "World",
    href: "/world",
    children: [
      { label: "Middle East", href: "/middle-east" },
      { label: "US & Americas", href: "/us-americas" },
      { label: "Europe", href: "/europe" },
    ],
  },
  {
    label: "Business",
    href: "/business",
    children: [
      { label: "Markets", href: "/markets" },
      { label: "Companies", href: "/companies" },
      { label: "Startups", href: "/startups" },
    ],
  },
  {
    label: "Sports",
    href: "/sports",
    children: [
      { label: "Cricket", href: "/cricket" },
      { label: "Football", href: "/football" },
      { label: "Tennis", href: "/tennis" },
    ],
  },
  { label: "Opinion", href: "/opinion" },
];

export type FooterLink = { label: string; href: string };

export type FooterColumn = {
  /** Stable identifier used for keys/aria wiring; CMS-driven columns always carry one */
  id?: string;
  title: string;
  links: FooterLink[];
};

/** Single source of truth for site footer links (static fallback) */
export const footerColumns: FooterColumn[] = [
  {
    id: "col-sections",
    title: "Sections",
    links: [
      { label: "Latest", href: "/" },
      { label: "India", href: "/india" },
      { label: "World", href: "/world" },
      { label: "Business", href: "/business" },
      { label: "Politics", href: "/politics" },
      { label: "Sports", href: "/sports" },
      { label: "Finance", href: "/finance" },
    ],
  },
  {
    id: "col-tech-living",
    title: "Tech & Living",
    links: [
      { label: "Technology", href: "/technology" },
      { label: "Science", href: "/science" },
      { label: "Entertainment", href: "/entertainment" },
      { label: "Lifestyle", href: "/lifestyle" },
      { label: "Cities", href: "/cities" },
    ],
  },
  {
    id: "col-company",
    title: "Company",
    links: [
      { label: "About Us", href: "/about" },
      { label: "Careers", href: "/careers" },
      { label: "Write For Us", href: "/write-for-us" },
      { label: "Advertise", href: "/advertise" },
      { label: "Contact / Tip Us", href: "/contact" },
    ],
  },
  {
    id: "col-more",
    title: "More from Tradingle",
    links: [
      { label: "Editors' Picks", href: "/editors-picks" },
      { label: "Archive", href: "/archive" },
      { label: "Location News", href: "/location" },
      { label: "RSS Feed", href: "/rss" },
      { label: "Sitemap", href: "/sitemap-index.xml" },
    ],
  },
];

export const footerLegalLinks: FooterLink[] = [
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Terms of Use", href: "/terms" },
  { label: "Cookie Preferences", href: "/cookies" },
  { label: "Editorial Policy", href: "/editorial-policy" },
  { label: "Corrections Policy", href: "/corrections-policy" },
  { label: "Ownership & Funding", href: "/ownership" },
  { label: "Editorial Standards", href: "/editorial-standards" },
];

export const socialLinks = [
  { name: "Twitter", url: "https://twitter.com/tradinglenews" },
  { name: "Facebook", url: "https://facebook.com/tradinglenews" },
  { name: "Instagram", url: "https://instagram.com/tradinglenews" },
  { name: "LinkedIn", url: "https://linkedin.com/company/tradingle" },
  { name: "YouTube", url: "https://youtube.com/@tradinglenews" },
] as const;
