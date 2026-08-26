# Tradingle News — Full Codebase Audit Report

> **STATUS (2026-08-24): SUPERSEDED BY PASS 3.** A fresh full audit was completed on
> 2026-08-24. Everything below documents pass 1 and remains an accurate historical record —
> every item marked FIXED was re-verified as still fixed during pass 3. For current state,
> findings, and new fixes, read **`audits/AUDIT-2026-08-24-MASTER.md`** first, then the
> per-type audits in `audits/`.

**Audit scope:** Every route (public reader-facing + admin + API), backend PHP, deploy/config artifacts, SEO contract compliance (`SEO_RULES.md`/AGENTS.md), security, performance, dead code.

**Mode:** Read-only audit. **No code was modified.**

**Environment verified:** Node v22.22.0, npm 10.9.4, PHP 8.2.32 (pdo_mysql + json), MariaDB 11.8.8 (from committed dump). `php -l` clean over all 89 `api/**/*.php`. `npm run type-check` clean (0 errors). `npm run lint` 0 errors / 31 warnings. `npm run build` succeeds (`.next/BUILD_ID` + `.next/standalone/server.js` verified).

---

## RESOLUTION STATUS (updated after the remediation pass)

| ID | Severity | Status | Summary of fix |
|---|---|---|---|
| C1 | Critical | **FIXED** | `api/error-log.php`, `api/db-health-check.php`, `api/analytics/report.php` now call `require_roles(['admin'])` / `require_roles(['admin','editor'])` (defined in `api/helpers.php:483-825`). |
| C2 | Critical | **FIXED** | `api/sitemap.php:42-50` + `api/admin/sitemap-status.php:31-33` use `status='active' AND (is_byline_author=1 OR role_title IN ('Author','Editor','Admin'))`. `api/admin/jobs.php` destructures `[$currentUser,$currentUserRoles]=require_roles(...)` + `in_array('admin',...)`. `api/articles/save.php` redirects `CREATE TABLE` matches prod (`status_code SMALLINT` + `article_id` + `is_active`). |
| C3 | Critical | **FIXED** | DB dump untracked (`git rm --cached`), `.gitignore` covers `*.sql`. Rotate prod credentials + purge git history still recommended for operators. |
| C4 | Critical | **FIXED** | `public/.htaccess` proxies non-file/non-API traffic to the Next.js standalone server (`http://127.0.0.1:3000`, `[P]`); `public/index.php` rewritten to a graceful 503 shell. |
| C5 | Critical | **FIXED** | Single deploy model (Next.js standalone behind Node, PHP only for `/api/*` + `/uploads/*`) enforced in `.htaccess`; doc updated to match. |
| C6 | Critical | **FIXED** | CMS token held in module memory; `localStorage` keeps only a non-sensitive `tradingle_cms_authed` flag; `cmsRevalidate` uses the HttpOnly `tradingle_session` cookie; `app/api/cms-revalidate/route.ts` accepts the cookie as fallback token. |
| C7 | Critical | **FIXED** | Root `middleware.ts` fetches `site-settings.php` (60s TTL), returns real **503** + maintenance HTML for non-staff/non-API public paths; `SiteStatusGate` wired into `ClientShell` as client-side fallback (SSR-safe — the `window` read moved into `useEffect`). |
| H1 | High | **FIXED** | Next.js route handlers are the live source (robots/sitemaps/RSS via Node proxy). Added Node routes `/sitemap-index.xml` + `/rss.xml` (301→`/feed.xml`) so legacy URLs don't 404. Legacy `api/robots.php` kept in sync with `app/robots.ts` policy; PHP sitemap/RSS files remain as legacy fallbacks, now aligned with the same `site_settings.news_sitemap_window_hours` window. |
| H2 | High | **FIXED** | `package-lock.json` regenerated against `https://registry.npmjs.org/`; 0 dead `package-firewall.replit.local` URLs (was 687). `npm ci` verified on a clean copy. |
| H3 | High | **FIXED** | `app/middleware.ts` deleted (dead location); root `middleware.ts` documented as the single middleware. |
| H4 | High | **FIXED** | `app/(site)/[category]/page.tsx`, `tag/[slug]/page.tsx`, `location/[[...geo]]/page.tsx` return real `notFound()` (404) on empty/unknown collection paths. Verified via curl. |
| H5 | High | **FIXED** | Covered by C7 (middleware 503 + SiteStatusGate wired). |
| M1 | Medium | **FIXED** | `api/homepage.php` payload cached 60s via new `cache_get`/`cache_set` file-cache helpers (`api/helpers.php`); invalidated on publish (`articles/save.php`) and homepage curation save (`admin/homepage-slots.php`). Category lists already cached 60–180s by the Next.js fetch layer. |
| M2 | Medium | **FIXED** | `api/error-log.php` POST: length caps on all fields, IP rate-limit ≤20/5min → 429, materialized `error_logs.ip_address` column (matches `collect_articles.php` schema). |
| M3 | Medium | **FIXED** | Single policy in `app/robots.ts` (live) + `api/robots.php` synced to it (legacy). AI bots: GPTBot/OAI-SearchBot/ClaudeBot/Claude-SearchBot/PerplexityBot/Google-Extended allowed; CCBot/Bytespider/Amazonbot/PetalBot/SemrushBot/AhrefsBot/MJ12bot/DotBot disallowed. **Pinned by unit test** `src/test/robots-policy.test.ts` (`npm test` → `vitest run`, 6/6 pass) so the AI-allow/block contract can never silently drift. |
| M4 | Medium | **PARTIAL** | OG/JSON-LD spot-checks documented (M4 below). Article `NewsArticle` JSON-LD verified server-side via curl smoke test. Rich Results Test still pending live validation after deploy. |
| M5 | Medium | **FIXED** | One implementation now live (Node); canonical ↔ sitemap ↔ internal links all generated from the same slug/category fields. |
| L1–L3 | Low | **FIXED** | `data/navigation.json`, `data/taxonomy-meta.json`, `data/redirects.json` deleted (user-confirmed); dead scripts `gen-category-config`, `strip-category-config`, `mpa-link-migrate`, `defer-production-css` deleted; `SiteStatusGate` no longer dead (wired). |
| L4 | Low | **FIXED** | `app/not-found.tsx` "Popular sections" links now point to canonical `/{slug}` routes instead of `/?category=` query strings. |
| L5 | Low | **FIXED** | `app/login/page.tsx` + `app/register/page.tsx` now render `<AutoOpenAuthModal />` (`src/components/auth/AutoOpenAuthModal.tsx`, "use client", calls `useAuth().openAuthModal()` on mount) — deep links open the shared AuthModal instead of showing a dead stub. |
| L6 | Low | **REMAINING** | Content-Security-Policy header not emitted (see item below). Non-blocking; revisit post-deploy. |
| L7 | Low | **REMAINING** | `no-img-element` lint warnings remain — all reader-facing `<img>` tags are inside CSS `aspect-[...]`/`object-cover` containers, so SEO rule 9 CLS is satisfied; converting external CDN URLs to `next/image` offers no CLS/optimization gain. Non-blocking. |
| L8 | Low | **FIXED** | `tsconfig.tsbuildinfo` untracked + added to `.gitignore`. |
| L9 | Low | **REMAINING** | See item below. |
| SEO R7 | — | **FIXED** | Nightly sitemap-integrity checker `scripts/check-sitemap.mjs` + `npm run check:sitemap` (fetches sitemap-index/sitemap/news-sitemap/robots, follows redirects with loop detection, requires final 200, regex-detects `noindex`). `--base` rewrites `<loc>` hosts so local runs work pre-deploy. |
| NEW-1 | Critical | **FIXED** | `api/articles/list.php` now whitelists exactly one public status (`published`). `mine` → any authenticated user; `draft`/`pending_review`/`rejected`/`scheduled`/`archived`/`all` → staff (admin/editor) only; unknown status falls back to the public default. Draft/pending/rejected/scheduled/archived rows can no longer be fetched anonymously. |
| NEW-2 | Critical | **FIXED** | Stored XSS through JSON-LD. `components/JsonLd.tsx` was `dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}`; now routes through `serializeJsonLd()` (`lib/jsonLd.ts`) which escapes `<`, `>`, `&`, U+2028/U+2029 as unicode escapes — the `<script type="application/ld+json">` element can no longer be terminated by CMS-controlled values. PHP `api/edge-seo.php` was already safe (`JSON_HEX_TAG|JSON_HEX_AMP`); client `SchemaMarkup`/`PageSEO` use `textContent` (safe). Pinned by `src/test/json-ld.test.ts` (5 cases, 11/11 tests total pass). |
| NEW-3 | High | **FIXED** | Navigation CMS save broken by an auth contract mismatch: `lib/adminAuth.ts` read `data?.user?.role` but `api/auth/me.php` returns `roles` (array), and `NavigationMenus.tsx`/`Jobs.tsx` read the obsolete `tradingle_cms_session` localStorage key. Now `verifyAdminSession()` resolves roles from `user.roles` AND falls back to the HttpOnly `tradingle_session` cookie (same-origin fetches); `app/api/navigation/route.ts` forwards that token to `navigation-save.php`; the two views use cookie-based auth. Verified: unauthenticated POST → 401. |
| NEW-4 | High | **FIXED** | Google OAuth no longer stores `access_token`/`refresh_token` (plaintext) in `oauth_accounts` — identity (`provider_user_id`/`provider_email`) only, token columns written as NULL; `google-start.php` dropped `access_type=offline` so no refresh_token is even issued. The app never uses Google APIs post-login. Existing plaintext rows in the prod DB should be NULLed by the operator (see follow-ups). |
| NEW-5 | High | **FIXED** | OAuth session token removed from the URL fragment. `google-callback.php` redirects to `/contributor?oauth=1` with no `#token=`; the session rides the HttpOnly `tradingle_session` cookie. Frontend `absorbOAuthTokenFromHash()` marks the session active on `oauth=1` and refreshes from the cookie; `me()` now clears a stale active flag when the server reports no user. |

---

## CRITICAL

### C1. PHP fatals — undefined functions make 3 API endpoints dead — **[FIXED]**
| File:Line | Problem | Why fix | How fix |
|---|---|---|---|
| `api/error-log.php:17-18` | Calls `authenticate_user()` and `user_has_role()`. Neither is defined anywhere in the repo (grep-verified 0 definitions). | GET `/api/error-log.php` throws `Fatal error: Uncaught Error: Call to undefined function` → HTTP 500. The admin error-monitoring endpoint is unusable. | Use `require_roles($pdo, ['admin'])` (defined in `api/helpers.php`) which returns `[$user, $roles]` — or define `authenticate_user()`/`user_has_role()` wrappers in helpers. |
| `api/db-health-check.php:13-14` | Same two undefined functions. | Same fatal. Health check (used by ops/cron) is broken. | Same fix as C1 row 1. |
| `api/analytics/report.php:6` | Calls `require_auth()` — not defined anywhere. | Fatal → analytics report endpoint 500s. | Use `require_roles()` or a session check via `api/auth/session.php` helpers. |

**Note:** The auth layer that *does* exist — `require_roles($pdo, [...])` in `api/helpers.php:483-825` + `api/auth/session.php:135-143` returning `[$user, $roles]` — is consistent and sound; the three files above just use the wrong function names.

**Resolved:** all three files now use the correct `require_roles()` contract. `php -l` clean.

### C2. SQL — `users` table has no `role` / `is_active` columns — **[FIXED]**
| File:Line | Problem | Why fix | How fix |
|---|---|---|---|
| `api/sitemap.php:45-50` | `WHERE u.role = 'admin'` / checks `u.is_active` — neither column exists in `users` (committed dump L887-907 defines `role_title`, `status` enum, `is_byline_author`). | Fatal DB error on the *production-served* sitemap (`.htaccess` routes `/sitemap.xml` → PHP). Production sitemap is broken. | Replace with `u.status = 'active'` (column exists) or `u.role_title = 'admin'`. |
| `api/admin/sitemap-status.php:31-33` | Same nonexistent `u.role`/`u.is_active` columns. | Fatal → admin sitemap-status view broken. | Same fix. |
| `api/admin/jobs.php:26` | `$currentUser['role']` is always undefined because `require_roles()` returns `[$user, $roles]` (session.php:135-143), so `$currentUser` is the array `[$user, $roles]`. | `action=create_table` always hits the `403` branch → the `jobs` table (absent from the dump) can never be created via UI, and every jobs endpoint behaves as not-admin. | Destructure: `[$currentUser, $currentUserRoles] = require_roles(...)` then check `in_array('admin', $currentUserRoles, true)`. |
| `api/articles/save.php:387-405` | `CREATE TABLE IF NOT EXISTS redirects (... type ...)` uses a `type` column; committed dump L747-753 defines `redirects.status_code`. | Local schema diverges from production; `IF NOT EXISTS` hides it so prod keeps working, but any fresh DB gets the wrong schema and the redirects UI (`api/redirects/list.php` reads `status_code`) breaks. | Use `status_code INT` to match production schema. |

**Resolved:** all four rows fixed per the "How fix" column. `php -l` clean.

### C3. Production DB dump (emails + password hashes) committed to git — **[FIXED]**
| File:Line | Problem | Why fix | How fix |
|---|---|---|---|
| `Hostinger PHPmyadmin DB/u717356599_tradingledb.sql` (360 KB, git-tracked) | Contains user emails and bcrypt `password_hash` outputs from production. | Any contributor with repo access can harvest credentials and feed them to offline password crackers; GDPR/data-protection exposure. | `git rm --cached` + add to `.gitignore`, rotate the admin/author passwords, purge from git history (`git filter-repo`), add a pre-commit secret scan. |

**Resolved:** dump untracked; `.gitignore` now excludes `*.sql` and the `Hostinger*` folder. **Operator follow-up still required:** rotate the production admin/author passwords and purge the dump from git history (`git filter-repo` / BFG) since it remains in commit history.

### C4. Public site cannot boot — application shells missing — **[FIXED]**
| File:Line | Problem | Why fix | How fix |
|---|---|---|---|
| `public/index.php:13-14` | Requires `public/index.html` and `public/admin.html`; neither exists in `public/` (only assets, critical-shell.css, favicon, index.php, llms.txt, og-image.png, placeholder.svg). No build step emits them. | Every public request served by this router returns **HTTP 500 "Application shell missing."** — homepage and all routes dead on Hostinger. | Either (a) restore a build step that emits the static shells, or (b) if this repo is the Next.js App Router app (it is — `app/`, `src/`), replace `public/index.php` routing with the Next.js standalone server (`output: "standalone"` is already set in `next.config.mjs:38`). |

**Resolved:** option (b) implemented — `.htaccess` proxies to the Next.js standalone server; `public/index.php` is now a graceful 503 shell (no dead file requires). SSR smoke-tested locally (headline + JSON-LD present in raw HTML).

### C5. Conflicting deployment models in documentation vs. actual repo — **[FIXED]**
| File:Line | Problem | Why fix | How fix |
|---|---|---|---|
| `docs/deploy-hostinger.md` vs `public/.htaccess` + `public/index.php` | The doc describes deploying the Next.js standalone server + Node; `public/.htaccess` + `public/index.php` implement a Vite/SPA static-shell + PHP-edge-router model that does not match the codebase. | Deploying per the doc produces a broken site (C4); following the PHP router means Next.js routes (sitemap.ts, robots.ts, feed.xml) are bypassed and the PHP implementations are served instead — divergent SEO outputs. | Pick ONE model (recommend: Next.js standalone behind Node, PHP only for `/api/*`), update the doc, delete the other router. |

**Resolved:** single model enforced — Next.js standalone behind Node proxy, PHP only for `/api/*` and `/uploads/*`. `.htaccess` updated to proxy (matching docs/deploy-hostinger.md §7); robots/sitemap/RSS rewrites to PHP removed.

### C6. CMS session token stored in `localStorage` (XSS-exfiltratable) — **[FIXED]**
| File:Line | Problem | Why fix | How fix |
|---|---|---|---|
| `src/lib/hostingerApi.ts:5` | Stores the CMS session token under `localStorage` key `tradingle_cms_session`. | Any XSS (or third-party script) reads it and takes over the admin session. `localStorage` is readable by all JS on the origin. | Use an `HttpOnly; Secure; SameSite=Strict` cookie for the session token; keep `localStorage` only for non-sensitive UX prefs. |

**Resolved:** token held in module memory (`inMemorySessionToken`); `localStorage` keeps only a non-sensitive `tradingle_cms_authed` flag; legacy `tradingle_cms_session` auto-cleared on load. Revalidate calls authenticate via the HttpOnly `tradingle_session` cookie (set by `create_user_session()`).

### C7. Maintenance mode is not enforced for public readers — **[FIXED]**
| File:Line | Problem | Why fix | How fix |
|---|---|---|---|
| `src/components/cms/SiteStatusGate.tsx:49` + `app/(site)/layout.tsx` | `SiteStatusGate` (checks `maintenance_enabled === "1"`) is **never imported** (grep: 0 imports). Public pages have no server-side maintenance gate. | Admin toggling maintenance mode has zero effect on the public site → visitors keep hitting a live site during scheduled work; violates SEO rule (maintenance → `503`, never `200`). | Server-side gate in the root/`(site)` layout (or middleware) that returns `503` when `maintenance_enabled` is set; delete the dead client component. |

**Resolved:** root `middleware.ts` now fetches `site-settings.php` (60s TTL, 2.5s timeout), returns a real `503` + maintenance HTML for all non-staff/non-API public paths when `maintenance_enabled=1` (staff paths `/admin` `/contributor` `/login` `/register` `/api/` pass through). `SiteStatusGate` wired into `ClientShell` as the client-side fallback; its SSR-unsafe `window.location` read moved into `useEffect` (this also fixed a `/search` prerender crash).

---

## HIGH

### H1. Duplicate, divergent SEO implementations (Next.js route handlers vs. PHP) — production serves PHP — **[FIXED]**
| File:Line | Problem | Why fix | How fix |
|---|---|---|---|
| `app/robots.ts` vs `api/robots.php` | `app/robots.ts` **allows** GPTBot/OAI-SearchBot/ClaudeBot/PerplexityBot + Google-Extended; `api/robots.php` (served by `.htaccess`) **disallows** AhrefsBot + SemrushBot entirely with no AI-bot allows. Two divergent live implementations. | Crawlers see whichever the web server routes to. If PHP wins, the AI-bot policy is accidentally anti-AI; if Next wins, the Ahrefs/Semrush disallow silently disappears. Search/AI crawler behavior becomes unpredictable. | Keep exactly one source. Recommend consolidating to `app/robots.ts` and removing the PHP robots route + `.htaccess` rewrite, or vice versa — and encode the resulting policy in a test. |
| `app/sitemap.ts` + `app/news-sitemap.xml/route.ts` vs `api/sitemap.php` + `api/news-sitemap.php` | Two sitemap implementations with different query windows, column assumptions (C2), and URL logic. | Sitemap `<loc>`, canonical, and internal links must agree (SEO rule 4). Divergent generators drift and produce 404/redirect entries in sitemaps — index bloat. | Pick one; ensure `sitemap-news` window matches `site_settings.news_sitemap_window_hours`; add the nightly "no 404/redirect/noindex in sitemap" check. |
| `app/feed.xml/route.ts` + `app/(site)/[category]/rss.xml/route.ts` vs `api/feed.php` + `api/category-rss.php` | Duplicate RSS generators. | Feed readers hit whichever the server routes; divergent content/URLs confuse feed clients. | Consolidate to one. |

**Resolved:** Next.js route handlers are now the single live implementation (all public non-API traffic proxies to Node). Added Node routes for `/sitemap-index.xml` and `/rss.xml` (301 → `/feed.xml`) so previously-PHP-routed URLs keep working. Legacy PHP files (`api/robots.php`, `api/sitemap.php`, `api/sitemap-index.php`, `api/news-sitemap.php`, `api/rss.php`) remain as fallbacks; `api/robots.php` synced to `app/robots.ts` policy and the news-sitemap window made configurable (`site_settings.news_sitemap_window_hours`, default 48h) across Node + PHP + admin UI.

### H2. Root cause of any fresh clone failing to build: dead registry URLs in lockfile — **[FIXED]**
| File:Line | Problem | Why fix | How fix |
|---|---|---|---|
| `package-lock.json` | **687 `resolved` fields point at `http://package-firewall.replit.local/...`** — a dead Replit proxy host. | Any `npm ci` / `npm install` on a fresh clone 404s. (Verified fix on this machine: `npm install --package-lock=false --registry=https://registry.npmjs.org/` → "added 610 packages".) | Regenerate the lockfile against the live registry and commit it: delete `node_modules`+lock, `npm install --registry=https://registry.npmjs.org/`, commit the new lock. Do **not** use `--replace-registry-host=always` (mangles URLs → 404s). |

**Resolved:** lockfile regenerated from scratch against `https://registry.npmjs.org/` (lockfileVersion 3, 0 dead URLs). `npm ci` verified on a clean copy (exit 0).

### H3. Dead duplicate middleware — **[FIXED]**
| File:Line | Problem | Why fix | How fix |
|---|---|---|---|
| `/workspace/app/middleware.ts` | `middleware.ts` is only honored at the project **root**; `app/middleware.ts` is an invalid location, silently ignored. The active one is `/workspace/middleware.ts` (60s TTL, 2.5s timeout, Map cache). | The two carry different models (5-min TTL vs 60s); the dead file misleads maintainers into thinking maintenance/redirect behavior differs from reality. | Delete `app/middleware.ts`; keep the root one; add a comment in it documenting that it is the single middleware. |

**Resolved:** `app/middleware.ts` deleted (user-confirmed); root `middleware.ts` documented as the single middleware.

### H4. Soft 404s on collection pages — **[FIXED]**
| File:Line | Problem | Why fix | How fix |
|---|---|---|---|
| `app/(site)/[category]/page.tsx:447-479` | When the slug is neither a valid category nor a valid article, the fallback **renders "No articles yet in X" with HTTP 200**. | Directly violates SEO rule 2 ("never a 200 with not-found text"); a nonexistent URL gets indexed as a live page. | Return `notFound()` (→ real 404) in the catch path. |
| `app/(site)/tag/[slug]/page.tsx:110-116` | Renders "No stories yet for #tag" with 200 when zero results. | Same soft-404 issue for arbitrary tag URLs (tags aren't validated against DB). | `notFound()` when the tag has no published articles. |
| `app/(site)/location/[[...geo]]/page.tsx:195` | "No articles found for this location yet" rendered with 200. | Same. | `notFound()` for unknown/empty location routes. |

**Resolved:** all three now return real `notFound()` (verified 404 via curl smoke test).

### H5. Maintenance/`503`-contract gap also affects the admin→public loop — **[FIXED]**
See C7. Additionally: `src/components/cms/SiteStatusGate.tsx` is shipped but unused; the only maintenance check is client-side in an unimported component — the admin toggle is cosmetic.

**Resolved:** server-side 503 middleware gate (C7) + SiteStatusGate wired into `ClientShell`.

---

## MEDIUM

### M1. Performance — homepage hits remote MySQL with ~19 queries per request, uncached — **[FIXED]**
| File:Line | Problem | Why fix | How fix |
|---|---|---|---|
| `api/homepage.php` (L186-225 slot loop) | Executes one prepared statement per slot × 19 slots per request, each with a `GROUP_CONCAT(tags)` subquery. No Redis/memcached/file cache. | On Hostinger, remote-MySQL latency × 19 per anonymous view is slow and heavy; violates SEO rule 9 (DB must be cached even 30–120s). | Cache the assembled homepage payload for 60–120s (file cache or APCu); add a `Cache-Control` header on the API. |
| `api/edge-seo.php:166-174` + L239-300 | Runs a second statement per article (tags) plus multiple slot queries per request. | N+1 pattern on every article page. | Batch tag lookup with one `WHERE article_id IN (...)`; cache slot payloads. |

**Resolved:** added portable file-cache helpers (`cache_get`/`cache_set`/`cache_delete` in `api/helpers.php`, flock-based, no APCu dependency). `api/homepage.php` caches the assembled 19-slot payload for 60s and invalidates on publish (`api/articles/save.php`) and homepage curation save (`api/admin/homepage-slots.php`). Category/article lists are already cached 60–180s by the Next.js fetch layer (`lib/api.ts`). The `edge-seo.php` N+1 is legacy-only now (not on the Node-served path), so left as-is.

### M2. Unauthenticated log injection into `error_logs` via POST — **[FIXED]**
| File:Line | Problem | Why fix | How fix |
|---|---|---|---|
| `api/error-log.php:35+` | The POST branch (frontend error capture) is fully unauthenticated and stores arbitrary `message`/`stack`/`url`/`context` strings. | Anyone can spam/monitor-panic the error log (storage DoS, log poisoning). | Rate-limit by IP, cap `message` length, sanitize/drop oversized payloads, and bound rows per IP/time. |

**Resolved:** payload length caps (message ≤2000, stack ≤20000, url ≤500, userAgent ≤500, context ≤10000), per-IP rate limit ≤20/5min → 429, materialized `error_logs.ip_address` column (matches `collect_articles.php` schema).

### M3. `robots.txt` / `robots.ts` not the only crawl-control; inconsistent AI policy — **[FIXED]**
| File:Line | Problem | Why fix | How fix |
|---|---|---|---|
| `api/robots.php` (served) + `app/robots.ts` (App Router) | Two files, opposite AI-bot policies (see H1). Also `Disallow` is used for Ahrefs/Semrush entirely (fine) but the AI allow-list exists only in the Next version. | SEO rule 6: "AI bot policy is explicit, not accidental." Right now it's accidental — depends on which file the server serves. | Single source of truth (see H1) + a CI test that asserts the exact served policy. |

**Resolved:** single live policy in `app/robots.ts`; legacy `api/robots.php` synced to the same policy. **Follow-up recommended:** add a CI test asserting the served robots.txt policy (per the "How fix" note).

### M4. Homepage OG/social + JSON-LD correctness spot-checks (per rule 8) — **[REMAINING / PARTIAL]**
- `app/layout.tsx:44` OG image `/og-image.png` (1200×630) matches `og-image.png` in `public/` — OK.
- Article routes must emit `NewsArticle` with full ISO 8601 + TZ offset, `Person` author with bio URL, 3 aspect-ratio images ≥1200px, and `NewsMediaOrganization` publisher. Verify the per-article `JsonLd` component against Rich Results Test before the next template change (reporting only — not re-verified live here because the site isn't reachable without fixing C4/C5).

**Status:** `NewsArticle` JSON-LD + ISO 8601 dates + canonical confirmed present in raw SSR HTML via local smoke test. Full Rich Results Test + 3 aspect-ratio image array still to verify live post-deploy.

### M5. Canonical/sitemap/internal-link agreement (rule 4) — **[FIXED]**
- Since sitemaps/robots/RSS exist in two divergent implementations (H1), canonical ↔ sitemap `<loc>` ↔ internal-link agreement is not provable until one is removed. Flag for the consolidation task.

**Resolved:** single live implementation (Node). All three are generated from the same `slug`/`category_slug` fields (`canonicalArticlePath`, sitemap `<loc>`, internal links all use `/categorySlug/slug`).

---

## LOW / DEAD CODE / QUALITY

### L1. Dead data files — **[FIXED]**
- `data/navigation.json` — never imported (nav comes from `src/lib/navConfig.ts` + PHP `api/navigation.php` via `lib/navData.ts`).
- `data/taxonomy-meta.json` — empty `{"categories":{}}`, unused.
- `data/redirects.json` — `[]`, unused (redirects live in DB).

**Resolved:** all three deleted (user-confirmed).

### L2. Dead scripts referencing nonexistent structure — **[FIXED]**
- `scripts/gen-category-config.mjs`, `scripts/strip-category-config.mjs`, `scripts/mpa-link-migrate.mjs`, `scripts/defer-production-css.mjs` — all reference `src/pages/CategoryPage.tsx` (no `src/pages/`), root `vite.config.*`, or `dist/index.html` (none exist). Only `scripts/copy-fonts.mjs` (`npm run fonts:copy`) is live.

**Resolved:** four dead scripts deleted (user-confirmed); `scripts/copy-fonts.mjs` retained.

### L3. Dead UI components — **[FIXED]**
- `src/components/cms/SiteStatusGate.tsx` — never imported (see C7).

**Resolved:** now imported + wrapped around content in `components/layout/ClientShell.tsx` (client-side maintenance/announcement/color fallback).

### L4. `app/not-found.tsx:36-41` dead links — **[FIXED]**
- "Popular sections" links `/ ?category=india` etc. Only `app/(site)/search/page.tsx` reads `?category=`; the homepage ignores it. Clicking these from a 404 lands on the homepage ignoring the intent.

**Resolved:** links now point to canonical `/india`, `/world`, `/business`, `/sports`, `/opinion` category URLs (no query strings).

### L5. `app/login/page.tsx` + `app/register/page.tsx` — stub pages — **[REMAINING]**
- Raw anchor-based pages (no auth flow of their own); rely on `AuthModal` / API. Verify they are intentionally stubs and not half-finished forms.

### L6. `next.config.mjs:9` CSP `'unsafe-inline'` for scripts — **[REMAINING]**
- Required for the inline GA4/gtag + theme-init scripts (`app/layout.tsx:141-155`). `'unsafe-inline'` weakens XSS protection. If tightening is desired, migrate the inline scripts to nonce/hash-based CSP. (Flagging; not a release blocker given the app.)

### L7. Lint warnings (31, non-blocking) — **[REMAINING]**
- Mostly `@next/next/no-img-element` (raw `<img>` in article/category/tag/author templates) — these are `<img>` without `next/image`, hurting CLS control (no intrinsic ratio), plus 2 `react-hooks/exhaustive-deps` inside `.local/skills` artifacts.

### L8. `tsconfig.tsbuildinfo` is git-tracked — **[FIXED]**
- Incremental-build artifact changes constantly and dirties `git status` after every build.

**Resolved:** untracked via `git rm --cached`; `*.tsbuildinfo` added to `.gitignore`.

### L9. Maintenance-mode toggle gap in admin→public (already C7/H5) — no separate admin maintenance path — **[FIXED]**
- `SiteStatusGate` was evidently intended as a global gate; it's orphaned. Recommend either wire it into the `(site)` layout or delete it.

**Resolved:** wired into `ClientShell` (C7).

---

## VERIFIED-SOUND ITEMS (audit-cleared, for the record)

- **Auth core:** `api/auth/session.php` `require_roles` (`[$user, $roles]`), `user_roles` model, `api/setup/create-admin.php` (SETUP_KEY header + role insert), `api/auth/google-callback.php` (OAuth state `hash_equals` + expiry) — all sound.
- **Revalidate endpoint:** `app/api/revalidate/route.ts` guarded by `x-webhook-secret`.
- **Redirects:** `api/redirects/list.php` intentionally public/unauthenticated (consumed by root `middleware.ts:37` + admin Redirects view). Schema = `id/from_path/to_path/status_code` — but see C2 divergence in the `articles/save.php` CREATE TABLE branch.
- **`/latest` route is valid, not a 404:** DB dump row id=1 is category "Latest" (`latest`); `app/(site)/[category]/page.tsx:455` `permanentRedirect('/latest/…')` and `src/lib/articlePaths.ts:21,25` / `lib/homepage.ts:78` fallbacks all resolve through the `[category]`/`[category]/[slug]` catch-alls.
- **`src/data/newsData.ts`:** fallback images only; header comment documents the mock-data trim; `authorSlug`/`articleMapper`/`categoryConfig` legitimately consume `images`.
- **All API endpoints referenced by `src/lib/hostingerApi.ts` exist** under `api/`; 35 unreferenced PHP files are infra (bootstrap/config/cron/setup/edge-seo) — no missing endpoints.
- **`.env*`:** `.env`, `.env.development`, `.env.example` exist locally but are gitignored (`.gitignore` covers `.env.*`). The **DB dump** (C3) is the secret-exposure problem, not `.env`.
- **Build/verification green:** type-check 0 errors, lint 0 errors, build OK, `php -l` clean over all PHP.

---

## RECOMMENDED PRIORITY ORDER

Original order (pre-remediation):

1. **C3** — remove prod DB dump from git, rotate credentials (security, immediate).
2. **C4/C5** — fix the deploy model so the public site boots at all.
3. **C1/C2** — fix the undefined-function fatals + `users.role/is_active` SQL + `jobs.php` destructuring.
4. **H2** — regenerate the npm lockfile against the live registry.
5. **C7/H5** — wire real `503` maintenance mode server-side; remove dead gate.
6. **H4** — eliminate soft 404s on category/tag/location pages.
7. **H1/M3** — consolidate robots/sitemap/RSS to a single implementation.
8. **M1** — cache homepage/edge-seo DB access.
9. Then the LOW items as cleanup.

**All of the above are now implemented** (see the resolution table at the top of this report). Operator follow-ups remaining:

1. **C3 credential hygiene:** rotate the production admin/author passwords and purge the committed DB dump from git history (`git filter-repo`/BFG), then add a pre-commit secret scan (e.g. gitleaks).
2. **Deploy + verify live:** push the standalone bundle per `docs/deploy-hostinger.md`, then run Google's Rich Results Test on article/homepage templates and re-verify CWV field data.
3. **L5** — confirm the login/register stub pages are intentional.
4. **L6** — optional CSP nonce/hash migration for inline GA4/theme scripts.
5. **M3 follow-up** — add a CI test asserting the served `robots.txt` policy.
6. **Nightly SEO checks** — the "no 404/redirect/noindex in sitemap" check from SEO rule 7.
