/**
 * Types and pure helpers for the MCP server catalog (/mcp-servers). No imports,
 * so tests/mcp-servers.test.mjs can load it directly.
 */

export type McpCategory =
  | 'marketing' | 'developer' | 'databases' | 'web' | 'productivity'
  | 'design' | 'analytics' | 'payments' | 'cloud' | 'automation' | 'reference';

export type McpCategoryInfo = {
  label: string;
  /** H1 / title of the category page. */
  title: string;
  /** One paragraph for the category page, our own words. */
  intro: string;
};

export const MCP_CATEGORIES: Record<McpCategory, McpCategoryInfo> = {
  marketing: {
    label: 'Marketing & social',
    title: 'Marketing and social media MCP servers',
    intro: 'Let Claude, ChatGPT or your coding agent write and schedule social posts, work with your CRM and run email campaigns.',
  },
  developer: {
    label: 'Developer tools',
    title: 'Developer tool MCP servers',
    intro: 'Give your AI assistant your repositories, errors, issues and up-to-date library docs.',
  },
  databases: {
    label: 'Databases & backend',
    title: 'Database MCP servers',
    intro: 'Query and manage Postgres databases and backends from an AI chat or coding agent.',
  },
  web: {
    label: 'Web search & browsing',
    title: 'Web search and browser MCP servers',
    intro: 'Search the web, scrape pages and drive a real browser from your AI assistant.',
  },
  productivity: {
    label: 'Productivity & work',
    title: 'Productivity MCP servers',
    intro: 'Connect notes, tasks and team chat so your assistant can read and update them.',
  },
  design: {
    label: 'Design',
    title: 'Design MCP servers',
    intro: 'Bring design files into your AI workflow, from Figma frames to Canva designs.',
  },
  analytics: {
    label: 'Analytics',
    title: 'Analytics MCP servers',
    intro: 'Ask questions about product analytics, funnels and feature flags in plain language.',
  },
  payments: {
    label: 'Payments',
    title: 'Payments MCP servers',
    intro: 'Work with payments, customers and billing data from an AI assistant.',
  },
  cloud: {
    label: 'Cloud & hosting',
    title: 'Cloud and hosting MCP servers',
    intro: 'Manage deployments, projects and edge services from your AI assistant.',
  },
  automation: {
    label: 'Automation',
    title: 'Automation MCP servers',
    intro: 'Let an AI assistant trigger actions across thousands of apps and run automations.',
  },
  reference: {
    label: 'Reference servers',
    title: 'MCP reference servers',
    intro: 'The reference servers from the Model Context Protocol project: files, fetch, git, memory and more. Built as examples, not production services.',
  },
};

export type McpAuth = 'oauth' | 'api-key' | 'none';

export type McpServer = {
  slug: string;
  name: string;
  vendor: string;
  /** Maintained by the company whose product it connects to. */
  official: boolean;
  /** First one is the primary category. */
  categories: McpCategory[];
  /** Our own one-line description. */
  description: string;
  /** Remote (hosted) MCP endpoint, when the vendor states it. */
  remoteUrl?: string;
  /** Local install or run command, when stated. */
  localCommand?: string;
  /** null: not stated. */
  auth: McpAuth[] | null;
  /** AI clients the vendor names. */
  clients?: string[];
  docs: string;
  repo?: string;
  license?: string;
  note?: string;
  /** Pinned first everywhere it appears, with a "Featured" label. */
  featured?: boolean;
  verifiedOn: string;
};

export const AUTH_LABELS: Record<McpAuth, string> = { oauth: 'OAuth', 'api-key': 'API key', none: 'No auth' };

/** Featured first, then official, then by name. */
export function sortServers(servers: McpServer[]): McpServer[] {
  return [...servers].sort(
    (a, b) =>
      Number(!!b.featured) - Number(!!a.featured) ||
      Number(b.official) - Number(a.official) ||
      a.name.localeCompare(b.name)
  );
}

export function serversIn(servers: McpServer[], category: McpCategory): McpServer[] {
  return sortServers(servers.filter((s) => s.categories.includes(category)));
}

/** Case-insensitive match on name, vendor and description. */
export function searchServers(servers: McpServer[], query: string): McpServer[] {
  const q = query.trim().toLowerCase();
  if (!q) return servers;
  return servers.filter((s) => `${s.name} ${s.vendor} ${s.description}`.toLowerCase().includes(q));
}

export function authLabel(s: McpServer): string {
  return s.auth?.length ? s.auth.map((a) => AUTH_LABELS[a]).join(' or ') : 'Not stated';
}

export type FaqItem = { q: string; a: string };

const list = (names: string[]) =>
  names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

/** FAQ for the hub, or for one category when `category` is given. */
export function mcpFaq(servers: McpServer[], category?: McpCategory): FaqItem[] {
  const scope = category ? serversIn(servers, category) : sortServers(servers);
  const remote = scope.filter((s) => s.remoteUrl);
  const label = category ? MCP_CATEGORIES[category].label.toLowerCase() : '';
  const items: FaqItem[] = [];
  if (!category) {
    items.push({
      q: 'What is an MCP server?',
      a: 'An MCP (Model Context Protocol) server exposes tools and data from an app, such as GitHub, Notion or Stripe, in a standard way, so AI assistants like Claude, ChatGPT and Cursor can read from it and act in it on your behalf.',
    });
    items.push({
      q: 'What is the difference between a remote and a local MCP server?',
      a: 'A remote server is hosted by the vendor: you paste its URL into your AI client and sign in, usually with OAuth. A local server runs on your computer (often with npx or Docker) and is configured with an API key.',
    });
  }
  if (remote.length) {
    items.push({
      q: category ? `Which ${label} MCP servers can I connect by URL?` : 'Which MCP servers can I add by URL?',
      a: `${list(remote.map((s) => s.name))} publish a hosted MCP URL you can add to Claude, ChatGPT or another MCP client.`,
    });
  }
  const featured = scope.find((s) => s.featured);
  if (featured) {
    items.push({
      q: category ? `What is the best ${label} MCP server?` : `Which MCP server should I try first?`,
      a: `${featured.name}: ${featured.description}${featured.remoteUrl ? ` Connect it at ${featured.remoteUrl}.` : ''}`,
    });
  }
  items.push({
    q: 'How do I add a remote MCP server to Claude Code?',
    a: 'Run claude mcp add --transport http <name> <server URL>, then sign in when Claude Code asks. In Claude and ChatGPT, add the URL as a custom connector in settings.',
  });
  return items;
}
