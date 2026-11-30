import Link from "next/link";
import type { FaqItem } from "@/lib/ai-pricing-math";

/** Section rule: "LABEL ──────── right". */
export function SectionRule({ title, right, id }: { title: string; right?: React.ReactNode; id?: string }) {
  return (
    <div className="flex items-center gap-4">
      <h2 id={id} className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.28em] text-foreground/80">{title}</h2>
      <span className="h-px flex-1 bg-border" aria-hidden="true" />
      {right ? <span className="shrink-0 text-[12px] text-muted-foreground">{right}</span> : null}
    </div>
  );
}

export function FaqList({ items }: { items: FaqItem[] }) {
  return (
    <div className="mt-4 divide-y divide-border/70 border-y border-border/70">
      {items.map((f) => (
        <details key={f.q} className="group py-4">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-4 text-[14px] font-semibold text-foreground">
            <h3>{f.q}</h3>
            <span aria-hidden className="text-muted-foreground transition-transform group-open:rotate-45">+</span>
          </summary>
          <p className="mt-2 max-w-3xl text-[13px] leading-relaxed text-muted-foreground">{f.a}</p>
        </details>
      ))}
    </div>
  );
}

/** A DevHunt-style card: title, one line, a mono count at the bottom. */
export function HubCard({ href, title, description, meta }: { href: string; title: string; description: string; meta: string }) {
  return (
    <Link
      href={href}
      className="group flex h-full flex-col rounded-[var(--radius)] border border-border bg-background/40 p-5 transition-colors hover:border-foreground/30 hover:bg-muted/30"
    >
      <span className="text-[16px] font-semibold text-foreground">{title}</span>
      <span className="mt-2 flex-1 text-[13px] leading-relaxed text-muted-foreground">{description}</span>
      <span className="mt-5 font-mono text-[12px] text-primary">{meta}</span>
    </Link>
  );
}
