import MpaLink from "@/components/MpaLink";
import { articlePath } from "@/lib/articlePaths";
import type { StoryCardData } from "../../lib/homepage";

export interface HomePageContentProps {
  heroStories: StoryCardData[];
  railStories: StoryCardData[];
  editorsPicks: StoryCardData[];
  sectionStories: Record<string, StoryCardData[]>;
  moreForYouStories: StoryCardData[];
  slotStories: Record<string, StoryCardData[]>;
  spotlightLabel: string;
  spotlightKicker: string;
  moreForYouTitle: string;
}

/* ============================================================================
   BLOOMBERG-STYLE HOMEPAGE
   • Lead package: kicker + huge headline left, image right, hairline-divided
     secondary row beneath
   • Sections are self-contained modules: sentence-case 17px/700 title,
     thin #e6e6e6 rules, generous white space
   • Cards: image top (16:9), 15–16px medium black headline, grey timestamp
   ============================================================================ */

const NATIVE_ADS = [
  { brand: "Groww",          t: "Start your SIP with just ₹500/month. Build long-term wealth." },
  { brand: "HDFC Securities",t: "₹0 brokerage for the first 30 days. Open your account today." },
  { brand: "Policy Bazaar",  t: "Compare 50+ Term Plans. Save up to 20% on premium this month." },
  { brand: "Angel One",      t: "Expert stock tips. Join 2 crore+ investors trading smarter." },
];

function StoryImg({ src, alt, className }: { src?: string; alt: string; className?: string }) {
  if (!src) return null;
  return (
    <img
      src={src}
      alt={alt}
      className={`${className ?? "w-full h-full object-cover"} object-center block`}
      loading="lazy"
      width={400}
      height={225}
    />
  );
}

function Meta({ story }: { story: StoryCardData }) {
  return (
    <span suppressHydrationWarning className="block text-[12px] font-[500] leading-[1.35] text-[#545454] mt-[6px]">
      {story.timestamp}
      {story.author ? <span className="text-[#767676]"> · {story.author}</span> : null}
    </span>
  );
}

function CardV({ story }: { story: StoryCardData }) {
  return (
    <MpaLink to={articlePath(story)} className="block group">
      {story.image && (
        <div className="aspect-[3/2] overflow-hidden mb-3 bg-[#f3f4ef]">
          <StoryImg src={story.image} alt={story.title} />
        </div>
      )}
      <h3 className="text-[15px] md:text-[16px] font-[500] leading-[1.2] text-black line-clamp-3 group-hover:underline underline-offset-2 decoration-[1px]">
        {story.title}
      </h3>
      <Meta story={story} />
    </MpaLink>
  );
}

function Module({
  title,
  href,
  children,
}: {
  title: string;
  href?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="trd-container" aria-label={title}>
      <div className="border-t border-[#e6e6e6] pt-5 pb-9">
        <div className="flex items-baseline justify-between mb-5">
          <h2 className="text-[16px] font-[700] tracking-[-0.005em] text-black">{title}</h2>
          {href && (
            <MpaLink
              to={href}
              className="text-[12px] font-[600] text-[#545454] hover:text-black hover:underline underline-offset-2"
            >
              See all
            </MpaLink>
          )}
        </div>
        {children}
      </div>
    </section>
  );
}

function AdLeaderboard() {
  return (
    <div className="trd-container my-2">
      <div className="flex flex-col items-center justify-center border-y border-dashed border-[#ccc] bg-[#fafafa] py-4">
        <span className="text-[9px] font-[600] uppercase tracking-[0.1em] text-[#aaa] mb-2">Advertisement</span>
        <div className="w-full max-w-[728px] min-h-[70px] h-auto bg-gradient-to-r from-[#1a1a2e] to-[#e51503] flex items-center justify-between px-4 sm:px-8 rounded mx-2 sm:mx-4 py-3">
          <div className="text-white min-w-0 flex-1 pr-3">
            <div className="text-[10px] font-[600] uppercase text-[#ffcccc] mb-1">Sponsored</div>
            <div className="text-[15px] sm:text-[20px] font-[600] leading-tight">Open a Free Demat Account</div>
            <div className="hidden sm:block text-[12px] text-[#eee] mt-1">
              Trade stocks, F&amp;O, mutual funds — all in one place
            </div>
          </div>
          <button className="bg-white text-[#1a1a2e] text-[11px] sm:text-[12px] font-[600] px-3 sm:px-5 py-2 rounded whitespace-nowrap flex-shrink-0">
            Open Now
          </button>
        </div>
      </div>
    </div>
  );
}

function AdNativeStrip() {
  return (
    <section className="border-t border-[#e6e6e6] bg-[#fafaf8] py-5" aria-label="Sponsored content">
      <div className="trd-container">
        <div className="text-[10px] font-[600] uppercase tracking-[0.1em] text-[#a3a3a3] mb-3">
          Sponsored Content
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
          {NATIVE_ADS.map((ad, i) => (
            <div key={i} className="flex gap-3 items-start cursor-pointer group">
              <div className="w-[48px] h-[36px] bg-[#e8e8e8] flex-shrink-0 flex items-center justify-center rounded text-[10px] font-[500] text-[#a3a3a3]">
                AD
              </div>
              <div>
                <span className="text-[10px] font-[500] text-[#767676] uppercase block">{ad.brand}</span>
                <p className="text-[12px] font-[500] leading-[1.4] text-[#333] group-hover:underline underline-offset-2 decoration-[1px] mt-0.5">
                  {ad.t}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── Main component ────────────────────────────────────────────────────── */

export default function HomePageContent({
  heroStories,
  railStories,
  editorsPicks,
  sectionStories,
  moreForYouStories,
  slotStories,
  spotlightLabel,
  spotlightKicker,
  moreForYouTitle,
}: HomePageContentProps) {
  /* ── Data slices ── */
  const leadHero     = heroStories[0];
  const leadTextA    = heroStories[1];            // 28px text-only lead (left col)
  const leadTextRows = heroStories.slice(2, 4);   // 16px rows under it
  const sideLead     = heroStories[4];            // second image lead (right col)
  const sideRows     = heroStories.slice(5, 7);   // 16px rows under it
  const topStories = railStories.slice(0, 4);

  const latestList   = moreForYouStories.slice(0, 6);
  const editorsBand  = editorsPicks.slice(0, 4);
  const businessBand = sectionStories.business?.slice(0, 4) ?? [];
  const politicsRail = sectionStories.politics?.slice(0, 4) ?? [];

  const indiaLead = sectionStories.india?.[0];
  const indiaGrid = sectionStories.india?.slice(1, 5) ?? [];
  const worldList   = sectionStories.world?.slice(0, 4) ?? [];
  const financeList = sectionStories.finance?.slice(0, 4) ?? [];

  const scienceLead  = sectionStories.science?.[0];
  const scienceSmall = sectionStories.science?.slice(1, 4) ?? [];
  const sportsLead   = sectionStories.sports?.[0];
  const sportsList   = sectionStories.sports?.slice(1, 4) ?? [];
  const entertainCards = sectionStories.entertainment?.slice(0, 4) ?? [];
  const lifestyleCards = sectionStories.lifestyle?.slice(0, 4) ?? [];

  const opinionStories =
    slotStories.opinion?.slice(0, 3) ??
    sectionStories.opinion?.slice(0, 3) ?? [];

  const moreForYou = moreForYouStories.slice(6, 14);

  const dateStr = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });


  return (
    <main id="main-content" className="flex-1" tabIndex={-1}>
      {/* ══ DATE STRIP ══════════════════════════════════════════ */}
      <div className="trd-container flex items-center justify-between py-[7px] border-b border-[#e6e6e6] text-[11px] text-[#767676]">
        <span className="font-[500] truncate mr-2" suppressHydrationWarning>{dateStr}</span>
        <span className="hidden sm:inline uppercase tracking-[0.08em] flex-shrink-0">India Edition</span>
      </div>

      {/* ══ LEAD PACKAGE — Bloomberg India mosaic ══════════════ */}
      {leadHero && (
        <section className="trd-container pt-6 pb-8" aria-label="Top story">
          <div className="grid lg:grid-cols-12 gap-x-[18px] gap-y-7">

            {/* Left column — text-only 28px lead + 16px rows */}
            <div className="lg:col-span-3 order-2 lg:order-1">
              {leadTextA && (
                <MpaLink to={articlePath(leadTextA)} className="group block pb-4 border-b border-[#e6e6e6]">
                  {leadTextA.category && (
                    <span className="block text-[11px] font-[600] uppercase tracking-[0.09em] text-[#e51503] mb-2">
                      {leadTextA.category}
                    </span>
                  )}
                  <h2 className="text-[22px] lg:text-[28px] font-[500] leading-[1.08] text-black line-clamp-4 group-hover:underline underline-offset-2 decoration-[1px]">
                    {leadTextA.title}
                  </h2>
                  <Meta story={leadTextA} />
                </MpaLink>
              )}
              {leadTextRows.map((s, i) => (
                <MpaLink key={s.slug || i} to={articlePath(s)} className="group block py-4 border-b border-[#e6e6e6] last:border-b-0">
                  <h3 className="text-[16px] font-[500] leading-[1.2] text-black line-clamp-3 group-hover:underline underline-offset-2 decoration-[1px]">
                    {s.title}
                  </h3>
                  <Meta story={s} />
                </MpaLink>
              ))}
            </div>

            {/* Centre — MAIN lead: 3:2 image + 32px/500 headline */}
            <div className="lg:col-span-5 order-1 lg:order-2">
              <MpaLink to={articlePath(leadHero)} className="group block">
                <div className="aspect-[3/2] overflow-hidden bg-[#f3f4ef] mb-3">
                  <StoryImg src={leadHero.image} alt={leadHero.title} />
                </div>
                {leadHero.category && (
                  <span className="block text-[11px] font-[600] uppercase tracking-[0.09em] text-[#e51503] mb-2">
                    {spotlightKicker || spotlightLabel || leadHero.category}
                  </span>
                )}
                <h1 className="bb-lead-headline text-black line-clamp-3 group-hover:underline underline-offset-2 decoration-[1px]">
                  {leadHero.title}
                </h1>
                {leadHero.excerpt && (
                  <p className="mt-2 text-[14px] leading-[1.5] text-[#545454] line-clamp-2">{leadHero.excerpt}</p>
                )}
                <span suppressHydrationWarning className="mt-2 block text-[13px] font-[500] text-[#545454]">
                  {leadHero.timestamp}
                  {leadHero.author ? <span className="text-[#767676]"> · {leadHero.author}</span> : null}
                </span>
              </MpaLink>
            </div>

            {/* Right column — second image lead + 16px rows */}
            <div className="lg:col-span-4 order-3">
              {sideLead && (
                <MpaLink to={articlePath(sideLead)} className="group block pb-4 border-b border-[#e6e6e6]">
                  {sideLead.image && (
                    <div className="aspect-[3/2] overflow-hidden bg-[#f3f4ef] mb-3">
                      <StoryImg src={sideLead.image} alt={sideLead.title} />
                    </div>
                  )}
                  <h2 className="text-[20px] lg:text-[22px] font-[500] leading-[1.12] text-black line-clamp-3 group-hover:underline underline-offset-2 decoration-[1px]">
                    {sideLead.title}
                  </h2>
                  <Meta story={sideLead} />
                </MpaLink>
              )}
              {sideRows.map((s, i) => (
                <MpaLink key={s.slug || i} to={articlePath(s)} className="group block py-4 border-b border-[#e6e6e6] last:border-b-0">
                  <h3 className="text-[16px] font-[500] leading-[1.2] text-black line-clamp-3 group-hover:underline underline-offset-2 decoration-[1px]">
                    {s.title}
                  </h3>
                  <Meta story={s} />
                </MpaLink>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ══ TOP STORIES ═════════════════════════════════════════ */}
      {topStories.length > 0 && (
        <Module title="Top Stories" href="/latest">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-7">
            {topStories.map((s, i) => (
              <CardV key={s.slug || i} story={s} />
            ))}
          </div>
        </Module>
      )}

      {/* ══ LATEST NEWS — Bloomberg-style text list ═════════════ */}
      {latestList.length > 0 && (
        <Module title="Latest News" href="/latest">
          <div className="md:columns-2 md:gap-10">
            {latestList.map((s, i) => (
              <MpaLink
                key={s.slug || i}
                to={articlePath(s)}
                className="group flex items-start gap-4 py-[13px] border-b border-[#e6e6e6] break-inside-avoid"
              >
                <span suppressHydrationWarning className="text-[12px] font-[500] text-[#e51503] whitespace-nowrap pt-[3px] w-[64px] flex-shrink-0 tabular-nums">
                  {s.timestamp}
                </span>
                <h3 className="text-[15px] font-[500] leading-[1.35] text-black group-hover:underline underline-offset-2 decoration-[1px]">
                  {s.title}
                </h3>
              </MpaLink>
            ))}
          </div>
        </Module>
      )}

      {/* ══ SPONSORED STRIP ═════════════════════════════════════ */}
      <AdNativeStrip />

      {/* ══ EDITOR'S PICKS ══════════════════════════════════════ */}
      {editorsBand.length > 0 && (
        <Module title="Editor's Picks" href="/editors-picks">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-7">
            {editorsBand.map((s, i) => (
              <CardV key={s.slug || i} story={s} />
            ))}
          </div>
        </Module>
      )}

      {/* ══ INDIA — lead card + text rail ═══════════════════════ */}
      {indiaLead && (
        <Module title="India" href="/india">
          <div className="grid lg:grid-cols-2 gap-x-10 gap-y-6">
            <MpaLink to={articlePath(indiaLead)} className="group block">
              {indiaLead.image && (
                <div className="aspect-[3/2] overflow-hidden mb-3 bg-[#f3f4ef]">
                  <StoryImg src={indiaLead.image} alt={indiaLead.title} />
                </div>
              )}
              <h3 className="text-[19px] md:text-[21px] font-[600] leading-[1.18] text-black line-clamp-3 group-hover:underline underline-offset-2 decoration-[1px]">
                {indiaLead.title}
              </h3>
              {indiaLead.excerpt && (
                <p className="mt-2 text-[14px] leading-[1.5] text-[#545454] line-clamp-2">{indiaLead.excerpt}</p>
              )}
              <Meta story={indiaLead} />
            </MpaLink>
            <div>
              {indiaGrid.map((s, i) => (
                <MpaLink
                  key={s.slug || i}
                  to={articlePath(s)}
                  className={`group flex flex-col justify-center py-[13px] ${i > 0 ? "border-t border-[#e6e6e6]" : ""}`}
                >
                  <h3 className="text-[15px] font-[500] leading-[1.3] text-black line-clamp-2 group-hover:underline underline-offset-2 decoration-[1px]">
                    {s.title}
                  </h3>
                  <Meta story={s} />
                </MpaLink>
              ))}
            </div>
          </div>
        </Module>
      )}

      {/* ══ LEADERBOARD AD ══════════════════════════════════════ */}
      <AdLeaderboard />

      {/* ══ WORLD ═══════════════════════════════════════════════ */}
      {worldList.length > 0 && (
        <Module title="World" href="/world">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-7">
            {worldList.map((s, i) => (
              <CardV key={s.slug || i} story={s} />
            ))}
          </div>
        </Module>
      )}

      {/* ══ BUSINESS ════════════════════════════════════════════ */}
      {businessBand.length > 0 && (
        <Module title="Business" href="/business">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-7">
            {businessBand.map((s, i) => (
              <CardV key={s.slug || i} story={s} />
            ))}
          </div>
        </Module>
      )}

      {/* ══ MARKETS & FINANCE ═══════════════════════════════════ */}
      {financeList.length > 0 && (
        <Module title="Markets & Finance" href="/markets">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-7">
            {financeList.map((s, i) => (
              <CardV key={s.slug || i} story={s} />
            ))}
          </div>
        </Module>
      )}

      {/* ══ POLITICS ════════════════════════════════════════════ */}
      {politicsRail.length > 0 && (
        <Module title="Politics" href="/politics">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-7">
            {politicsRail.map((s, i) => (
              <CardV key={s.slug || i} story={s} />
            ))}
          </div>
        </Module>
      )}

      {/* ══ OPINION — author-attributed text columns ════════════ */}
      {opinionStories.length > 0 && (
        <Module title="Opinion" href="/opinion">
          <div className="grid md:grid-cols-3 gap-x-10 gap-y-6">
            {opinionStories.map((s, i) => (
              <MpaLink
                key={s.slug || i}
                to={articlePath(s)}
                className={`group block ${i > 0 ? "md:border-l md:border-[#e6e6e6] md:pl-10" : ""}`}
              >
                <h3 className="text-[17px] font-[600] leading-[1.25] text-black line-clamp-3 group-hover:underline underline-offset-2 decoration-[1px]">
                  {s.title}
                </h3>
                {s.author && (
                  <span className="block mt-2 text-[12px] font-[500] text-[#545454]">By {s.author}</span>
                )}
              </MpaLink>
            ))}
          </div>
        </Module>
      )}

      {/* ══ SCIENCE / SPORTS / ENTERTAINMENT — tri-band ═════════ */}
      {(scienceLead || sportsLead || entertainCards.length > 0) && (
        <Module title="Science, Sports & Entertainment">
          <div className="grid lg:grid-cols-3 gap-x-10 gap-y-7">
            {scienceLead && (
              <div>
                <span className="block text-[11px] font-[600] uppercase tracking-[0.09em] text-[#e51503] mb-3">Science</span>
                <MpaLink to={articlePath(scienceLead)} className="group block">
                  {scienceLead.image && (
                    <div className="aspect-[3/2] overflow-hidden mb-3 bg-[#f3f4ef]">
                      <StoryImg src={scienceLead.image} alt={scienceLead.title} />
                    </div>
                  )}
                  <h3 className="text-[15px] font-[500] leading-[1.25] text-black line-clamp-3 group-hover:underline underline-offset-2 decoration-[1px]">
                    {scienceLead.title}
                  </h3>
                  <Meta story={scienceLead} />
                </MpaLink>
                <div className="mt-4">
                  {scienceSmall.map((s, i) => (
                    <MpaLink key={s.slug || i} to={articlePath(s)} className="group block py-[10px] border-t border-[#e6e6e6]">
                      <h4 className="text-[14px] font-[500] leading-[1.3] text-black line-clamp-2 group-hover:underline underline-offset-2 decoration-[1px]">
                        {s.title}
                      </h4>
                    </MpaLink>
                  ))}
                </div>
              </div>
            )}
            {sportsLead && (
              <div>
                <span className="block text-[11px] font-[600] uppercase tracking-[0.09em] text-[#e51503] mb-3">Sports</span>
                <MpaLink to={articlePath(sportsLead)} className="group block">
                  {sportsLead.image && (
                    <div className="aspect-[3/2] overflow-hidden mb-3 bg-[#f3f4ef]">
                      <StoryImg src={sportsLead.image} alt={sportsLead.title} />
                    </div>
                  )}
                  <h3 className="text-[15px] font-[500] leading-[1.25] text-black line-clamp-3 group-hover:underline underline-offset-2 decoration-[1px]">
                    {sportsLead.title}
                  </h3>
                  <Meta story={sportsLead} />
                </MpaLink>
                <div className="mt-4">
                  {sportsList.map((s, i) => (
                    <MpaLink key={s.slug || i} to={articlePath(s)} className="group block py-[10px] border-t border-[#e6e6e6]">
                      <h4 className="text-[14px] font-[500] leading-[1.3] text-black line-clamp-2 group-hover:underline underline-offset-2 decoration-[1px]">
                        {s.title}
                      </h4>
                    </MpaLink>
                  ))}
                </div>
              </div>
            )}

            {entertainCards.length > 0 && (
              <div>
                <span className="block text-[11px] font-[600] uppercase tracking-[0.09em] text-[#e51503] mb-3">Entertainment</span>
                {entertainCards.map((s, i) => (
                  <MpaLink key={s.slug || i} to={articlePath(s)} className="group block py-[10px] border-t border-[#e6e6e6] first:border-t-0 first:pt-0">
                    {s.image && (
                      <div className="aspect-[3/2] overflow-hidden mb-3 bg-[#f3f4ef]">
                        <StoryImg src={s.image} alt={s.title} />
                      </div>
                    )}
                    <h3 className="text-[15px] font-[500] leading-[1.3] text-black line-clamp-2 group-hover:underline underline-offset-2 decoration-[1px]">
                      {s.title}
                    </h3>
                    <Meta story={s} />
                  </MpaLink>
                ))}
              </div>
            )}
          </div>
        </Module>
      )}

      {/* ══ LIFESTYLE & HEALTH ══════════════════════════════════ */}
      {lifestyleCards.length > 0 && (
        <Module title="Lifestyle & Health" href="/lifestyle">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-7">
            {lifestyleCards.map((s, i) => (
              <CardV key={s.slug || i} story={s} />
            ))}
          </div>
        </Module>
      )}

      {/* ══ MORE FOR YOU — numbered list ════════════════════════ */}
      {moreForYou.length > 0 && (
        <Module title={moreForYouTitle || "More For You"} href="/latest">
          <div className="md:columns-2 md:gap-10">
            {moreForYou.map((s, i) => (
              <MpaLink
                key={s.slug || i}
                to={articlePath(s)}
                className="group flex items-baseline gap-4 py-[12px] border-b border-[#e6e6e6] break-inside-avoid"
              >
                <span className="text-[13px] font-[500] text-[#767676] w-[24px] flex-shrink-0 tabular-nums">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="text-[15px] font-[500] leading-[1.35] text-black group-hover:underline underline-offset-2 decoration-[1px]">
                  {s.title}
                </h3>
              </MpaLink>
            ))}
          </div>
        </Module>
      )}
    </main>
  );
}

