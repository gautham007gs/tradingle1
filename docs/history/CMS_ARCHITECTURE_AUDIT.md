# Tradingle News — CMS Architecture Audit & Edge-Case Analysis

> **STATUS (2026-08-24): MOST RECOMMENDATIONS NOW IMPLEMENTED.** Re-verified during the
> 2026-08-24 audit pass (see `audits/AUDIT-2026-08-24-BACKEND-PHP.md`): `cron_health`
> heartbeat table + dead-man's-switch ✔ implemented; `cache_invalidation_log` +
> outcome logging in `notify_nextjs_revalidate()` ✔ implemented; revision `content_hash`
> dedupe ✔ implemented; drafts autosave table ✔ implemented (`api/drafts_save.php` /
> `drafts_load.php`, pruned after 30 days); document locking with UTC-safe expiry +
> HTTP 423 enforcement server-side ✔ implemented. The analysis below is retained as the
> design rationale behind those features.

**Stack analyzed (actual, not hypothetical):**
- Frontend: Next.js 14 (App Router, SSR/ISR) + React 18 + TypeScript
- Backend: PHP (procedural, hosted on Hostinger) at `tradingle.com/api`
- Database: MySQL (InnoDB), no ORM — raw PDO
- Roles: `admin`, `editor`, `author`, `contributor` (+ `reader`)
- Scheduling: Hostinger cron hitting `api/cron/publish-scheduled.php`
- Cache: Next.js ISR, invalidated via `notify_nextjs_revalidate()` → `/api/revalidate` webhook

This audit is grounded in your live schema (`Hostinger PHPmyadmin/u717356599_tradingledb.sql`) and code (`api/articles/*`, `api/helpers.php`, `api/cron/*`). Every recommendation below states **what you already have**, **what's missing or risky**, and **what to build**.

---

## 1. System Database Schema Design

### 1.1 What you already have (verified in your dump)
- `articles` — rich single-table model with SEO, flags, `content_blocks` (currently unused/NULL everywhere), lock columns (`lock_held_by`, `lock_expires_at`) added ad-hoc via `ALTER TABLE ... ADD COLUMN IF NOT EXISTS`.
- `article_revisions` — **full-row snapshots** (title/excerpt/content/status) per save, no diffing.
- `categories` — has `parent_id` for hierarchy, but **every row currently has `parent_id = NULL`** — hierarchy is schema-ready but not populated/used.
- `tags` / `article_tags` — flat many-to-many, **no sanitation constraints** (e.g., tag `"Entertainment"` exists alongside category `"Entertainment"`; no case-fold uniqueness).
- `media` — has `file_hash` (good, dedup-ready) but nothing enforces it; no `usage_count` or reference tracking, so there's no way to know if a media row is orphaned.
- `redirects` — minimal (`from_path`, `to_path`, `status_code`), unique on `from_path` (good — prevents redirect loops from duplicate rows), but no `article_id` FK, no chain resolution, no expiry.
- `user_sessions` — session-based auth already correct.
- No `draft_scratchpad`/autosave table, no revision **diff** storage, no `menus` table, no `cache_invalidation_log`.

### 1.2 Recommended schema additions (additive — no breaking changes to existing tables)

```sql
-- ── Autosave scratchpad (separate from durable revisions) ─────────────
CREATE TABLE article_drafts (
  article_id     BIGINT UNSIGNED NOT NULL,
  user_id        BIGINT UNSIGNED NOT NULL,
  draft_json     JSON NOT NULL,          -- {title, excerpt, content, content_blocks, ...}
  updated_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (article_id, user_id)      -- one live scratchpad per editor per article
) ENGINE=InnoDB;
-- One row per (article, user). Overwritten in place on every autosave tick — zero row growth.
-- Promoted into `articles` + a real `article_revisions` row only on explicit Save/Publish.

-- ── Revision deltas instead of full-content duplication ───────────────
ALTER TABLE article_revisions
  ADD COLUMN diff_json    JSON     NULL AFTER content,   -- jsondiffpatch-style patch vs previous revision
  ADD COLUMN content_hash CHAR(64) NULL AFTER diff_json;  -- sha256, dedupe identical saves
-- Keep `content` on revision #1 and every Nth (e.g. every 20th, or every publish) as a full "keyframe".
-- All revisions in between store only diff_json. Restore = replay diffs from nearest keyframe.
-- This is the single biggest schema risk today: article_revisions duplicates full HTML on every
-- autosave-triggered write, which will bloat a `longtext` column fast on a high-frequency editor.

-- ── Category tree materialization (parent_id already exists — add closure table for fast lookups) ──
CREATE TABLE category_paths (
  category_id     BIGINT UNSIGNED NOT NULL,
  ancestor_id     BIGINT UNSIGNED NOT NULL,
  depth           SMALLINT UNSIGNED NOT NULL,
  PRIMARY KEY (category_id, ancestor_id)
) ENGINE=InnoDB;
-- Rebuilt (or incrementally updated) whenever a category is reparented. Gives O(1) breadcrumb
-- and "all descendant articles" queries without recursive CTEs on every page render.

-- ── Tag canonicalization ────────────────────────────────────────────────
ALTER TABLE tags
  ADD UNIQUE KEY uniq_slug (slug),                 -- currently NOT unique — duplicates are possible today
  ADD COLUMN canonical_tag_id BIGINT UNSIGNED NULL, -- if set, this tag is an alias merged into another
  ADD FOREIGN KEY (canonical_tag_id) REFERENCES tags(id);

-- ── Media reference counting (prevents orphaned S3/Hostinger storage) ──
CREATE TABLE media_usage (
  media_id     BIGINT UNSIGNED NOT NULL,
  article_id   BIGINT UNSIGNED NOT NULL,
  field        VARCHAR(40) NOT NULL,   -- 'featured_image' | 'inline_body' | 'og_image'
  PRIMARY KEY (media_id, article_id, field)
) ENGINE=InnoDB;
-- Populated/diffed on every article save by scanning content_blocks/content for media URLs.
-- Deletion job only unlinks storage when a media_id has zero remaining rows here.

-- ── Redirect chain safety ───────────────────────────────────────────────
ALTER TABLE redirects
  ADD COLUMN article_id BIGINT UNSIGNED NULL,
  ADD FOREIGN KEY (article_id) REFERENCES articles(id) ON DELETE CASCADE;
-- FK ensures redirects don't outlive a hard-deleted article and lets you resolve
-- "all historical slugs for article X" in one query instead of a LIKE scan.

-- ── Menus (currently derived ad-hoc from categoryConfig — no DB table) ──
CREATE TABLE nav_menus (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  label         VARCHAR(100) NOT NULL,
  category_id   BIGINT UNSIGNED NULL,
  parent_menu_id BIGINT UNSIGNED NULL,
  sort_order    INT NOT NULL DEFAULT 0,
  is_visible    TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB;

-- ── Cache invalidation audit trail ──────────────────────────────────────
CREATE TABLE cache_invalidation_log (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  event       VARCHAR(40) NOT NULL,     -- 'publish' | 'update' | 'delete' | 'archive'
  target      VARCHAR(255) NOT NULL,    -- path or tag revalidated
  status      ENUM('sent','failed','retried') NOT NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;
-- `notify_nextjs_revalidate()` today is fire-and-forget with no logging — if the webhook silently
-- fails, stale pages persist indefinitely with zero visibility. This table closes that blind spot.
```

---

## 2. Core Backend Workflow Pseudocode

### 2.1 Collaborative Session Locking (upgrading your existing heartbeat lock)

Your current `lock.php`/`locks.php` already implement a correct **atomic UPDATE-based lock** (no WebSocket needed — a 90s heartbeat lease is simpler and more resilient to flaky connections than a stateful socket). The one gap: **the frontend must actually call it on an interval AND on unload**, or a closed tab leaves a phantom lock for up to 90s (acceptable) but with no early release (avoidable).

```
ON editor opens ArticleEditor for article X:
    POST /api/articles/lock.php  { article_id: X }
    IF response.locked == false AND held_by != me:
        show read-only banner "Being edited by {held_by}, expires {expires_at}"
        poll GET /api/articles/locks.php every 5s to detect release
    ELSE:
        start heartbeat: every 30s → POST /api/articles/lock.php (renews lease)
        on beforeunload / route change away:
            navigator.sendBeacon-style fire-and-forget DELETE /api/articles/lock.php
        on visibilitychange -> hidden for >60s:
            pause heartbeat (let lease expire naturally rather than fight false positives)

SERVER (lock.php) — already correct:
    UPDATE articles SET lock_held_by=me, lock_expires_at=NOW()+90s
    WHERE id=X AND (lock_held_by IS NULL OR lock_held_by=me OR lock_expires_at < NOW())
    -- atomic: this single UPDATE is the mutex. No separate SELECT-then-UPDATE race.
```

**Field-level lock upgrade (optional, not yet built):** if two co-authors legitimately need to edit different fields (e.g. one on SEO, one on body) simultaneously, the current design locks the *whole article*. To allow field-level concurrency without WebSockets, add a `locked_fields JSON` column and require the client to declare which panel it's editing; merge on save only if field-sets don't intersect.

### 2.2 Slug Collision Resolution (your `slugify_php` + save.php logic, formalized)

```
FUNCTION resolve_slug(title, article_id_being_saved):
    base = slugify_php(title)                     -- lowercase, non-alnum -> '-', trimmed
    candidate = base
    attempt = 1
    LOOP:
        existing = SELECT id FROM articles WHERE slug = candidate
                   AND id != article_id_being_saved   -- exclude self on re-save
                   FOR UPDATE                          -- prevent two simultaneous creates picking same slug
        IF existing is NULL:
            RETURN candidate
        attempt += 1
        candidate = base + '-' + attempt              -- deterministic: market-crashes-today-2, -3...
        IF attempt > 50:
            candidate = base + '-' + short_hash(title + now())   -- circuit breaker, never loop forever
            RETURN candidate
```
Key correctness point already present in your code: the collision check must run **inside the same transaction** as the INSERT/UPDATE (wrap in `SELECT ... FOR UPDATE` or a unique index + retry-on-duplicate) — otherwise two publishers submitting "Market Crashes Today" in the same millisecond both pass the check and violate slug uniqueness on INSERT. Recommend adding `UNIQUE KEY (slug)` to `articles` (currently **not present** in your dump — only `PRIMARY KEY (id)` — meaning duplicate slugs are not actually blocked at the DB layer today and rely entirely on application logic).

### 2.3 301 Redirect Automation (your `save.php:281` logic, formalized)

```
ON saving an article that is already status='published':
    old = SELECT slug, category_id FROM articles WHERE id = article_id
    IF old.slug != new.slug OR old.category_id != new.category_id:
        old_path = build_permalink(old.category_id, old.slug)   -- primary-category-based canonical path
        new_path = build_permalink(new.category_id, new.slug)
        IF old_path != new_path:
            -- Chain resolution: if old_path is ITSELF a target of an earlier redirect, repoint that one too
            UPDATE redirects SET to_path = new_path WHERE to_path = old_path
            INSERT INTO redirects (from_path, to_path, status_code, article_id)
                VALUES (old_path, new_path, 301, article_id)
                ON DUPLICATE KEY UPDATE to_path = new_path   -- from_path is UNIQUE; re-editing same slug twice updates in place
    notify_nextjs_revalidate({ event: 'update', old_path, new_path })
```
Critical edge case your current code should guard against: **never insert a redirect where `from_path == new_path`** (a no-op loop) and **never let `to_path` point back into an existing redirect chain** (A→B, then B→C must collapse to A→C, not create a 2-hop chain — Next.js middleware would otherwise issue two 301s per request).

---

## 3. Critical Architectural Blindspots

Ranked by how directly they map to what's in your live schema today:

1. **`articles.slug` has no UNIQUE constraint.** Your collision-avoidance logic is entirely application-level. Under concurrent publishing (two cron-scheduled posts, or two editors publishing simultaneously), this is the one gap that can produce silently broken canonical URLs. This should be fixed with a real unique index, not just app logic.

2. **Revisions duplicate full HTML content on every save, forever.** `article_revisions.content` is `longtext` and every autosave-driven write inserts a full copy (visible in your dump: article #1 has 7 near-identical full-body revisions from one editing session). At scale this is your fastest-growing table and the most expensive to query/restore from. No autosave debounce table exists to absorb high-frequency saves before they become permanent revisions.

3. **Category hierarchy exists in schema but is unused (`parent_id` is NULL everywhere).** Any breadcrumb/parent-mapping logic you build today has zero real data to walk. This isn't a bug, but it means "inheritance" work has to ship data-migration alongside code — categories need to be reparented deliberately, and every consumer (breadcrumbs, sitemap, related-articles) needs to treat `parent_id IS NULL` as "top-level," not "broken."

4. **Tags have no case/duplicate normalization at the DB layer.** `slugify_php` is applied, but nothing stops `"AI"`, `"ai"`, and `"Artificial Intelligence"` from becoming three separate tag rows with three different slugs (`ai`, `ai` again if not unique-checked, `artificial-intelligence`). There's no unique constraint on `tags.slug` today, so even exact-duplicate slugs aren't prevented at the DB.

5. **No orphan-detection for media.** `media.file_hash` exists (good foundation for dedup) but nothing computes or enforces it, and there's no usage-reference table. Deleting an article currently has no defined behavior for its `featured_image` row in `media` — you cannot safely answer "is this image used elsewhere" without a full-text scan of every article's `content`.

6. **Cache invalidation is fire-and-forget with no retry/logging.** `notify_nextjs_revalidate()` is a best-effort `curl` call with no persisted record of success/failure. If the Next.js server is mid-deploy or the webhook 500s, the failure is invisible — readers see stale pages with no alert. There's also no debounce/coalescing: bulk operations (e.g. bulk-archiving 20 articles) will fire 20 individual revalidation webhooks in a tight loop.

7. **The scheduled-publish cron has good row-locking (`FOR UPDATE`) but no dead-man's-switch.** If the Hostinger cron itself stops firing (quota exceeded, host maintenance, PHP fatal error before the `FOR UPDATE` block), scheduled articles just silently never publish — there's no monitoring table recording "last successful cron run" to alert on.

8. **State machine self-approval is enforced by role list, not by row-level ownership check.** `save.php` restricts contributors to `draft`/`pending_review`, but the deeper enterprise-CMS rule — "an author cannot approve/publish *their own* article even if they hold the `author` role that is normally allowed to publish" — needs an explicit `reviewed_by != author_id` check if your editorial policy requires two-person review. Worth confirming this is actually a requirement before building it, since your `author` role today is self-publishing by design.

---

## 4. The QA Edge-Case Checklist

**Concurrency / Locking**
- [ ] Two browser tabs, same user, same article — does the second tab's heartbeat correctly renew (not fight) the first tab's lock?
- [ ] Editor A holds the lock, closes laptop (no `beforeunload` fires) — does Editor B get access within 90s, not indefinitely blocked?
- [ ] Admin force-unlocks an article B is actively typing in — does B's next save get a conflict error instead of silently overwriting admin's newer version?

**Slugs & Redirects**
- [ ] Publish two drafts with identical titles within the same second — do both get unique slugs with no duplicate-key crash?
- [ ] Change a published article's slug twice in a row (A→B→C) — does the redirect table end up with `A→C` and `B→C` (not `A→B` and `B→C`, which would double-hop)?
- [ ] Rename a category that 500 published articles belong to — do all 500 permalinks 301 correctly, or does this require a bulk job that could time out mid-run?
- [ ] Re-publish an article back to its *original* slug after a rename — does the system detect `from_path == to_path` and skip creating a self-redirect loop?

**Revisions / Autosave**
- [ ] Rapid-fire typing for 5 minutes — does autosave coalesce into the scratchpad table without creating 5 minutes' worth of permanent revision rows?
- [ ] Roll back to a revision from 3 saves ago — does the restored content match exactly (byte-for-byte), including inline images and formatting?
- [ ] Two co-authors both "restore to revision #4" within a second of each other — does the second restore fail cleanly or silently discard the first?

**Scheduling**
- [ ] Kill the cron process mid-run (simulate host outage) — do partially-processed articles end up stuck in `scheduled` with a past `scheduled_at`, and does a health check catch this within N minutes?
- [ ] Schedule an article for a time that has already passed (clock skew or user error) — does it publish immediately on next cron tick, or get silently skipped?
- [ ] Two cron invocations overlap (retry storm) — does `SELECT ... FOR UPDATE` correctly prevent double-publish side effects (e.g., double revalidation, double notification emails)?

**Taxonomy**
- [ ] Add tags `"AI"`, `"ai "` (trailing space), `"A.I."` — do they collapse to one canonical tag or fragment into three?
- [ ] Delete a category that still has 50 published articles assigned — are articles reassigned to a fallback category, or does the delete get blocked?
- [ ] Nest a category three levels deep, then move its parent elsewhere — do breadcrumbs and the sitemap update for every descendant, or only the directly-touched category?

**Media**
- [ ] Delete an article whose featured image is also embedded inline in two other published articles — does the image survive on disk and stay servable on those other articles?
- [ ] Upload the exact same image file twice — does `file_hash` prevent a duplicate storage object, or silently double storage cost?

**RBAC / Security**
- [ ] Contributor crafts a raw `PATCH` request setting `status: 'published'` directly against the API (bypassing the UI) — does the server reject it based on role, independent of what the UI would have allowed?
- [ ] Journalist A requests Journalist B's *draft* (unpublished) article by ID directly via the API — confirm a 403, not a 404-that-leaks-existence vs a real 404.
- [ ] Session cookie replayed after the user's role is downgraded (e.g., editor→contributor) mid-session — does the next privileged action re-check the *current* role from DB, or trust a stale cached role in the token?

**Cache**
- [ ] Bulk-archive 30 articles in one admin action — does this trigger one coalesced revalidation sweep, or 30 sequential webhook calls that could overwhelm the Next.js revalidate endpoint?
- [ ] Revalidation webhook returns a 500 — is the failure retried/logged, or does the page silently stay stale with no operator alert?
- [ ] Homepage lists an article that gets archived seconds later — does the homepage ISR cache reflect the archive within the SLA you actually need (seconds vs. minutes)?

---

### Priority order if you want to act on this incrementally
1. Add `UNIQUE KEY` on `articles.slug` and `tags.slug` (cheap, closes a real data-integrity gap).
2. Split autosave into the `article_drafts` scratchpad table before it's built into more editor UI (prevents the revision-bloat problem from getting worse).
3. Add `cache_invalidation_log` + retry-on-failure to `notify_nextjs_revalidate()` (cheap, gives you visibility you currently have zero of).
4. Cron dead-man's-switch (a `last_run_at` heartbeat row + an alert if it's stale) — protects your entire scheduling promise.
5. Category hierarchy population + `category_paths` — only once you're ready to actually use nested categories in navigation/breadcrumbs.
