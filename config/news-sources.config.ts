/**
 * Feeds the AI news digest reads (/api/cron/ai-news → /news).
 *
 * Every feed here answered with items on 2026-11-29. Anthropic, Meta AI and
 * Mistral publish no RSS; their news reaches the digest through the press and
 * Hacker News feeds below.
 *
 * `filter: true` marks a general feed (not AI-only): its items must mention an
 * AI term in the title or the feed's summary before the model ever sees them.
 * The model still drops anything off-topic, so this only saves money.
 */
export type NewsSourceKind = 'lab' | 'press' | 'community' | 'policy';

export type NewsSource = {
  key: string;
  name: string;
  /** The feed itself. */
  feed: string;
  /** The site, for the "Sources" list on /news. */
  home: string;
  kind: NewsSourceKind;
  filter?: boolean;
};

export const newsSources: NewsSource[] = [
  // AI labs and platforms
  { key: 'openai', name: 'OpenAI', feed: 'https://openai.com/news/rss.xml', home: 'https://openai.com/news', kind: 'lab' },
  { key: 'deepmind', name: 'Google DeepMind', feed: 'https://deepmind.google/blog/rss.xml', home: 'https://deepmind.google/blog', kind: 'lab' },
  { key: 'google-ai', name: 'Google AI', feed: 'https://blog.google/technology/ai/rss/', home: 'https://blog.google/technology/ai', kind: 'lab' },
  { key: 'huggingface', name: 'Hugging Face', feed: 'https://huggingface.co/blog/feed.xml', home: 'https://huggingface.co/blog', kind: 'lab' },
  { key: 'github-ai', name: 'GitHub', feed: 'https://github.blog/ai-and-ml/feed/', home: 'https://github.blog/ai-and-ml', kind: 'lab' },
  { key: 'aws-ml', name: 'AWS Machine Learning', feed: 'https://aws.amazon.com/blogs/machine-learning/feed/', home: 'https://aws.amazon.com/blogs/machine-learning', kind: 'lab' },
  { key: 'nvidia', name: 'NVIDIA', feed: 'https://blogs.nvidia.com/feed/', home: 'https://blogs.nvidia.com', kind: 'lab', filter: true },

  // Press
  { key: 'techcrunch', name: 'TechCrunch', feed: 'https://techcrunch.com/category/artificial-intelligence/feed/', home: 'https://techcrunch.com/category/artificial-intelligence', kind: 'press' },
  { key: 'verge', name: 'The Verge', feed: 'https://www.theverge.com/rss/ai-artificial-intelligence/index.xml', home: 'https://www.theverge.com/ai-artificial-intelligence', kind: 'press' },
  { key: 'ars', name: 'Ars Technica', feed: 'https://arstechnica.com/ai/feed/', home: 'https://arstechnica.com/ai', kind: 'press' },
  { key: 'mit-tr', name: 'MIT Technology Review', feed: 'https://www.technologyreview.com/topic/artificial-intelligence/feed', home: 'https://www.technologyreview.com/topic/artificial-intelligence', kind: 'press' },
  { key: 'wired', name: 'WIRED', feed: 'https://www.wired.com/feed/tag/ai/latest/rss', home: 'https://www.wired.com/tag/ai', kind: 'press' },
  { key: 'decoder', name: 'The Decoder', feed: 'https://the-decoder.com/feed/', home: 'https://the-decoder.com', kind: 'press' },

  // Community
  { key: 'hn', name: 'Hacker News', feed: 'https://hnrss.org/newest?q=AI+OR+LLM+OR+GPT+OR+Claude+OR+Gemini&points=150', home: 'https://news.ycombinator.com', kind: 'community' },
  { key: 'simonw', name: 'Simon Willison', feed: 'https://simonwillison.net/atom/everything/', home: 'https://simonwillison.net', kind: 'community' },

  // Policy and regulation
  { key: 'eu-ai-act', name: 'EU AI Act Newsletter', feed: 'https://artificialintelligenceact.substack.com/feed', home: 'https://artificialintelligenceact.substack.com', kind: 'policy' },
  { key: 'ftc', name: 'FTC', feed: 'https://www.ftc.gov/feeds/press-release.xml', home: 'https://www.ftc.gov/news-events/news/press-releases', kind: 'policy', filter: true },
];

/** Categories the model files a story under, in the order /news shows them. */
export const NEWS_CATEGORIES = {
  models: 'Models',
  products: 'Products',
  'coding': 'AI coding',
  'open-source': 'Open source',
  research: 'Research',
  funding: 'Funding',
  policy: 'Regulation',
  safety: 'Safety',
  industry: 'Industry',
} as const;

export type NewsCategory = keyof typeof NEWS_CATEGORIES;

export const newsConfig = {
  /** New stories summarized per cron run; the rest wait for the next run. */
  maxPerRun: 14,
  /** Feed items older than this are ignored (first run, slow feeds). */
  maxAgeHours: 72,
  /** Stories on the homepage block. */
  homepageCount: 6,
  /** Days shown on /news. */
  indexDays: 7,
};
