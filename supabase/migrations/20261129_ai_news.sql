-- AI news digest (/news and the "AI news today" block on the homepage).
--
-- /api/cron/ai-news reads the feeds in config/news-sources.config.ts, writes a
-- short summary in its own words for each new story and publishes it at once.
-- Stories the model judged off-topic or duplicate are kept as 'skipped' so
-- the next run does not pay to look at them again. Set a row to 'hidden' to
-- take a published story down.

CREATE TABLE IF NOT EXISTS public.ai_news (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Normalized article URL (no tracking parameters, no fragment): the dedupe key.
  url TEXT NOT NULL,
  -- The link as the feed gave it; this is where "Source" points.
  source_url TEXT NOT NULL,
  source_key TEXT NOT NULL,
  source_name TEXT NOT NULL,
  original_title TEXT NOT NULL,
  title TEXT,
  summary TEXT,
  category TEXT,
  importance SMALLINT NOT NULL DEFAULT 3 CHECK (importance BETWEEN 1 AND 5),
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'skipped', 'hidden')),
  skip_reason TEXT,
  published_at TIMESTAMPTZ NOT NULL,
  -- UTC calendar day the story belongs to: the /news/YYYY-MM-DD page.
  digest_date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_ai_news_url ON public.ai_news(url);
CREATE INDEX IF NOT EXISTS idx_ai_news_digest ON public.ai_news(digest_date DESC, importance DESC) WHERE status = 'published';
CREATE INDEX IF NOT EXISTS idx_ai_news_created ON public.ai_news(created_at DESC);

DROP TRIGGER IF EXISTS update_ai_news_updated_at ON public.ai_news;
CREATE TRIGGER update_ai_news_updated_at BEFORE UPDATE ON public.ai_news
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

ALTER TABLE public.ai_news ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'ai_news' AND policyname = 'Published AI news viewable by everyone') THEN
    CREATE POLICY "Published AI news viewable by everyone" ON public.ai_news FOR SELECT
      USING (status = 'published');
  END IF;
END $$;
