import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  decodeEntities, digestDate, extractArticleText, isDigestDate, isNearDuplicateTitle,
  mentionsAi, normalizeUrl, parseFeed, stripHtml, titleSimilarity,
} from '../lib/news/news-utils.ts';

const RSS = `<?xml version="1.0"?><rss><channel><title>Feed</title>
<item><title><![CDATA[OpenAI ships GPT-6 &amp; a new API]]></title>
<link>https://example.com/a?utm_source=rss&amp;id=7#top</link>
<pubDate>Sun, 29 Nov 2026 14:00:00 GMT</pubDate>
<description>&lt;p&gt;The &lt;b&gt;new&lt;/b&gt; model is faster.&lt;/p&gt;</description></item>
<item><title>No link</title></item>
</channel></rss>`;

const ATOM = `<feed><entry><title type="html">Claude 5 &#8217;s release</title>
<link rel="replies" href="https://example.com/comments"/>
<link rel="alternate" href="https://example.org/post/"/>
<updated>2026-11-28T10:00:00Z</updated><summary>Short &amp;amp; sweet</summary></entry></feed>`;

test('parses RSS items, unwraps CDATA and strips escaped HTML', () => {
  const [item, ...rest] = parseFeed(RSS);
  assert.equal(rest.length, 0, 'items without a link are dropped');
  assert.equal(item.title, 'OpenAI ships GPT-6 & a new API');
  assert.equal(item.link, 'https://example.com/a?utm_source=rss&id=7#top');
  assert.equal(item.publishedAt, '2026-11-29T14:00:00.000Z');
  assert.equal(item.summary, 'The new model is faster.');
});

test('parses Atom entries and prefers the alternate link', () => {
  const [entry] = parseFeed(ATOM);
  assert.equal(entry.link, 'https://example.org/post/');
  assert.equal(entry.title, 'Claude 5 ’s release');
  assert.equal(entry.publishedAt, '2026-11-28T10:00:00.000Z');
  assert.equal(entry.summary, 'Short & sweet');
});

test('normalizeUrl drops tracking, fragment, www and trailing slash, and sorts params', () => {
  assert.equal(normalizeUrl('http://WWW.Example.com/a/?utm_source=x&b=2&a=1&fbclid=z#frag'), 'https://example.com/a?a=1&b=2');
  assert.equal(normalizeUrl('https://example.com/'), 'https://example.com/');
  assert.equal(normalizeUrl('not a url'), 'not a url');
});

test('decodeEntities does not double-decode', () => {
  assert.equal(decodeEntities('&amp;lt;b&amp;gt;'), '&lt;b&gt;');
  assert.equal(stripHtml('<script>x()</script><p>Hi&nbsp;there</p>'), 'Hi there');
});

test('near-duplicate titles are caught, different stories are not', () => {
  const a = 'OpenAI releases GPT-6 with a 2M token context window';
  assert.ok(titleSimilarity(a, 'OpenAI releases GPT-6 with 2M token context window') > 0.9);
  assert.ok(isNearDuplicateTitle('OpenAI releases GPT-6, with a 2M token context window', [a]));
  assert.ok(!isNearDuplicateTitle('Google releases Gemini 4 with a 2M token context window', [a]));
});

test('mentionsAi matches AI terms as words only', () => {
  assert.ok(mentionsAi('FTC sues maker of AI chatbot'));
  assert.ok(mentionsAi('Running Llama on a laptop'));
  assert.ok(!mentionsAi('FTC finalizes order on Beretta and Ruger deal'));
  assert.ok(!mentionsAi('Said the chairman'));
});

test('extractArticleText keeps the description and real paragraphs, skips chrome', () => {
  const html = `<meta property="og:description" content="A model launch."><nav><p>Home About Contact Pricing Careers Blog Docs Support Status Legal</p></nav>
  <p>Short.</p><p>The company said the model scores higher on coding benchmarks than its previous release.</p>`;
  assert.equal(extractArticleText(html), 'A model launch.\nThe company said the model scores higher on coding benchmarks than its previous release.');
});

test('digest dates', () => {
  assert.equal(digestDate('2026-11-29T23:59:00Z'), '2026-11-29');
  assert.ok(isDigestDate('2026-11-29'));
  assert.ok(!isDigestDate('2026-02-30'));
  assert.ok(!isDigestDate('2026-1-01'));
});

test('parseNewsVerdict accepts a well-formed story and rejects bad answers', async () => {
  const { parseNewsVerdict } = await import('../lib/news/news-utils.ts');
  const cats = ['models', 'policy'];
  const summary = 'OpenAI released GPT-6 to API customers on Sunday. The model has a 2M token context window and costs less per token than GPT-5. Developers can switch by changing the model name.';
  const good = parseNewsVerdict('Sure:\n{"keep":true,"title":"OpenAI releases GPT-6","summary":"' + summary + '","category":"models","importance":9}', cats);
  assert.deepEqual(good, { keep: true, title: 'OpenAI releases GPT-6', summary, category: 'models', importance: 5 });
  assert.equal(parseNewsVerdict('nope', cats).keep, false);
  assert.deepEqual(parseNewsVerdict('{"keep":false,"reason":"duplicate","duplicate_of":3}', cats), { keep: false, reason: 'duplicate', duplicateOf: 3 });
  assert.equal(parseNewsVerdict(JSON.stringify({ keep: true, title: 'T', summary, category: 'gossip', importance: 3 }), cats).reason, 'bad-category');
  assert.equal(parseNewsVerdict(JSON.stringify({ keep: true, title: 'T', summary: 'Too short.', category: 'models' }), cats).reason, 'bad-summary');
  assert.equal(parseNewsVerdict(JSON.stringify({ keep: true, title: 'T', summary: summary + ' See https://x.y', category: 'models' }), cats).reason, 'markup');
});
