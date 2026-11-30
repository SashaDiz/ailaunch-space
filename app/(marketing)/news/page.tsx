import Link from "next/link";
import { notFound } from "next/navigation";
import { siteConfig } from "@/config/site.config";
import { newsConfig } from "@/config/news-sources.config";
import { isEnabled } from "@/lib/features";
import { jsonLdSafe } from "@/lib/seo-client";
import { longDayLabel, shortDayLabel } from "@/lib/news/news-utils";
import { getRecentDigests } from "@/lib/news/queries";
import { NewsSectionHeading, NewsStoryItem } from "@/components/news/NewsBlocks";
import { NewsSources } from "@/components/news/NewsSources";

export const revalidate = 600;

export async function generateMetadata() {
  const title = "AI news today: new models, AI tools, funding and regulation";
  const description =
    "A daily AI news digest for builders: new models and price changes, AI products, open-source releases, funding and regulation, each summarized in a few sentences with a link to the source.";
  return {
    title,
    description,
    alternates: { canonical: `${siteConfig.url}/news` },
    openGraph: { title, description, type: "website", url: `${siteConfig.url}/news` },
  };
}

export default async function NewsIndexPage() {
  if (!isEnabled("aiNews")) notFound();
  const digests = await getRecentDigests(newsConfig.indexDays);
  const stories = digests.flatMap((d) => d.stories);

  const schema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "AI news today",
    url: `${siteConfig.url}/news`,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: stories.slice(0, 30).map((s, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: s.title,
        url: `${siteConfig.url}/news/${s.digest_date}#${s.id}`,
      })),
    },
  };

  return (
    <div className="min-h-screen bg-transparent">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdSafe(schema) }} />
      <div className="mx-auto w-full max-w-4xl px-6 pb-16 pt-14">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">Daily digest</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-foreground sm:text-5xl">AI news today</h1>
        <p className="mt-4 max-w-2xl text-[14px] leading-relaxed text-muted-foreground">
          New models and price changes, AI tools, open-source releases, funding and regulation. Each story in two or three sentences,
          with a link to the original. Updated every two hours.
        </p>

        {digests.length === 0 ? (
          <p className="mt-12 text-[14px] text-muted-foreground">The first stories will appear here after the next update.</p>
        ) : (
          digests.map(({ day, stories: dayStories }) => (
            <section key={day} className="mt-12" aria-label={`AI news for ${longDayLabel(day)}`}>
              <NewsSectionHeading title={shortDayLabel(day)} right={`${dayStories.length} ${dayStories.length === 1 ? "story" : "stories"}`} />
              <div className="mt-2">
                {dayStories.map((story) => (
                  <NewsStoryItem key={story.id} story={story} />
                ))}
              </div>
              <Link href={`/news/${day}`} className="mt-2 inline-block text-[13px] text-primary hover:underline">
                AI news for {longDayLabel(day)}
              </Link>
            </section>
          ))
        )}

        <NewsSources />
      </div>
    </div>
  );
}
