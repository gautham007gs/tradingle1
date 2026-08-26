"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import type { StoryCardData } from "../lib/homepage";
import { articlePath } from "../src/lib/articlePaths";

interface LoadMoreButtonProps {
  categorySlug: string;
  initialCursor: string | null;
}

function StoryRow({ story }: { story: StoryCardData }) {
  return (
    <article className="cat-list-row">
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
          {story.category && <span className="cat-card-chip">{story.category}</span>}
          <h3 className="cat-list-title">{story.title}</h3>
          {story.excerpt && (
            <p className="cat-list-excerpt">{story.excerpt}</p>
          )}
          <div className="cat-card-meta">
            {story.timestamp && <time>{story.timestamp}</time>}
          </div>
        </div>
      </Link>
    </article>
  );
}

export default function LoadMoreButton({
  categorySlug,
  initialCursor,
}: LoadMoreButtonProps) {
  const [cursor, setCursor] = useState<string | null>(initialCursor);
  const [stories, setStories] = useState<StoryCardData[]>([]);
  const [isPending, startTransition] = useTransition();
  const [loadError, setLoadError] = useState(false);

  if (!cursor && !stories.length) return null;

  const loadMore = () => {
    if (!cursor) return;
    setLoadError(false);
    startTransition(async () => {
      try {
        const res = await fetch(
          `/api/articles?category=${encodeURIComponent(categorySlug)}&cursor=${encodeURIComponent(cursor)}&limit=20`,
        );
        if (!res.ok) { setLoadError(true); return; }
        const data = await res.json();
        setStories((prev) => [...prev, ...data.items]);
        setCursor(data.nextCursor);
      } catch {
        setLoadError(true);
      }
    });
  };

  return (
    <div>
      {stories.length > 0 && (
        <div className="cat-list">
          {stories.map((story) => (
            <StoryRow key={story.slug} story={story} />
          ))}
        </div>
      )}
      {loadError && (
        <p className="trd-load-more-error" role="alert">
          Couldn't load more articles.{" "}
          <button type="button" onClick={loadMore} className="trd-load-more-retry">
            Try again
          </button>
        </p>
      )}
      {cursor && !loadError && (
        <div className="trd-load-more">
          <button
            type="button"
            onClick={loadMore}
            disabled={isPending}
            className="trd-load-more-btn"
          >
            {isPending ? "Loading…" : "Load more stories"}
          </button>
        </div>
      )}
    </div>
  );
}
