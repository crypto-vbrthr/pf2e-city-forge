import { SCHEMA_VERSION } from "../constants.js";
import { normalizeSettlement } from "../schema/normalizer.js";

export class MigrationRunner {
  static migrate(input) {
    if (!input || typeof input !== "object") return normalizeSettlement({});
    const version = Number(input.schemaVersion ?? 0);
    if (version > SCHEMA_VERSION) {
      throw new Error(`City Forge settlement schema ${version} is newer than supported schema ${SCHEMA_VERSION}.`);
    }

    // 0 -> 1: 0.1.0 initial public schema. Normalization supplies all missing fields.
    return normalizeSettlement({ ...input, schemaVersion: SCHEMA_VERSION });
  }
}
