"use client";

import React, { useMemo, useState } from "react";
import { ArrowUpRight, Check, Minus } from "lucide-react";
import {
  AGENT_FORMS, filterAgents, openSourceLabel, priceLabel, sortByPrice, type AgentForm, type CodingAgent,
} from "@/lib/coding-agents";

type Toggle = "openSource" | "freePlan" | "byok";
const TOGGLES: Array<{ key: Toggle; label: string }> = [
  { key: "openSource", label: "Open source" },
  { key: "freePlan", label: "Free plan" },
  { key: "byok", label: "Own API key" },
];

function chipClass(on: boolean) {
  return `rounded-full border px-3 py-1 text-[12px] transition-colors ${
    on ? "border-foreground bg-foreground text-background" : "border-border text-muted-foreground hover:text-foreground"
  }`;
}

function YesNo({ value, detail }: { value: boolean | null; detail?: string }) {
  if (value === null) return <span className="text-[12px] text-muted-foreground">Not stated</span>;
  return (
    <span className="inline-flex items-start gap-1.5 text-[12px]">
      {value ? <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-label="Yes" /> : <Minus className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-label="No" />}
      <span className={value ? "text-foreground" : "text-muted-foreground"}>{detail ?? (value ? "Yes" : "No")}</span>
    </span>
  );
}

export function CodingAgentsTable({ agents }: { agents: CodingAgent[] }) {
  const [forms, setForms] = useState<AgentForm[]>([]);
  const [toggles, setToggles] = useState<Record<Toggle, boolean>>({ openSource: false, freePlan: false, byok: false });
  const [sort, setSort] = useState<"price" | "name">("price");

  const rows = useMemo(() => {
    const filtered = filterAgents(agents, { forms, ...toggles });
    return sort === "price" ? sortByPrice(filtered) : [...filtered].sort((a, b) => a.name.localeCompare(b.name));
  }, [agents, forms, toggles, sort]);

  const toggleForm = (f: AgentForm) => setForms((cur) => (cur.includes(f) ? cur.filter((x) => x !== f) : [...cur, f]));

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2" aria-label="Filter by how it runs">
        <span className="mr-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Runs as</span>
        {(Object.keys(AGENT_FORMS) as AgentForm[]).map((f) => (
          <button key={f} type="button" aria-pressed={forms.includes(f)} onClick={() => toggleForm(f)} className={chipClass(forms.includes(f))}>
            {AGENT_FORMS[f]} <span className="tabular-nums opacity-60">{agents.filter((a) => a.forms.includes(f)).length}</span>
          </button>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2" aria-label="Filter by plan">
        <span className="mr-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Must have</span>
        {TOGGLES.map((t) => (
          <button
            key={t.key}
            type="button"
            aria-pressed={toggles[t.key]}
            onClick={() => setToggles((cur) => ({ ...cur, [t.key]: !cur[t.key] }))}
            className={chipClass(toggles[t.key])}
          >
            {t.label}
          </button>
        ))}
        <span className="ml-auto text-[12px] text-muted-foreground">
          {rows.length} of {agents.length} ·{" "}
          <button type="button" onClick={() => setSort(sort === "price" ? "name" : "price")} className="underline-offset-2 hover:text-foreground hover:underline">
            sorted by {sort === "price" ? "price" : "name"}
          </button>
        </span>
      </div>

      {/* `relative` keeps the absolutely positioned sr-only label inside the scroll box. */}
      <div className="relative mt-4 overflow-x-auto rounded-[var(--radius)] border border-border">
        <table className="w-full min-w-[820px] text-left">
          <thead>
            <tr className="border-b border-border bg-muted/40 text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              <th scope="col" className="px-4 py-2.5 font-semibold">Tool</th>
              <th scope="col" className="px-2 py-2.5 font-semibold">Runs as</th>
              <th scope="col" className="px-2 py-2.5 font-semibold">Open source</th>
              <th scope="col" className="px-2 py-2.5 font-semibold">Free plan</th>
              <th scope="col" className="px-2 py-2.5 font-semibold">Paid from</th>
              <th scope="col" className="px-2 py-2.5 font-semibold">Own key</th>
              <th scope="col" className="w-12 px-4 py-2.5"><span className="sr-only">Visit</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.slug} id={a.slug} className="scroll-mt-28 border-b border-border/60 align-top last:border-b-0 transition-colors hover:bg-muted/40">
                <td className="max-w-[300px] px-4 py-3">
                  <div className="text-[13px] font-semibold text-foreground">{a.name}</div>
                  <div className="text-[11px] text-muted-foreground">{a.vendor}</div>
                  <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">{a.summary}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground"><span className="text-foreground/70">Models:</span> {a.models}</p>
                  {a.note ? <p className="mt-1 text-[11px] text-primary">{a.note}</p> : null}
                </td>
                <td className="px-2 py-3">
                  <div className="flex max-w-[170px] flex-wrap gap-1">
                    {a.forms.map((f) => (
                      <span key={f} className="rounded-full border border-border px-2 py-0.5 text-[10px] text-muted-foreground">{AGENT_FORMS[f]}</span>
                    ))}
                  </div>
                  {a.editors?.length ? <p className="mt-1.5 max-w-[170px] text-[10px] leading-relaxed text-muted-foreground">{a.editors.join(", ")}</p> : null}
                </td>
                <td className="px-2 py-3 text-[12px]">
                  {a.openSource ? (
                    <a href={a.openSource.repo} target="_blank" rel="noopener noreferrer nofollow" className="text-foreground underline-offset-2 hover:text-primary hover:underline">
                      {openSourceLabel(a)}
                    </a>
                  ) : (
                    <span className="text-muted-foreground">{openSourceLabel(a)}</span>
                  )}
                </td>
                <td className="max-w-[170px] px-2 py-3">
                  <YesNo value={a.freePlan ? a.freePlan.available : null} detail={a.freePlan?.detail} />
                </td>
                <td className="max-w-[170px] px-2 py-3">
                  <div className="text-[13px] font-semibold tabular-nums text-foreground">
                    {a.paidPlan?.price === null ? <span className="font-normal text-muted-foreground">Price not stated</span> : priceLabel(a).split(" · ")[0]}
                  </div>
                  {a.paidPlan ? (
                    <div className="text-[11px] text-muted-foreground">
                      {a.paidPlan.name}
                      {a.paidPlan.detail ? ` · ${a.paidPlan.detail}` : ""}
                    </div>
                  ) : (
                    <div className="text-[11px] text-muted-foreground">No paid plan</div>
                  )}
                </td>
                <td className="px-2 py-3"><YesNo value={a.byok} /></td>
                <td className="px-4 py-3 text-right">
                  <a
                    href={a.url}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    aria-label={`Visit ${a.name}`}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius)] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </td>
              </tr>
            ))}
            {rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-[13px] text-muted-foreground">No tool matches all of these filters.</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
