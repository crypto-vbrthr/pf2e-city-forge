import { MODULE_ID, MODULE_TITLE } from "./constants.js";
import { createPublicAPI } from "./api/public-api.js";

let api = null;

Hooks.once("init", () => {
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

Hooks.once("ready", () => {
  Hooks.callAll("pf2eCityForge.ready", api);
});
