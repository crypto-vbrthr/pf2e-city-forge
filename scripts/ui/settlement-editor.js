import { SettlementService } from "../services/settlement-service.js";
import { ValidationService } from "../services/validation-service.js";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

export class SettlementEditor extends HandlebarsApplicationMixin(ApplicationV2) {
  constructor(settlementId, options = {}) {
    super(options);
    this.settlementId = settlementId;
    this._loaded = null;
  }

  static DEFAULT_OPTIONS = {
    id: "pf2e-city-forge-editor",
    classes: ["pf2e-city-forge", "city-forge-editor"],
    tag: "form",
    position: { width: 860, height: 760 },
    window: {
      title: "CITYFORGE.Editor.Title",
      icon: "fa-solid fa-landmark",
      resizable: true
    },
    form: {
      closeOnSubmit: false,
      submitOnChange: false,
      handler: this._onSubmit
    }
  };

  static PARTS = {
    main: {
      template: "modules/pf2e-city-forge/templates/settlement-editor.hbs",
      scrollable: [".cf-editor-body"]
    }
  };

  static async open(settlementId, options = {}) {
    const row = await SettlementService.get(settlementId);
    if (!row) {
      ui.notifications.error(game.i18n.localize("CITYFORGE.Errors.NotFound"));
      return null;
    }
    const app = new this(settlementId, options);
    app.render({ force: true });
    return app;
  }

  async _prepareContext(options) {
    const base = await super._prepareContext(options);
    const row = await SettlementService.get(this.settlementId);
    if (!row) throw new Error(game.i18n.localize("CITYFORGE.Errors.NotFound"));
    this._loaded = row.settlement;
    const settlement = row.settlement;
    const identity = settlement.definition.identity;
    const population = settlement.definition.population;
    const economy = settlement.definition.economy;
    const validation = ValidationService.validate(settlement);

    return {
      ...base,
      id: settlement.id,
      revision: settlement.revision,
      name: identity.name,
      level: identity.level,
      type: identity.type,
      types: ["hamlet", "village", "town", "metropolis"].map((value) => ({
        value,
        label: game.i18n.localize(`CITYFORGE.Types.${value}`),
        selected: value === identity.type
      })),
      traits: identity.traits.join(", "),
      description: identity.description,
      populationTotal: population.total,
      languages: population.languages.join(", "),
      religions: population.religions.map((entry) => entry.name || entry.id).join(", "),
      governanceForm: settlement.definition.governance.form,
      governanceDescription: settlement.definition.governance.description,
      threats: settlement.definition.threats.map((entry) => entry.name || entry.id).join(", "),
      economy: {
        baseValue: economy.baseLevel.value ?? identity.level,
        wealth: economy.wealth,
        industries: economy.industries.join(", ")
      },
      economyBaseModes: [
        { value: "settlement", label: game.i18n.localize("CITYFORGE.Economy.BaseSettlement"), selected: economy.baseLevel.mode === "settlement" },
        { value: "fixed", label: game.i18n.localize("CITYFORGE.Economy.BaseFixed"), selected: economy.baseLevel.mode === "fixed" }
      ],
      rarityFields: [
        makeRarityField("rarityCommon", "common", economy.availability.common),
        makeRarityField("rarityUncommon", "uncommon", economy.availability.uncommon),
        makeRarityField("rarityRare", "rare", economy.availability.rare),
        makeRarityField("rarityUnique", "unique", economy.availability.unique)
      ],
      warning: validation.warnings.find((warning) => warning.code === "unusual-level-for-type")
        ? game.i18n.localize("CITYFORGE.Validation.UnusualLevel")
        : null
    };
  }

  static async _onSubmit(_event, _form, formData) {
    if (!this._loaded) return;
    const raw = Object.fromEntries(formData.entries());
    const next = structuredClone(this._loaded);

    next.definition.identity.name = raw.name ?? "";
    next.definition.identity.level = Number(raw.level ?? 0);
    next.definition.identity.type = raw.type ?? "hamlet";
    next.definition.identity.traits = splitCsv(raw.traits);
    next.definition.identity.description = raw.description ?? "";

    next.definition.population.total = Number(raw.populationTotal ?? 0);
    next.definition.population.languages = splitCsv(raw.languages);
    next.definition.population.religions = splitCsv(raw.religions);

    next.definition.governance.form = raw.governanceForm ?? "";
    next.definition.governance.description = raw.governanceDescription ?? "";
    next.definition.threats = splitCsv(raw.threats);

    next.definition.economy.baseLevel.mode = raw.economyBaseMode === "fixed" ? "fixed" : "settlement";
    next.definition.economy.baseLevel.value = raw.economyBaseMode === "fixed" ? Number(raw.economyBaseValue ?? 0) : null;
    next.definition.economy.wealth = raw.economyWealth ?? "normal";
    next.definition.economy.industries = splitCsv(raw.industries);
    next.definition.economy.availability.common = raw.rarityCommon ?? "available";
    next.definition.economy.availability.uncommon = raw.rarityUncommon ?? "restricted";
    next.definition.economy.availability.rare = raw.rarityRare ?? "unavailable";
    next.definition.economy.availability.unique = raw.rarityUnique ?? "unavailable";

    const validation = ValidationService.validate(next);
    if (!validation.valid) {
      ui.notifications.error(game.i18n.localize("CITYFORGE.Errors.InvalidSettlement"));
      return;
    }

    const updated = await SettlementService.update(this.settlementId, validation.settlement);
    this._loaded = updated.settlement;
    ui.notifications.info(game.i18n.localize("CITYFORGE.Notifications.Saved"));
    await this.render({ force: true });
  }
}

function splitCsv(value) {
  return String(value ?? "").split(",").map((entry) => entry.trim()).filter(Boolean);
}

function makeRarityField(name, rarity, selectedValue) {
  return {
    name,
    label: game.i18n.localize(`CITYFORGE.Rarity.${rarity}`),
    options: ["available", "restricted", "unavailable"].map((value) => ({
      value,
      label: game.i18n.localize(`CITYFORGE.Availability.${value}`),
      selected: value === selectedValue
    }))
  };
}
