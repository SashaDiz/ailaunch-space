import Link from "next/link";
import { siteConfig } from "@/config/site.config";
import { codingAgents, retiredAgents } from "@/config/coding-agents.config";
import { jsonLdSafe } from "@/lib/seo-client";
import { agentsFaq } from "@/lib/coding-agents";
import { longDate, monthYear, todayUtc } from "@/lib/ai-pricing-math";
import { breadcrumbSchema, faqSchema } from "@/lib/ai-pricing";
import { CodingAgentsTable } from "@/components/marketing/CodingAgentsTable";
import { FaqList, HubCard, SectionRule } from "@/components/marketing/PricingBits";

export const revalidate = 86400;

const verified = () => codingAgents.map((a) => a.verifiedOn).sort().at(-1) ?? todayUtc();

export async function generateMetadata() {
  const title = `AI coding agents compared (${monthYear(verified())}): ${codingAgents.length} tools, prices and open source`;
  const description = `Claude Code, Codex, Cursor, GitHub Copilot, Gemini CLI, Cline, Kiro and ${codingAgents.length - 7} more: how each runs, free plans, cheapest paid plan, open-source license and bring-your-own-key support.`;
  return {
    title,
    description,
    alternates: { canonical: `${siteConfig.url}/ai-coding-agents` },
    openGraph: { title, description, type: "website", url: `${siteConfig.url}/ai-coding-agents` },
  };
}

export default function AiCodingAgentsPage() {
  const faq = agentsFaq(codingAgents);
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "AI coding agents",
    itemListElement: codingAgents.map((a, i) => ({ "@type": "ListItem", position: i + 1, name: a.name, url: a.url })),
  };

  return (
    <div className="min-h-screen bg-transparent">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdSafe(itemList) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdSafe(faqSchema(faq)) }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdSafe(breadcrumbSchema([{ name: "Home", path: "/" }, { name: "AI coding agents", path: "/ai-coding-agents" }])) }}
      />
      <div className="mx-auto w-full max-w-6xl px-6 pb-16 pt-14">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">Pick the right AI</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-foreground sm:text-5xl">AI coding agents</h1>
        <p className="mt-4 max-w-2xl text-[14px] leading-relaxed text-muted-foreground">
          {codingAgents.length} coding agents side by side: where each one runs, whether it has a free plan, what the cheapest paid plan costs, its
          open-source license and whether you can use your own API key. Facts come from each tool&rsquo;s own site, pricing page or repository,
          checked {longDate(verified())}. &ldquo;Not stated&rdquo; means the official pages don&rsquo;t say.
        </p>

        <div className="mt-10">
          <CodingAgentsTable agents={codingAgents} />
        </div>

        <section className="mt-14" aria-labelledby="retired-agents">
          <SectionRule id="retired-agents" title="Shut down or moved" />
          <ul className="mt-4 space-y-3">
            {retiredAgents.map((r) => (
              <li key={r.name} className="text-[13px] leading-relaxed text-muted-foreground">
                <span className="font-semibold text-foreground">{r.name}.</span> {r.status}{" "}
                <a href={r.source} target="_blank" rel="noopener noreferrer nofollow" className="text-primary underline-offset-2 hover:underline">Source</a>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-14" aria-labelledby="agents-faq">
          <SectionRule id="agents-faq" title="FAQ" />
          <FaqList items={faq} />
        </section>

        <section className="mt-14" aria-labelledby="agents-related">
          <SectionRule id="agents-related" title="Related" />
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <HubCard href="/ai-pricing" title="AI API pricing" description="What the models behind these agents cost per 1M tokens, with a calculator." meta="Compare models" />
            <HubCard href="/ai-pricing/claude" title="Claude API pricing" description="Opus, Sonnet, Haiku and Fable per 1M tokens." meta="Anthropic" />
            <HubCard href="/news" title="AI news today" description="New models and coding tools as they ship." meta="Every 2 hours" />
          </div>
        </section>

        <p className="mt-10 max-w-3xl text-[11px] leading-relaxed text-muted-foreground">
          Prices are monthly in US dollars for one person; annual billing is often cheaper. Plans, limits and model lists change often: follow
          each tool&rsquo;s link for the current terms. Missing a tool? <Link href="/contact" className="underline underline-offset-2 hover:text-foreground">Tell us</Link>.
        </p>
      </div>
    </div>
  );
}
