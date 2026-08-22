import { SETTLEMENT_CLIMATE_ZONES } from "../schema/climate-schema.js";
import { GENERATOR_TERRAINS } from "../schema/generator-schema.js";
import { SettlementGeneratorService } from "../services/settlement-generator-service.js";
import { SettlementTemplateService } from "../services/settlement-template-service.js";
import { SettlementEditor } from "./settlement-editor.js";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

export class SettlementGenerator extends HandlebarsApplicationMixin(ApplicationV2) {
  static #instance = null;

  constructor(options = {}) {
    super(options);
    this.formState = null;
    this.preview = null;
    this._abortController = null;
  }

  static DEFAULT_OPTIONS = {
    id: "pf2e-city-forge-generator",
    classes: ["pf2e-city-forge", "city-forge-generator"],
    tag: "form",
    position: { width: 1160, height: 820 },
    window: {
      title: "CITYFORGE.Generator.Title",
      icon: "fa-solid fa-wand-magic-sparkles",
      resizable: true
    },
    actions: {
      preview: this._onPreview,
      reroll: this._onReroll,
      create: this._onCreate,
      deleteTemplate: this._onDeleteTemplate
    }
  };

  static PARTS = {
    main: {
      template: "modules/pf2e-city-forge/templates/settlement-generator.hbs",
      scrollable: [".cf-generator-body"]
    }
  };

  static open(options = {}) {
    if (!this.#instance) this.#instance = new this(options);
    this.#instance.render({ force: true });
    return this.#instance;
  }

  static refresh() {
    if (this.#instance?.rendered) this.#instance.render({ force: true });
  }

  async _prepareContext(options) {
    const base = await super._prepareContext(options);
    const templates = await SettlementTemplateService.list();

    if (!this.formState) {
      this.formState = await SettlementGeneratorService.getDefaults("builtin:balanced", randomSeed());
      this.preview = await SettlementGeneratorService.generate(this.formState);
    }

    const selectedTemplate = templates.find((entry) => entry.id === this.formState.templateId)
      ?? templates[0];

    return {
      ...base,
      templates: templates.map((entry) => ({
        ...entry,
        selected: entry.id === this.formState.templateId
      })),
      selectedTemplate,
      canDeleteTemplate: selectedTemplate?.kind === "custom",
      types: ["hamlet", "village", "town", "metropolis"].map((value) => ({
        value,
        label: game.i18n.localize(`CITYFORGE.Types.${value}`),
        selected: value === this.formState.type
      })),
      climates: [
        {
          value: "",
          label: game.i18n.localize("CITYFORGE.ClimateZones.Unspecified"),
          selected: !this.formState.climate
        },
        ...SETTLEMENT_CLIMATE_ZONES.map((value) => ({
          value,
          label: game.i18n.localize(`CITYFORGE.ClimateZones.${value}`),
          selected: value === this.formState.climate
        }))
      ],
      terrains: GENERATOR_TERRAINS.map((value) => ({
        value,
        label: game.i18n.localize(`CITYFORGE.Generator.Terrains.${value}`)
      })),
      formState: this.formState,
      preview: preparePreview(this.preview),
      hasWarnings: Boolean(this.preview?.validation?.warnings?.length)
    };
  }

  async _onRender(context, options) {
    await super._onRender(context, options);

    this._abortController?.abort();
    const controller = new AbortController();
    this._abortController = controller;
    const signal = controller.signal;
    const root = this.element;
    if (!root) return;

    const templateSelect = root.querySelector("[name='templateId']");
    templateSelect?.addEventListener("change", async () => {
      this.#captureForm();
      const templateId = String(templateSelect.value ?? "builtin:balanced");
      const currentName = this.formState.name;
      const currentRegion = this.formState.region;
      const seed = this.formState.seed || randomSeed();

      this.formState = {
        ...await SettlementGeneratorService.getDefaults(templateId, seed),
        templateId,
        name: currentName,
        region: currentRegion
      };
      this.preview = await SettlementGeneratorService.generate(this.formState);
      this.render({ force: true });
    }, { signal });

    const liveInputs = [
      "[name='name']",
      "[name='region']",
      "[name='level']",
      "[name='population']",
      "[name='terrain']",
      "[name='seed']"
    ];

    for (const selector of liveInputs) {
      const input = root.querySelector(selector);
      input?.addEventListener("input", () => this.#captureForm(), { signal });
      input?.addEventListener("change", () => this.#captureForm(), { signal });
    }

    for (const selector of [
      "[name='type']",
      "[name='climate']",
      "[name='includePlaces']",
      "[name='includePolitics']",
      "[name='includeEconomy']",
      "[name='includeFeatures']"
    ]) {
      const input = root.querySelector(selector);
      input?.addEventListener("change", () => this.#captureForm(), { signal });
    }
  }

  #captureForm() {
    const root = this.element;
    if (!root || !this.formState) return this.formState;

    const value = (name, fallback = "") => root.querySelector(`[name='${name}']`)?.value ?? fallback;
    const checked = (name, fallback = true) => root.querySelector(`[name='${name}']`)?.checked ?? fallback;

    this.formState = {
      ...this.formState,
      templateId: value("templateId", this.formState.templateId),
      name: value("name", this.formState.name),
      region: value("region", this.formState.region),
      type: value("type", this.formState.type),
      level: Number(value("level", this.formState.level)),
      population: Number(value("population", this.formState.population)),
      climate: value("climate", this.formState.climate),
      terrain: value("terrain", this.formState.terrain),
      seed: value("seed", this.formState.seed),
      includePlaces: checked("includePlaces", this.formState.includePlaces),
      includePolitics: checked("includePolitics", this.formState.includePolitics),
      includeEconomy: checked("includeEconomy", this.formState.includeEconomy),
      includeFeatures: checked("includeFeatures", this.formState.includeFeatures)
    };
    return this.formState;
  }

  static async _onPreview(event) {
    event.preventDefault();
    this.#captureForm();
    this.preview = await SettlementGeneratorService.generate(this.formState);
    this.render({ force: true });
  }

  static async _onReroll(event) {
    event.preventDefault();
    this.#captureForm();

    const defaults = await SettlementGeneratorService.getDefaults(
      this.formState.templateId,
      randomSeed()
    );

    this.formState = {
      ...this.formState,
      level: defaults.level,
      population: defaults.population,
      seed: defaults.seed
    };
    this.preview = await SettlementGeneratorService.generate(this.formState);
    this.render({ force: true });
  }

  static async _onCreate(event) {
    event.preventDefault();
    this.#captureForm();

    const name = String(this.formState.name ?? "").trim();
    if (!name) {
      ui.notifications.warn(game.i18n.localize("CITYFORGE.Generator.NameRequired"));
      return;
    }

    const created = await SettlementGeneratorService.create(this.formState);
    this.preview = created.preview;
    ui.notifications.info(game.i18n.format("CITYFORGE.Generator.Created", { name }));
    this.close();
    SettlementGenerator.#instance = null;
    return SettlementEditor.open(created.row.settlement.id);
  }

  static async _onDeleteTemplate(event) {
    event.preventDefault();
    this.#captureForm();

    const template = await SettlementTemplateService.get(this.formState.templateId);
    if (!template || template.kind !== "custom") return;

    const ok = window.confirm(game.i18n.format("CITYFORGE.Generator.DeleteTemplateConfirm", {
      name: template.label
    }));
    if (!ok) return;

    await SettlementTemplateService.delete(template.id);
    this.formState = await SettlementGeneratorService.getDefaults("builtin:balanced", randomSeed());
    this.preview = await SettlementGeneratorService.generate(this.formState);
    this.render({ force: true });
  }

  async close(options = {}) {
    const result = await super.close(options);
    if (SettlementGenerator.#instance === this) SettlementGenerator.#instance = null;
    return result;
  }
}

function preparePreview(preview) {
  if (!preview?.settlement) return null;
  const settlement = preview.settlement;
  return {
    name: settlement.definition.identity.name || game.i18n.localize("CITYFORGE.Generator.Unnamed"),
    type: game.i18n.localize(`CITYFORGE.Types.${settlement.definition.identity.type}`),
    level: settlement.definition.identity.level,
    population: settlement.definition.population.total,
    climate: settlement.definition.geography.climate
      ? game.i18n.localize(`CITYFORGE.ClimateZones.${settlement.definition.geography.climate}`)
      : game.i18n.localize("CITYFORGE.ClimateZones.Unspecified"),
    terrain: game.i18n.localize(`CITYFORGE.Generator.Terrains.${settlement.definition.geography.terrain || "other"}`),
    region: settlement.definition.geography.region,
    government: settlement.definition.governance.form,
    wealth: game.i18n.localize(`CITYFORGE.Wealth.${settlement.definition.economy.wealth}`),
    districts: preview.summary.districts,
    locations: preview.summary.locations,
    factions: preview.summary.factions,
    features: preview.summary.features,
    industries: preview.summary.industries,
    warnings: (preview.validation?.warnings ?? []).map((entry) => ({ ...entry, message: localizeWarning(entry) })),
    valid: preview.validation?.valid !== false
  };
}

function randomSeed() {
  return globalThis.crypto?.randomUUID?.().slice(0, 8)
    ?? Math.random().toString(36).slice(2, 10);
}


function localizeWarning(warning) {
  switch (warning?.code) {
    case "unusual-level-for-type":
      return game.i18n.localize("CITYFORGE.Validation.UnusualLevel");
    case "ancestry-percent-over-100":
      return game.i18n.format("CITYFORGE.Validation.AncestryPercentOver100", { total: warning.actual });
    case "artisan-city-missing-category":
      return game.i18n.localize("CITYFORGE.Validation.ArtisanMissingCategory");
    case "magical-academy-missing-tradition":
      return game.i18n.localize("CITYFORGE.Validation.AcademyMissingTradition");
    default:
      return warning?.code ?? "";
  }
}
