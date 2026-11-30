/**
 * Types and pure helpers for /ai-coding-agents. No imports, so
 * tests/coding-agents.test.mjs can load it directly.
 */

export type AgentForm = 'cli' | 'ide' | 'extension' | 'desktop' | 'cloud';

export const AGENT_FORMS: Record<AgentForm, string> = {
  cli: 'CLI',
  ide: 'IDE',
  extension: 'Editor extension',
  desktop: 'Desktop app',
  cloud: 'Cloud agent',
};

export type CodingAgent = {
  slug: string;
  name: string;
  vendor: string;
  url: string;
  /** One line in our own words. */
  summary: string;
  forms: AgentForm[];
  /** Editors for the extension form, when stated. */
  editors?: string[];
  /** null: the official pages don't say. `license: null` means public repo, license not stated. */
  openSource: { license: string | null; repo: string } | false | null;
  /** null: not stated. */
  freePlan: { available: boolean; detail: string } | null;
  /** Cheapest paid plan; `price: null` when the plan exists but no price is stated. */
  paidPlan: { name: string; price: number | null; detail?: string } | null;
  /** Bring your own API key. null: not stated. */
  byok: boolean | null;
  models: string;
  note?: string;
  sources: string[];
  verifiedOn: string;
};

export type RetiredAgent = { name: string; status: string; source: string };

export type AgentFilter = { forms?: AgentForm[]; openSource?: boolean; freePlan?: boolean; byok?: boolean };

export function filterAgents(agents: CodingAgent[], f: AgentFilter): CodingAgent[] {
  return agents.filter((a) => {
    if (f.forms?.length && !f.forms.some((form) => a.forms.includes(form))) return false;
    if (f.openSource && !a.openSource) return false;
    if (f.freePlan && !a.freePlan?.available) return false;
    if (f.byok && a.byok !== true) return false;
    return true;
  });
}

/** Cheapest stated paid price first; unknown prices last; then by name. */
export function sortByPrice(agents: CodingAgent[]): CodingAgent[] {
  const price = (a: CodingAgent) => (a.paidPlan?.price ?? Number.POSITIVE_INFINITY);
  return [...agents].sort((a, b) => price(a) - price(b) || a.name.localeCompare(b.name));
}

export function priceLabel(a: CodingAgent): string {
  if (!a.paidPlan) return '—';
  if (a.paidPlan.price === null) return `${a.paidPlan.name} · price not stated`;
  const price = Number.isInteger(a.paidPlan.price) ? `$${a.paidPlan.price}` : `$${a.paidPlan.price.toFixed(2)}`;
  return `${price}/mo · ${a.paidPlan.name}`;
}

export function openSourceLabel(a: CodingAgent): string {
  if (a.openSource === null) return 'Not stated';
  if (a.openSource === false) return 'No';
  return a.openSource.license ?? 'Public repo';
}

export type FaqItem = { q: string; a: string };

const list = (names: string[]) =>
  names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

/** FAQ written from the data only. */
export function agentsFaq(agents: CodingAgent[]): FaqItem[] {
  const open = agents.filter((a) => a.openSource);
  const free = agents.filter((a) => a.freePlan?.available);
  const byok = agents.filter((a) => a.byok === true);
  const priced = sortByPrice(agents.filter((a) => a.paidPlan?.price != null));
  const cheapest = priced[0];
  const cli = agents.filter((a) => a.forms.includes('cli'));
  const cloud = agents.filter((a) => a.forms.includes('cloud'));
  const items: FaqItem[] = [
    {
      q: 'Which AI coding agents are open source?',
      a: `${list(open.map((a) => (a.openSource && a.openSource.license ? `${a.name} (${a.openSource.license})` : a.name)))}.`,
    },
    {
      q: 'Which AI coding agents have a free plan?',
      a: `${list(free.map((a) => a.name))}. Limits differ: see each tool's row.`,
    },
    {
      q: 'Which AI coding agents let me use my own API key?',
      a: `${list(byok.map((a) => a.name))} say on their official pages that you can bring your own key.`,
    },
    {
      q: 'Which AI coding agents run in the terminal?',
      a: `${list(cli.map((a) => a.name))} have a command-line interface.`,
    },
    {
      q: 'Which AI coding agents run in the cloud?',
      a: `${list(cloud.map((a) => a.name))} can work on your repository in the cloud, without your machine.`,
    },
  ];
  if (cheapest) {
    items.push({
      q: 'What is the cheapest paid AI coding agent?',
      a: `${cheapest.name}'s ${cheapest.paidPlan!.name} plan at ${priceLabel(cheapest).split(' · ')[0]} is the lowest stated price we list${cheapest.paidPlan!.detail ? ` (${cheapest.paidPlan!.detail})` : ''}.`,
    });
  }
  return items;
}
