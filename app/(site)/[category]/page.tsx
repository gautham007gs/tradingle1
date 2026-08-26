import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import Link from "next/link";
import {
  fetchAllCategorySlugs,
  fetchArticles,
  fetchArticle,
  fetchCategory,
  NotFoundError,
} from "../../../lib/api";
import { summaryToStory, formatArticleTime } from "../../../lib/homepage";
import { absoluteUrl } from "../../../lib/site";
import { buildCollectionPageJsonLd } from "../../../lib/seo";
import { articlePath } from "@/lib/articlePaths";
import JsonLd from "../../../components/JsonLd";
import LoadMoreButton from "../../../components/LoadMoreButton";
import AdSpace from "@/components/news/AdSpace";

export const revalidate = 180;
export const dynamicParams = true;

const RESERVED_SLUGS = new Set([
  "about", "contact", "privacy", "terms", "advertise", "search",
  "saved", "admin", "contributor", "login", "register", "category",
  "author", "tag", "api", "write-for-us", "editors-picks", "refer-earn",
  "cookies", "editorial-policy", "corrections-policy", "editorial-standards",
  "corrections", "rss", "location", "archive", "ownership",
  "live", "markets", "weather", "investigations", "special-reports",
  "opinion", "video", "videos", "podcasts", "photos", "stories",
  "recommends", "deals", "community", "topic", "company", "person",
  "careers", "press", "newsletters", "subscribe", "legal", "games",
  "edition", "dashboard", "account",
]);

// Major editorial categories that keep the existing featured-card layout.
// All other categories use the India Today-style list layout.
const MAJOR_CATEGORIES = new Set([
  "india", "world", "business", "sports", "politics", "opinion",
  "technology", "tech", "entertainment", "cities", "science", "ai",
]);

type PageProps = { params: Promise<{ category: string }> };

export async function generateStaticParams() {
  try {
    const slugs = await fetchAllCategorySlugs();
    return slugs.filter((s) => !RESERVED_SLUGS.has(s)).map((category) => ({ category }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { category } = await params;
  if (RESERVED_SLUGS.has(category)) return {};
  try {
    const cat = await fetchCategory(category);
    const canonicalUrl = absoluteUrl(`/${category}`);
    const description = cat.description || `Latest ${cat.name} news, analysis, and updates from Tradingle.`;
    return {
      title: `${cat.name} News | Tradingle`,
      description,
      alternates: {
        canonical: canonicalUrl,
        // Declare category RSS feed so browsers/feed readers auto-discover it
        types: {
          "application/rss+xml": absoluteUrl(`/${category}/rss.xml`),
        },
      },
      openGraph: {
        title: `${cat.name} News | Tradingle`,
        description,
        url: canonicalUrl,
        type: "website",
        siteName: "Tradingle",
        locale: "en_IN",
        images: [{ url: absoluteUrl("/og-image.png"), width: 1200, height: 630, alt: `${cat.name} News` }],
      },
      twitter: {
        card: "summary_large_image",
        site: "@tradingle",
        title: `${cat.name} News | Tradingle`,
        description,
        images: [absoluteUrl("/og-image.png")],
      },
    };
  } catch {
    return { title: "Page Not Found", robots: { index: false } };
  }
}

export default async function CategoryOrRedirectPage({ params }: PageProps) {
  const { category } = await params;
  if (RESERVED_SLUGS.has(category)) notFound();

  try {
    const [cat, articlesResult] = await Promise.all([
      fetchCategory(category),
      fetchArticles({ category, limit: 20, offset: 0 }),
    ]);
    const { items, nextCursor } = articlesResult;
    const stories = items.map(summaryToStory);
    const canonicalPath = `/${category}`;

    const [featured, ...rest] = stories;
    const gridStories = rest.slice(0, 3);
    const listStories = rest.slice(3);
    const sidebarStories = stories.slice(0, 6);
    const isMajor = MAJOR_CATEGORIES.has(category);

    /* ── India Today-style layout for non-major categories ───── */
    if (!isMajor) {
      return (
        <main className="it-page-root">
          <JsonLd data={buildCollectionPageJsonLd({ name: `${cat.name} News`, url: canonicalPath, description: cat.description })} />

          {/* Full-width solid-colour header */}
          <div className="it-header-band">
            <div className="trd-container">
              <nav aria-label="Breadcrumb" className="it-breadcrumb">
                <Link href="/">Home</Link>
                <span aria-hidden="true">/</span>
                <span>{cat.name}</span>
              </nav>
              <h1 className="it-header-title">{cat.name.toUpperCase()}</h1>
              {cat.description && (
                <p className="it-header-sub">{cat.description}</p>
              )}
            </div>
          </div>

          {/* Leaderboard ad */}
          <div className="trd-container">
            <div className="it-leaderboard">
              <AdSpace slotKey="cat_other_leaderboard" height={90} label="Advertisement" />
            </div>
          </div>

          {/* Content */}
          <div className="trd-container">
            {stories.length === 0 ? (
              <div className="tag-empty-state">
                <div className="tag-empty-icon" aria-hidden="true">📂</div>
                <h2 className="tag-empty-title">No articles yet in {cat.name}</h2>
                <p className="tag-empty-desc">Our team is working on the latest coverage. Check back soon.</p>
                <Link href="/" className="tag-empty-link">← Back to Home</Link>
              </div>
            ) : (
              <div className="it-layout">
                {/* Main article list */}
                <div className="it-main">
                  <div className="it-section-heading-row">
                    <h2 className="it-section-heading">Latest in {cat.name}</h2>
                  </div>
                  <div className="it-rows">
                    {stories.map((story, i) => (
                      <article key={story.slug}>
                        <Link href={articlePath(story)} className="it-row-link group">
                          <div className="it-row">
                            <div className="it-row-body">
                              {story.category && (
                                <span className="it-row-chip">{story.category}</span>
                              )}
                              <h3 className="it-row-title group-hover:text-primary transition-colors">
                                {story.title}
                              </h3>
                              {story.excerpt && (
                                <p className="it-row-excerpt">{story.excerpt}</p>
                              )}
                              <p className="it-row-meta">
                                {story.author && <span>{story.author}</span>}
                                {story.author && <span className="cat-meta-dot">·</span>}
                                <time>{formatArticleTime(story.publishedAt)}</time>
                              </p>
                            </div>
                            {story.image && (
                              <div className="it-row-image-wrap">
                                <img
                                  src={story.image}
                                  alt={story.title}
                                  className="it-row-image"
                                  width={180}
                                  height={120}
                                  loading={i === 0 ? "eager" : "lazy"}
                                />
                              </div>
                            )}
                          </div>
                        </Link>
                        {(i + 1) % 6 === 0 && i < stories.length - 1 && (
                          <div className="it-divider-ad">
                            <AdSpace slotKey={`cat_other_mid_${i}`} height={90} label="Advertisement" />
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                  <LoadMoreButton categorySlug={category} initialCursor={nextCursor} />
                </div>

                {/* Sidebar */}
                <aside className="it-sidebar" aria-label="Sidebar">
                  <div className="it-sidebar-sticky">
                    <div className="it-sidebar-ad-block">
                      <AdSpace slotKey="cat_other_sidebar_1" height={250} label="Advertisement" />
                    </div>

                    {sidebarStories.length > 0 && (
                      <div className="it-sidebar-stories">
                        <h4 className="it-sidebar-heading">Latest in {cat.name}</h4>
                        <ul className="it-sidebar-list">
                          {sidebarStories.map((story) => (
                            <li key={story.slug} className="it-sidebar-item">
                              <Link href={articlePath(story)} className="it-sidebar-story group">
                                {story.image && (
                                  <div className="it-sidebar-story-thumb-wrap">
                                    <img
                                      src={story.image}
                                      alt={story.title}
                                      className="it-sidebar-story-thumb"
                                      width={80}
                                      height={54}
                                      loading="lazy"
                                    />
                                  </div>
                                )}
                                <div className="it-sidebar-story-body">
                                  {story.category && (
                                    <span className="it-sidebar-story-chip">{story.category}</span>
                                  )}
                                  <p className="it-sidebar-story-title group-hover:text-primary transition-colors">
                                    {story.title}
                                  </p>
                                </div>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="it-sidebar-ad-block">
                      <AdSpace slotKey="cat_other_sidebar_2" height={250} label="Advertisement" />
                    </div>
                  </div>
                </aside>
              </div>
            )}
          </div>
        </main>
      );
    }

    /* ── Existing editorial layout for major categories ─────── */
    return (
      <main className="category-page-root">
        <JsonLd data={buildCollectionPageJsonLd({ name: `${cat.name} News`, url: canonicalPath, description: cat.description })} />

        {/* ── Category Header ─────────────────────────────────────── */}
        <div className="cat-header-band">
          <div className="trd-container">
            <nav aria-label="Breadcrumb" className="cat-breadcrumb">
              <Link href="/">Home</Link>
              <span aria-hidden="true">/</span>
              <span>{cat.name}</span>
            </nav>
            <div className="cat-header-row">
              <h1 className="cat-header-title">{cat.name}</h1>
              {stories.length > 0 && (
                <span className="cat-header-count">{stories.length}+ stories</span>
              )}
            </div>
            {cat.description && (
              <p className="cat-header-desc">{cat.description}</p>
            )}
          </div>
        </div>

        <div className="trd-container">
          <div className="cat-layout">
            {/* ── Main Column ──────────────────────────────────────── */}
            <div className="cat-main">

              {/* Featured lead story */}
              {featured && (
                <section className="cat-featured-section" aria-label="Featured article">
                  <Link href={articlePath(featured)} className="cat-featured-card group">
                    {featured.image && (
                      <div className="cat-featured-image-wrap">
                        <img
                          src={featured.image}
                          alt={featured.title}
                          className="cat-featured-img"
                          width={640}
                          height={360}
                          loading="eager"
                        />
                        {featured.category && (
                          <span className="cat-featured-chip">{featured.category}</span>
                        )}
                      </div>
                    )}
                    <div className="cat-featured-body">
                      <h2 className="cat-featured-title group-hover:text-primary transition-colors">
                        {featured.title}
                      </h2>
                      {featured.excerpt && (
                        <p className="cat-featured-excerpt">{featured.excerpt}</p>
                      )}
                      <p className="cat-featured-meta">
                        {featured.author && <span className="cat-featured-author">{featured.author}</span>}
                        {featured.author && <span className="cat-meta-dot">·</span>}
                        <time>{formatArticleTime(featured.publishedAt)}</time>
                      </p>
                    </div>
                  </Link>
                </section>
              )}

              {/* Mid-page leaderboard ad */}
              <div className="cat-ad-leaderboard">
                <AdSpace slotKey="category_leaderboard" height={90} label="Advertisement" />
              </div>

              {/* Grid of secondary cards */}
              {gridStories.length > 0 && (
                <section className="cat-grid-section" aria-label="More articles">
                  <div className="cat-grid">
                    {gridStories.map((story) => (
                      <article key={story.slug} className="cat-grid-card">
                        <Link href={articlePath(story)} className="group block">
                          {story.image && (
                            <div className="cat-card-image-wrap">
                              <img
                                src={story.image}
                                alt={story.title}
                                className="cat-card-img"
                                width={400}
                                height={225}
                                loading="lazy"
                              />
                            </div>
                          )}
                          <div className="cat-card-body">
                            {story.category && (
                              <span className="cat-card-chip">{story.category}</span>
                            )}
                            <h3 className="cat-card-title group-hover:text-primary transition-colors">
                              {story.title}
                            </h3>
                            {story.excerpt && (
                              <p className="cat-card-excerpt">{story.excerpt}</p>
                            )}
                            <p className="cat-card-meta">
                              {story.author && <span>{story.author}</span>}
                              {story.author && <span className="cat-meta-dot">·</span>}
                              <time>{formatArticleTime(story.publishedAt)}</time>
                            </p>
                          </div>
                        </Link>
                      </article>
                    ))}
                  </div>
                </section>
              )}

              {/* More stories list */}
              {listStories.length > 0 && (
                <section className="cat-list-section" aria-label="All articles">
                  <h3 className="cat-section-heading">More in {cat.name}</h3>
                  <div className="cat-list">
                    {listStories.map((story, idx) => (
                      <article key={story.slug} className={`cat-list-row${idx === 0 ? " cat-list-row--first" : ""}`}>
                        <Link href={articlePath(story)} className="cat-list-card group">
                          {story.image && (
                            <div className="cat-list-thumb-wrap">
                              <img
                                src={story.image}
                                alt={story.title}
                                className="cat-list-thumb"
                                width={160}
                                height={90}
                                loading="lazy"
                              />
                            </div>
                          )}
                          <div className="cat-list-body">
                            {story.category && (
                              <span className="cat-card-chip">{story.category}</span>
                            )}
                            <h3 className="cat-list-title group-hover:text-primary transition-colors">
                              {story.title}
                            </h3>
                            {story.excerpt && (
                              <p className="cat-list-excerpt">{story.excerpt}</p>
                            )}
                            <p className="cat-card-meta">
                              {story.author && <span>{story.author}</span>}
                              {story.author && <span className="cat-meta-dot">·</span>}
                              <time>{formatArticleTime(story.publishedAt)}</time>
                            </p>
                          </div>
                        </Link>
                      </article>
                    ))}
                  </div>
                </section>
              )}

              <LoadMoreButton categorySlug={category} initialCursor={nextCursor} />
            </div>

            {/* ── Desktop Sidebar ──────────────────────────────────── */}
            <aside className="cat-sidebar" aria-label="Sidebar">
              <div className="cat-sidebar-sticky">
                <div className="cat-sidebar-ad">
                  <AdSpace slotKey="category_sidebar" height={250} label="Advertisement" />
                </div>

                {/* Quick links to related stories */}
                {stories.length > 4 && (
                  <div className="cat-sidebar-more">
                    <h4 className="cat-sidebar-heading">Latest in {cat.name}</h4>
                    <ul className="cat-sidebar-list">
                      {stories.slice(4, 10).map((story) => (
                        <li key={story.slug} className="cat-sidebar-item">
                          <Link href={articlePath(story)} className="cat-sidebar-link group">
                            <span className="cat-sidebar-link-title group-hover:text-primary transition-colors">
                              {story.title}
                            </span>
                            <time className="cat-sidebar-link-time">{formatArticleTime(story.publishedAt)}</time>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </aside>
          </div>
        </div>
      </main>
    );
  } catch (e) {
    if (!(e instanceof NotFoundError)) throw e;
  }

  // Legacy article redirect
  try {
    const article = await fetchArticle(category);
    if (article.categorySlug && article.slug) permanentRedirect(`/${article.categorySlug}/${article.slug}`);
    permanentRedirect(`/latest/${article.slug}`);
  } catch (e) {
    if (e instanceof NotFoundError) {
      // Slug matches neither a known category nor a published article — a
      // genuine miss. Return a real 404 instead of a 200 "no articles" page
      // (soft 404s are indexed as live pages and violate the SEO contract).
      notFound();
    }
    throw e;
  }
}
