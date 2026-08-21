import { MODULE_ID } from "../constants.js";

export function isDebugLoggingEnabled() {
  try {
    return game.settings?.get(MODULE_ID, "debugLogging") === true;
  } catch {
    return false;
  }
}

export function debugLog(stage, payload = {}) {
  if (!isDebugLoggingEnabled()) return;

  const safe = makeSerializable(payload);
  console.log(`[CityForge:AncestryDebug] ${stage}`, safe);
}

function makeSerializable(value) {
  try {
    if (typeof structuredClone === "function") return structuredClone(value);
  } catch {
    // Fall through to JSON clone.
  }

  try {
    return JSON.parse(JSON.stringify(value));
  } catch {
    return String(value);
  }
}
