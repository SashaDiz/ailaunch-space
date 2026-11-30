import { NextResponse } from 'next/server';
import { featureGuard } from '@/lib/features';
import { ingestAiNews } from '@/lib/news/ingest';

export const maxDuration = 300;

/**
 * Every two hours: read the AI news feeds, summarize new stories and publish
 * them on /news. See lib/news/ingest.ts.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const guard = featureGuard('aiNews') ?? featureGuard('ai');
  if (guard) return guard;

  try {
    const result = await ingestAiNews();
    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    console.error('[ai-news] run failed:', error);
    return NextResponse.json({ success: false, error: 'AI news run failed' }, { status: 500 });
  }
}
