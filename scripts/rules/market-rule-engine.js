import { normalizeAccessRules, normalizeMarketRules, normalizeMarketSelector } from "../schema/normalizer.js";

export class MarketRuleEngine {
  static evaluate(context, subject = {}) {
    if (!context || typeof context !== "object") throw new TypeError("Economy context is required.");
    const entry = normalizeSubject(subject);
    let maximumLevel = clampLevel(context.availability?.baseLevel ?? 0);
    let availability = context.availability?.rarity?.[entry.rarity]
      ?? (entry.rarity === "common" ? "available" : "restricted");
    let priceMultiplier = 1;
    const matchedRules = [];
    const matchedAccessRules = [];

    for (const rule of normalizeMarketRules(context.rules)) {
      if (!rule.enabled || !this.matches(rule.selector, entry)) continue;
      matchedRules.push(rule.id);

      switch (rule.effect.type) {
        case "levelModifier":
          maximumLevel = clampLevel(maximumLevel + Number(rule.effect.value || 0));
          break;
        case "maxLevel":
          maximumLevel = clampLevel(rule.effect.value);
          break;
        case "availability":
          availability = rule.effect.value;
          break;
        case "priceMultiplier":
          priceMultiplier *= Number(rule.effect.value ?? 1);
          break;
      }
    }

    for (const rule of normalizeAccessRules(context.accessRules)) {
      if (!rule.enabled || !this.matches(rule.selector, entry)) continue;
      matchedAccessRules.push(rule.id);
      availability = rule.grant;
    }

    const levelAvailable = entry.level === null || entry.level <= maximumLevel;
    const available = levelAvailable && availability === "available";
    const restricted = levelAvailable && availability === "restricted";

    return deepFreeze({
      subject: entry,
      maximumLevel,
      availability,
      levelAvailable,
      available,
      restricted,
      priceMultiplier: Number(priceMultiplier.toFixed(6)),
      matchedRules,
      matchedAccessRules
    });
  }

  static matches(selector, subject) {
    const normalized = normalizeMarketSelector(selector);
    const entry = normalizeSubject(subject);

    if (!matchesAny(normalized.sourceKinds, entry.sourceKind)) return false;
    if (!matchesAny(normalized.itemTypes, entry.itemType)) return false;
    if (!matchesAny(normalized.categories, entry.category)) return false;
    if (!matchesAny(normalized.groups, entry.group)) return false;
    if (!matchesAny(normalized.rarities, entry.rarity)) return false;
    if (!matchesAny(normalized.itemUuids, entry.uuid)) return false;
    if (!matchesAny(normalized.slugs, entry.slug)) return false;

    if (normalized.traitsAny.length > 0 && !normalized.traitsAny.some((trait) => entry.traits.includes(trait))) return false;
    if (normalized.traitsAll.length > 0 && !normalized.traitsAll.every((trait) => entry.traits.includes(trait))) return false;
    if (normalized.traditions.length > 0 && !normalized.traditions.some((tradition) => entry.traditions.includes(tradition))) return false;

    return true;
  }
}

export function normalizeSubject(subject = {}) {
  return {
    uuid: string(subject.uuid ?? subject.itemUuid),
    slug: string(subject.slug),
    sourceKind: normalizeSourceKind(subject.sourceKind, subject),
    itemType: string(subject.itemType ?? subject.type),
    category: string(subject.category),
    group: string(subject.group),
    level: optionalLevel(subject.level ?? subject.itemLevel),
    rarity: string(subject.rarity || "common"),
    traits: array(subject.traits),
    traditions: array(subject.traditions)
  };
}

function normalizeSourceKind(value, subject) {
  const explicit = string(value);
  if (["item", "spell", "ritual"].includes(explicit)) return explicit;
  if (subject.baseRank != null || subject.spellRank != null) return "spell";
  return "item";
}

function matchesAny(expected, actual) {
  return expected.length === 0 || expected.includes(actual);
}

function array(value) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.map(string).filter(Boolean))];
}

function string(value) {
  return value == null ? "" : String(value).trim();
}

function optionalLevel(value) {
  if (value === "" || value == null) return null;
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, Math.trunc(number)) : null;
}

function clampLevel(value) {
  const number = Number(value);
  return Math.min(30, Math.max(0, Number.isFinite(number) ? Math.trunc(number) : 0));
}

function deepFreeze(value) {
  if (!value || typeof value !== "object" || Object.isFrozen(value)) return value;
  Object.freeze(value);
  for (const child of Object.values(value)) deepFreeze(child);
  return value;
}
