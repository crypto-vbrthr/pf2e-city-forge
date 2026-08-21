import { SettlementService } from "../services/settlement-service.js";
import { ValidationService } from "../services/validation-service.js";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

export class SettlementEditor extends HandlebarsApplicationMixin(ApplicationV2) {
  constructor(settlementId, options = {}) {
    super(options);
    this.settlementId = settlementId;
    this._loaded = null;
    this.activeTab = options.activeTab ?? "overview";
  }

  static DEFAULT_OPTIONS = {
    id: "pf2e-city-forge-editor",
    classes: ["pf2e-city-forge", "city-forge-editor"],
    tag: "form",
    position: { width: 980, height: 820 },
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
      scrollable: [".cf-editor-content"]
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
    const geography = settlement.definition.geography;
    const population = settlement.definition.population;
    const governance = settlement.definition.governance;
    const economy = settlement.definition.economy;
    const validation = ValidationService.validate(settlement);

    return {
      ...base,
      id: settlement.id,
      revision: settlement.revision,
      name: identity.name,
      level: identity.level,
      type: identity.type,
      typeLabel: game.i18n.localize(`CITYFORGE.Types.${identity.type}`),
      populationTotal: population.total,
      tabs: makeTabs(this.activeTab),
      isOverview: this.activeTab === "overview",
      isGeography: this.activeTab === "geography",
      isPopulation: this.activeTab === "population",
      isGovernance: this.activeTab === "governance",
      isEconomy: this.activeTab === "economy",
      isThreats: this.activeTab === "threats",
      types: ["hamlet", "village", "town", "metropolis"].map((value) => ({
        value,
        label: game.i18n.localize(`CITYFORGE.Types.${value}`),
        selected: value === identity.type
      })),
      identity: {
        aliases: identity.aliases.join(", "),
        traits: identity.traits.join(", "),
        description: identity.description,
        image: identity.image
      },
      geography: {
        region: geography.region,
        terrain: geography.terrain,
        climate: geography.climate,
        notes: geography.notes
      },
      population: {
        total: population.total,
        languages: population.languages.join(", "),
        notes: population.notes,
        ancestries: population.ancestries.map((entry) => ({
          id: entry.id,
          name: entry.name,
          percentage: entry.percentage ?? ""
        })),
        religions: population.religions.map((entry) => ({
          id: entry.id,
          name: entry.name,
          statuses: religionStatusOptions(entry.status)
        }))
      },
      governance: {
        form: governance.form,
        description: governance.description,
        publicAuthority: governance.publicAuthority,
        hiddenAuthority: governance.hiddenAuthority
      },
      threats: settlement.definition.threats.map((entry) => ({
        id: entry.id,
        name: entry.name,
        description: entry.description
      })),
      economy: {
        baseValue: economy.baseLevel.value ?? identity.level,
        wealthOptions: wealthOptions(economy.wealth),
        industries: economy.industries.join(", "),
        imports: economy.imports.join(", "),
        exports: economy.exports.join(", "),
        notes: economy.notes,
        spellcastingEnabled: economy.services.spellcasting.enabled,
        spellcastingMaxRank: economy.services.spellcasting.maxRank ?? Math.min(10, Math.max(0, Math.ceil((economy.baseLevel.value ?? identity.level) / 2)))
      },
      economyBaseModes: [
        { value: "settlement", label: game.i18n.localize("CITYFORGE.Economy.BaseSettlement"), selected: economy.baseLevel.mode === "settlement" },
        { value: "fixed", label: game.i18n.localize("CITYFORGE.Economy.BaseFixed"), selected: economy.baseLevel.mode === "fixed" }
      ],
      spellcastingModes: [
        { value: "derived", label: game.i18n.localize("CITYFORGE.Economy.SpellcastingDerived"), selected: economy.services.spellcasting.mode === "derived" },
        { value: "fixed", label: game.i18n.localize("CITYFORGE.Economy.SpellcastingFixed"), selected: economy.services.spellcasting.mode === "fixed" }
      ],
      rarityFields: [
        makeRarityField("rarityCommon", "common", economy.availability.common),
        makeRarityField("rarityUncommon", "uncommon", economy.availability.uncommon),
        makeRarityField("rarityRare", "rare", economy.availability.rare),
        makeRarityField("rarityUnique", "unique", economy.availability.unique)
      ],
      hasWarnings: validation.warnings.length > 0,
      warnings: validation.warnings.map(localizeWarning)
    };
  }

  async _onRender(context, options) {
    await super._onRender(context, options);
    const root = this.element;
    if (!root) return;

    root.addEventListener("click", (event) => {
      const tab = event.target.closest("[data-cf-tab]");
      if (tab) {
        event.preventDefault();
        this._activateTab(tab.dataset.cfTab);
        return;
      }

      const add = event.target.closest("[data-cf-add-row]");
      if (add) {
        event.preventDefault();
        this._appendRow(add.dataset.cfAddRow);
        return;
      }

      const remove = event.target.closest("[data-cf-remove-row]");
      if (remove) {
        event.preventDefault();
        remove.closest(".cf-repeat-row")?.remove();
      }
    });

    for (const selector of ["[name='name']", "[name='level']", "[name='type']", "[name='populationTotal']"]) {
      root.querySelector(selector)?.addEventListener("input", () => this._syncHeaderPreview());
      root.querySelector(selector)?.addEventListener("change", () => this._syncHeaderPreview());
    }

    root.querySelector("[name='economyBaseMode']")?.addEventListener("change", () => this._syncConditionalFields());
    root.querySelector("[name='spellcastingEnabled']")?.addEventListener("change", () => this._syncConditionalFields());
    root.querySelector("[name='spellcastingMode']")?.addEventListener("change", () => this._syncConditionalFields());

    this._syncConditionalFields();
  }

  _activateTab(tabId) {
    if (!tabId) return;
    this.activeTab = tabId;
    for (const button of this.element.querySelectorAll("[data-cf-tab]")) {
      const active = button.dataset.cfTab === tabId;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-selected", String(active));
    }
    for (const panel of this.element.querySelectorAll("[data-cf-panel]")) {
      panel.classList.toggle("is-active", panel.dataset.cfPanel === tabId);
    }
  }

  _appendRow(kind) {
    const template = this.element.querySelector(`template[data-cf-template='${kind}']`);
    const list = this.element.querySelector(`[data-cf-list='${kind}']`);
    if (!template || !list) return;
    list.append(template.content.cloneNode(true));
    list.querySelector(".cf-repeat-row:last-child input, .cf-repeat-row:last-child textarea")?.focus();
  }

  _syncHeaderPreview() {
    const name = this.element.querySelector("[name='name']")?.value?.trim() || game.i18n.localize("CITYFORGE.Defaults.NewSettlement");
    const level = this.element.querySelector("[name='level']")?.value ?? 0;
    const type = this.element.querySelector("[name='type']")?.value ?? "hamlet";
    const population = this.element.querySelector("[name='populationTotal']")?.value ?? 0;
    const title = this.element.querySelector("[data-cf-preview='name']");
    const typeLabel = this.element.querySelector("[data-cf-preview='type']");
    const levelLabel = this.element.querySelector("[data-cf-preview='level']");
    const populationLabel = this.element.querySelector("[data-cf-preview='population']");
    if (title) title.textContent = name;
    if (typeLabel) typeLabel.textContent = game.i18n.localize(`CITYFORGE.Types.${type}`);
    if (levelLabel) levelLabel.textContent = `${game.i18n.localize("CITYFORGE.Labels.Level")} ${level}`;
    if (populationLabel) populationLabel.textContent = `${population} ${game.i18n.localize("CITYFORGE.Labels.Population")}`;
  }

  _syncConditionalFields() {
    const baseMode = this.element.querySelector("[name='economyBaseMode']")?.value;
    const baseValue = this.element.querySelector("[name='economyBaseValue']");
    if (baseValue) baseValue.disabled = baseMode !== "fixed";

    const enabled = this.element.querySelector("[name='spellcastingEnabled']")?.checked ?? false;
    const mode = this.element.querySelector("[name='spellcastingMode']");
    const rank = this.element.querySelector("[name='spellcastingMaxRank']");
    if (mode) mode.disabled = !enabled;
    if (rank) rank.disabled = !enabled || mode?.value !== "fixed";
  }

  static async _onSubmit(_event, _form, formData) {
    if (!this._loaded) return;
    const raw = Object.fromEntries(formData.entries());
    const next = structuredClone(this._loaded);

    next.definition.identity.name = raw.name ?? "";
    next.definition.identity.level = Number(raw.level ?? 0);
    next.definition.identity.type = raw.type ?? "hamlet";
    next.definition.identity.aliases = splitCsv(raw.aliases);
    next.definition.identity.traits = splitCsv(raw.traits);
    next.definition.identity.description = raw.description ?? "";
    next.definition.identity.image = raw.image ?? "";

    next.definition.geography.region = raw.region ?? "";
    next.definition.geography.terrain = raw.terrain ?? "";
    next.definition.geography.climate = raw.climate ?? "";
    next.definition.geography.notes = raw.geographyNotes ?? "";

    next.definition.population.total = Number(raw.populationTotal ?? 0);
    next.definition.population.languages = splitCsv(raw.languages);
    next.definition.population.notes = raw.populationNotes ?? "";
    next.definition.population.ancestries = collectAncestries(this.element);
    next.definition.population.religions = collectReligions(this.element);

    next.definition.governance.form = raw.governanceForm ?? "";
    next.definition.governance.publicAuthority = {
      ...(next.definition.governance.publicAuthority ?? {}),
      name: raw.publicAuthorityName ?? "",
      title: raw.publicAuthorityTitle ?? ""
    };
    next.definition.governance.hiddenAuthority = {
      ...(next.definition.governance.hiddenAuthority ?? {}),
      name: raw.hiddenAuthorityName ?? "",
      title: raw.hiddenAuthorityTitle ?? ""
    };
    next.definition.governance.description = raw.governanceDescription ?? "";

    next.definition.threats = collectThreats(this.element);

    next.definition.economy.baseLevel.mode = raw.economyBaseMode === "fixed" ? "fixed" : "settlement";
    next.definition.economy.baseLevel.value = raw.economyBaseMode === "fixed" ? Number(raw.economyBaseValue ?? 0) : null;
    next.definition.economy.wealth = raw.economyWealth ?? "normal";
    next.definition.economy.industries = splitCsv(raw.industries);
    next.definition.economy.imports = splitCsv(raw.imports);
    next.definition.economy.exports = splitCsv(raw.exports);
    next.definition.economy.notes = raw.economyNotes ?? "";
    next.definition.economy.availability.common = raw.rarityCommon ?? "available";
    next.definition.economy.availability.uncommon = raw.rarityUncommon ?? "restricted";
    next.definition.economy.availability.rare = raw.rarityRare ?? "unavailable";
    next.definition.economy.availability.unique = raw.rarityUnique ?? "unavailable";
    next.definition.economy.services.spellcasting.enabled = Boolean(this.element.querySelector("[name='spellcastingEnabled']")?.checked);
    next.definition.economy.services.spellcasting.mode = raw.spellcastingMode === "fixed" ? "fixed" : "derived";
    next.definition.economy.services.spellcasting.maxRank = raw.spellcastingMode === "fixed" ? Number(raw.spellcastingMaxRank ?? 0) : null;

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

function makeTabs(activeTab) {
  return [
    ["overview", "fa-solid fa-id-card", "CITYFORGE.Tabs.Overview"],
    ["geography", "fa-solid fa-map-location-dot", "CITYFORGE.Tabs.Geography"],
    ["population", "fa-solid fa-people-group", "CITYFORGE.Tabs.Population"],
    ["governance", "fa-solid fa-landmark", "CITYFORGE.Tabs.Governance"],
    ["economy", "fa-solid fa-coins", "CITYFORGE.Tabs.Economy"],
    ["threats", "fa-solid fa-triangle-exclamation", "CITYFORGE.Tabs.Threats"]
  ].map(([id, icon, key]) => ({
    id,
    icon,
    label: game.i18n.localize(key),
    active: id === activeTab
  }));
}

function religionStatusOptions(selectedValue = "common") {
  return ["prominent", "common", "minor", "forbidden"].map((value) => ({
    value,
    label: game.i18n.localize(`CITYFORGE.ReligionStatus.${value}`),
    selected: value === selectedValue
  }));
}

function wealthOptions(selectedValue = "normal") {
  return ["poor", "modest", "normal", "prosperous", "wealthy"].map((value) => ({
    value,
    label: game.i18n.localize(`CITYFORGE.Wealth.${value}`),
    selected: value === selectedValue
  }));
}

function splitCsv(value) {
  return String(value ?? "").split(",").map((entry) => entry.trim()).filter(Boolean);
}

function collectAncestries(root) {
  return [...root.querySelectorAll(".cf-ancestry-row")].map((row) => ({
    id: row.querySelector("[name='ancestryId']")?.value ?? "",
    name: row.querySelector("[name='ancestryName']")?.value ?? "",
    percentage: row.querySelector("[name='ancestryPercentage']")?.value ?? ""
  })).filter((entry) => entry.name.trim());
}

function collectReligions(root) {
  return [...root.querySelectorAll(".cf-religion-row")].map((row) => ({
    id: row.querySelector("[name='religionId']")?.value ?? "",
    name: row.querySelector("[name='religionName']")?.value ?? "",
    status: row.querySelector("[name='religionStatus']")?.value ?? "common"
  })).filter((entry) => entry.name.trim());
}

function collectThreats(root) {
  return [...root.querySelectorAll(".cf-threat-row")].map((row) => ({
    id: row.querySelector("[name='threatId']")?.value ?? "",
    name: row.querySelector("[name='threatName']")?.value ?? "",
    description: row.querySelector("[name='threatDescription']")?.value ?? ""
  })).filter((entry) => entry.name.trim() || entry.description.trim());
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

function localizeWarning(warning) {
  switch (warning.code) {
    case "unusual-level-for-type": return game.i18n.localize("CITYFORGE.Validation.UnusualLevel");
    case "ancestry-percent-over-100": return game.i18n.format("CITYFORGE.Validation.AncestryPercentOver100", { total: warning.actual });
    default: return warning.code;
  }
}
