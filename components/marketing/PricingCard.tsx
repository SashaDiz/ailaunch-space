"use client";

import React from "react";
import { useRouter } from "next/navigation";
import {
  Rocket,
  Globe,
  Home,
  Crown,
  Clock,
  Megaphone,
  Medal,
  Link as LinkIcon,
  TrendingUp,
  Star,
  Handshake,
  Mail,
  Monitor,
  PanelRight,
  LayoutGrid,
  FileText,
  Trophy,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

/** Icon names that can be passed from Server Components (serializable) */
export type PricingIconName =
  | "Globe"
  | "Home"
  | "Crown"
  | "Clock"
  | "Megaphone"
  | "Medal"
  | "Link"
  | "Star"
  | "Rocket"
  | "Handshake"
  | "Mail"
  | "Monitor"
  | "PanelRight"
  | "LayoutGrid"
  | "FileText"
  | "Trophy"
  | "TrendingUp";

const ICON_MAP: Record<PricingIconName, LucideIcon> = {
  Globe,
  Home,
  Crown,
  Clock,
  Megaphone,
  Medal,
  Link: LinkIcon,
  Star,
  Rocket,
  Handshake,
  Mail,
  Monitor,
  PanelRight,
  LayoutGrid,
  FileText,
  Trophy,
  TrendingUp,
};

export interface PricingPlanFeature {
  text: string;
  /** A drawback the buyer should not miss: shown highlighted, before the benefits. */
  downside?: boolean;
  /** Icon name (serializable from Server) or LucideIcon (from Client Components) */
  icon: PricingIconName | LucideIcon;
}

export interface PricingPlan {
  id: string;
  name: string;
  price: number;
  currency: string;
  description: string;
  /** Icon name (serializable from Server) or LucideIcon (from Client Components) */
  icon: PricingIconName | LucideIcon;
  features: PricingPlanFeature[];
  limitations: string[];
  popular: boolean;
  cta: string;
  /** Custom price label (e.g. "/ 30 days") — overrides default logic */
  priceLabel?: string;
  /** Show "From $X" with `priceLabel` (e.g. for the advertising plan) */
  priceStartsAt?: number;
  /** Internal link (uses Next router instead of submit flow) */
  href?: string;
}

interface PricingCardProps {
  plan: PricingPlan;
  index?: number;
  waitingTime?: string | null;
  loadingWaitingTime?: boolean;
  onLaunchClick?: (planId: string) => void;
}

export function PricingCard({
  plan,
  waitingTime,
  loadingWaitingTime,
  onLaunchClick,
}: PricingCardProps) {
  const router = useRouter();
  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (plan.href) {
      router.push(plan.href);
      return;
    }
    if (onLaunchClick) {
      onLaunchClick(plan.id);
    } else {
      router.push(`/submit?plan=${plan.id}`);
    }
  };

  return (
    <div
      className={`rounded-[var(--radius)] bg-card border transition-all ${
        plan.popular ? "border-primary border-2" : "border-border"
      }`}
    >
      <div className="p-8 flex flex-col h-full">
        <div className="text-start">
          <h3 className="text-xl font-medium mb-4 text-muted-foreground">
            {plan.name}
          </h3>

          <div className="mb-6">
            {plan.priceStartsAt != null ? (
              <>
                <span className="text-muted-foreground text-base">From </span>
                <span className="text-5xl font-bold text-foreground">${plan.priceStartsAt}</span>
                <span className="text-muted-foreground ml-2 text-base">{plan.priceLabel}</span>
              </>
            ) : (
              <>
                <span className="text-5xl font-bold text-foreground">
                  {plan.price === 0 ? "Free" : plan.price < 0 ? "Custom" : `$${plan.price}`}
                </span>
                {plan.price > 0 && (
                  <span className="text-muted-foreground ml-2 text-base">
                    {plan.priceLabel || "/ launch"}
                  </span>
                )}
                {plan.price < 0 && plan.priceLabel && (
                  <span className="text-muted-foreground ml-2 text-base">
                    {plan.priceLabel}
                  </span>
                )}
              </>
            )}
          </div>
        </div>

        <div className="space-y-4 mb-8 flex-grow">
          <ul className="space-y-3">
            {plan.features.map((feature, idx) => {
              const IconComponent =
                typeof feature.icon === "string"
                  ? ICON_MAP[feature.icon]
                  : feature.icon;
              return (
              <li
                key={idx}
                className={
                  feature.downside
                    ? "-mx-2 flex items-start rounded-[var(--radius)] border border-amber-500/40 bg-amber-500/10 px-2 py-1.5"
                    : "flex items-start"
                }
              >
                {IconComponent && React.createElement(IconComponent, {
                  className: feature.downside
                    ? "w-4 h-4 text-amber-600 dark:text-amber-400 mr-3 mt-0.5 flex-shrink-0"
                    : "w-4 h-4 text-foreground mr-3 mt-0.5 flex-shrink-0",
                  strokeWidth: feature.downside ? 2 : 1.5,
                })}
                <span className={feature.downside ? "text-sm font-semibold text-amber-700 dark:text-amber-300" : "text-sm text-foreground"}>
                  {feature.text}
                  {plan.id === "standard" &&
                    feature.text === "Standard listing queue" && (
                      <span className="ml-2 text-xs font-medium text-muted-foreground">
                        {loadingWaitingTime ? (
                          <span className="opacity-60">(calculating...)</span>
                        ) : waitingTime ? (
                          <span>({waitingTime})</span>
                        ) : (
                          <span className="opacity-60">
                            (checking availability...)
                          </span>
                        )}
                      </span>
                    )}
                </span>
              </li>
              );
            })}
          </ul>

          {plan.limitations.length > 0 && (
            <div className="mt-6 pt-4 border-t border-border">
              <h4 className="font-medium text-muted-foreground text-sm mb-3">
                Limitations:
              </h4>
              <ul className="space-y-2">
                {plan.limitations.map((limitation, idx) => (
                  <li key={idx} className="flex items-start">
                    <span className="w-2 h-2 bg-muted-foreground/40 rounded-full mr-3 mt-2 flex-shrink-0" />
                    <span className="text-sm text-muted-foreground">
                      {limitation}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="w-full mt-auto">
          <button
            type="button"
            onClick={handleClick}
            className={`w-full py-3 px-6 rounded-[var(--radius)] font-semibold text-sm no-underline transition duration-300 hover:-translate-y-1 hover:shadow-[0_4px_0_rgba(0,0,0,1)] flex items-center justify-center gap-2 ${
              plan.popular
                ? "bg-primary text-primary-foreground border border-primary"
                : "bg-background text-foreground border border-foreground"
            }`}
            style={plan.popular ? { boxShadow: "var(--card-shadow)" } : undefined}
          >
            {plan.popular && <Rocket className="w-4 h-4" strokeWidth={2} />}
            {plan.cta}
          </button>
        </div>
      </div>
    </div>
  );
}
