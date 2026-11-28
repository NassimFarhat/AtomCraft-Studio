import type { Composition, PlanId } from "@atomcraft-studio/shared";

export interface User {
  id: string;
  email: string;
  displayName: string;
  plan: PlanId;
  createdAt: string;
}

export interface Usage {
  compositions: { used: number; limit: number };
  ai: { used: number; limit: number; resetsAt: string };
}

export interface AuthResponse {
  user: User;
  accessToken: string;
}

export interface Session extends AuthResponse {
  usage: Usage;
}

export interface CompositionSummary {
  id: string;
  name: string;
  updatedAt: string;
}

export interface SavedComposition extends CompositionSummary {
  composition: Composition;
}

export type AiMode = "generate" | "modify" | "explain";

export interface AiRequest {
  mode: AiMode;
  prompt: string;
  composition?: Composition;
  selectedNodeId?: string;
}

export interface AiResponse {
  explanation: string;
  /** Absent in `explain` mode. */
  composition?: Composition;
  /** What the server stripped from the model's answer before returning it. */
  removed?: string[];
  usage?: Usage["ai"];
}

export type AsyncStatus = "idle" | "loading" | "succeeded" | "failed";

/** Error shape returned by the API (and by the WireMock mappings). */
export interface ApiErrorBody {
  statusCode: number;
  code: string;
  message: string;
  details?: unknown;
}
