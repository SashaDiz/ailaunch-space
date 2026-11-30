import { jsonLdSafe } from "@/lib/seo-client";
import { siteConfig } from "@/config/site.config";
import { MCP_CATEGORIES, serversIn, type McpCategory, type McpServer } from "@/lib/mcp-servers";
import { HubCard, SectionRule } from "@/components/marketing/PricingBits";
import { McpServerCard } from "@/components/marketing/McpCatalog";

export function McpJsonLd({ servers, path, name }: { servers: McpServer[]; path: string; name: string }) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    url: `${siteConfig.url}${path}`,
    itemListElement: servers.map((s, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: { "@type": "SoftwareApplication", name: `${s.name} MCP server`, applicationCategory: "DeveloperApplication", url: s.docs, author: { "@type": "Organization", name: s.vendor } },
    })),
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdSafe(schema) }} />;
}

/** The featured server(s), shown large above the catalog. */
export function McpFeatured({ servers }: { servers: McpServer[] }) {
  const featured = servers.filter((s) => s.featured);
  if (!featured.length) return null;
  return (
    <section aria-labelledby="mcp-featured" className="mt-10">
      <SectionRule id="mcp-featured" title="Featured" />
      <div className="mt-5 grid gap-3">
        {featured.map((s) => (
          <McpServerCard key={s.slug} server={s} large />
        ))}
      </div>
    </section>
  );
}

export function McpCategoryLinks({ servers, current }: { servers: McpServer[]; current?: McpCategory }) {
  return (
    <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {(Object.keys(MCP_CATEGORIES) as McpCategory[])
        .filter((c) => c !== current)
        .map((c) => {
          const list = serversIn(servers, c);
          return (
            <HubCard
              key={c}
              href={`/mcp-servers/${c}`}
              title={`${MCP_CATEGORIES[c].label} MCP servers`}
              description={list.slice(0, 4).map((s) => s.name).join(", ") + (list.length > 4 ? " and more" : "")}
              meta={`${list.length} ${list.length === 1 ? "server" : "servers"}`}
            />
          );
        })}
    </div>
  );
}
