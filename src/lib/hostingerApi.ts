import { getApiBaseUrl } from "./apiBase";

export interface ApiUser {
  id?: number;
  email: string;
  display_name?: string;
  avatar_url?: string;
  slug?: string;
  roles?: string[];
  bio?: string;
  role_title?: string;
  points?: number;
  total_points_earned?: number;
  email_verified?: boolean | number | string;
  totp_enabled?: boolean | number | string;
  [key: string]: any;
}

export interface ApiArticleSummary {
  id: number;
  slug: string;
  title: string;
  excerpt?: string | null;
  featured_image?: string | null;
  featured_image_alt?: string | null;
  category_name?: string | null;
  category_slug?: string | null;
  author_name?: string | null;
  author_avatar?: string | null;
  tag_slugs?: string | null;
  published_at?: string | null;
  updated_at?: string | null;
  reading_time_minutes?: number;
  views?: number;
  priority?: string;
  is_live?: boolean | number | string;
}

export interface ApiArticle extends ApiArticleSummary {
  content: string;
  featured_image_caption?: string | null;
  image_source?: string | null;
  author_bio?: string | null;
  author_slug?: string;
  tags?: Array<{ id: number; name: string; slug: string }>;
  comments_enabled?: boolean | number | string;
  is_sponsored?: boolean | number | string;
  sponsor_name?: string | null;
  sponsor_disclosure?: string | null;
  seo_title?: string | null;
  seo_description?: string | null;
  seo_og_image?: string | null;
  robots_index?: boolean | number | string;
  robots_follow?: boolean | number | string;
  schema_type?: string | null;
  correction_note?: string | null;
  canonical_url?: string | null;
}

export interface ApiAdSlot {
  slot_key: string;
  provider?: string;
  google_client?: string | null;
  enabled?: boolean | number | string;
  label?: string;
  image_url?: string | null;
  target_url?: string | null;
  custom_html?: string | null;
  google_slot?: string | null;
  format?: string | null;
  gam_unit_path?: string | null;
  lazy_load?: boolean | number | string;
  is_active?: boolean | number | string;
  [key: string]: any;
}

/**
 * Browser API client used by the CMS and reader interactions.
 *
 * The public PHP API is intentionally kept behind one request helper so auth
 * headers, JSON parsing, and error handling stay consistent across panels.
 */
async function request<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${getApiBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`, {
    ...init,
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...(init.headers || {}),
    },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload?.message || payload?.error || `Request failed (${response.status})`);
  }
  return payload as T;
}

const endpointFor = (name: string) => {
  const aliases: Record<string, string> = {
    siteSettings: "/settings/public.php",
    categories: "/categories/list.php",
    tags: "/tags/list.php",
    articles: "/articles/list.php",
    articleById: "/articles/show.php",
    comments: "/comments/list.php",
    dashboard: "/admin/dashboard.php",
    me: "/auth/me.php",
    login: "/auth/login.php",
    logout: "/auth/logout.php",
    register: "/auth/register.php",
    subscribeNewsletter: "/newsletter/subscribe.php",
  };
  return aliases[name] || `/admin/${name}.php`;
};

const client = new Proxy<Record<string, any>>({} as Record<string, any>, {
  get(_target, property: string) {
    if (property === "absorbOAuthTokenFromHash") return () => false;
    if (property === "hasSessionToken") return () => false;
    return (payload?: unknown) => {
      const query = payload && typeof payload === "object" && !Array.isArray(payload)
        ? `?${new URLSearchParams(payload as Record<string, string>).toString()}`
        : "";
      return request(endpointFor(property) + query, {
        method: payload === undefined ? "GET" : "POST",
        ...(payload === undefined ? {} : { body: JSON.stringify(payload) }),
      });
    };
  },
});

export const hostingerApi = client;
export type HostingerApi = typeof hostingerApi;
export { request as apiRequest };
