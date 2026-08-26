# Deploying Tradingle Next.js to Hostinger

This guide covers deploying the Next.js 15 App Router build (`output: 'standalone'`) to Hostinger's Node.js hosting alongside the existing PHP API.

> **Note (2026-08-24 audit):** The revalidation webhook described in §6 is already implemented
> in the codebase (`notify_nextjs_revalidate()` in `api/helpers.php`, centralized via
> `invalidate_article_cache()`); you only need to set `REVALIDATE_SECRET` + `NEXTJS_URL` in
> `api/.env`. Also verify after upload that `api/.htaccess` parses cleanly — Apache returns
> 500 for all of `/api/*` if it contains invalid directives (comments must start with `#`,
> never `<!-- -->`).

## Prerequisites

- Hostinger plan with Node.js support (**Node 22 LTS** recommended; minimum Node 20, which is EOL as of March 2026)
- PHP API already deployed at `public_html/api/`
- SSH access or hPanel File Manager
- Domain pointed to Hostinger

## 1. Build locally

```bash
npm install
npm run build
```

The standalone output is at `.next/standalone/`.

## 2. Prepare deployment bundle

Copy these to your deployment folder:

```
.next/standalone/          → entire folder
.next/static/              → into .next/standalone/.next/static/
public/                    → into .next/standalone/public/
.env.production            → into .next/standalone/.env.production
ecosystem.config.js        → optional, for PM2
```

## 3. Upload to Hostinger

1. SSH into Hostinger or use hPanel File Manager
2. Upload the standalone bundle to your Node.js app directory
3. Ensure `public/assets/` (fonts, images) is included

## 4. Configure Node.js in hPanel

1. Go to **Advanced → Node.js**
2. Set startup file to `server.js`
3. Set Node version to **22** (LTS) — Node 18 and 20 are EOL as of 2025/2026
4. Set environment variables from `.env.production`:
   - `NEXT_PUBLIC_API_BASE`
   - `NEXT_PUBLIC_SITE_URL`
   - `API_SECRET_KEY`
   - `REVALIDATE_SECRET`
   - `PORT=3000`
   - `HOSTNAME=0.0.0.0`

## 5. Start the application

```bash
cd /path/to/standalone
node server.js
# or with PM2:
pm2 start ecosystem.config.js
```

## 6. Wire PHP CMS publish webhook (CRITICAL)

Every publish, update, or delete in the PHP CMS **must** call the Next.js revalidation endpoint. Without this, the site falls back to timer-based ISR only (60–300s delay).

Add to your PHP `articles/save.php` and `articles/delete.php` (after successful DB write):

```php
function notify_nextjs_revalidate(array $payload): void {
    $secret = getenv('REVALIDATE_SECRET');
    $nextjs_url = getenv('NEXTJS_URL') ?: 'https://yourdomain.com';
    if (!$secret) return;

    $ch = curl_init("{$nextjs_url}/api/revalidate");
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_HTTPHEADER => [
            'Content-Type: application/json',
            "x-webhook-secret: {$secret}",
        ],
        CURLOPT_POSTFIELDS => json_encode($payload),
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 5,
    ]);
    curl_exec($ch);
    curl_close($ch);
}

// After publish/update:
notify_nextjs_revalidate([
    'event' => 'publish',
    'articleSlug' => $slug,
    'categorySlug' => $category_slug,
    'authorSlug' => $author_slug,
]);

// After delete:
notify_nextjs_revalidate([
    'event' => 'delete',
    'articleSlug' => $slug,
    'categorySlug' => $category_slug,
]);
```

Add to `api/.env`:
```
REVALIDATE_SECRET=your-shared-secret-here
NEXTJS_URL=https://yourdomain.com
```

## 7. Reverse proxy / Apache config

Point your domain's document root proxy to the Node.js app on port 3000, OR configure Apache `.htaccess` to proxy non-`/api/` traffic to Node:

```apache
RewriteEngine On
RewriteRule ^api/ - [L]
RewriteRule ^uploads/ - [L]
RewriteCond %{REQUEST_FILENAME} !-f
RewriteRule ^(.*)$ http://127.0.0.1:3000/$1 [P,L]
```

Keep `/api/`, `/uploads/`, and static assets served directly by Apache/PHP.

## 8. Verification checklist

### SSR check (MUST pass)
```bash
curl https://yourdomain.com/ | grep "<h1"
```
Must return the actual homepage headline — not an empty `<div id="root">`.

### Article SSR check
```bash
curl https://yourdomain.com/your-article-slug | grep "<h1"
```

### Freshness check (MUST pass)
1. Publish a test article edit in the CMS
2. Within 5–10 seconds, `curl` the article URL — content must reflect the edit
3. If it takes 60–300 seconds, the webhook is not wired correctly

### Webhook test
```bash
curl -X POST https://yourdomain.com/api/revalidate \
  -H "Content-Type: application/json" \
  -H "x-webhook-secret: YOUR_SECRET" \
  -d '{"articleSlug":"test-slug","categorySlug":"world","authorSlug":"john-doe"}'
```
Expected: `{"revalidated":true,"now":...}`

## 9. Sitemaps

Next.js serves:
- `/sitemap.xml` — dynamic sitemap (auto-generated)
- `/news-sitemap.xml` — Google News format (last 48h articles)
- `/robots.txt` — crawl rules

If Apache previously rewrote these to PHP, remove those rewrites or point them to the Node.js proxy.

## 10. Troubleshooting

| Symptom | Fix |
|---------|-----|
| Empty `<div id="root">` | You're serving the old Vite build, not Next.js |
| 502 on all pages | Node process not running; check `server.js` path |
| Stale content after publish | Webhook not calling `/api/revalidate` |
| API errors | Check `NEXT_PUBLIC_API_BASE` points to live PHP API |
| Images broken | Add image hostnames to `next.config.ts` `remotePatterns` |
