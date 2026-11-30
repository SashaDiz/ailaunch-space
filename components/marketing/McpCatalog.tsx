"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Copy, Search, Star } from "lucide-react";
import { MCP_CATEGORIES, authLabel, searchServers, sortServers, type McpCategory, type McpServer } from "@/lib/mcp-servers";

function CopyUrl({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="mt-3 flex items-center gap-2 rounded-[var(--radius)] border border-border bg-muted/30 py-1 pl-3 pr-1">
      <code className="min-w-0 flex-1 truncate text-[12px] text-foreground" title={url}>{url}</code>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          } catch {
            /* clipboard blocked: the URL is still selectable */
          }
        }}
        aria-label={`Copy ${url}`}
        className="inline-flex h-7 shrink-0 items-center gap-1 rounded-[var(--radius)] px-2 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        {copied ? <Check className="h-3.5 w-3.5 text-primary" /> : <Copy className="h-3.5 w-3.5" />}
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}

export function McpServerCard({ server, large = false }: { server: McpServer; large?: boolean }) {
  return (
    <article
      id={server.slug}
      className={`flex h-full scroll-mt-28 flex-col rounded-[var(--radius)] border p-5 ${
        server.featured ? "border-primary/60 bg-primary/5" : "border-border bg-background/40"
      }`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <h3 className={`${large ? "text-[20px]" : "text-[15px]"} font-semibold text-foreground`}>{server.name}</h3>
        {server.featured ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-primary-foreground">
            <Star className="h-3 w-3" aria-hidden /> Featured
          </span>
        ) : null}
        {server.official ? (
          <span className="rounded-full border border-border px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Official</span>
        ) : (
          <span className="rounded-full border border-border px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Reference</span>
        )}
      </div>
      <p className="mt-0.5 text-[11px] text-muted-foreground">
        {server.vendor} · {server.categories.map((c) => MCP_CATEGORIES[c].label).join(", ")}
      </p>
      <p className={`mt-2 ${large ? "text-[14px]" : "text-[13px]"} leading-relaxed text-muted-foreground`}>{server.description}</p>

      {server.remoteUrl ? <CopyUrl url={server.remoteUrl} /> : null}
      {server.localCommand ? (
        <p className="mt-2 text-[11px] text-muted-foreground">
          <span className="text-foreground/70">Local:</span> <code className="break-all">{server.localCommand}</code>
        </p>
      ) : null}

      <dl className="mt-3 space-y-1 text-[11px] text-muted-foreground">
        <div><dt className="inline text-foreground/70">Auth: </dt><dd className="inline">{authLabel(server)}</dd></div>
        {server.clients?.length ? (
          <div><dt className="inline text-foreground/70">Works with: </dt><dd className="inline">{server.clients.join(", ")}</dd></div>
        ) : null}
        {server.license ? <div><dt className="inline text-foreground/70">License: </dt><dd className="inline">{server.license}</dd></div> : null}
      </dl>
      {server.note ? <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">{server.note}</p> : null}

      <div className="mt-auto flex gap-4 pt-4 text-[12px]">
        <a href={server.docs} target="_blank" rel={server.featured ? "noopener noreferrer" : "noopener noreferrer nofollow"} className="inline-flex items-center gap-1 text-primary hover:underline">
          Docs <ArrowUpRight className="h-3 w-3" aria-hidden />
        </a>
        {server.repo && server.repo !== server.docs ? (
          <a href={server.repo} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground hover:underline">
            Repository <ArrowUpRight className="h-3 w-3" aria-hidden />
          </a>
        ) : null}
      </div>
    </article>
  );
}

/** Searchable, filterable grid. `category` fixes the list to one category (category pages). */
export function McpCatalog({ servers, category }: { servers: McpServer[]; category?: McpCategory }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<McpCategory | "all">(category ?? "all");

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: servers.length };
    for (const s of servers) for (const cat of s.categories) c[cat] = (c[cat] || 0) + 1;
    return c;
  }, [servers]);

  const visible = useMemo(() => {
    const inCategory = active === "all" ? servers : servers.filter((s) => s.categories.includes(active));
    return sortServers(searchServers(inCategory, query));
  }, [servers, active, query]);

  return (
    <div>
      <label className="flex items-center gap-2 rounded-[var(--radius)] border border-border bg-background px-3 focus-within:border-foreground/40">
        <Search className="h-4 w-4 text-muted-foreground" aria-hidden />
        <span className="sr-only">Search MCP servers</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, company or what it does"
          className="w-full bg-transparent py-2.5 text-[14px] text-foreground outline-none placeholder:text-muted-foreground"
        />
      </label>

      {!category ? (
        <div role="tablist" aria-label="Filter by category" className="mt-4 flex flex-wrap gap-2">
          {(["all", ...Object.keys(MCP_CATEGORIES)] as Array<McpCategory | "all">).map((c) => (
            <button
              key={c}
              role="tab"
              aria-selected={active === c}
              onClick={() => setActive(c)}
              className={`rounded-full border px-3 py-1 text-[12px] transition-colors ${
                active === c ? "border-foreground bg-foreground text-background" : "border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {c === "all" ? "All" : MCP_CATEGORIES[c].label} <span className="tabular-nums opacity-60">{counts[c] || 0}</span>
            </button>
          ))}
        </div>
      ) : null}

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((s) => (
          <McpServerCard key={s.slug} server={s} />
        ))}
      </div>
      {visible.length === 0 ? (
        <p className="mt-8 text-center text-[13px] text-muted-foreground">
          No server matches &ldquo;{query}&rdquo;. <Link href="/contact" className="underline underline-offset-2">Suggest one</Link>.
        </p>
      ) : null}
    </div>
  );
}
