import { siteConfig } from "@/config/site.config";
import { mcpServers } from "@/config/mcp-servers.config";
import { jsonLdSafe } from "@/lib/seo-client";
import { mcpFaq, sortServers } from "@/lib/mcp-servers";
import { longDate, monthYear } from "@/lib/ai-pricing-math";
import { breadcrumbSchema, faqSchema } from "@/lib/ai-pricing";
import { McpCatalog } from "@/components/marketing/McpCatalog";
import { McpCategoryLinks, McpFeatured, McpJsonLd } from "@/components/marketing/McpPageParts";
import { FaqList, SectionRule } from "@/components/marketing/PricingBits";

export const revalidate = 86400;

const verified = () => mcpServers.map((s) => s.verifiedOn).sort().at(-1)!;

export async function generateMetadata() {
  const title = `MCP servers for Claude, ChatGPT and Cursor (${monthYear(verified())}): ${mcpServers.length} servers by category`;
  const description = `A catalog of ${mcpServers.length} MCP servers with their hosted URLs, install commands and auth: PosteAhora, GitHub, Notion, Supabase, Stripe, Figma, Linear and more, by category.`;
  return {
    title,
    description,
    alternates: { canonical: `${siteConfig.url}/mcp-servers` },
    openGraph: { title, description, type: "website", url: `${siteConfig.url}/mcp-servers` },
  };
}

export default function McpServersPage() {
  const sorted = sortServers(mcpServers);
  const faq = mcpFaq(mcpServers);

  return (
    <div className="min-h-screen bg-transparent">
      <McpJsonLd servers={sorted} path="/mcp-servers" name="MCP servers" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdSafe(faqSchema(faq)) }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdSafe(breadcrumbSchema([{ name: "Home", path: "/" }, { name: "MCP servers", path: "/mcp-servers" }])) }}
      />
      <div className="mx-auto w-full max-w-6xl px-6 pb-16 pt-14">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">Pick the right AI</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-foreground sm:text-5xl">MCP servers</h1>
        <p className="mt-4 max-w-2xl text-[14px] leading-relaxed text-muted-foreground">
          {mcpServers.length} Model Context Protocol servers that connect Claude, ChatGPT, Cursor and other AI assistants to the apps you use, with the
          hosted URL to paste, the local install command and how they sign in. Taken from each server&rsquo;s own docs, checked {longDate(verified())}.
        </p>

        <McpFeatured servers={sorted} />

        <section aria-labelledby="mcp-all" className="mt-14">
          <SectionRule id="mcp-all" title="All MCP servers" />
          <div className="mt-5">
            <McpCatalog servers={sorted} />
          </div>
        </section>

        <section aria-labelledby="mcp-categories" className="mt-14">
          <SectionRule id="mcp-categories" title="By category" />
          <McpCategoryLinks servers={sorted} />
        </section>

        <section aria-labelledby="mcp-faq" className="mt-14">
          <SectionRule id="mcp-faq" title="FAQ" />
          <FaqList items={faq} />
        </section>
      </div>
    </div>
  );
}
