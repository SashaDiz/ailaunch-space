/**
 * AI news digest ingestion. Server-only: called by /api/cron/ai-news.
 *
 * Reads every feed in config/news-sources.config.ts, keeps fresh items it has
 * not seen, has the model judge and summarize each one, and publishes the
 * kept ones at once. Every item looked at is stored (published or skipped),
 * so no story is ever paid for twice.
 */
import { revalidatePath } from 'next/cache';
import { getSupabaseAdmin } from '@/lib/supabase/client';
import { safeFetchText } from '@/lib/safe-fetch';
import { summarizeNewsStory } from '@/lib/ai';
import { NEWS_CATEGORIES, newsConfig, newsSources, type NewsSource } from '@/config/news-sources.config';
import {
  digestDate, extractArticleText, isNearDuplicateTitle, mentionsAi, normalizeUrl, parseFeed, parseNewsVerdict,
  type FeedItem,
} from '@/lib/news/news-utils';

const USER_AGENT = 'Mozilla/5.0 (compatible; AILaunchSpaceNews/1.0; +https://www.ailaunch.space/news)';
const HOUR_MS = 3_600_000;

type Candidate = FeedItem & { source: NewsSource; url: string; publishedAt: string };

export type IngestResult = {
  feeds: { ok: number; failed: string[] };
  candidates: number;
  published: number;
  skipped: number;
  errors: number;
  deferred: number;
};

async function readFeed(source: NewsSource): Promise<FeedItem[]> {
  const res = await safeFetchText(source.feed, {
    timeoutMs: 12_000,
    maxBytes: 4 * 1024 * 1024,
    headers: { 'user-agent': USER_AGENT, accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return parseFeed(res.text);
}

async function articleText(url: string): Promise<string> {
  try {
    const res = await safeFetchText(url, {
      timeoutMs: 8_000,
      maxBytes: 1.5 * 1024 * 1024,
      headers: { 'user-agent': USER_AGENT, accept: 'text/html' },
    });
    return res.ok ? extractArticleText(res.text) : '';
  } catch {
    return '';
  }
}

/** Run `fn` over `items` with at most `limit` in flight. */
async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]);
      }
    })
  );
  return out;
}

/** Newest first, but one item per source per round so a busy feed cannot fill a run. */
function interleaveBySource(items: Candidate[]): Candidate[] {
  const bySource = new Map<string, Candidate[]>();
  for (const item of [...items].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))) {
    const list = bySource.get(item.source.key) ?? [];
    list.push(item);
    bySource.set(item.source.key, list);
  }
  const queues = Array.from(bySource.values());
  const out: Candidate[] = [];
  while (queues.some((q) => q.length)) {
    for (const q of queues) if (q.length) out.push(q.shift()!);
  }
  return out;
}

export async function ingestAiNews(now = new Date()): Promise<IngestResult> {
  const supabase = getSupabaseAdmin();
  const result: IngestResult = { feeds: { ok: 0, failed: [] }, candidates: 0, published: 0, skipped: 0, errors: 0, deferred: 0 };

  // 1. Feeds, all at once; a failing feed is reported and skipped.
  const cutoff = now.getTime() - newsConfig.maxAgeHours * HOUR_MS;
  const fresh = new Map<string, Candidate>();
  const feedResults = await Promise.allSettled(newsSources.map(readFeed));
  feedResults.forEach((settled, i) => {
    const source = newsSources[i];
    if (settled.status === 'rejected') {
      result.feeds.failed.push(source.key);
      console.warn(`[ai-news] feed ${source.key} failed:`, settled.reason instanceof Error ? settled.reason.message : settled.reason);
      return;
    }
    result.feeds.ok++;
    for (const item of settled.value) {
      if (!item.publishedAt) continue;
      const time = Date.parse(item.publishedAt);
      if (time < cutoff || time > now.getTime() + HOUR_MS) continue;
      if (source.filter && !mentionsAi(`${item.title} ${item.summary}`)) continue;
      const url = normalizeUrl(item.link);
      if (!fresh.has(url)) fresh.set(url, { ...item, source, url, publishedAt: item.publishedAt });
    }
  });

  // 2. Drop what is already stored.
  const urls = Array.from(fresh.keys());
  for (let i = 0; i < urls.length; i += 100) {
    const { data, error } = await supabase.from('ai_news').select('url').in('url', urls.slice(i, i + 100));
    if (error) throw error;
    for (const row of data || []) fresh.delete(row.url);
  }
  const queue = interleaveBySource(Array.from(fresh.values()));
  result.candidates = queue.length;
  const batch = queue.slice(0, newsConfig.maxPerRun);
  result.deferred = queue.length - batch.length;
  if (!batch.length) return result;

  // 3. Headlines of the last two days, for duplicate checks.
  const since = new Date(now.getTime() - 48 * HOUR_MS).toISOString();
  const { data: recentRows, error: recentError } = await supabase
    .from('ai_news')
    .select('title, original_title')
    .eq('status', 'published')
    .gte('published_at', since)
    .order('published_at', { ascending: false })
    .limit(80);
  if (recentError) throw recentError;
  const recentTitles: string[] = (recentRows || []).map((r) => r.title).filter(Boolean);
  const seenOriginals: string[] = (recentRows || []).map((r) => r.original_title).filter(Boolean);

  // 4. Article text in parallel, then the model one story at a time so each
  //    sees the headlines published just before it.
  const texts = await mapLimit(batch, 5, (c) => articleText(c.link));
  const touchedDays = new Set<string>();
  const categories = Object.keys(NEWS_CATEGORIES);

  for (let i = 0; i < batch.length; i++) {
    const c = batch[i];
    const base = {
      url: c.url,
      source_url: c.link,
      source_key: c.source.key,
      source_name: c.source.name,
      original_title: c.title.slice(0, 300),
      published_at: c.publishedAt,
      digest_date: digestDate(c.publishedAt),
    };

    let row: Record<string, unknown>;
    if (isNearDuplicateTitle(c.title, seenOriginals)) {
      row = { ...base, status: 'skipped', skip_reason: 'duplicate-title' };
    } else {
      try {
        const raw = await summarizeNewsStory(
          { sourceName: c.source.name, title: c.title, feedSummary: c.summary.slice(0, 1200), articleText: texts[i], recentTitles },
          NEWS_CATEGORIES
        );
        const verdict = parseNewsVerdict(raw, categories);
        // strict: false, so the union is narrowed with `in`, not on `keep`.
        row = 'reason' in verdict
          ? { ...base, status: 'skipped', skip_reason: verdict.reason }
          : { ...base, status: 'published', title: verdict.title, summary: verdict.summary, category: verdict.category, importance: verdict.importance };
      } catch (error) {
        // Not stored: the story is tried again next run.
        result.errors++;
        console.error(`[ai-news] summarize failed for ${c.url}:`, error instanceof Error ? error.message : error);
        continue;
      }
    }

    const { error } = await supabase.from('ai_news').upsert(row, { onConflict: 'url', ignoreDuplicates: true });
    if (error) {
      result.errors++;
      console.error('[ai-news] insert failed:', error.message);
      continue;
    }
    seenOriginals.push(c.title);
    if (row.status === 'published') {
      result.published++;
      recentTitles.unshift(row.title as string);
      touchedDays.add(base.digest_date);
    } else {
      result.skipped++;
    }
  }

  if (touchedDays.size) {
    revalidatePath('/');
    revalidatePath('/news');
    for (const day of touchedDays) revalidatePath(`/news/${day}`);
  }
  return result;
}
