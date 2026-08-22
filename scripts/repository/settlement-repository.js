import {
  DOCUMENT_TYPE,
  DOCUMENT_TYPE_FLAG,
  FLAG_KEY,
  FLAG_SCOPE,
  FOLDER_NAME,
  MODULE_ID,
  EXPORT_FORMAT_VERSION,
  PUBLIC_HOOKS
} from "../constants.js";
import { createDefaultSettlement } from "../schema/settlement-schema.js";
import { MigrationRunner } from "../migrations/migration-runner.js";
import { validateSettlement } from "../schema/normalizer.js";

export class SettlementRepository {
  static #requireGM() {
    if (!game.user?.isGM) throw new Error(game.i18n.localize("CITYFORGE.Errors.GMOnly"));
  }

  static async #getFolder() {
    let folder = game.folders?.find((entry) => entry.type === "JournalEntry" && entry.name === FOLDER_NAME);
    if (!folder) folder = await Folder.create({ name: FOLDER_NAME, type: "JournalEntry" });
    return folder;
  }

  static isSettlementDocument(document) {
    return document?.getFlag?.(FLAG_SCOPE, DOCUMENT_TYPE_FLAG) === DOCUMENT_TYPE;
  }

  static async list() {
    const rows = [];
    for (const journal of game.journal ?? []) {
      if (!this.isSettlementDocument(journal)) continue;
      try {
        const settlement = MigrationRunner.migrate(journal.getFlag(FLAG_SCOPE, FLAG_KEY));
        settlement.links.journalUuid = journal.uuid;
        rows.push({ journal, settlement });
      } catch (error) {
        console.error(`${MODULE_ID} | Failed to read settlement ${journal.uuid}`, error);
      }
    }
    return rows.sort((a, b) => a.settlement.definition.identity.name.localeCompare(b.settlement.definition.identity.name, game.i18n.lang));
  }

  static async get(id) {
    const rows = await this.list();
    return rows.find(({ settlement }) => settlement.id === id) ?? null;
  }

  static async getByUuid(uuid) {
    const journal = await foundry.utils.fromUuid(uuid);
    if (!this.isSettlementDocument(journal)) return null;
    const settlement = MigrationRunner.migrate(journal.getFlag(FLAG_SCOPE, FLAG_KEY));
    settlement.links.journalUuid = journal.uuid;
    return { journal, settlement };
  }

  static async create(data = {}) {
    this.#requireGM();
    const validation = validateSettlement(createDefaultSettlement(data));
    if (!validation.valid) throw new Error(game.i18n.localize("CITYFORGE.Errors.InvalidSettlement"));
    const folder = await this.#getFolder();
    const settlement = validation.settlement;
    const journal = await JournalEntry.create({
      name: settlement.definition.identity.name,
      folder: folder.id,
      ownership: { default: CONST.DOCUMENT_OWNERSHIP_LEVELS.NONE },
      flags: {
        [FLAG_SCOPE]: {
          [DOCUMENT_TYPE_FLAG]: DOCUMENT_TYPE,
          [FLAG_KEY]: settlement
        }
      }
    });
    settlement.links.journalUuid = journal.uuid;
    await journal.setFlag(FLAG_SCOPE, FLAG_KEY, settlement);
    Hooks.callAll(PUBLIC_HOOKS.settlementCreated, this.#eventPayload(journal, settlement));
    return { journal, settlement };
  }

  static async update(id, data, { expectedRevision = null } = {}) {
    this.#requireGM();
    const row = await this.get(id);
    if (!row) throw new Error(game.i18n.localize("CITYFORGE.Errors.NotFound"));

    const previous = row.settlement;
    if (expectedRevision != null && Number(expectedRevision) !== Number(previous.revision)) {
      const error = new Error(game.i18n.localize("CITYFORGE.Errors.RevisionConflict"));
      error.name = "CityForgeRevisionConflictError";
      error.code = "CITY_FORGE_REVISION_CONFLICT";
      error.expectedRevision = Number(expectedRevision);
      error.actualRevision = Number(previous.revision);
      throw error;
    }
    const next = MigrationRunner.migrate(data);
    next.id = previous.id;
    next.revision = previous.revision + 1;
    next.links.journalUuid = row.journal.uuid;

    const validation = validateSettlement(next);
    if (!validation.valid) throw new Error(game.i18n.localize("CITYFORGE.Errors.InvalidSettlement"));

    await row.journal.update({
      name: validation.settlement.definition.identity.name,
      [`flags.${FLAG_SCOPE}.${FLAG_KEY}`]: validation.settlement
    });

    const changedPaths = foundry.utils.flattenObject(foundry.utils.diffObject(previous, validation.settlement));
    Hooks.callAll(PUBLIC_HOOKS.settlementUpdated, {
      ...this.#eventPayload(row.journal, validation.settlement),
      changedPaths: Object.keys(changedPaths)
    });
    return { journal: row.journal, settlement: validation.settlement };
  }

  static async delete(id) {
    this.#requireGM();
    const row = await this.get(id);
    if (!row) return false;
    const payload = this.#eventPayload(row.journal, row.settlement);
    await row.journal.delete();
    Hooks.callAll(PUBLIC_HOOKS.settlementDeleted, payload);
    return true;
  }

  static async exportOne(id) {
    const row = await this.get(id);
    if (!row) throw new Error(game.i18n.localize("CITYFORGE.Errors.NotFound"));
    return {
      format: "pf2e-city-forge",
      formatVersion: EXPORT_FORMAT_VERSION,
      settlement: row.settlement
    };
  }

  static async exportAll() {
    const rows = await this.list();
    return {
      format: "pf2e-city-forge",
      formatVersion: EXPORT_FORMAT_VERSION,
      settlements: rows.map(({ settlement }) => settlement)
    };
  }

  static async importData(payload) {
    this.#requireGM();
    if (payload?.format !== "pf2e-city-forge") throw new Error(game.i18n.localize("CITYFORGE.Errors.InvalidImport"));
    const formatVersion = Number(payload?.formatVersion ?? 1);
    if (!Number.isFinite(formatVersion) || formatVersion > EXPORT_FORMAT_VERSION) {
      throw new Error(game.i18n.localize("CITYFORGE.Errors.UnsupportedImportVersion"));
    }
    const incoming = Array.isArray(payload.settlements) ? payload.settlements : payload.settlement ? [payload.settlement] : [];
    if (!incoming.length) throw new Error(game.i18n.localize("CITYFORGE.Errors.InvalidImport"));

    const created = [];
    for (const raw of incoming) {
      const settlement = MigrationRunner.migrate(raw);
      settlement.id = createDefaultSettlement().id;
      settlement.revision = 1;
      settlement.links.journalUuid = null;
      created.push(await this.create(settlement));
    }
    return created;
  }

  static #eventPayload(journal, settlement) {
    return {
      id: settlement.id,
      uuid: journal.uuid,
      revision: settlement.revision
    };
  }
}
