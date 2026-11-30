/**
 * LLM API prices for /ai-pricing and /ai-pricing/[provider].
 *
 * Every number is copied from the provider's own pricing page on the date in
 * `verifiedOn`; nothing is estimated. Prices are USD per 1M tokens, standard
 * (not batch) tier, for prompts below any long-context threshold. A scheduled
 * change goes in `changes` with the date it takes effect, and the pages pick
 * the price in force on the day they render. Update `verifiedOn` whenever a
 * provider's rows are re-checked.
 */
import type { AiModel, AiProvider } from '@/lib/ai-pricing-math';

export const aiProviders: AiProvider[] = [
  {
    slug: 'claude',
    name: 'Claude',
    vendor: 'Anthropic',
    pricingUrl: 'https://platform.claude.com/docs/en/about-claude/pricing',
    verifiedOn: '2026-11-29',
    notes: [
      'Prompt caching: a 5-minute cache write costs 1.25x the input price and a 1-hour write 2x. Cache reads cost 0.1x the input price on most models, 0.05x on Claude Opus 5.5 and Sonnet 5.5, and 0.025x on Claude Fable 5.2 and 5.1.',
      'The Batch API halves input and output prices.',
      'Claude 4.6 and later models (except Haiku 5.5) bill the full 1M context window at standard prices. Claude Haiku 5.5 costs $0.50 input / $2.50 output for prompts over 100,000 tokens.',
      'US-only inference (inference_geo: "us") adds 10% on Claude 4.6 and later models.',
      'Claude 4.7 and later models use a newer tokenizer that produces about 30% more tokens for the same text than Claude Sonnet 4.6 and earlier.',
    ],
  },
  {
    slug: 'openai',
    name: 'OpenAI',
    vendor: 'OpenAI',
    pricingUrl: 'https://developers.openai.com/api/docs/pricing',
    verifiedOn: '2026-11-29',
    notes: [
      'Prices are for prompts up to 272K input tokens. GPT-6 through GPT-5.4 models charge more above that; for example GPT-6.2 Astra input rises from $8 to $16 and output from $40 to $60.',
      'Batch, Flex and Priority processing are priced separately and not shown here.',
    ],
  },
  {
    slug: 'gemini',
    name: 'Gemini',
    vendor: 'Google',
    pricingUrl: 'https://aistudio.google.com/docs/pricing',
    verifiedOn: '2026-11-29',
    notes: [
      'Paid tier, standard (not batch) prices for text input. Several models also have a free tier with lower rate limits.',
      'Gemini 4 Carbon and Gemini 4 Argon double in price on December 1, 2026; Gemini 3.8 Flash and 3.6 Flash double on January 1, 2027. This page shows the price in force today.',
      'Context caching also charges storage per 1M tokens per hour.',
    ],
  },
  {
    slug: 'deepseek',
    name: 'DeepSeek',
    vendor: 'DeepSeek',
    pricingUrl: 'https://api-docs.deepseek.com/quick_start/pricing',
    verifiedOn: '2026-11-29',
    notes: [
      'Prices shown are peak rates. Off-peak rates are half: peak hours are 01:00–04:00 and 06:00–10:00 UTC, Monday to Friday, excluding Chinese public holidays.',
      'The cached price is DeepSeek’s "cache hit" input rate; the input price is the "cache miss" rate.',
    ],
  },
  {
    slug: 'grok',
    name: 'Grok',
    vendor: 'xAI',
    pricingUrl: 'https://docs.x.ai/docs/models',
    verifiedOn: '2026-11-29',
    notes: [
      'Prices are for prompts under 200K tokens. From 200K tokens every Grok model doubles its input, cached and output price, for all tokens in the request.',
    ],
  },
];

const M = 1_000_000;

export const aiModels: AiModel[] = [
  // ─── Anthropic ───────────────────────────────────────────────────────────
  { provider: 'claude', apiId: 'claude-fable-5-2', name: 'Claude Fable 5.2', context: 1 * M, prices: { input: 8, output: 40, cachedInput: 0.2 } },
  { provider: 'claude', apiId: 'claude-fable-5-1', name: 'Claude Fable 5.1', context: 1 * M, prices: { input: 10, output: 50, cachedInput: 0.25 } },
  { provider: 'claude', apiId: 'claude-opus-5-5', name: 'Claude Opus 5.5', context: 1 * M, prices: { input: 4, output: 20, cachedInput: 0.2 } },
  { provider: 'claude', apiId: 'claude-opus-5', name: 'Claude Opus 5', context: 1 * M, prices: { input: 5, output: 25, cachedInput: 0.5 } },
  { provider: 'claude', apiId: 'claude-opus-4-8', name: 'Claude Opus 4.8', context: 1 * M, prices: { input: 5, output: 25, cachedInput: 0.5 } },
  { provider: 'claude', apiId: 'claude-sonnet-5-5', name: 'Claude Sonnet 5.5', context: 1 * M, prices: { input: 2, output: 10, cachedInput: 0.1 } },
  { provider: 'claude', apiId: 'claude-sonnet-5', name: 'Claude Sonnet 5', context: 1 * M, prices: { input: 2, output: 10, cachedInput: 0.2 } },
  { provider: 'claude', apiId: 'claude-sonnet-4-6', name: 'Claude Sonnet 4.6', context: 1 * M, prices: { input: 3, output: 15, cachedInput: 0.3 } },
  { provider: 'claude', apiId: 'claude-haiku-5-5', name: 'Claude Haiku 5.5', context: 1 * M, prices: { input: 0.1, output: 0.5, cachedInput: 0.01 }, note: 'Up to 100K-token prompts; $0.50 / $2.50 above' },
  { provider: 'claude', apiId: 'claude-haiku-4-5', name: 'Claude Haiku 4.5', context: 200_000, prices: { input: 1, output: 5, cachedInput: 0.1 } },

  // ─── OpenAI ──────────────────────────────────────────────────────────────
  { provider: 'openai', apiId: 'gpt-6.2-astra', name: 'GPT-6.2 Astra', prices: { input: 8, output: 40, cachedInput: 0.4 } },
  { provider: 'openai', apiId: 'gpt-6.2-sol', name: 'GPT-6.2 Sol', prices: { input: 2, output: 10, cachedInput: 0.1 } },
  { provider: 'openai', apiId: 'gpt-6-astra', name: 'GPT-6 Astra', prices: { input: 10, output: 50, cachedInput: 1 } },
  { provider: 'openai', apiId: 'gpt-6.1-sol', name: 'GPT-6.1 Sol', prices: { input: 2, output: 10, cachedInput: 0.1 } },
  { provider: 'openai', apiId: 'gpt-6.1-terra', name: 'GPT-6.1 Terra', prices: { input: 1, output: 5, cachedInput: 0.05 } },
  { provider: 'openai', apiId: 'gpt-6-sol', name: 'GPT-6 Sol', prices: { input: 2, output: 10, cachedInput: 0.2 } },
  { provider: 'openai', apiId: 'gpt-6-luna', name: 'GPT-6 Luna', prices: { input: 0.1, output: 0.5, cachedInput: 0.01 } },
  { provider: 'openai', apiId: 'gpt-5.6-sol', name: 'GPT-5.6 Sol', prices: { input: 4, output: 20, cachedInput: 0.4 }, validUntil: '2026-11-30', note: 'Promotional price until November 30, 2026' },
  { provider: 'openai', apiId: 'gpt-5.6-terra', name: 'GPT-5.6 Terra', prices: { input: 2, output: 12, cachedInput: 0.2 } },
  { provider: 'openai', apiId: 'gpt-5.6-luna', name: 'GPT-5.6 Luna', prices: { input: 0.2, output: 1.2, cachedInput: 0.02 } },
  { provider: 'openai', apiId: 'gpt-5.5', name: 'GPT-5.5', prices: { input: 5, output: 30, cachedInput: 0.5 } },
  { provider: 'openai', apiId: 'gpt-5.4', name: 'GPT-5.4', prices: { input: 2.5, output: 15, cachedInput: 0.25 } },
  { provider: 'openai', apiId: 'gpt-5.4-mini', name: 'GPT-5.4 mini', prices: { input: 0.75, output: 4.5, cachedInput: 0.075 } },
  { provider: 'openai', apiId: 'gpt-5.4-nano', name: 'GPT-5.4 nano', prices: { input: 0.2, output: 1.25, cachedInput: 0.02 } },
  { provider: 'openai', apiId: 'gpt-5-mini', name: 'GPT-5 mini', prices: { input: 0.25, output: 2, cachedInput: 0.025 } },
  { provider: 'openai', apiId: 'gpt-5-nano', name: 'GPT-5 nano', prices: { input: 0.05, output: 0.4, cachedInput: 0.005 } },
  { provider: 'openai', apiId: 'gpt-4.1', name: 'GPT-4.1', prices: { input: 2, output: 8, cachedInput: 0.5 } },
  { provider: 'openai', apiId: 'gpt-4o-mini', name: 'GPT-4o mini', prices: { input: 0.15, output: 0.6, cachedInput: 0.075 } },
  { provider: 'openai', apiId: 'o3', name: 'o3', prices: { input: 2, output: 8, cachedInput: 0.5 } },

  // ─── Google ──────────────────────────────────────────────────────────────
  {
    provider: 'gemini', apiId: 'gemini-4-carbon', name: 'Gemini 4 Carbon',
    prices: { input: 2, output: 10, cachedInput: 0.1 },
    changes: [{ from: '2026-12-01', prices: { input: 4, output: 20, cachedInput: 0.2 } }],
  },
  {
    provider: 'gemini', apiId: 'gemini-4-argon', name: 'Gemini 4 Argon',
    prices: { input: 2, output: 10, cachedInput: 0.1 },
    changes: [{ from: '2026-12-01', prices: { input: 4, output: 20, cachedInput: 0.2 } }],
  },
  { provider: 'gemini', apiId: 'gemini-4-neon', name: 'Gemini 4 Neon', prices: { input: 3, output: 15, cachedInput: 0.15 } },
  { provider: 'gemini', apiId: 'gemini-4-hydrogen', name: 'Gemini 4 Hydrogen', prices: { input: 1.5, output: 7.5, cachedInput: 0.075 }, freeTier: true },
  {
    provider: 'gemini', apiId: 'gemini-3.8-flash', name: 'Gemini 3.8 Flash',
    prices: { input: 0.75, output: 3.75, cachedInput: 0.075 }, freeTier: true,
    changes: [{ from: '2027-01-01', prices: { input: 1.5, output: 7.5, cachedInput: 0.15 } }],
  },
  {
    provider: 'gemini', apiId: 'gemini-3.6-flash', name: 'Gemini 3.6 Flash',
    prices: { input: 0.75, output: 3.75, cachedInput: 0.075 }, freeTier: true,
    changes: [{ from: '2027-01-01', prices: { input: 1.5, output: 7.5, cachedInput: 0.15 } }],
  },
  { provider: 'gemini', apiId: 'gemini-3.5-flash-lite', name: 'Gemini 3.5 Flash-Lite', prices: { input: 0.3, output: 2.5, cachedInput: 0.03 }, freeTier: true },
  { provider: 'gemini', apiId: 'gemini-3.1-pro-preview', name: 'Gemini 3.1 Pro (preview)', prices: { input: 2, output: 12, cachedInput: 0.2 }, note: 'Up to 200K-token prompts; $4 / $18 above' },
  { provider: 'gemini', apiId: 'gemini-3.1-flash-lite', name: 'Gemini 3.1 Flash-Lite', prices: { input: 0.25, output: 1.5, cachedInput: 0.025 }, freeTier: true },
  { provider: 'gemini', apiId: 'gemini-2.5-flash-lite', name: 'Gemini 2.5 Flash-Lite', prices: { input: 0.1, output: 0.4, cachedInput: 0.01 }, freeTier: true },

  // ─── DeepSeek (peak rates) ──────────────────────────────────────────────
  { provider: 'deepseek', apiId: 'deepseek-v4-pro', name: 'DeepSeek V4 Pro', context: 1 * M, prices: { input: 1.32, output: 3.96, cachedInput: 0.044 }, note: 'Half price off-peak' },
  { provider: 'deepseek', apiId: 'deepseek-flash', name: 'DeepSeek V4.1 Flash', context: 1 * M, prices: { input: 0.3, output: 1.2, cachedInput: 0.006 }, note: 'Half price off-peak' },

  // ─── xAI ─────────────────────────────────────────────────────────────────
  { provider: 'grok', apiId: 'grok-4.7', name: 'Grok 4.7', context: 500_000, prices: { input: 2, output: 6, cachedInput: 0.5 } },
  { provider: 'grok', apiId: 'grok-4.6', name: 'Grok 4.6', context: 500_000, prices: { input: 2, output: 6, cachedInput: 0.5 } },
  { provider: 'grok', apiId: 'grok-4.5', name: 'Grok 4.5', context: 500_000, prices: { input: 2, output: 6, cachedInput: 0.3 } },
  { provider: 'grok', apiId: 'grok-4.3', name: 'Grok 4.3', context: 1 * M, prices: { input: 1.25, output: 2.5, cachedInput: 0.2 } },
  { provider: 'grok', apiId: 'grok-4.20-0309-reasoning', name: 'Grok 4.20 Reasoning', context: 1 * M, prices: { input: 1.25, output: 2.5, cachedInput: 0.2 } },
  { provider: 'grok', apiId: 'grok-4.20-0309-non-reasoning', name: 'Grok 4.20', context: 1 * M, prices: { input: 1.25, output: 2.5, cachedInput: 0.2 } },
];
