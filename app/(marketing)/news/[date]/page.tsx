import Link from "next/link";
import { notFound } from "next/navigation";
import { siteConfig } from "@/config/site.config";
import { isEnabled } from "@/lib/features";
import { jsonLdSafe } from "@/lib/seo-client";
import { isDigestDate, longDayLabel } from "@/lib/news/news-utils";
import { getDigest, getNeighbourDays } from "@/lib/news/queries";
import { NewsStoryItem } from "@/components/news/NewsBlocks";
import { NewsSources } from "@/components/news/NewsSources";

export const revalidate = 600;

type Props = { params: Promise<{ date: string }> };

export async function generateMetadata({ params }: Props) {
  const { date } = await params;
  if (!isDigestDate(date)) return {};
  const stories = await getDigest(date);
  if (!stories.length) return { robots: { index: false } };
  const label = longDayLabel(date);
  const title = `AI news ${label}: ${stories[0].title}`;
  const description = `${stories.length} AI ${stories.length === 1 ? "story" : "stories"} from ${label}: ${stories
    .slice(0, 3)
    .map((s) => s.title)
    .join("; ")}.`.slice(0, 300);
  return {
    title,
    description,
    alternates: { canonical: `${siteConfig.url}/news/${date}` },
    openGraph: { title, description, type: "article", url: `${siteConfig.url}/news/${date}` },
  };
}

export default async function NewsDayPage({ params }: Props) {
  const { date } = await params;
  if (!isEnabled("aiNews") || !isDigestDate(date)) notFound();
  const [stories, neighbours] = await Promise.all([getDigest(date), getNeighbourDays(date)]);
  if (!stories.length) notFound();
  const label = longDayLabel(date);

  const schema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `AI news for ${label}`,
    url: `${siteConfig.url}/news/${date}`,
    datePublished: stories.reduce((min, s) => (s.published_at < min ? s.published_at : min), stories[0].published_at),
    dateModified: stories.reduce((max, s) => (s.published_at > max ? s.published_at : max), stories[0].published_at),
    publisher: { "@type": "Organization", name: siteConfig.name, url: siteConfig.url },
    mainEntity: {
      "@type": "ItemList",
      itemListElement: stories.map((s, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: s.title,
        url: `${siteConfig.url}/news/${date}#${s.id}`,
      })),
    },
  };

  return (
    <div className="min-h-screen bg-transparent">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdSafe(schema) }} />
      <div className="mx-auto w-full max-w-4xl px-6 pb-16 pt-14">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
          <Link href="/news" className="hover:underline">AI news</Link>
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">AI news for {label}</h1>
        <p className="mt-4 max-w-2xl text-[14px] leading-relaxed text-muted-foreground">
          {stories.length} {stories.length === 1 ? "story" : "stories"} about AI models, tools, companies and regulation, biggest first.
          Each links to its original source.
        </p>

        <div className="mt-6">
          {stories.map((story) => (
            <NewsStoryItem key={story.id} story={story} headingLevel="h2" />
          ))}
        </div>

        <nav className="mt-8 flex items-center justify-between gap-4 text-[13px]" aria-label="Other days">
          {neighbours.prev ? (
            <Link href={`/news/${neighbours.prev}`} className="text-primary hover:underline">
              ← {longDayLabel(neighbours.prev)}
            </Link>
          ) : <span />}
          {neighbours.next ? (
            <Link href={`/news/${neighbours.next}`} className="text-primary hover:underline">
              {longDayLabel(neighbours.next)} →
            </Link>
          ) : <span />}
        </nav>

        <NewsSources />
      </div>
    </div>
  );
}
