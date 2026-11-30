import { siteConfig } from "@/config/site.config";
import { jsonLdSafe } from "@/lib/seo-client";
import { formatRate, hubFaq, longDate, monthYear, priceExtremes } from "@/lib/ai-pricing-math";
import { breadcrumbSchema, faqSchema, lastVerified, pricingToday, providerModels } from "@/lib/ai-pricing";
import { AiPricingCalculator } from "@/components/marketing/AiPricingCalculator";
import { FaqList, HubCard, SectionRule } from "@/components/marketing/PricingBits";

// Hourly, so a scheduled price change shows on the day it takes effect.
export const revalidate = 3600;

export async function generateMetadata() {
  const { day, models, providers } = pricingToday();
  const title = `AI API pricing (${monthYear(day)}): compare ${models.length} LLM prices`;
  const description = `Price per 1M tokens for ${models.length} models from ${providers.map((p) => p.vendor).join(", ")}, with a monthly cost calculator. Copied from each provider's pricing page.`;
  return {
    title,
    description,
    alternates: { canonical: `${siteConfig.url}/ai-pricing` },
    openGraph: { title, description, type: "website", url: `${siteConfig.url}/ai-pricing` },
  };
}

export default function AiPricingPage() {
  const { day, models, providers } = pricingToday();
  const faq = hubFaq(providers, models);
  const verified = lastVerified();

  return (
    <div className="min-h-screen bg-transparent">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdSafe(faqSchema(faq)) }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdSafe(breadcrumbSchema([{ name: "Home", path: "/" }, { name: "AI API pricing", path: "/ai-pricing" }])) }}
      />
      <div className="mx-auto w-full max-w-5xl px-6 pb-16 pt-14">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">Pick the right AI</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-foreground sm:text-5xl">AI API pricing</h1>
        <p className="mt-4 max-w-2xl text-[14px] leading-relaxed text-muted-foreground">
          Price per million tokens for {models.length} models from {providers.map((p) => p.vendor).join(", ")}, and what your workload
          would cost each month. Every price is copied from the provider&rsquo;s own pricing page, last checked {longDate(verified)}.
        </p>

        <div className="mt-10">
          <AiPricingCalculator models={models} providers={providers.map((p) => ({ slug: p.slug, name: p.name }))} />
        </div>

        <section className="mt-14" aria-labelledby="by-provider">
          <SectionRule id="by-provider" title="Pricing by provider" right="Every model, notes and FAQ" />
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {providers.map((p) => {
              const list = providerModels(models, p.slug);
              const cheapest = priceExtremes(list)?.cheapest;
              return (
                <HubCard
                  key={p.slug}
                  href={`/ai-pricing/${p.slug}`}
                  title={`${p.name} API pricing`}
                  description={cheapest ? `From ${formatRate(cheapest.prices.input)} in / ${formatRate(cheapest.prices.output)} out per 1M tokens (${cheapest.name}).` : p.vendor}
                  meta={`${list.length} models`}
                />
              );
            })}
          </div>
        </section>

        <section className="mt-14" aria-labelledby="pricing-faq">
          <SectionRule id="pricing-faq" title="FAQ" />
          <FaqList items={faq} />
        </section>

        <p className="mt-8 max-w-3xl text-[11px] leading-relaxed text-muted-foreground">
          Standard-tier prices in US dollars as of {longDate(day)}. Batch discounts, regional surcharges and long-context rates are listed on each
          provider&rsquo;s page. Sources:{" "}
          {providers.map((p, i) => (
            <span key={p.slug}>
              <a href={p.pricingUrl} target="_blank" rel="noopener noreferrer nofollow" className="underline-offset-2 hover:text-foreground hover:underline">
                {p.vendor}
              </a>
              {i < providers.length - 1 ? ", " : "."}
            </span>
          ))}
        </p>
      </div>
    </div>
  );
}
