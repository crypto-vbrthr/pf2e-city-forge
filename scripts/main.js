import { MODULE_ID, MODULE_TITLE } from "./constants.js";
import { createPublicAPI } from "./api/public-api.js";
import { SettlementRepository } from "./repository/settlement-repository.js";
import { MigrationRunner } from "./migrations/migration-runner.js";
import { FLAG_KEY, FLAG_SCOPE } from "./constants.js";
import { SettlementTemplateService } from "./services/settlement-template-service.js";

let api = null;

Hooks.once("init", () => {
  SettlementTemplateService.registerSettings();

  game.settings.register(MODULE_ID, "debugLogging", {
    name: "CITYFORGE.Settings.DebugLogging.Name",
    hint: "CITYFORGE.Settings.DebugLogging.Hint",
    scope: "client",
    config: true,
    type: Boolean,
    default: false
  });

  api = createPublicAPI();
  const module = game.modules.get(MODULE_ID);
  if (module) module.api = api;
  console.log(`${MODULE_TITLE} | Initialized v${module?.version ?? "0.1.0"} (API ${api.version}, schema ${api.schemaVersion})`);
});

Hooks.on("getSceneControlButtons", (controls) => {
  const regions = controls?.regions;
  if (!regions?.tools) return;

  regions.tools.cityForge = {
    name: "cityForge",
    title: "CITYFORGE.Controls.CityForge",
    icon: "fa-solid fa-city",
    order: 900,
    button: true,
    visible: Boolean(game.user?.isGM),
    onChange: () => api?.ui.openBrowser()
  };
});


function relayRemoteSettlementHook(eventName, document, userId) {
  // Repository methods already emit the public hook on the client that initiated
  // the change. Relay document changes only on the other connected clients.
  if (userId && userId === game.user?.id) return;
  if (!SettlementRepository.isSettlementDocument(document)) return;

  try {
    const settlement = MigrationRunner.migrate(document.getFlag(FLAG_SCOPE, FLAG_KEY));
    Hooks.callAll(eventName, {
      id: settlement.id,
      uuid: document.uuid,
      revision: settlement.revision,
      remote: true
    });
  } catch (error) {
    console.warn(`${MODULE_TITLE} | Could not relay remote settlement event`, eventName, error);
  }
}

Hooks.on("createJournalEntry", (document, _options, userId) => {
  relayRemoteSettlementHook("pf2eCityForge.settlementCreated", document, userId);
});

Hooks.on("updateJournalEntry", (document, _changes, _options, userId) => {
  relayRemoteSettlementHook("pf2eCityForge.settlementUpdated", document, userId);
});

Hooks.on("deleteJournalEntry", (document, _options, userId) => {
  relayRemoteSettlementHook("pf2eCityForge.settlementDeleted", document, userId);
});

Hooks.once("ready", () => {
  Hooks.callAll("pf2eCityForge.ready", api);
  Hooks.callAll("pf2eCityForge.integrationReady", api?.integrations ?? null);
});
