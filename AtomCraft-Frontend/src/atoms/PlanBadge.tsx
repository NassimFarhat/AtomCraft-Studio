import { Badge } from "@atomscraft/react";
import { PLANS } from "@atomcraft-studio/shared";
import type { PlanId } from "@atomcraft-studio/shared";

export interface PlanBadgeProps {
  plan: PlanId;
  className?: string;
}

/** The current plan, shown as a small badge. Pro is highlighted. */
export function PlanBadge({ plan, className }: PlanBadgeProps) {
  return (
    <Badge
      data-slot="plan-badge"
      tone={plan === "pro" ? "primary" : "neutral"}
      variant="soft"
      {...(className ? { className } : {})}
    >
      {PLANS[plan].name} plan
    </Badge>
  );
}
