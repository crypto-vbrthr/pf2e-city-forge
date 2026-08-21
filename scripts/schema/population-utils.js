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

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}


export function ancestryDraftFromEntries(entries = []) {
  if (!Array.isArray(entries)) return [];

  return entries.map((entry) => ({
    id: entry?.id == null ? "" : String(entry.id),
    name: entry?.name == null ? "" : String(entry.name),
    percentage: formatPopulationPercentage(entry?.percentage)
  }));
}

export function ancestriesFromDraft(rows = [], createId = () => "") {
  if (!Array.isArray(rows)) return [];

  return rows
    .map((row) => {
      const name = row?.name == null ? "" : String(row.name).trim();
      if (!name) return null;

      return {
        id: row?.id ? String(row.id) : createId("ancestry"),
        name,
        percentage: parsePopulationPercentage(row?.percentage)
      };
    })
    .filter(Boolean);
}
