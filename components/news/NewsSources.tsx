import { newsSources } from "@/config/news-sources.config";

/** Where the digest comes from, and how it is written. Shown under every news page. */
export function NewsSources() {
  return (
    <section className="mt-14 rounded-[var(--radius)] border border-border bg-muted/20 p-5">
      <h2 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-foreground/80">How this digest is made</h2>
      <p className="mt-2 max-w-3xl text-[13px] leading-relaxed text-muted-foreground">
        Every two hours we read the feeds below, drop anything that is not news about AI, and write a short summary of each story in our own
        words with AI. Summaries can contain mistakes: the linked original is the source of truth.
      </p>
      <p className="mt-3 text-[12px] leading-relaxed text-muted-foreground">
        Sources:{" "}
        {newsSources.map((s, i) => (
          <span key={s.key}>
            <a href={s.home} target="_blank" rel="noopener noreferrer nofollow" className="text-foreground/80 hover:text-primary">
              {s.name}
            </a>
            {i < newsSources.length - 1 ? ", " : "."}
          </span>
        ))}
      </p>
    </section>
  );
}
