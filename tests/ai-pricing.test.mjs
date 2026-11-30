import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  blendedPrice, formatContext, formatRate, formatUsd, modelsOn, monthlyCost, priceOn, requestCost,
} from '../lib/ai-pricing-math.ts';

const gemini = {
  provider: 'gemini', apiId: 'g', name: 'G',
  prices: { input: 2, output: 10, cachedInput: 0.1 },
  changes: [{ from: '2026-12-01', prices: { input: 4, output: 20, cachedInput: 0.2 } }],
};
const promo = { provider: 'openai', apiId: 'p', name: 'P', prices: { input: 4, output: 20, cachedInput: null }, validUntil: '2026-11-30' };

test('priceOn applies a change from its first day', () => {
  assert.equal(priceOn(gemini, '2026-11-30').input, 2);
  assert.equal(priceOn(gemini, '2026-12-01').input, 4);
  assert.equal(priceOn(gemini, '2027-03-01').output, 20);
});

test('modelsOn hides expired prices and reports the next change', () => {
  const nov = modelsOn([gemini, promo], '2026-11-30');
  assert.equal(nov.length, 2);
  assert.equal(nov[0].upcoming.from, '2026-12-01');
  assert.equal('changes' in nov[0], false);
  const dec = modelsOn([gemini, promo], '2026-12-01');
  assert.deepEqual(dec.map((m) => m.apiId), ['g']);
  assert.equal(dec[0].upcoming, null);
  assert.equal(dec[0].prices.input, 4);
});

test('request and monthly cost, with caching', () => {
  const p = { input: 2, output: 10, cachedInput: 0.2 };
  // 1M input + 1M output = $12
  assert.equal(requestCost(p, 1_000_000, 1_000_000), 12);
  // half the input cached: 0.5*2 + 0.5*0.2 + 10
  assert.ok(Math.abs(requestCost(p, 1_000_000, 1_000_000, 0.5) - 11.1) < 1e-9);
  // no cached price: cached tokens bill at the input price
  assert.equal(requestCost({ ...p, cachedInput: null }, 1_000_000, 0, 1), 2);
  // 1000 in / 500 out, 100 req/day, 30 days
  const m = monthlyCost(p, { inputTokens: 1000, outputTokens: 500, requestsPerDay: 100, cachedShare: 0 });
  assert.ok(Math.abs(m - 21) < 1e-9);
});

test('formatting', () => {
  assert.equal(formatUsd(0.0042), '$0.0042');
  assert.equal(formatUsd(1.256), '$1.26');
  assert.equal(formatUsd(1234.4), '$1,234');
  assert.equal(formatRate(0.1), '$0.10');
  assert.equal(formatRate(0.005), '$0.005');
  assert.equal(formatRate(0.075), '$0.075');
  assert.equal(formatRate(40), '$40');
  assert.equal(formatRate(1.25), '$1.25');
  assert.equal(formatRate(null), '—');
  assert.equal(formatContext(1_000_000), '1M');
  assert.equal(formatContext(200_000), '200K');
  assert.equal(blendedPrice({ input: 2, output: 10, cachedInput: null }), 4);
});

test('pricing data is complete and consistent', async () => {
  const { aiModels, aiProviders } = await import('../config/ai-pricing.config.ts');
  const slugs = new Set(aiProviders.map((p) => p.slug));
  assert.equal(slugs.size, aiProviders.length, 'provider slugs are unique');
  const ids = aiModels.map((m) => `${m.provider}/${m.apiId}`);
  assert.equal(new Set(ids).size, ids.length, 'model ids are unique per provider');
  for (const p of aiProviders) {
    assert.ok(aiModels.some((m) => m.provider === p.slug), `${p.slug} has models`);
    assert.match(p.verifiedOn, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(p.pricingUrl, /^https:\/\//);
  }
  for (const m of aiModels) {
    assert.ok(slugs.has(m.provider), `${m.apiId} has a known provider`);
    for (const set of [m.prices, ...(m.changes ?? []).map((c) => c.prices)]) {
      assert.ok(set.input > 0 && set.output > 0, `${m.apiId} prices are positive`);
      assert.ok(set.cachedInput === null || (set.cachedInput >= 0 && set.cachedInput < set.input), `${m.apiId} cached price is below input`);
    }
  }
});

test('FAQs are built from the data', async () => {
  const { aiModels, aiProviders } = await import('../config/ai-pricing.config.ts');
  const { hubFaq, modelsOn, providerFaq } = await import('../lib/ai-pricing-math.ts');
  const models = modelsOn(aiModels, '2026-11-29');
  const claude = aiProviders.find((p) => p.slug === 'claude');
  const faq = providerFaq(claude, models.filter((m) => m.provider === 'claude'));
  assert.match(faq[0].a, /^Claude Haiku 5\.5 \(claude-haiku-5-5\) is the cheapest Claude API model we list, at \$0\.10 per million input tokens and \$0\.50 per million output tokens, \$0\.01 for cached input\.$/);
  assert.match(faq[1].a, /^Claude Fable 5\.1/);
  assert.ok(faq.some((f) => f.q === 'How much does Claude Opus 5.5 cost?'));
  assert.match(faq.at(-1).a, /November 29, 2026/);
  const hub = hubFaq(aiProviders, models);
  assert.match(hub[0].a, /GPT-5 nano from OpenAI/);
  assert.ok(hub[1].a.includes('Anthropic: Claude Haiku 5.5'));
});
