/**
 * Server-side glue for the AI pricing pages: today's prices, lookups and the
 * JSON-LD both pages share. Prices and math live in config/ai-pricing.config.ts
 * and lib/ai-pricing-math.ts.
 */
import { siteConfig } from '@/config/site.config';
import { aiModels, aiProviders } from '@/config/ai-pricing.config';
import { blendedPrice, modelsOn, todayUtc, type FaqItem, type PricedModel } from '@/lib/ai-pricing-math';

export function pricingToday(now = new Date()) {
  const day = todayUtc(now);
  const models = modelsOn(aiModels, day);
  return { day, providers: aiProviders, models };
}

export function providerBySlug(slug: string) {
  return aiProviders.find((p) => p.slug === slug) ?? null;
}

/** A provider's models, cheapest first. */
export function providerModels(models: PricedModel[], slug: string): PricedModel[] {
  return models.filter((m) => m.provider === slug).sort((a, b) => blendedPrice(a.prices) - blendedPrice(b.prices));
}

/** The most recent `verifiedOn` across providers. */
export function lastVerified(): string {
  return aiProviders.map((p) => p.verifiedOn).sort().at(-1) ?? todayUtc();
}

export function faqSchema(items: FaqItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
}

export function breadcrumbSchema(trail: Array<{ name: string; path: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.name, item: `${siteConfig.url}${t.path}` })),
  };
}
