import { createId, structuredCloneSafe } from "./settlement-schema.js";

export const GOVERNANCE_LEGITIMACY = Object.freeze([
  "accepted", "contested", "fragile", "coercive", "unknown"
]);

export const BUREAUCRACY_LEVELS = Object.freeze([
  "minimal", "light", "normal", "heavy", "labyrinthine"
]);

export const CORRUPTION_LEVELS = Object.freeze([
  "unknown", "none", "low", "moderate", "high", "pervasive"
]);

export const LAW_COMPLEXITY = Object.freeze([
  "minimal", "simple", "normal", "complex", "labyrinthine"
]);

export const LAW_DOCUMENTATION = Object.freeze([
  "well-documented", "mixed", "customary", "obscure", "secret"
]);

export const LAW_CATEGORIES = Object.freeze([
  "crime", "commerce", "weapons", "magic", "religion", "tax",
  "property", "travel", "sumptuary", "civic", "other"
]);

export const LAW_STATUS = Object.freeze([
  "enforced", "selective", "rarely-enforced", "obsolete", "secret"
]);

export const PUNISHMENT_SEVERITY = Object.freeze([
  "minor", "moderate", "severe", "extreme"
]);

export const SECURITY_TYPES = Object.freeze([
  "self-policing", "volunteer-watch", "professional-watch", "military",
  "religious", "private", "mixed", "other"
]);

export const SECURITY_READINESS = Object.freeze([
  "low", "normal", "high", "mobilized"
]);

export const SECURITY_COMPETENCE = Object.freeze([
  "poor", "ordinary", "trained", "elite"
]);

export const FACTION_TYPES = Object.freeze([
  "government", "guild", "mercantile", "criminal", "religious", "military",
  "noble", "political", "arcane", "civic", "rebel", "secret", "other"
]);

export const FACTION_INFLUENCE = Object.freeze([
  "minor", "local", "significant", "major", "dominant"
]);

export const FACTION_VISIBILITY = Object.freeze([
  "public", "discreet", "secret"
]);

export const FACTION_STANCES = Object.freeze([
  "loyal", "supportive", "neutral", "opposed", "hostile"
]);

export function createLaw(overrides = {}) {
  return {
    id: createId("law"),
    name: "",
    category: "civic",
    status: "enforced",
    districtId: null,
    punishmentId: null,
    description: "",
    notes: "",
    ...structuredCloneSafe(overrides)
  };
}

export function createPunishment(overrides = {}) {
  return {
    id: createId("punishment"),
    name: "",
    severity: "moderate",
    description: "",
    ...structuredCloneSafe(overrides)
  };
}

export function createFaction(overrides = {}) {
  return {
    id: createId("faction"),
    name: "",
    type: "other",
    influence: "local",
    visibility: "public",
    governmentStance: "neutral",
    leaderNpcId: null,
    districtId: null,
    locationId: null,
    journalUuid: null,
    goals: "",
    methods: "",
    resources: "",
    territory: "",
    notes: "",
    ...structuredCloneSafe(overrides)
  };
}
