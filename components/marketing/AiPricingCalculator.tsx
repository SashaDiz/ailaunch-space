"use client";

import React, { useMemo, useState } from "react";
import {
  blendedPrice, formatContext, formatRate, formatUsd, monthlyCost, type PricedModel, type Workload,
} from "@/lib/ai-pricing-math";

type ProviderTab = { slug: string; name: string };

const PRESETS: Array<{ key: string; label: string; hint: string; workload: Workload }> = [
  { key: "chatbot", label: "Chatbot", hint: "1.5K in · 400 out · 1,000/day · 50% cached", workload: { inputTokens: 1500, outputTokens: 400, requestsPerDay: 1000, cachedShare: 0.5 } },
  { key: "rag", label: "RAG Q&A", hint: "8K in · 500 out · 500/day · 30% cached", workload: { inputTokens: 8000, outputTokens: 500, requestsPerDay: 500, cachedShare: 0.3 } },
  { key: "agent", label: "Coding agent", hint: "40K in · 2K out · 300/day · 80% cached", workload: { inputTokens: 40000, outputTokens: 2000, requestsPerDay: 300, cachedShare: 0.8 } },
  { key: "summarize", label: "Summarization", hint: "20K in · 800 out · 200/day · no cache", workload: { inputTokens: 20000, outputTokens: 800, requestsPerDay: 200, cachedShare: 0 } },
];

type SortKey = "monthly" | "input" | "output" | "name";

function NumberField({ label, value, onChange, suffix, max }: { label: string; value: number; onChange: (v: number) => void; suffix?: string; max?: number }) {
  return (
    <label className="block">
      <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{label}</span>
      <span className="mt-1 flex items-center rounded-[var(--radius)] border border-border bg-background px-3 focus-within:border-foreground/40">
        <input
          type="number"
          inputMode="numeric"
          min={0}
          max={max}
          value={Number.isFinite(value) ? value : 0}
          onChange={(e) => {
            const n = Number(e.target.value);
            onChange(Number.isFinite(n) ? Math.max(0, max ? Math.min(max, n) : n) : 0);
          }}
          className="w-full bg-transparent py-2 text-[14px] tabular-nums text-foreground outline-none"
        />
        {suffix ? <span className="pl-2 text-[12px] text-muted-foreground">{suffix}</span> : null}
      </span>
    </label>
  );
}

function shortDate(day: string): string {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

export function AiPricingCalculator({
  models,
  providers,
  showProviderColumn = true,
}: {
  models: PricedModel[];
  /** Provider filter chips; omit or pass one to hide the filter. */
  providers?: ProviderTab[];
  showProviderColumn?: boolean;
}) {
  const [preset, setPreset] = useState<string>("chatbot");
  const [workload, setWorkload] = useState<Workload>(PRESETS[0].workload);
  const [provider, setProvider] = useState<string>("all");
  const [sort, setSort] = useState<SortKey>("monthly");

  const providerName = useMemo(() => new Map((providers ?? []).map((p) => [p.slug, p.name])), [providers]);

  const rows = useMemo(() => {
    const list = models
      .filter((m) => provider === "all" || m.provider === provider)
      .map((m) => ({ model: m, monthly: monthlyCost(m.prices, workload) }));
    const by: Record<SortKey, (a: (typeof list)[number], b: (typeof list)[number]) => number> = {
      monthly: (a, b) => a.monthly - b.monthly,
      input: (a, b) => a.model.prices.input - b.model.prices.input,
      output: (a, b) => a.model.prices.output - b.model.prices.output,
      name: (a, b) => a.model.name.localeCompare(b.model.name),
    };
    return list.sort((a, b) => by[sort](a, b) || blendedPrice(a.model.prices) - blendedPrice(b.model.prices));
  }, [models, provider, workload, sort]);

  const maxMonthly = Math.max(...rows.map((r) => r.monthly), 0);
  const update = (patch: Partial<Workload>) => {
    setPreset("custom");
    setWorkload((w) => ({ ...w, ...patch }));
  };

  const header = (key: SortKey, label: string, className = "") => (
    <th scope="col" className={`px-2 py-2.5 font-semibold ${className}`} aria-sort={sort === key ? "ascending" : "none"}>
      <button type="button" onClick={() => setSort(key)} className={`uppercase tracking-[0.16em] ${sort === key ? "text-foreground" : "hover:text-foreground"}`}>
        {label}{sort === key ? " ↑" : ""}
      </button>
    </th>
  );

  return (
    <div>
      {/* Workload */}
      <div className="rounded-[var(--radius)] border border-border bg-muted/20 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Workload</span>
          {PRESETS.map((p) => (
            <button
              key={p.key}
              type="button"
              title={p.hint}
              aria-pressed={preset === p.key}
              onClick={() => {
                setPreset(p.key);
                setWorkload(p.workload);
              }}
              className={`rounded-full border px-3 py-1 text-[12px] transition-colors ${
                preset === p.key ? "border-foreground bg-foreground text-background" : "border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {p.label}
            </button>
          ))}
          {preset === "custom" ? <span className="text-[12px] text-muted-foreground">Custom</span> : null}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <NumberField label="Input tokens / request" value={workload.inputTokens} onChange={(v) => update({ inputTokens: v })} />
          <NumberField label="Output tokens / request" value={workload.outputTokens} onChange={(v) => update({ outputTokens: v })} />
          <NumberField label="Requests / day" value={workload.requestsPerDay} onChange={(v) => update({ requestsPerDay: v })} />
          <NumberField label="Input from cache" value={Math.round(workload.cachedShare * 100)} onChange={(v) => update({ cachedShare: v / 100 })} suffix="%" max={100} />
        </div>
        <p className="mt-3 text-[11px] text-muted-foreground">
          Monthly cost = 30 days of requests at standard prices. Cached input is billed at each model&rsquo;s cache-read price; cache writes, batch
          discounts and long-context surcharges are not included. A token is roughly ¾ of an English word.
        </p>
      </div>

      {/* Provider filter */}
      {providers && providers.length > 1 ? (
        <div role="tablist" aria-label="Filter by provider" className="mt-5 flex flex-wrap gap-2">
          {[{ slug: "all", name: "All" }, ...providers].map((p) => {
            const count = p.slug === "all" ? models.length : models.filter((m) => m.provider === p.slug).length;
            return (
              <button
                key={p.slug}
                role="tab"
                aria-selected={provider === p.slug}
                onClick={() => setProvider(p.slug)}
                className={`rounded-full border px-3 py-1 text-[12px] transition-colors ${
                  provider === p.slug ? "border-foreground bg-foreground text-background" : "border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                {p.name} <span className="tabular-nums opacity-60">{count}</span>
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Table */}
      <div className="mt-4 overflow-x-auto rounded-[var(--radius)] border border-border">
        <table className="w-full min-w-[640px] text-left">
          <thead>
            <tr className="border-b border-border bg-muted/40 text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              {header("name", "Model", "pl-4")}
              {header("input", "Input / 1M", "text-right")}
              <th scope="col" className="px-2 py-2.5 text-right font-semibold">Cached / 1M</th>
              {header("output", "Output / 1M", "text-right")}
              <th scope="col" className="hidden px-2 py-2.5 text-right font-semibold md:table-cell">Context</th>
              {header("monthly", "Per month", "w-44 pr-4 text-right")}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ model, monthly }) => (
              <tr key={`${model.provider}/${model.apiId}`} className="border-b border-border/60 last:border-b-0 transition-colors hover:bg-muted/40">
                <td className="py-3 pl-4 pr-2 align-top">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-[13px] font-semibold text-foreground">{model.name}</span>
                    {showProviderColumn && providerName.get(model.provider) ? (
                      <span className="text-[11px] text-muted-foreground">{providerName.get(model.provider)}</span>
                    ) : null}
                    {model.freeTier ? (
                      <span className="rounded-full border border-border px-1.5 py-px text-[9px] uppercase tracking-[0.12em] text-muted-foreground">Free tier</span>
                    ) : null}
                  </div>
                  <code className="mt-0.5 block text-[11px] text-muted-foreground">{model.apiId}</code>
                  {model.note ? <p className="mt-0.5 text-[11px] text-muted-foreground">{model.note}</p> : null}
                  {model.upcoming ? (
                    <p className="mt-0.5 text-[11px] text-primary">
                      From {shortDate(model.upcoming.from)}: {formatRate(model.upcoming.prices.input)} in / {formatRate(model.upcoming.prices.output)} out
                    </p>
                  ) : null}
                </td>
                <td className="px-2 py-3 text-right align-top text-[13px] tabular-nums text-foreground">{formatRate(model.prices.input)}</td>
                <td className="px-2 py-3 text-right align-top text-[13px] tabular-nums text-muted-foreground">{formatRate(model.prices.cachedInput)}</td>
                <td className="px-2 py-3 text-right align-top text-[13px] tabular-nums text-foreground">{formatRate(model.prices.output)}</td>
                <td className="hidden px-2 py-3 text-right align-top text-[12px] tabular-nums text-muted-foreground md:table-cell">{formatContext(model.context)}</td>
                <td className="py-3 pl-2 pr-4 align-top">
                  <div className="text-right text-[13px] font-semibold tabular-nums text-foreground">{formatUsd(monthly)}</div>
                  <span aria-hidden className="mt-1.5 block h-1 bg-muted">
                    <span className="block h-full bg-primary" style={{ width: `${maxMonthly > 0 ? Math.max(1, (monthly / maxMonthly) * 100) : 0}%` }} />
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
