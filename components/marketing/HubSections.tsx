import { launchPlatforms } from "@/config/launch-platforms.config";
import { codingAgents } from "@/config/coding-agents.config";
import { mcpServers } from "@/config/mcp-servers.config";
import { formatRate, priceExtremes } from "@/lib/ai-pricing-math";
import { pricingToday, providerModels } from "@/lib/ai-pricing";
import { HubCard, SectionRule } from "@/components/marketing/PricingBits";

/** Homepage: "Pick the right AI" and "For makers" cards, linking to the resource pages. */
export function HubSections() {
  const { models, providers } = pricingToday();

  return (
    <div className="container-classic space-y-12 pb-12 pt-2">
      <section aria-labelledby="pick-the-right-ai">
        <SectionRule id="pick-the-right-ai" title="Pick the right AI" right="Compared and checked" />
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <HubCard
            href="/ai-pricing"
            title="AI API pricing"
            description={`Price per 1M tokens across ${providers.length} providers, with a monthly cost calculator.`}
            meta={`${models.length} models`}
          />
          <HubCard
            href="/ai-coding-agents"
            title="AI coding agents"
            description="Claude Code, Codex, Cursor, Copilot and more: where they run, free plans, price, open source."
            meta={`${codingAgents.length} agents`}
          />
          <HubCard
            href="/mcp-servers"
            title="MCP servers"
            description="Connect Claude, ChatGPT and Cursor to PosteAhora, GitHub, Notion, Stripe and more, by category."
            meta={`${mcpServers.length} servers`}
          />
          {providers.map((p) => {
            const list = providerModels(models, p.slug);
            const cheapest = priceExtremes(list)?.cheapest;
            return (
              <HubCard
                key={p.slug}
                href={`/ai-pricing/${p.slug}`}
                title={`${p.name} API pricing`}
                description={
                  cheapest
                    ? `Every ${p.vendor} model per 1M tokens. From ${formatRate(cheapest.prices.input)} input with ${cheapest.name}.`
                    : `Every ${p.vendor} model per 1M tokens.`
                }
                meta={`${list.length} models`}
              />
            );
          })}
        </div>
      </section>

      <section aria-labelledby="for-makers">
        <SectionRule id="for-makers" title="For makers" right="Launch and stay current" />
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <HubCard
            href="/launch-platforms"
            title="Where to launch"
            description="AI directories, launch platforms and communities, ranked by Domain Rating."
            meta={`${launchPlatforms.length} platforms`}
          />
          <HubCard
            href="/news"
            title="AI news today"
            description="New models, AI tools, funding and regulation, two or three sentences each."
            meta="Every 2 hours"
          />
          <HubCard href="/stats" title="Open stats" description="Our traffic, listings, makers and Domain Rating, in the open." meta="Live" />
        </div>
      </section>
    </div>
  );
}
