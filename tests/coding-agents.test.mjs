import assert from 'node:assert/strict';
import { test } from 'node:test';
import { agentsFaq, filterAgents, openSourceLabel, priceLabel, sortByPrice } from '../lib/coding-agents.ts';
import { codingAgents, retiredAgents } from '../config/coding-agents.config.ts';

test('data is complete and consistent', () => {
  const slugs = codingAgents.map((a) => a.slug);
  assert.equal(new Set(slugs).size, slugs.length, 'unique slugs');
  for (const a of codingAgents) {
    assert.ok(a.forms.length, `${a.slug} has a form`);
    assert.ok(a.sources.length && a.sources.every((s) => s.startsWith('https://')), `${a.slug} has sources`);
    assert.match(a.verifiedOn, /^\d{4}-\d{2}-\d{2}$/);
    if (a.openSource) assert.match(a.openSource.repo, /^https:\/\/github\.com\//);
    if (a.paidPlan?.price != null) assert.ok(a.paidPlan.price > 0);
    if (a.forms.includes('extension')) assert.ok(a.editors?.length, `${a.slug} names its editors`);
  }
  assert.ok(retiredAgents.every((r) => r.source.startsWith('https://')));
});

test('filters combine', () => {
  const openCli = filterAgents(codingAgents, { forms: ['cli'], openSource: true });
  assert.ok(openCli.length > 0);
  assert.ok(openCli.every((a) => a.forms.includes('cli') && a.openSource));
  assert.ok(filterAgents(codingAgents, { byok: true }).every((a) => a.byok === true));
  assert.equal(filterAgents(codingAgents, {}).length, codingAgents.length);
});

test('price sorting puts unknown prices last', () => {
  const sorted = sortByPrice(codingAgents);
  assert.equal(sorted[0].slug, 'cursor');
  const firstUnknown = sorted.findIndex((a) => a.paidPlan?.price == null);
  assert.ok(sorted.slice(firstUnknown).every((a) => a.paidPlan?.price == null));
});

test('labels and FAQ', () => {
  const by = (s) => codingAgents.find((a) => a.slug === s);
  assert.equal(priceLabel(by('cline')), '$9.99/mo · ClinePass');
  assert.equal(priceLabel(by('jules')), 'Jules in Pro · price not stated');
  assert.equal(priceLabel(by('aider')), '—');
  assert.equal(openSourceLabel(by('warp')), 'Public repo');
  assert.equal(openSourceLabel(by('cursor')), 'Not stated');
  const faq = agentsFaq(codingAgents);
  assert.match(faq.find((f) => f.q.includes('open source')).a, /Codex \(Apache-2\.0\)/);
  assert.match(faq.at(-1).a, /^Cursor's Plus plan at \$8\/mo/);
});
