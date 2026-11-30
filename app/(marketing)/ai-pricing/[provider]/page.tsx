import Link from "next/link";
import { notFound } from "next/navigation";
import { siteConfig } from "@/config/site.config";
import { aiProviders } from "@/config/ai-pricing.config";
import { jsonLdSafe } from "@/lib/seo-client";
import { formatRate, longDate, monthYear, priceExtremes, providerFaq } from "@/lib/ai-pricing-math";
import { breadcrumbSchema, faqSchema, pricingToday, providerBySlug, providerModels } from "@/lib/ai-pricing";
import { AiPricingCalculator } from "@/components/marketing/AiPricingCalculator";
import { FaqList, HubCard, SectionRule } from "@/components/marketing/PricingBits";

export const revalidate = 3600;
export const dynamicParams = false;

export function generateStaticParams() {
  return aiProviders.map((p) => ({ provider: p.slug }));
}

type Props = { params: Promise<{ provider: string }> };

export async function generateMetadata({ params }: Props) {
  const { provider: slug } = await params;
  const provider = providerBySlug(slug);
  if (!provider) return {};
  const { day, models } = pricingToday();
  const list = providerModels(models, slug);
  const ext = priceExtremes(list);
  const title = `${provider.name} API pricing (${monthYear(day)}): every ${provider.name} model per 1M tokens`;
  const description = ext
    ? `${provider.name} API prices for ${list.length} models, from ${ext.cheapest.name} at ${formatRate(ext.cheapest.prices.input)} input / ${formatRate(ext.cheapest.prices.output)} output to ${ext.priciest.name} at ${formatRate(ext.priciest.prices.input)} / ${formatRate(ext.priciest.prices.output)} per 1M tokens, with a cost calculator.`
    : `${provider.name} API prices per 1M tokens.`;
  return {
    title,
    description,
    alternates: { canonical: `${siteConfig.url}/ai-pricing/${slug}` },
    openGraph: { title, description, type: "website", url: `${siteConfig.url}/ai-pricing/${slug}` },
  };
}

export default async function ProviderPricingPage({ params }: Props) {
  const { provider: slug } = await params;
  const provider = providerBySlug(slug);
  if (!provider) notFound();
  const { models } = pricingToday();
  const list = providerModels(models, slug);
  const ext = priceExtremes(list);
  // Config order puts each provider's current flagships first: those get their own question.
  const faq = providerFaq(provider, models.filter((m) => m.provider === slug), 6);
  const others = aiProviders.filter((p) => p.slug !== slug);

  return (
    <div className="min-h-screen bg-transparent">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdSafe(faqSchema(faq)) }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdSafe(
            breadcrumbSchema([
              { name: "Home", path: "/" },
              { name: "AI API pricing", path: "/ai-pricing" },
              { name: `${provider.name} API pricing`, path: `/ai-pricing/${slug}` },
            ])
          ),
        }}
      />
      <div className="mx-auto w-full max-w-5xl px-6 pb-16 pt-14">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
          <Link href="/ai-pricing" className="hover:underline">AI API pricing</Link>
        </p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-foreground sm:text-5xl">{provider.name} API pricing</h1>
        <p className="mt-4 max-w-2xl text-[14px] leading-relaxed text-muted-foreground">
          {list.length} {provider.vendor} models, priced per million tokens.
          {ext ? (
            <>
              {" "}The cheapest is {ext.cheapest.name} at {formatRate(ext.cheapest.prices.input)} input and {formatRate(ext.cheapest.prices.output)} output;
              the most expensive is {ext.priciest.name} at {formatRate(ext.priciest.prices.input)} and {formatRate(ext.priciest.prices.output)}.
            </>
          ) : null}{" "}
          Copied from{" "}
          <a href={provider.pricingUrl} target="_blank" rel="noopener noreferrer nofollow" className="text-foreground underline underline-offset-2 hover:text-primary">
            {provider.vendor}&rsquo;s pricing page
          </a>{" "}
          on {longDate(provider.verifiedOn)}.
        </p>

        <div className="mt-10">
          <AiPricingCalculator models={list} showProviderColumn={false} />
        </div>

        <section className="mt-14" aria-labelledby="pricing-notes">
          <SectionRule id="pricing-notes" title="Good to know" />
          <ul className="mt-4 space-y-2">
            {provider.notes.map((note) => (
              <li key={note} className="flex gap-3 text-[13px] leading-relaxed text-muted-foreground">
                <span aria-hidden className="mt-2 h-1 w-1 shrink-0 bg-primary" />
                <span>{note}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-14" aria-labelledby="pricing-faq">
          <SectionRule id="pricing-faq" title="FAQ" />
          <FaqList items={faq} />
        </section>

        <section className="mt-14" aria-labelledby="other-providers">
          <SectionRule id="other-providers" title="Compare with" />
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {others.map((p) => {
              const n = providerModels(models, p.slug).length;
              return (
                <HubCard key={p.slug} href={`/ai-pricing/${p.slug}`} title={`${p.name} API pricing`} description={`${p.vendor} models per 1M tokens.`} meta={`${n} models`} />
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
