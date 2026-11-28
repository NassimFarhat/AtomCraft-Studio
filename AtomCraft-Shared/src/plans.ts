/** Plan definitions. Extensible: adding a plan means adding one entry here. */
export type PlanId = "free" | "pro";

export interface PlanLimits {
  /** How many compositions a user can keep in their account. */
  maxCompositions: number;
  /** How many AI requests a user can make per UTC day. */
  aiRequestsPerDay: number;
}

export interface PlanDefinition {
  id: PlanId;
  name: string;
  /** Monthly price in US dollars. */
  priceMonthly: number;
  tagline: string;
  limits: PlanLimits;
  features: string[];
  highlighted?: boolean;
}

export const PLANS: Record<PlanId, PlanDefinition> = {
  free: {
    id: "free",
    name: "Free",
    priceMonthly: 0,
    tagline: "Everything you need to explore and build.",
    limits: { maxCompositions: 5, aiRequestsPerDay: 5 },
    features: [
      "Component Explorer and Playground",
      "Composition Studio with undo and redo",
      "Every export format",
      "5 saved compositions",
      "5 AI requests per day",
    ],
  },
  pro: {
    id: "pro",
    name: "Pro",
    priceMonthly: 10,
    tagline: "More room for real projects.",
    limits: { maxCompositions: 100, aiRequestsPerDay: 100 },
    features: [
      "Everything in Free",
      "100 saved compositions",
      "100 AI requests per day",
      "Priority for new features",
    ],
    highlighted: true,
  },
};

export const PLAN_IDS = Object.keys(PLANS) as PlanId[];
export const isPlanId = (value: unknown): value is PlanId =>
  typeof value === "string" && value in PLANS;
