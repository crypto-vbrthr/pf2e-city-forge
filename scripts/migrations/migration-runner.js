import { SCHEMA_VERSION } from "../constants.js";
import { normalizeSettlement } from "../schema/normalizer.js";

export class MigrationRunner {
  static migrate(input) {
    if (!input || typeof input !== "object") return normalizeSettlement({});
    const version = Number(input.schemaVersion ?? 0);
    if (version > SCHEMA_VERSION) {
      throw new Error(`City Forge settlement schema ${version} is newer than supported schema ${SCHEMA_VERSION}.`);
    }

    // 0 -> 1: initial public schema. Normalization supplies all missing fields.
    // 1 -> 2: structured full-editor values for geography, authorities,
    //          ancestry percentages and religion statuses.
    // 2 -> 3: canonical economy selectors/rules, access rules and typed
    //          settlement features. Existing v2 arrays migrate losslessly.
    // 3 -> 4: structured embedded districts, locations and NPC Actor links.
    // 4 -> 5: structured government, law, security and faction definitions.
    // 5 -> 6: dynamic state conditions, temporary access rules and faction shifts.
    // 6 -> 7: canonical climate ids matching Weather Forge; unmapped legacy text is preserved.
    return normalizeSettlement({ ...input, schemaVersion: SCHEMA_VERSION });
  }
}
