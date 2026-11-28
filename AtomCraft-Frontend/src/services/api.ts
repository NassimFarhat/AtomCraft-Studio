import type { Composition, PlanDefinition, PlanId } from "@atomcraft-studio/shared";
import type { AiRequest, AiResponse, CompositionSummary, SavedComposition, Session, Usage, User } from "@/types";
import { apiFetch } from "./http";

/** One thin function per endpoint. Components never call `fetch` directly. */
export const authApi = {
  register: (input: { email: string; password: string; displayName: string }) =>
    apiFetch<Session>("/auth/register", { method: "POST", body: input, anonymous: true }),
  login: (input: { email: string; password: string }) =>
    apiFetch<Session>("/auth/login", { method: "POST", body: input, anonymous: true }),
  refresh: () => apiFetch<Session>("/auth/refresh", { method: "POST", anonymous: true }),
  logout: () => apiFetch<void>("/auth/logout", { method: "POST", anonymous: true }),
};

export const usersApi = {
  me: () => apiFetch<{ user: User; usage: Usage }>("/users/me"),
  changePlan: (plan: PlanId) =>
    apiFetch<{ user: User; usage: Usage }>("/users/me/plan", { method: "PATCH", body: { plan } }),
};

export const plansApi = {
  list: () => apiFetch<PlanDefinition[]>("/plans", { anonymous: true }),
};

export const compositionsApi = {
  list: () => apiFetch<CompositionSummary[]>("/compositions"),
  get: (id: string) => apiFetch<SavedComposition>(`/compositions/${id}`),
  create: (input: { name: string; composition: Composition }) =>
    apiFetch<SavedComposition>("/compositions", { method: "POST", body: input }),
  update: (id: string, input: { name?: string; composition?: Composition }) =>
    apiFetch<SavedComposition>(`/compositions/${id}`, { method: "PUT", body: input }),
  remove: (id: string) => apiFetch<void>(`/compositions/${id}`, { method: "DELETE" }),
};

export const aiApi = {
  compose: (input: AiRequest, signal?: AbortSignal) =>
    apiFetch<AiResponse>("/ai/compose", { method: "POST", body: input, ...(signal ? { signal } : {}) }),
};
