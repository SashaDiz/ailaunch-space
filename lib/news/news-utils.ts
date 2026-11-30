/**
 * Pure helpers for the AI news digest: RSS/Atom parsing, URL normalization,
 * duplicate titles, the AI-topic prefilter and article text extraction.
 * No imports, so tests/news-utils.test.mjs can load this file directly.
 */

export type FeedItem = {
  title: string;
  link: string;
  /** ISO timestamp, or null when the feed gave no usable date. */
  publishedAt: string | null;
  /** Plain-text summary from the feed, possibly empty. */
  summary: string;
};

const NAMED_ENTITIES: Record<string, string> = {
  lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—',
  lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', hellip: '…', middot: '·', bull: '•',
};

export function decodeEntities(input: string): string {
  return input
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => safeCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => safeCodePoint(parseInt(dec, 10)))
    .replace(/&([a-z]+);/gi, (match, name) => NAMED_ENTITIES[name.toLowerCase()] ?? match)
    // Last, so "&amp;lt;" becomes "&lt;" and not "<".
    .replace(/&amp;/g, '&');
}

function safeCodePoint(code: number): string {
  try {
    return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : '';
  } catch {
    return '';
  }
}

function unwrapCdata(input: string): string {
  return input.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
}

/** HTML (or entity-escaped HTML, as feeds often send) to one line of plain text. */
export function stripHtml(input: string): string {
  const once = decodeEntities(unwrapCdata(input || ''));
  return decodeEntities(
    once
      .replace(/<(script|style|noscript)\b[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
  )
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeTag(name: string): string {
  return name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Inner text of the first <name> element in a block, raw (CDATA kept). */
function tagContent(block: string, name: string): string | null {
  const re = new RegExp(`<${escapeTag(name)}(?:\\s[^>]*)?>([\\s\\S]*?)</${escapeTag(name)}>`, 'i');
  const match = block.match(re);
  return match ? match[1] : null;
}

function firstTag(block: string, names: string[]): string | null {
  for (const name of names) {
    const value = tagContent(block, name);
    if (value !== null && value.trim()) return value;
  }
  return null;
}

/** Atom: <link rel="alternate" href="…"/>, or the first <link href> without a rel. */
function atomLink(block: string): string | null {
  const links = block.match(/<link\b[^>]*>/gi) || [];
  let fallback: string | null = null;
  for (const tag of links) {
    const href = tag.match(/\bhref\s*=\s*["']([^"']+)["']/i)?.[1];
    if (!href) continue;
    const rel = tag.match(/\brel\s*=\s*["']([^"']+)["']/i)?.[1];
    if (rel === 'alternate') return href;
    if (!rel && !fallback) fallback = href;
  }
  return fallback;
}

function toIso(raw: string | null): string | null {
  if (!raw) return null;
  const time = Date.parse(stripHtml(raw));
  return Number.isFinite(time) ? new Date(time).toISOString() : null;
}

/** Items of an RSS 2.0 or Atom feed. Items without a title or an http(s) link are dropped. */
export function parseFeed(xml: string): FeedItem[] {
  const blocks = [
    ...Array.from(xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi), (m) => m[1]),
    ...Array.from(xml.matchAll(/<entry\b[^>]*>([\s\S]*?)<\/entry>/gi), (m) => m[1]),
  ];
  const items: FeedItem[] = [];
  for (const block of blocks) {
    const title = stripHtml(tagContent(block, 'title') || '');
    const rawLink = stripHtml(tagContent(block, 'link') || '') || atomLink(block) || stripHtml(tagContent(block, 'guid') || '');
    const link = decodeEntities(rawLink).trim();
    if (!title || !/^https?:\/\//i.test(link)) continue;
    const summary = stripHtml(firstTag(block, ['description', 'summary', 'content:encoded', 'content']) || '').slice(0, 2000);
    const publishedAt = toIso(firstTag(block, ['pubDate', 'published', 'dc:date', 'updated']));
    items.push({ title, link, publishedAt, summary });
  }
  return items;
}

const TRACKING_PARAMS = /^(utm_|mc_|fbclid$|gclid$|ref$|ref_src$|ref_url$|cmpid$|guccounter$|smid$|taid$)/i;

/** The dedupe key for an article URL: https, no www, no fragment, no tracking parameters, no trailing slash. */
export function normalizeUrl(raw: string): string {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return raw.trim();
  }
  url.protocol = 'https:';
  url.hostname = url.hostname.toLowerCase().replace(/^www\./, '');
  url.hash = '';
  const kept = Array.from(url.searchParams.entries())
    .filter(([key]) => !TRACKING_PARAMS.test(key))
    .sort(([a], [b]) => a.localeCompare(b));
  url.search = '';
  for (const [key, value] of kept) url.searchParams.append(key, value);
  if (url.pathname.length > 1) url.pathname = url.pathname.replace(/\/+$/, '');
  return url.toString();
}

const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'into', 'its', 'are', 'was', 'has', 'have', 'will',
  'new', 'now', 'how', 'why', 'what', 'about', 'after', 'over', 'out', 'can', 'just', 'says', 'say', 'your', 'you',
]);

function titleTokens(title: string): Set<string> {
  return new Set(
    title
      .toLowerCase()
      .replace(/[’']/g, '')
      .split(/[^a-z0-9.+-]+/)
      .map((word) => word.replace(/^[.+-]+|[.+-]+$/g, ''))
      .filter((word) => word.length >= 3 && !STOPWORDS.has(word))
  );
}

/** Jaccard similarity of two titles' significant words, 0…1. */
export function titleSimilarity(a: string, b: string): number {
  const ta = titleTokens(a);
  const tb = titleTokens(b);
  if (!ta.size || !tb.size) return 0;
  let shared = 0;
  for (const word of ta) if (tb.has(word)) shared++;
  return shared / (ta.size + tb.size - shared);
}

/** True when a title is a near copy of one already seen (same story syndicated or re-posted). */
export function isNearDuplicateTitle(title: string, seen: string[], threshold = 0.7): boolean {
  return seen.some((other) => titleSimilarity(title, other) >= threshold);
}

const AI_TERMS = /\b(ai|a\.i\.|artificial intelligence|machine learning|deep learning|neural|llms?|gpt[-\w.]*|chatgpt|openai|anthropic|claude|gemini|copilot|deepseek|mistral|llama|qwen|grok|hugging ?face|chatbots?|generative|genai|agentic|ai agents?|inference|transformer|diffusion|foundation models?)\b/i;

/** Cheap prefilter for general feeds: does the text mention AI at all? */
export function mentionsAi(text: string): boolean {
  return AI_TERMS.test(text || '');
}

/** Readable text of an article page for the summarizer: its description plus paragraph text. */
export function extractArticleText(html: string, maxChars = 6000): string {
  const cleaned = (html || '').replace(/<(script|style|noscript|svg|nav|header|footer|aside|form)\b[\s\S]*?<\/\1>/gi, ' ');
  const description =
    cleaned.match(/<meta[^>]+(?:property|name)=["'](?:og:description|description)["'][^>]+content=["']([^"']*)["']/i)?.[1] ||
    cleaned.match(/<meta[^>]+content=["']([^"']*)["'][^>]+(?:property|name)=["'](?:og:description|description)["']/i)?.[1] ||
    '';
  const paragraphs = Array.from(cleaned.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi), (m) => stripHtml(m[1]))
    .filter((text) => text.length >= 60);
  const parts = [stripHtml(description), ...paragraphs].filter(Boolean);
  let out = '';
  for (const part of parts) {
    if (out.includes(part)) continue;
    if (out.length + part.length + 1 > maxChars) break;
    out += (out ? '\n' : '') + part;
  }
  return out;
}

/** The UTC day a story belongs to, as YYYY-MM-DD. */
export function digestDate(iso: string): string {
  return new Date(iso).toISOString().slice(0, 10);
}

/** A real calendar date in YYYY-MM-DD form (rejects 2026-02-30). */
export function isDigestDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}

/** "Sun, Nov 29" for a YYYY-MM-DD day. */
export function shortDayLabel(day: string): string {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC',
  });
}

/** "November 29, 2026" for a YYYY-MM-DD day. */
export function longDayLabel(day: string): string {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', {
    month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC',
  });
}

export type NewsVerdict =
  | { keep: true; title: string; summary: string; category: string; importance: number }
  | { keep: false; reason: string; duplicateOf: number | null };

const TITLE_MAX = 110;
const SUMMARY_MIN = 120;
const SUMMARY_MAX = 700;

/**
 * The model's JSON answer, checked. Anything malformed, off-list or out of
 * bounds becomes `keep: false`, so a bad answer never reaches the page.
 */
export function parseNewsVerdict(text: string, categories: string[]): NewsVerdict {
  const json = (text || '').match(/\{[\s\S]*\}/)?.[0];
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(json || '');
  } catch {
    return { keep: false, reason: 'unparseable', duplicateOf: null };
  }
  if (raw.keep !== true) {
    const dup = Number(raw.duplicate_of);
    return {
      keep: false,
      reason: typeof raw.reason === 'string' && raw.reason ? raw.reason.slice(0, 40) : 'skipped',
      duplicateOf: Number.isInteger(dup) && dup > 0 ? dup : null,
    };
  }
  const title = typeof raw.title === 'string' ? raw.title.replace(/\s+/g, ' ').trim() : '';
  const summary = typeof raw.summary === 'string' ? raw.summary.replace(/[ \t]+/g, ' ').trim() : '';
  const category = typeof raw.category === 'string' ? raw.category.trim() : '';
  const importance = Number(raw.importance);
  if (!title || title.length > TITLE_MAX) return { keep: false, reason: 'bad-title', duplicateOf: null };
  if (summary.length < SUMMARY_MIN || summary.length > SUMMARY_MAX) return { keep: false, reason: 'bad-summary', duplicateOf: null };
  if (/<[a-z/]|https?:\/\//i.test(title + summary)) return { keep: false, reason: 'markup', duplicateOf: null };
  if (!categories.includes(category)) return { keep: false, reason: 'bad-category', duplicateOf: null };
  return {
    keep: true,
    title,
    summary,
    category,
    importance: Number.isInteger(importance) ? Math.min(5, Math.max(1, importance)) : 3,
  };
}
