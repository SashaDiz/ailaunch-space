import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MCP_CATEGORIES, authLabel, mcpFaq, searchServers, serversIn, sortServers } from '../lib/mcp-servers.ts';
import { mcpServers } from '../config/mcp-servers.config.ts';

test('data is complete and consistent', () => {
  const slugs = mcpServers.map((s) => s.slug);
  assert.equal(new Set(slugs).size, slugs.length, 'unique slugs');
  for (const s of mcpServers) {
    assert.ok(s.categories.length && s.categories.every((c) => c in MCP_CATEGORIES), `${s.slug} has known categories`);
    assert.match(s.docs, /^https:\/\//);
    if (s.remoteUrl) assert.match(s.remoteUrl, /^https:\/\//);
    assert.ok(s.description.length > 20);
  }
  for (const c of Object.keys(MCP_CATEGORIES)) assert.ok(serversIn(mcpServers, c).length > 0, `${c} is not empty`);
});

test('PosteAhora is first overall and in each of its categories', () => {
  const featured = mcpServers.filter((s) => s.featured).map((s) => s.slug);
  assert.deepEqual(featured, ['posteahora']);
  assert.equal(sortServers(mcpServers)[0].slug, 'posteahora');
  assert.equal(serversIn(mcpServers, 'marketing')[0].slug, 'posteahora');
  assert.equal(serversIn(mcpServers, 'automation')[0].slug, 'posteahora');
});

test('official servers come before community ones', () => {
  const ref = serversIn(mcpServers, 'web');
  const lastOfficial = ref.map((s) => s.official).lastIndexOf(true);
  const firstCommunity = ref.findIndex((s) => !s.official);
  assert.ok(firstCommunity === -1 || firstCommunity > lastOfficial);
});

test('search, labels and FAQ', () => {
  assert.deepEqual(searchServers(mcpServers, 'postgres').map((s) => s.slug).sort(), ['neon']);
  assert.equal(searchServers(mcpServers, '  ').length, mcpServers.length);
  const by = (slug) => mcpServers.find((s) => s.slug === slug);
  assert.equal(authLabel(by('posteahora')), 'OAuth or API key');
  assert.equal(authLabel(by('canva')), 'Not stated');
  const marketing = mcpFaq(mcpServers, 'marketing');
  assert.match(marketing.find((f) => f.q.startsWith('What is the best')).a, /^PosteAhora: .*https:\/\/mcp\.posteahora\.com\/mcp\.$/);
  assert.equal(mcpFaq(mcpServers)[0].q, 'What is an MCP server?');
});
