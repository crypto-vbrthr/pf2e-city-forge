const PF2E_ANCESTRY_PACK = "pf2e.ancestries";

export class AncestryCatalogService {
  static #cache = null;

  static async list({ refresh = false } = {}) {
    if (!refresh && this.#cache) return structuredClone(this.#cache);

    const pack = findAncestryPack();
    if (!pack) {
      this.#cache = [];
      return [];
    }

    let index = [];
    try {
      index = [...await pack.getIndex({ fields: ["system.slug"] })];
    } catch {
      index = [...(pack.index ?? [])];
    }

    const entries = index
      .map((entry) => normalizeCatalogEntry(entry, pack))
      .filter((entry) => entry.slug && entry.name)
      .sort((a, b) => a.name.localeCompare(b.name, globalThis.game?.i18n?.lang ?? undefined));

    this.#cache = deduplicateBySlug(entries);
    return structuredClone(this.#cache);
  }

  static async get(slug, options = {}) {
    const target = normalizeSlug(slug);
    if (!target) return null;
    return (await this.list(options)).find((entry) => entry.slug === target) ?? null;
  }

  static clearCache() {
    this.#cache = null;
  }
}

function findAncestryPack() {
  const packs = globalThis.game?.packs;
  if (!packs) return null;

  const direct = packs.get?.(PF2E_ANCESTRY_PACK);
  if (direct) return direct;

  for (const pack of packs) {
    const collection = String(pack?.collection ?? "");
    const name = String(pack?.metadata?.name ?? pack?.metadata?.id ?? "");
    const packageName = String(pack?.metadata?.packageName ?? pack?.metadata?.package ?? "");
    const documentName = String(pack?.documentName ?? pack?.metadata?.type ?? "");

    if (
      documentName === "Item"
      && (packageName === "pf2e" || collection.startsWith("pf2e."))
      && (name === "ancestries" || collection.endsWith(".ancestries"))
    ) {
      return pack;
    }
  }

  return null;
}

function normalizeCatalogEntry(entry, pack) {
  const name = String(entry?.name ?? "").trim();
  const slug = normalizeSlug(
    entry?.system?.slug
    ?? entry?.["system.slug"]
    ?? entry?.slug
    ?? name
  );

  const uuid = String(entry?.uuid ?? "").trim()
    || buildCompendiumUuid(pack, entry?._id ?? entry?.id);

  return Object.freeze({
    key: `pf2e:${slug}`,
    slug,
    name,
    source: "pf2e",
    uuid: uuid || null
  });
}

function buildCompendiumUuid(pack, id) {
  const collection = String(pack?.collection ?? "").trim();
  const documentName = String(pack?.documentName ?? pack?.metadata?.type ?? "Item").trim() || "Item";
  const documentId = String(id ?? "").trim();
  if (!collection || !documentId) return "";
  return `Compendium.${collection}.${documentName}.${documentId}`;
}

function deduplicateBySlug(entries) {
  const seen = new Set();
  return entries.filter((entry) => {
    if (seen.has(entry.slug)) return false;
    seen.add(entry.slug);
    return true;
  });
}

export function normalizeSlug(value) {
  return String(value ?? "")
    .trim()
    .toLocaleLowerCase("en-US")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
