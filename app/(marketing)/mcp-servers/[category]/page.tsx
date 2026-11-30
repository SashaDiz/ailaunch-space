import Link from "next/link";
import { notFound } from "next/navigation";
import { siteConfig } from "@/config/site.config";
import { mcpServers } from "@/config/mcp-servers.config";
import { jsonLdSafe } from "@/lib/seo-client";
import { MCP_CATEGORIES, mcpFaq, serversIn, type McpCategory } from "@/lib/mcp-servers";
import { monthYear } from "@/lib/ai-pricing-math";
import { breadcrumbSchema, faqSchema } from "@/lib/ai-pricing";
import { McpCatalog } from "@/components/marketing/McpCatalog";
import { McpCategoryLinks, McpFeatured, McpJsonLd } from "@/components/marketing/McpPageParts";
import { FaqList, SectionRule } from "@/components/marketing/PricingBits";

export const revalidate = 86400;
export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(MCP_CATEGORIES).map((category) => ({ category }));
}

type Props = { params: Promise<{ category: string }> };

function resolve(slug: string): McpCategory | null {
  return slug in MCP_CATEGORIES ? (slug as McpCategory) : null;
}

export async function generateMetadata({ params }: Props) {
  const category = resolve((await params).category);
  if (!category) return {};
  const info = MCP_CATEGORIES[category];
  const list = serversIn(mcpServers, category);
  const when = monthYear(mcpServers.map((s) => s.verifiedOn).sort().at(-1)!);
  const title = `${info.title} (${when}): ${list.slice(0, 3).map((s) => s.name).join(", ")}${list.length > 3 ? " and more" : ""}`;
  const description = `${list.length} ${info.label.toLowerCase()} MCP servers for Claude, ChatGPT and Cursor. ${info.intro}`;
  return {
    title,
    description,
    alternates: { canonical: `${siteConfig.url}/mcp-servers/${category}` },
    openGraph: { title, description, type: "website", url: `${siteConfig.url}/mcp-servers/${category}` },
  };
}

export default async function McpCategoryPage({ params }: Props) {
  const category = resolve((await params).category);
  if (!category) notFound();
  const info = MCP_CATEGORIES[category];
  const list = serversIn(mcpServers, category);
  const faq = mcpFaq(mcpServers, category);

  return (
    <div className="min-h-screen bg-transparent">
      <McpJsonLd servers={list} path={`/mcp-servers/${category}`} name={info.title} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdSafe(faqSchema(faq)) }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdSafe(
            breadcrumbSchema([
              { name: "Home", path: "/" },
              { name: "MCP servers", path: "/mcp-servers" },
              { name: info.label, path: `/mcp-servers/${category}` },
            ])
          ),
        }}
      />
      <div className="mx-auto w-full max-w-6xl px-6 pb-16 pt-14">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
          <Link href="/mcp-servers" className="hover:underline">MCP servers</Link>
        </p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-foreground sm:text-5xl">{info.title}</h1>
        <p className="mt-4 max-w-2xl text-[14px] leading-relaxed text-muted-foreground">
          {info.intro} {list.length} {list.length === 1 ? "server" : "servers"}, with the hosted URL, install command and sign-in method for each.
        </p>

        <McpFeatured servers={list} />

        <section aria-labelledby="mcp-list" className="mt-14">
          <SectionRule id="mcp-list" title={`${info.label} MCP servers`} />
          <div className="mt-5">
            <McpCatalog servers={list} category={category} />
          </div>
        </section>

        <section aria-labelledby="mcp-faq" className="mt-14">
          <SectionRule id="mcp-faq" title="FAQ" />
          <FaqList items={faq} />
        </section>

        <section aria-labelledby="mcp-other" className="mt-14">
          <SectionRule id="mcp-other" title="Other categories" />
          <McpCategoryLinks servers={mcpServers} current={category} />
        </section>
      </div>
    </div>
  );
}
