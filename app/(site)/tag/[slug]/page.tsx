import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { fetchAllTagSlugs, fetchArticles } from "../../../../lib/api";
import { summaryToStory, formatArticleTime } from "../../../../lib/homepage";
import { absoluteUrl } from "../../../../lib/site";
import { articlePath } from "@/lib/articlePaths";
import { buildCollectionPageJsonLd } from "../../../../lib/seo";
import JsonLd from "../../../../components/JsonLd";
import AdSpace from "@/components/news/AdSpace";

export const revalidate = 180;
export const dynamicParams = true;

type PageProps = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  try {
    const slugs = await fetchAllTagSlugs();
    return slugs.map((slug) => ({ slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const label = slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  const tagUrl = absoluteUrl(`/tag/${slug}`);
  return {
    title: `${label} — News & Analysis | Tradingle`,
    description: `Latest news, analysis, and stories tagged with ${label} on Tradingle.`,
    alternates: { canonical: tagUrl },
    openGraph: {
      title: `${label} | Tradingle`,
      description: `Latest news and stories tagged ${label} on Tradingle.`,
      url: tagUrl,
      type: "website",
      siteName: "Tradingle",
      locale: "en_IN",
    },
    twitter: {
      card: "summary",
      site: "@tradingle",
      title: `${label} — News & Analysis | Tradingle`,
      description: `Latest news and stories tagged ${label} on Tradingle.`,
    },
  };
}

export default async function TagPage({ params }: PageProps) {
  const { slug } = await params;
  const label = slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

  let stories: ReturnType<typeof summaryToStory>[] = [];
  let fetchFailed = false;
  try {
    const { items } = await fetchArticles({ tag: slug, limit: 30 });
    stories = items.map(summaryToStory);
  } catch {
    fetchFailed = true;
  }

  const sidebarStories = stories.slice(0, 6);

  // No published stories for this tag slug — the tag effectively doesn't exist
  // as a page. Return a real 404 rather than a 200 "no stories" page (soft
  // 404s are indexed as live pages and violate the SEO contract). Network
  // failures are handled separately below so a transient API outage never
  // surfaces as a 404.
  if (!fetchFailed && stories.length === 0) {
    notFound();
  }

  return (
    <main className="it-page-root">
      {/* CollectionPage schema with breadcrumb — single @graph */}
      <JsonLd data={buildCollectionPageJsonLd({
        name: `${label} News`,
        url: `/tag/${slug}`,
        description: `Latest news, analysis, and stories tagged with ${label} on Tradingle.`,
        // Breadcrumb: Home → Tag (2-level, no mid-step to /search which is noindex)
        breadcrumbItems: [
          { name: "Home", path: "/" },
          { name: label, path: `/tag/${slug}` },
        ],
      })} />

      {/* ── Full-width topic header ─────────────────────────────── */}
      <div className="it-header-band">
        <div className="trd-container">
          <nav aria-label="Breadcrumb" className="it-breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span>{label}</span>
          </nav>
          <h1 className="it-header-title">{label.toUpperCase()}</h1>
          {!fetchFailed && stories.length > 0 && (
            <p className="it-header-sub">{stories.length} stories on this topic</p>
          )}
        </div>
      </div>

      {/* ── Leaderboard ad ─────────────────────────────────────── */}
      <div className="trd-container">
        <div className="it-leaderboard">
          <AdSpace slotKey="tag_leaderboard" height={90} label="Advertisement" />
        </div>
      </div>

      {/* ── Content ─────────────────────────────────────────────── */}
      <div className="trd-container">
        {fetchFailed ? (
          <div className="tag-empty-state">
            <div className="tag-empty-icon" aria-hidden="true">⚠️</div>
            <h2 className="tag-empty-title">Couldn't load articles</h2>
            <p className="tag-empty-desc">We had trouble fetching stories for this topic. Please try refreshing the page.</p>
            <Link href="/" className="tag-empty-link">← Back to Home</Link>
          </div>
        ) : stories.length === 0 ? (
          <div className="tag-empty-state">
            <div className="tag-empty-icon" aria-hidden="true">🗂️</div>
            <h2 className="tag-empty-title">No stories yet for #{label}</h2>
            <p className="tag-empty-desc">We haven't published articles on this topic yet. Check back soon.</p>
            <Link href="/" className="tag-empty-link">← Back to Home</Link>
          </div>
        ) : (
          <div className="it-layout">
            {/* Main article list */}
            <div className="it-main">
              <div className="it-section-heading-row">
                <h2 className="it-section-heading"># {label}</h2>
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
                            <time dateTime={story.publishedAt}>{formatArticleTime(story.publishedAt)}</time>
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
                    {/* Inline ad every 6 stories */}
                    {(i + 1) % 6 === 0 && i < stories.length - 1 && (
                      <div className="it-divider-ad">
                        <AdSpace slotKey={`tag_mid_${i}`} height={90} label="Advertisement" />
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </div>

            {/* Sidebar */}
            <aside className="it-sidebar" aria-label="Sidebar">
              <div className="it-sidebar-sticky">
                <div className="it-sidebar-ad-block">
                  <AdSpace slotKey="tag_sidebar_1" height={250} label="Advertisement" />
                </div>

                {sidebarStories.length > 0 && (
                  <div className="it-sidebar-stories">
                    <h4 className="it-sidebar-heading">Also Tagged #{label}</h4>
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
                  <AdSpace slotKey="tag_sidebar_2" height={250} label="Advertisement" />
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
