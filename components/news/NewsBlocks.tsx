import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { NEWS_CATEGORIES } from "@/config/news-sources.config";
import { shortDayLabel } from "@/lib/news/news-utils";
import type { NewsStory } from "@/lib/news/queries";

export function categoryLabel(category: string): string {
  return NEWS_CATEGORIES[category as keyof typeof NEWS_CATEGORIES] ?? category;
}

/** "AI NEWS TODAY ──────── Sun, Nov 29": the section rule used on the homepage and /news. */
export function NewsSectionHeading({ title, right, as: Tag = "h2" }: { title: string; right?: React.ReactNode; as?: "h2" | "h3" }) {
  return (
    <div className="flex items-center gap-4">
      <Tag className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.28em] text-foreground/80">{title}</Tag>
      <span className="h-px flex-1 bg-border" aria-hidden="true" />
      {right ? <span className="shrink-0 text-[12px] text-muted-foreground">{right}</span> : null}
    </div>
  );
}

/** Homepage block: category over headline, each linking to the story on its day page. */
export function NewsTodayBlock({ day, stories }: { day: string; stories: NewsStory[] }) {
  if (!stories.length) return null;
  const isToday = day === new Date().toISOString().slice(0, 10);
  return (
    <section aria-label="AI news" className="container-classic pb-10 pt-2">
      <NewsSectionHeading title={isToday ? "AI news today" : "Latest AI news"} right={shortDayLabel(day)} />
      <ul className="mt-4">
        {stories.map((story) => (
          <li key={story.id} className="border-b border-border/70 last:border-b-0">
            <Link href={`/news/${day}#${story.id}`} className="group block py-4">
              <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-primary">
                {categoryLabel(story.category)}
              </span>
              <span className="mt-1.5 block text-[15px] leading-snug text-foreground transition-colors group-hover:text-primary">
                {story.title}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Link href={`/news/${day}`} className="mt-3 inline-block text-[14px] text-primary hover:underline">
        {isToday ? <>All of today&rsquo;s AI news</> : <>All AI news for {shortDayLabel(day)}</>}
      </Link>
    </section>
  );
}

function timeLabel(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "UTC" }) + " UTC";
}

/** Full story: category, source and time, headline, summary, link to the original. */
export function NewsStoryItem({ story, headingLevel = "h3" }: { story: NewsStory; headingLevel?: "h2" | "h3" }) {
  const Heading = headingLevel;
  return (
    <article id={story.id} className="scroll-mt-28 border-b border-border/70 py-6 last:border-b-0">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] font-semibold uppercase tracking-[0.2em]">
        <span className="text-primary">{categoryLabel(story.category)}</span>
        <span className="text-muted-foreground/60" aria-hidden="true">·</span>
        <span className="text-muted-foreground">{story.source_name}</span>
        <span className="text-muted-foreground/60" aria-hidden="true">·</span>
        <time dateTime={story.published_at} className="text-muted-foreground">{timeLabel(story.published_at)}</time>
      </p>
      <Heading className="mt-2 text-[17px] font-semibold leading-snug text-foreground">{story.title}</Heading>
      <p className="mt-2 max-w-3xl text-[14px] leading-relaxed text-muted-foreground">{story.summary}</p>
      <a
        href={story.source_url}
        target="_blank"
        rel="noopener noreferrer nofollow"
        className="mt-3 inline-flex items-center gap-1 text-[13px] text-primary hover:underline"
      >
        Read at {story.source_name}
        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
      </a>
    </article>
  );
}
