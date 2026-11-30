/**
 * Types and pure math for the AI API pricing pages. No imports, so
 * tests/ai-pricing.test.mjs can load it directly.
 */

/** USD per 1M tokens. */
export type PriceSet = { input: number; output: number; cachedInput: number | null };

export type AiModel = {
  provider: string;
  apiId: string;
  name: string;
  prices: PriceSet;
  /** Scheduled price changes, each in force from its date (UTC, YYYY-MM-DD). */
  changes?: Array<{ from: string; prices: PriceSet }>;
  /** Last day the listed price is valid; the model is hidden after it. */
  validUntil?: string;
  /** Context window in tokens, when the provider states it. */
  context?: number;
  freeTier?: boolean;
  note?: string;
};

export type AiProvider = {
  slug: string;
  name: string;
  vendor: string;
  pricingUrl: string;
  verifiedOn: string;
  notes: string[];
};

/** A model with the price in force on a given day, ready to send to the client. */
export type PricedModel = Omit<AiModel, 'changes'> & {
  /** The next scheduled change after that day, if any. */
  upcoming: { from: string; prices: PriceSet } | null;
};

export type Workload = {
  /** Input tokens per request. */
  inputTokens: number;
  /** Output tokens per request. */
  outputTokens: number;
  requestsPerDay: number;
  /** Share of input tokens served from cache, 0…1. */
  cachedShare: number;
};

export const DAYS_PER_MONTH = 30;

export function todayUtc(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/** The price a model charges on `day`, applying any change that has taken effect. */
export function priceOn(model: AiModel, day: string): PriceSet {
  let current = model.prices;
  for (const change of [...(model.changes ?? [])].sort((a, b) => a.from.localeCompare(b.from))) {
    if (change.from <= day) current = change.prices;
  }
  return current;
}

/** Every model still on sale on `day`, priced for that day. */
export function modelsOn(models: AiModel[], day: string): PricedModel[] {
  return models
    .filter((m) => !m.validUntil || m.validUntil >= day)
    .map(({ changes, ...rest }) => {
      const next = [...(changes ?? [])].sort((a, b) => a.from.localeCompare(b.from)).find((c) => c.from > day) ?? null;
      return { ...rest, prices: priceOn({ ...rest, changes }, day), upcoming: next };
    });
}

/** Cost in USD of one request. Without a cached price, cached tokens bill at the input price. */
export function requestCost(prices: PriceSet, inputTokens: number, outputTokens: number, cachedShare = 0): number {
  const share = Math.min(1, Math.max(0, cachedShare));
  const cached = inputTokens * share;
  const fresh = inputTokens - cached;
  const cachedRate = prices.cachedInput ?? prices.input;
  return (fresh * prices.input + cached * cachedRate + outputTokens * prices.output) / 1_000_000;
}

export function monthlyCost(prices: PriceSet, w: Workload): number {
  return requestCost(prices, w.inputTokens, w.outputTokens, w.cachedShare) * w.requestsPerDay * DAYS_PER_MONTH;
}

/** "$0.0042", "$1.25", "$1,234" — enough digits to compare small numbers. */
export function formatUsd(value: number): string {
  if (!Number.isFinite(value)) return '—';
  if (value === 0) return '$0';
  if (value < 0.01) return `$${value.toPrecision(2)}`;
  if (value < 100) return `$${value.toFixed(2)}`;
  return `$${Math.round(value).toLocaleString('en-US')}`;
}

/** A per-1M price as printed in tables: "$0.10", "$0.005", "$40". */
export function formatRate(value: number | null): string {
  if (value === null) return '—';
  if (value >= 10 && Number.isInteger(value)) return `$${value}`;
  const fixed = value < 0.1 ? value.toFixed(3).replace(/0$/, '') : value.toFixed(2);
  return `$${fixed}`;
}

/** "1M", "500K", "200K". */
export function formatContext(tokens: number | undefined): string {
  if (!tokens) return '—';
  if (tokens >= 1_000_000) return `${tokens / 1_000_000}M`;
  return `${Math.round(tokens / 1000)}K`;
}

/** Cheapest first by a blended price (3 input : 1 output), a common chat mix. */
export function blendedPrice(p: PriceSet): number {
  return (3 * p.input + p.output) / 4;
}

export type FaqItem = { q: string; a: string };

function priceLine(m: PricedModel): string {
  const cached = m.prices.cachedInput !== null ? `, ${formatRate(m.prices.cachedInput)} for cached input` : '';
  return `${formatRate(m.prices.input)} per million input tokens and ${formatRate(m.prices.output)} per million output tokens${cached}`;
}

/** Cheapest and most expensive by blended price (3 input : 1 output). */
export function priceExtremes(models: PricedModel[]): { cheapest: PricedModel; priciest: PricedModel } | null {
  if (!models.length) return null;
  const sorted = [...models].sort((a, b) => blendedPrice(a.prices) - blendedPrice(b.prices));
  return { cheapest: sorted[0], priciest: sorted[sorted.length - 1] };
}

/** FAQ for one provider's page, written from its rows only. */
export function providerFaq(provider: AiProvider, models: PricedModel[], featured = 4): FaqItem[] {
  const ext = priceExtremes(models);
  if (!ext) return [];
  const label = `${provider.name} API`;
  const items: FaqItem[] = [
    {
      q: `What is the cheapest ${provider.name} model?`,
      a: `${ext.cheapest.name} (${ext.cheapest.apiId}) is the cheapest ${label} model we list, at ${priceLine(ext.cheapest)}.`,
    },
    {
      q: `What is the most expensive ${provider.name} model?`,
      a: `${ext.priciest.name} (${ext.priciest.apiId}) costs ${priceLine(ext.priciest)}.`,
    },
  ];
  for (const m of models.slice(0, featured)) {
    if (m === ext.cheapest || m === ext.priciest) continue;
    items.push({ q: `How much does ${m.name} cost?`, a: `${m.name} (${m.apiId}) costs ${priceLine(m)}.${m.note ? ` ${m.note}.` : ''}` });
  }
  const free = models.filter((m) => m.freeTier).map((m) => m.name);
  if (free.length) {
    items.push({ q: `Does the ${label} have a free tier?`, a: `Yes, with lower rate limits, for ${free.join(', ')}. Other models are paid only.` });
  }
  items.push({
    q: `Where do these ${provider.name} prices come from?`,
    a: `From ${provider.vendor}'s own pricing page, checked on ${longDate(provider.verifiedOn)}. Prices are in US dollars, standard tier, per million tokens.`,
  });
  return items;
}

/** FAQ for the all-providers hub. */
export function hubFaq(providers: AiProvider[], models: PricedModel[]): FaqItem[] {
  const ext = priceExtremes(models);
  if (!ext) return [];
  const byProvider = new Map(providers.map((p) => [p.slug, p]));
  const vendor = (m: PricedModel) => byProvider.get(m.provider)?.vendor ?? m.provider;
  const cheapestPerProvider = providers
    .map((p) => priceExtremes(models.filter((m) => m.provider === p.slug))?.cheapest)
    .filter(Boolean) as PricedModel[];
  return [
    {
      q: 'What is the cheapest LLM API?',
      a: `By a 3:1 input-to-output mix, the cheapest model we list is ${ext.cheapest.name} from ${vendor(ext.cheapest)}, at ${priceLine(ext.cheapest)}.`,
    },
    {
      q: 'What is the cheapest model from each provider?',
      a: cheapestPerProvider.map((m) => `${vendor(m)}: ${m.name} (${formatRate(m.prices.input)} in / ${formatRate(m.prices.output)} out)`).join('; ') + '.',
    },
    {
      q: 'How is LLM API usage priced?',
      a: 'Per token, with separate prices for input (your prompt) and output (the model’s reply), quoted per million tokens. Output usually costs 4–8 times more than input. A token is roughly three quarters of an English word.',
    },
    {
      q: 'How does prompt caching lower the cost?',
      a: 'When the start of a prompt repeats across requests (a system prompt, documents, chat history), providers bill those tokens at a cached-input price that is often 90% or more below the normal input price. The calculator lets you set the share of input served from cache.',
    },
    {
      q: 'How often are these prices updated?',
      a: `Each provider’s prices are copied from its official pricing page; the date checked is shown next to each provider. Announced price changes are applied on the day they take effect.`,
    },
  ];
}

/** "November 29, 2026". */
export function longDate(day: string): string {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

/** "November 2026", for titles. */
export function monthYear(day: string): string {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}
