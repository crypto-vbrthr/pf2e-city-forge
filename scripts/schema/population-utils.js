export function parsePopulationPercentage(value) {
  if (value == null || value === "") return null;

  if (typeof value === "number") {
    return Number.isFinite(value) ? clamp(value, 0, 100) : null;
  }

  const text = String(value).trim();
  if (!text) return null;

  const lowered = text.toLowerCase();
  if (["nan", "undefined", "null", "infinity", "+infinity", "-infinity"].includes(lowered)) return null;

  const normalized = text
    .replace(/\s+/g, "")
    .replace(/%$/, "")
    .replace(",", ".");

  if (!normalized) return null;

  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? clamp(parsed, 0, 100) : null;
}

export function formatPopulationPercentage(value) {
  const parsed = parsePopulationPercentage(value);
  return parsed == null ? "" : String(parsed);
}

export function ancestryDraftFromEntries(entries = []) {
  if (!Array.isArray(entries)) return [];

  return entries.map((entry) => ({
    id: entry?.id == null ? "" : String(entry.id),
    name: entry?.name == null ? "" : String(entry.name),
    percentage: formatPopulationPercentage(entry?.percentage),
    source: normalizeAncestrySource(entry?.source),
    slug: normalizeAncestrySlug(entry?.slug),
    uuid: entry?.uuid == null ? "" : String(entry.uuid)
  }));
}

export function ancestriesFromDraft(rows = [], createId = () => "") {
  if (!Array.isArray(rows)) return [];

  return rows
    .map((row) => {
      const source = normalizeAncestrySource(row?.source);
      const name = row?.name == null ? "" : String(row.name).trim();
      const slug = normalizeAncestrySlug(row?.slug || name);
      const uuid = row?.uuid == null ? null : String(row.uuid).trim() || null;

      if (source !== "other" && !name) return null;

      return {
        id: row?.id ? String(row.id) : createId("ancestry"),
        name,
        percentage: parsePopulationPercentage(row?.percentage),
        source,
        slug: source === "other" ? "other" : slug,
        uuid: source === "pf2e" ? uuid : null
      };
    })
    .filter(Boolean);
}

export function ancestrySemanticKey(entry = {}) {
  const source = normalizeAncestrySource(entry?.source);
  if (source === "other") return "other";

  const slug = normalizeAncestrySlug(entry?.slug || entry?.name || entry?.id);
  if (source === "pf2e") return `pf2e:${slug || "unknown"}`;
  return `custom:${slug || String(entry?.id ?? "unknown")}`;
}

export function summarizeAncestryPercentages(entries = []) {
  const allocatedPercentage = roundPercentage(
    (Array.isArray(entries) ? entries : []).reduce(
      (sum, entry) => sum + (parsePopulationPercentage(entry?.percentage) ?? 0),
      0
    )
  );

  const explicitOtherPercentage = roundPercentage(
    (Array.isArray(entries) ? entries : [])
      .filter((entry) => normalizeAncestrySource(entry?.source) === "other")
      .reduce((sum, entry) => sum + (parsePopulationPercentage(entry?.percentage) ?? 0), 0)
  );

  const unallocatedPercentage = Math.max(0, roundPercentage(100 - allocatedPercentage));

  return {
    allocatedPercentage,
    explicitOtherPercentage,
    unallocatedPercentage,
    effectiveOtherPercentage: roundPercentage(explicitOtherPercentage + unallocatedPercentage),
    overAllocated: allocatedPercentage > 100,
    complete: allocatedPercentage >= 100
  };
}

export function normalizeAncestrySource(value) {
  const source = String(value ?? "").trim().toLowerCase();
  return ["pf2e", "custom", "other"].includes(source) ? source : "custom";
}

export function normalizeAncestrySlug(value) {
  return String(value ?? "")
    .trim()
    .toLocaleLowerCase("en-US")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function roundPercentage(value) {
  return Math.round((Number(value) + Number.EPSILON) * 1000) / 1000;
}
