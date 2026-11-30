/**
 * MCP servers for /mcp-servers and /mcp-servers/[category].
 *
 * URLs, commands, auth and client lists come from each server's own docs or
 * repo, read on `verifiedOn` (link in `docs` / `repo`). Missing fields mean the
 * official page doesn't state them. `description` is our own wording.
 * `featured` pins a server first everywhere it appears.
 */
import type { McpServer } from '@/lib/mcp-servers';

const D = '2026-11-29';

export const mcpServers: McpServer[] = [
  // ─── Featured ────────────────────────────────────────────────────────────
  {
    slug: 'posteahora', name: 'PosteAhora', vendor: 'PosteAhora', official: true, featured: true,
    categories: ['marketing', 'automation'],
    description:
      'Social media on autopilot from any AI chat: write, schedule and publish posts to 16 networks, manage media and link pages, read analytics and run automations. 32 tools.',
    remoteUrl: 'https://mcp.posteahora.com/mcp',
    localCommand: '@posteahora/mcp (with an API key)',
    auth: ['oauth', 'api-key'],
    clients: ['Claude', 'ChatGPT', 'Grok', 'Perplexity', 'Cursor', 'Windsurf', 'Codex', 'Claude Code', 'n8n', 'Make', 'Zapier'],
    docs: 'https://posteahora.com/mcp',
    note: 'Instagram, TikTok, YouTube, X, LinkedIn, Threads, Facebook, Pinterest, Bluesky and more. Scheduled posts wait in the queue; MCP is included on every plan.',
    verifiedOn: D,
  },

  // ─── Marketing & social ──────────────────────────────────────────────────
  {
    slug: 'hubspot', name: 'HubSpot', vendor: 'HubSpot', official: true, categories: ['marketing'],
    description: 'Read and write HubSpot CRM data (contacts, companies, deals) from an AI tool, plus a local developer server for building on HubSpot.',
    localCommand: 'hs mcp setup',
    auth: ['oauth'],
    docs: 'https://developers.hubspot.com/mcp',
    note: 'Remote endpoint: mcp.hubspot.com.',
    verifiedOn: D,
  },
  {
    slug: 'klaviyo', name: 'Klaviyo', vendor: 'Klaviyo', official: true, categories: ['marketing'],
    description: 'Ask an AI assistant about your Klaviyo email and SMS data, with a hosted or local server.',
    auth: null,
    clients: ['Claude', 'Cursor'],
    docs: 'https://developers.klaviyo.com/en/docs/klaviyo_mcp_server',
    verifiedOn: D,
  },

  // ─── Developer tools ─────────────────────────────────────────────────────
  {
    slug: 'github', name: 'GitHub', vendor: 'GitHub', official: true, categories: ['developer'],
    description: 'Repositories, issues, pull requests, Actions and code search from your AI assistant.',
    remoteUrl: 'https://api.githubcopilot.com/mcp/',
    localCommand: 'docker run -i --rm -e GITHUB_PERSONAL_ACCESS_TOKEN ghcr.io/github/github-mcp-server',
    auth: ['oauth', 'api-key'],
    docs: 'https://github.com/github/github-mcp-server', repo: 'https://github.com/github/github-mcp-server', license: 'MIT',
    verifiedOn: D,
  },
  {
    slug: 'sentry', name: 'Sentry', vendor: 'Sentry', official: true, categories: ['developer'],
    description: 'Search errors, triage issues and analyze performance in Sentry from an AI chat or agent.',
    remoteUrl: 'https://mcp.sentry.dev/mcp',
    localCommand: 'sentry mcp',
    auth: ['oauth'],
    docs: 'https://mcp.sentry.dev/',
    verifiedOn: D,
  },
  {
    slug: 'context7', name: 'Context7', vendor: 'Upstash', official: true, categories: ['developer'],
    description: 'Up-to-date, version-specific library docs and code examples for your coding agent.',
    remoteUrl: 'https://mcp.context7.com/mcp',
    localCommand: 'npx ctx7 setup',
    auth: ['api-key', 'oauth'],
    docs: 'https://github.com/upstash/context7', repo: 'https://github.com/upstash/context7', license: 'MIT',
    verifiedOn: D,
  },
  {
    slug: 'linear', name: 'Linear', vendor: 'Linear', official: true, categories: ['productivity', 'developer'],
    description: 'Find, create and update Linear issues, projects and comments from your AI assistant.',
    remoteUrl: 'https://mcp.linear.app/mcp',
    auth: ['oauth', 'api-key'],
    clients: ['Claude', 'Claude Code', 'Cursor', 'VS Code', 'Windsurf', 'Zed', 'Codex'],
    docs: 'https://linear.app/docs/mcp',
    note: 'Read-only endpoint: https://mcp.linear.app/mcp/readonly',
    verifiedOn: D,
  },

  // ─── Databases & backend ─────────────────────────────────────────────────
  {
    slug: 'supabase', name: 'Supabase', vendor: 'Supabase', official: true, categories: ['databases'],
    description: 'Manage Supabase projects, run SQL, apply migrations and read logs from an AI tool.',
    remoteUrl: 'https://mcp.supabase.com/mcp',
    auth: ['oauth'],
    docs: 'https://supabase.com/docs/guides/getting-started/mcp', repo: 'https://github.com/supabase/mcp',
    note: 'Add ?read_only=true to the URL for read-only access.',
    verifiedOn: D,
  },
  {
    slug: 'neon', name: 'Neon', vendor: 'Neon', official: true, categories: ['databases'],
    description: 'Create Neon Postgres projects and branches, run queries and plan migrations in natural language.',
    remoteUrl: 'https://mcp.neon.tech/mcp',
    localCommand: 'npx neon@latest mcp',
    auth: ['oauth', 'api-key'],
    clients: ['Claude', 'Claude Code', 'Cursor'],
    docs: 'https://neon.com/docs/ai/neon-mcp-server', repo: 'https://github.com/neondatabase/mcp-server-neon',
    verifiedOn: D,
  },

  // ─── Web search & browsing ───────────────────────────────────────────────
  {
    slug: 'firecrawl', name: 'Firecrawl', vendor: 'Firecrawl', official: true, categories: ['web'],
    description: 'Search, scrape, crawl and map websites into clean data for your AI assistant.',
    remoteUrl: 'https://mcp.firecrawl.dev/v2/mcp',
    localCommand: 'npx -y firecrawl-mcp',
    auth: ['api-key', 'oauth'],
    docs: 'https://github.com/firecrawl/firecrawl-mcp-server', repo: 'https://github.com/firecrawl/firecrawl-mcp-server', license: 'MIT',
    note: 'The hosted URL has a keyless free tier for scrape, search and parse.',
    verifiedOn: D,
  },
  {
    slug: 'brave-search', name: 'Brave Search', vendor: 'Brave', official: true, categories: ['web'],
    description: 'Web, news, image, video and local search through the Brave Search API.',
    localCommand: 'npx -y @brave/brave-search-mcp-server --transport stdio',
    auth: ['api-key'],
    docs: 'https://github.com/brave/brave-search-mcp-server', repo: 'https://github.com/brave/brave-search-mcp-server', license: 'MIT',
    verifiedOn: D,
  },
  {
    slug: 'playwright', name: 'Playwright', vendor: 'Microsoft', official: true, categories: ['web', 'developer'],
    description: 'Drive a real browser with Playwright: open pages, click, fill forms and read the page.',
    localCommand: 'npx @playwright/mcp@latest',
    auth: null,
    docs: 'https://github.com/microsoft/playwright-mcp', repo: 'https://github.com/microsoft/playwright-mcp', license: 'Apache-2.0',
    verifiedOn: D,
  },

  // ─── Productivity & work ─────────────────────────────────────────────────
  {
    slug: 'notion', name: 'Notion', vendor: 'Notion', official: true, categories: ['productivity'],
    description: 'Search, read and update Notion pages and databases from Claude, ChatGPT, Cursor and more.',
    remoteUrl: 'https://mcp.notion.com/mcp',
    auth: ['oauth'],
    clients: ['Claude', 'ChatGPT', 'Gemini', 'Cursor', 'VS Code', 'Codex'],
    docs: 'https://developers.notion.com/docs/mcp',
    verifiedOn: D,
  },
  {
    slug: 'slack', name: 'Slack', vendor: 'Slack', official: true, categories: ['productivity'],
    description: 'Search channels, read threads and send messages in Slack through MCP clients.',
    remoteUrl: 'https://mcp.slack.com/mcp',
    auth: ['oauth'],
    docs: 'https://docs.slack.dev/ai/slack-mcp-server',
    note: 'Only apps published in the Slack directory or internal apps can use it.',
    verifiedOn: D,
  },

  // ─── Design ──────────────────────────────────────────────────────────────
  {
    slug: 'figma', name: 'Figma', vendor: 'Figma', official: true, categories: ['design', 'developer'],
    description: 'Give coding agents the design context of your Figma files to generate matching code.',
    remoteUrl: 'https://mcp.figma.com/mcp',
    localCommand: 'Figma desktop app → Dev Mode → enable the MCP server (http://127.0.0.1:3845/mcp)',
    auth: null,
    clients: ['Claude Code', 'Claude Desktop', 'Cursor', 'VS Code', 'Codex', 'Gemini CLI', 'Xcode', 'Kiro'],
    docs: 'https://help.figma.com/hc/en-us/articles/32132100833559',
    verifiedOn: D,
  },
  {
    slug: 'canva', name: 'Canva', vendor: 'Canva', official: true, categories: ['design', 'marketing'],
    description: 'Connect AI assistants to Canva to create and work with designs.',
    auth: null,
    docs: 'https://www.canva.dev/docs/mcp/',
    verifiedOn: D,
  },

  // ─── Analytics ───────────────────────────────────────────────────────────
  {
    slug: 'posthog', name: 'PostHog', vendor: 'PostHog', official: true, categories: ['analytics'],
    description: 'Query product analytics, insights, feature flags and errors in PostHog from your AI agent.',
    remoteUrl: 'https://mcp.posthog.com/mcp',
    localCommand: 'npx @posthog/wizard mcp add',
    auth: null,
    clients: ['Claude Code', 'Claude Desktop', 'Cursor', 'Codex', 'VS Code', 'Windsurf', 'Zed'],
    docs: 'https://posthog.com/docs/model-context-protocol', repo: 'https://github.com/PostHog/posthog/tree/master/services/mcp',
    verifiedOn: D,
  },

  // ─── Payments ────────────────────────────────────────────────────────────
  {
    slug: 'stripe', name: 'Stripe', vendor: 'Stripe', official: true, categories: ['payments'],
    description: 'Work with the Stripe API (customers, payments, subscriptions) and search Stripe docs.',
    remoteUrl: 'https://mcp.stripe.com',
    auth: ['oauth', 'api-key'],
    clients: ['Cursor', 'Claude Code', 'Claude Desktop', 'Codex', 'ChatGPT', 'VS Code'],
    docs: 'https://docs.stripe.com/mcp',
    verifiedOn: D,
  },

  // ─── Cloud & hosting ─────────────────────────────────────────────────────
  {
    slug: 'cloudflare', name: 'Cloudflare', vendor: 'Cloudflare', official: true, categories: ['cloud'],
    description: 'Read configuration and manage Cloudflare services across your account, plus product-specific servers.',
    remoteUrl: 'https://mcp.cloudflare.com/mcp',
    auth: ['oauth', 'api-key'],
    clients: ['Claude', 'Windsurf', 'Claude Code', 'Codex', 'Cursor'],
    docs: 'https://developers.cloudflare.com/agents/model-context-protocol/mcp-servers-for-cloudflare/', repo: 'https://github.com/cloudflare/mcp',
    verifiedOn: D,
  },
  {
    slug: 'vercel', name: 'Vercel', vendor: 'Vercel', official: true, categories: ['cloud', 'developer'],
    description: 'Search Vercel docs, manage teams, projects and deployments, and query Web Analytics.',
    remoteUrl: 'https://mcp.vercel.com',
    localCommand: 'npx add-mcp https://mcp.vercel.com',
    auth: ['oauth'],
    clients: ['Claude Code', 'Claude', 'ChatGPT', 'Codex', 'Cursor', 'VS Code', 'Windsurf', 'Gemini CLI'],
    docs: 'https://vercel.com/docs/mcp/vercel-mcp',
    verifiedOn: D,
  },

  // ─── Automation ──────────────────────────────────────────────────────────
  {
    slug: 'zapier', name: 'Zapier', vendor: 'Zapier', official: true, categories: ['automation'],
    description: 'Let Claude, ChatGPT or Cursor take actions in the apps connected to your Zapier account.',
    auth: null,
    clients: ['Claude', 'ChatGPT', 'Cursor'],
    docs: 'https://zapier.com/mcp',
    note: 'Credentials are managed by Zapier. Set up at mcp.zapier.com.',
    verifiedOn: D,
  },

  // ─── Reference servers (modelcontextprotocol/servers) ───────────────────
  ...([
    ['filesystem', 'Filesystem', 'Read and write files in folders you allow, with access controls.', 'npx -y @modelcontextprotocol/server-filesystem <dirs>'],
    ['fetch', 'Fetch', 'Fetch web pages and convert them for efficient LLM use.', 'uvx mcp-server-fetch'],
    ['git', 'Git', 'Read, search and change Git repositories.', 'uvx mcp-server-git'],
    ['memory', 'Memory', 'Persistent memory as a knowledge graph.', 'npx -y @modelcontextprotocol/server-memory'],
    ['sequential-thinking', 'Sequential Thinking', 'Step-by-step, reflective problem solving through thought sequences.', undefined],
    ['time', 'Time', 'Current time and timezone conversion.', 'uvx mcp-server-time'],
  ] as const).map(([slug, name, description, localCommand]): McpServer => ({
    slug, name, vendor: 'MCP project', official: false,
    categories: slug === 'fetch' ? ['reference', 'web'] : ['reference'],
    description, localCommand, auth: null,
    docs: 'https://github.com/modelcontextprotocol/servers', repo: 'https://github.com/modelcontextprotocol/servers', license: 'MIT / Apache-2.0',
    verifiedOn: D,
  })),
];
