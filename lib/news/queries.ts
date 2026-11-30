/**
 * Reads for the AI news pages and the homepage block. Server-only.
 * A missing table or a failed query yields an empty digest, never an error page.
 */
import { getSupabaseAdmin } from '@/lib/supabase/client';
import { isEnabled } from '@/lib/features';

export type NewsStory = {
  id: string;
  title: string;
  summary: string;
  category: string;
  importance: number;
  source_name: string;
  source_url: string;
  published_at: string;
  digest_date: string;
};

const COLUMNS = 'id, title, summary, category, importance, source_name, source_url, published_at, digest_date';

/** Biggest stories first, then newest. */
function rank(stories: NewsStory[]): NewsStory[] {
  return [...stories].sort((a, b) => b.importance - a.importance || b.published_at.localeCompare(a.published_at));
}

async function query(build: (q: any) => any): Promise<NewsStory[]> {
  if (!isEnabled('aiNews')) return [];
  try {
    const { data, error } = await build(getSupabaseAdmin().from('ai_news').select(COLUMNS).eq('status', 'published'));
    if (error) {
      console.error('[ai-news] query failed:', error.message);
      return [];
    }
    return (data || []) as NewsStory[];
  } catch (error) {
    console.error('[ai-news] query failed:', error);
    return [];
  }
}

/** The newest day that has stories, and its stories ranked. */
export async function getLatestDigest(): Promise<{ day: string | null; stories: NewsStory[] }> {
  const [newest] = await query((q) => q.order('digest_date', { ascending: false }).limit(1));
  if (!newest) return { day: null, stories: [] };
  return { day: newest.digest_date, stories: await getDigest(newest.digest_date) };
}

export async function getDigest(day: string): Promise<NewsStory[]> {
  return rank(await query((q) => q.eq('digest_date', day).limit(200)));
}

/** The last `days` days that have stories, newest day first, each day ranked. */
export async function getRecentDigests(days: number): Promise<Array<{ day: string; stories: NewsStory[] }>> {
  const since = new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
  const rows = await query((q) => q.gte('digest_date', since).order('digest_date', { ascending: false }).limit(500));
  const byDay = new Map<string, NewsStory[]>();
  for (const row of rows) byDay.set(row.digest_date, [...(byDay.get(row.digest_date) ?? []), row]);
  return Array.from(byDay, ([day, stories]) => ({ day, stories: rank(stories) }));
}

/** Days with stories, newest first, for the sitemap and the archive links. */
export async function getDigestDays(limit = 400): Promise<string[]> {
  if (!isEnabled('aiNews')) return [];
  try {
    const { data, error } = await getSupabaseAdmin()
      .from('ai_news')
      .select('digest_date')
      .eq('status', 'published')
      .order('digest_date', { ascending: false })
      .limit(5000);
    if (error) throw error;
    return Array.from(new Set<string>((data || []).map((r) => r.digest_date as string))).slice(0, limit);
  } catch (error) {
    console.error('[ai-news] days query failed:', error);
    return [];
  }
}

/** The days either side of `day` that have stories, for prev/next links. */
export async function getNeighbourDays(day: string): Promise<{ prev: string | null; next: string | null }> {
  const [older] = await query((q) => q.lt('digest_date', day).order('digest_date', { ascending: false }).limit(1));
  const [newer] = await query((q) => q.gt('digest_date', day).order('digest_date', { ascending: true }).limit(1));
  return { prev: older?.digest_date ?? null, next: newer?.digest_date ?? null };
}
