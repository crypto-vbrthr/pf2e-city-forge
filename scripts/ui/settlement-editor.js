
import { SettlementService } from "../services/settlement-service.js";
import { ValidationService } from "../services/validation-service.js";

import { createId } from "../schema/settlement-schema.js";
import {
  ancestriesFromDraft,
  ancestryDraftFromEntries,
  normalizeAncestrySlug,
  summarizeAncestryPercentages
} from "../schema/population-utils.js";
import { debugLog } from "../utils/debug.js";
import { SETTLEMENT_CLIMATE_ZONES } from "../schema/climate-schema.js";
import {
  CONDITION_PRESETS,
  FACTION_INFLUENCE_SHIFTS,
  STATE_CONDITION_SEVERITIES,
  STATE_CONDITION_TYPES,
  STATE_DIMENSIONS,
  STATE_LEVELS
} from "../schema/state-schema.js";
import { StateService } from "../services/state-service.js";
import { IntegrationContextService } from "../services/integration-context-service.js";
import { AncestryCatalogService } from "../services/ancestry-catalog-service.js";

import { DISTRICT_TYPES, LOCATION_TYPES, NPC_IMPORTANCE } from "../schema/location-schema.js";
import {
  BUREAUCRACY_LEVELS,
  CORRUPTION_LEVELS,
  FACTION_INFLUENCE,
  FACTION_STANCES,
  FACTION_TYPES,
  FACTION_VISIBILITY,
  GOVERNANCE_LEGITIMACY,
  LAW_CATEGORIES,
  LAW_COMPLEXITY,
  LAW_DOCUMENTATION,
  LAW_STATUS,
  PUNISHMENT_SEVERITY,
  SECURITY_COMPETENCE,
  SECURITY_READINESS,
  SECURITY_TYPES
} from "../schema/politics-schema.js";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

export class SettlementEditor extends HandlebarsApplicationMixin(ApplicationV2) {
  constructor(settlementId, options = {}) {
    super(options);
    this.settlementId = settlementId;
    this._loaded = null;
    this._ancestryDraft = null;
    this._eventAbortController = null;
    this._renderSequence = 0;
    this.activeTab = options.activeTab ?? "overview";
  }

  static DEFAULT_OPTIONS = {
    id: "pf2e-city-forge-editor",
    classes: ["pf2e-city-forge", "city-forge-editor"],
    tag: "form",
    position: { width: 1200, height: 880 },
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
    const ancestryCatalog = await AncestryCatalogService.list();
    this._ancestryDraft = ancestryDraftFromEntries(settlement.definition.population.ancestries)
      .map((entry) => identifyAncestryDraft(entry, ancestryCatalog));

    debugLog("prepare-context", {
      settlementId: this.settlementId,
      revision: settlement.revision,
      persistedAncestries: settlement.definition.population.ancestries,
      draft: this._ancestryDraft
    });
    const identity = settlement.definition.identity;
    const geography = settlement.definition.geography;
    const population = settlement.definition.population;
    const governance = settlement.definition.governance;
    const law = settlement.definition.law;
    const security = settlement.definition.security;
    const factions = settlement.definition.factions;
    const economy = settlement.definition.economy;
    const state = settlement.state;
    const stateContext = StateService.getContext(settlement);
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
      tabRows: makeTabRows(this.activeTab),
      isOverview: this.activeTab === "overview",
      isGeography: this.activeTab === "geography",
      isPopulation: this.activeTab === "population",
      isGovernance: this.activeTab === "governance",
      isLawSecurity: this.activeTab === "law-security",
      isEconomy: this.activeTab === "economy",
      isFeatures: this.activeTab === "features",
      isPlaces: this.activeTab === "places",
      isNpcs: this.activeTab === "npcs",
      isFactions: this.activeTab === "factions",
      isState: this.activeTab === "state",
      isThreats: this.activeTab === "threats",
      types: ["hamlet", "village", "town", "metropolis"].map((value) => ({
        value,
        label: game.i18n.localize(`CITYFORGE.Types.${value}`),
        selected: value === identity.type
      })),
      integrations: Object.values(IntegrationContextService.getStatus()).map((entry) => ({
        ...entry,
        statusLabel: game.i18n.localize(
          entry.active ? "CITYFORGE.Integrations.Active" : "CITYFORGE.Integrations.Inactive"
        )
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
        climateLegacy: geography.climateLegacy,
        climateOptions: [
          {
            value: "",
            label: game.i18n.localize("CITYFORGE.ClimateZones.Unspecified"),
            selected: !geography.climate
          },
          ...SETTLEMENT_CLIMATE_ZONES.map((value) => ({
            value,
            label: game.i18n.localize(`CITYFORGE.ClimateZones.${value}`),
            selected: geography.climate === value
          }))
        ],
        notes: geography.notes
      },
      population: {
        total: population.total,
        languages: population.languages.join(", "),
        notes: population.notes,
        ancestryCatalogAvailable: ancestryCatalog.length > 0,
        ancestryPercentageSummary: summarizeAncestryPercentages(this._ancestryDraft),
        ancestries: this._ancestryDraft.map((entry) => prepareAncestryEditorRow(entry, ancestryCatalog)),
        ancestryChoiceOptions: ancestryChoiceOptions("__custom__", ancestryCatalog),
        religions: population.religions.map((entry) => ({
          id: entry.id,
          name: entry.name,
          statuses: religionStatusOptions(entry.status)
        }))
      },
      governance: {
        form: governance.form,
        description: governance.description,
        succession: governance.succession,
        publicAuthority: governance.publicAuthority,
        hiddenAuthority: governance.hiddenAuthority,
        legitimacyOptions: enumOptions(GOVERNANCE_LEGITIMACY, governance.legitimacy, "GovernanceLegitimacy"),
        bureaucracyOptions: enumOptions(BUREAUCRACY_LEVELS, governance.bureaucracy, "Bureaucracy"),
        corruptionOptions: enumOptions(CORRUPTION_LEVELS, governance.corruption.level, "Corruption"),
        corruptionNotes: governance.corruption.notes
      },
      law: {
        complexityOptions: enumOptions(LAW_COMPLEXITY, law.complexity, "LawComplexity"),
        documentationOptions: enumOptions(LAW_DOCUMENTATION, law.documentation, "LawDocumentation"),
        laws: law.laws.map((entry) => prepareLaw(entry, settlement.definition.districts, law.punishments)),
        punishments: law.punishments.map(preparePunishment),
        notes: law.notes
      },
      security: {
        ...security,
        fortificationsText: security.fortifications.join(", "),
        typeOptions: enumOptions(SECURITY_TYPES, security.type, "SecurityTypes"),
        readinessOptions: enumOptions(SECURITY_READINESS, security.readiness, "SecurityReadiness"),
        competenceOptions: enumOptions(SECURITY_COMPETENCE, security.competence, "SecurityCompetence"),
        commanderOptions: npcReferenceOptions(settlement.definition.npcs, security.commanderNpcId),
        headquartersOptions: locationReferenceOptions(
          settlement.definition.locations,
          settlement.definition.districts,
          security.headquartersLocationId
        )
      },
      factions: factions.map((entry) => prepareFaction(
        entry,
        settlement.definition.npcs,
        settlement.definition.districts,
        settlement.definition.locations
      )),
      lawCategoryOptions: enumOptions(LAW_CATEGORIES, "civic", "LawCategories"),
      lawStatusOptions: enumOptions(LAW_STATUS, "enforced", "LawStatus"),
      punishmentSeverityOptions: enumOptions(PUNISHMENT_SEVERITY, "moderate", "PunishmentSeverity"),
      factionTypeOptions: enumOptions(FACTION_TYPES, "other", "FactionTypes"),
      factionInfluenceOptions: enumOptions(FACTION_INFLUENCE, "local", "FactionInfluence"),
      factionVisibilityOptions: enumOptions(FACTION_VISIBILITY, "public", "FactionVisibility"),
      factionStanceOptions: enumOptions(FACTION_STANCES, "neutral", "FactionStances"),
      districts: settlement.definition.districts.map((entry) => prepareDistrict(entry)),
      locations: settlement.definition.locations.map((entry) => prepareLocation(
        entry,
        settlement.definition.districts
      )),
      npcLinks: await Promise.all(settlement.definition.npcs.map((entry) => prepareNpcLink(
        entry,
        settlement.definition.districts,
        settlement.definition.locations
      ))),
      districtTypeOptions: districtTypeOptions("mixed"),
      locationTypeOptions: locationTypeOptions("landmark"),
      npcImportanceOptions: npcImportanceOptions("supporting"),
      districtReferenceOptions: referenceOptions(settlement.definition.districts, null),
      locationReferenceOptions: locationReferenceOptions(settlement.definition.locations, settlement.definition.districts, null),
      state: {
        dimensions: prepareStateDimensions(state, stateContext),
        conditions: state.conditions.map(prepareStateCondition),
        marketRules: state.modifiers.map(prepareStateMarketRule),
        accessRules: state.accessModifiers.map(prepareStateAccessRule),
        factionModifiers: state.factionModifiers.map((entry) => prepareFactionStateModifier(entry, factions)),
        activeThreats: settlement.definition.threats.map((entry) => ({
          id: entry.id,
          name: entry.name,
          checked: state.activeThreats.includes(entry.id)
        })),
        notes: state.notes
      },
      stateConditionPresetOptions: stateConditionPresetOptions("custom"),
      stateConditionTypeOptions: enumOptions(STATE_CONDITION_TYPES, "custom", "StateConditionTypes"),
      stateConditionSeverityOptions: enumOptions(STATE_CONDITION_SEVERITIES, "moderate", "StateConditionSeverities"),
      stateFactionOptions: factionReferenceOptions(factions, null),
      stateStanceOptions: stateStanceOptions(null),
      stateInfluenceShiftOptions: FACTION_INFLUENCE_SHIFTS.map((value) => ({
        value,
        label: formatSigned(value),
        selected: value === 0
      })),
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
        spellcastingMaxRank: economy.services.spellcasting.maxRank ?? Math.min(10, Math.max(0, Math.ceil((economy.baseLevel.value ?? identity.level) / 2))),
        marketRules: economy.categoryRules.map(prepareMarketRule),
        accessRules: economy.accessRules.map(prepareAccessRule)
      },
      features: settlement.definition.features.map(prepareFeature),
      featurePresetOptions: featureTypeOptions(""),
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
      warnings: validation.warnings.map(localizeWarning),
      ruleEffectOptions: marketRuleEffectOptions("levelModifier"),
      availabilityOptions: availabilityOptions("available"),
      accessGrantOptions: accessGrantOptions("available"),
      featureTypeOptions: featureTypeOptions("custom")
    };
  }

  async _onRender(context, options) {
    await super._onRender(context, options);
    const root = this.element;
    if (!root) return;

    this._renderSequence += 1;

    const requiredPanels = ["law-security", "places", "npcs", "factions", "state"];
    const missingPanels = requiredPanels.filter((id) => !root.querySelector(`[data-cf-panel="${id}"]`));
    if (missingPanels.length) {
      console.error("PF2e City Forge | Settlement editor template is incomplete or stale.", {
        missingPanels,
        template: this.constructor.PARTS.main.template,
        version: "0.7.0"
      });
      ui.notifications.error(game.i18n.localize("CITYFORGE.Errors.StaleEditorTemplate"));
    }

    // ApplicationV2 can reuse the same root element between renders.
    // Abort previous listeners before binding new ones, otherwise one click
    // is handled once per prior render.
    this._eventAbortController?.abort();
    this._eventAbortController = new AbortController();
    const { signal } = this._eventAbortController;

    debugLog("render-bind", {
      settlementId: this.settlementId,
      renderSequence: this._renderSequence,
      ancestryRowCount: root.querySelectorAll(".cf-ancestry-row").length,
      renderedAncestries: [...root.querySelectorAll(".cf-ancestry-row")].map((row) => ({
        id: row.querySelector("[data-cf-ancestry-id]")?.value ?? "",
        name: row.querySelector("[data-cf-ancestry-name]")?.value ?? "",
        percentage: row.querySelector("[data-cf-ancestry-percentage]")?.value ?? ""
      }))
    });

    root.addEventListener("click", async (event) => {
      const openLink = event.target.closest("[data-cf-open-link-input]");
      if (openLink) {
        event.preventDefault();
        const field = openLink.closest(".cf-linked-field")?.querySelector("input");
        await this._openUuid(field?.value);
        return;
      }

      const openActor = event.target.closest("[data-cf-open-actor]");
      if (openActor) {
        event.preventDefault();
        const row = openActor.closest(".cf-npc-row");
        await this._openUuid(row?.querySelector("[data-cf-npc-actor-uuid]")?.value);
        return;
      }

      const tab = event.target.closest("[data-cf-tab]");
      if (tab) {
        event.preventDefault();
        this._activateTab(tab.dataset.cfTab);
        return;
      }

      const add = event.target.closest("[data-cf-add-row]");
      if (add) {
        event.preventDefault();
        debugLog("add-click", {
          kind: add.dataset.cfAddRow,
          renderSequence: this._renderSequence,
          beforeRows: root.querySelectorAll(".cf-ancestry-row").length
        });
        this._appendRow(add.dataset.cfAddRow);
        return;
      }

      const addFeature = event.target.closest("[data-cf-add-feature]");
      if (addFeature) {
        event.preventDefault();
        this._appendFeature();
        return;
      }

      const addStateCondition = event.target.closest("[data-cf-add-state-condition]");
      if (addStateCondition) {
        event.preventDefault();
        this._appendStateCondition();
        return;
      }

      const remove = event.target.closest("[data-cf-remove-row]");
      if (remove) {
        event.preventDefault();
        const removedAncestry = Boolean(remove.closest(".cf-ancestry-row"));
        const removedReference = Boolean(remove.closest(
          ".cf-district-row, .cf-location-row, .cf-npc-row, .cf-punishment-row, .cf-faction-row"
        ));
        const removedStateCondition = Boolean(remove.closest(".cf-state-condition-row"));
        remove.closest(".cf-repeat-row, .cf-rule-card, .cf-feature-card, .cf-entity-card")?.remove();
        if (removedAncestry) this._syncAncestryDraftFromDOM("remove-row");
        if (removedReference) this._refreshReferenceOptions();
        if (removedStateCondition) this._syncStatePreview();
      }
    }, { signal });

    root.addEventListener("input", (event) => {
      if (event.target.closest("[data-cf-ancestry-name], [data-cf-ancestry-percentage]")) {
        this._syncAncestryDraftFromDOM("input");
      }
      if (event.target.closest(
        "[data-cf-district-name], [data-cf-location-name], [data-cf-npc-role], [data-cf-punishment-name], [data-cf-faction-name]"
      )) {
        this._refreshReferenceOptions();
      }
      if (event.target.closest("[data-cf-state-effect]")) this._syncStatePreview();
    }, { signal });

    root.addEventListener("change", async (event) => {
      const ancestryChoice = event.target.closest("[data-cf-ancestry-choice]");
      if (ancestryChoice) {
        this._syncAncestryRow(ancestryChoice.closest(".cf-ancestry-row"));
        this._syncAncestryDraftFromDOM("choice-change");
      } else if (event.target.closest("[data-cf-ancestry-name], [data-cf-ancestry-percentage]")) {
        this._syncAncestryDraftFromDOM("change");
      }

      const effect = event.target.closest("[name='marketRuleEffectType']");
      if (effect) this._syncMarketRuleRow(effect.closest(".cf-market-rule-row"));

      const stateEffect = event.target.closest("[data-cf-state-rule-effect-type]");
      if (stateEffect) this._syncStateMarketRuleRow(stateEffect.closest(".cf-state-market-rule-row"));

      if (
        event.target.matches("[name^='state']")
        || event.target.closest("[data-cf-state-condition-enabled], [data-cf-state-effect]")
      ) {
        this._syncStatePreview();
      }

      const featureType = event.target.closest("[name='featureType']");
      if (featureType) this._syncFeatureRow(featureType.closest(".cf-feature-row"));

      if (event.target.closest("[data-cf-location-district-select]")) this._refreshReferenceOptions();

      const npcLocation = event.target.closest("[data-cf-npc-location-select]");
      if (npcLocation) {
        const row = npcLocation.closest(".cf-npc-row");
        const location = this._collectLocationReferences().find((entry) => entry.id === npcLocation.value);
        const district = row?.querySelector("[data-cf-npc-district-select]");
        if (district && location?.districtId) district.value = location.districtId;
      }

      const factionLocation = event.target.closest("[data-cf-faction-location-select]");
      if (factionLocation) {
        const row = factionLocation.closest(".cf-faction-row");
        const location = this._collectLocationReferences().find((entry) => entry.id === factionLocation.value);
        const district = row?.querySelector("[data-cf-faction-district-select]");
        if (district && location?.districtId) district.value = location.districtId;
      }

      const npcActorUuid = event.target.closest("[data-cf-npc-actor-uuid]");
      if (npcActorUuid) await this._hydrateNpcRow(npcActorUuid.closest(".cf-npc-row"), npcActorUuid.value);

      const authorityActorUuid = event.target.closest("[data-cf-authority-name-field]");
      if (authorityActorUuid) await this._hydrateAuthorityField(authorityActorUuid, authorityActorUuid.value);
    }, { signal });

    for (const selector of ["[name='name']", "[name='level']", "[name='type']", "[name='populationTotal']"]) {
      root.querySelector(selector)?.addEventListener("input", () => this._syncHeaderPreview(), { signal });
      root.querySelector(selector)?.addEventListener("change", () => this._syncHeaderPreview(), { signal });
    }

    root.addEventListener("dragover", (event) => {
      if (event.target.closest("[data-cf-drop-kind], [data-cf-npc-dropzone]")) event.preventDefault();
    }, { signal });

    root.addEventListener("drop", async (event) => {
      const target = event.target.closest("[data-cf-drop-kind], [data-cf-npc-dropzone]");
      if (!target) return;
      event.preventDefault();
      const data = readDropData(event.dataTransfer);
      if (!data?.uuid) return;

      if (target.matches("[data-cf-npc-dropzone]")) {
        if (!isUuidKind(data, "Actor")) return;
        const row = this._appendRow("npc");
        const input = row?.querySelector("[data-cf-npc-actor-uuid]");
        if (input) input.value = data.uuid;
        await this._hydrateNpcRow(row, data.uuid);
        return;
      }

      const expected = target.dataset.cfDropKind;
      if (!isUuidKind(data, expected)) return;
      target.value = data.uuid;
      if (expected === "Actor") {
        const npcRow = target.closest(".cf-npc-row");
        if (npcRow) await this._hydrateNpcRow(npcRow, data.uuid);
        if (target.matches("[data-cf-authority-name-field]")) {
          await this._hydrateAuthorityField(target, data.uuid);
        }
      }
    }, { signal });

    root.querySelector("[name='economyBaseMode']")?.addEventListener("change", () => this._syncConditionalFields(), { signal });
    root.querySelector("[name='spellcastingEnabled']")?.addEventListener("change", () => this._syncConditionalFields(), { signal });
    root.querySelector("[name='spellcastingMode']")?.addEventListener("change", () => this._syncConditionalFields(), { signal });

    this._syncConditionalFields();
    for (const row of root.querySelectorAll(".cf-market-rule-row")) this._syncMarketRuleRow(row);
    for (const row of root.querySelectorAll(".cf-state-market-rule-row")) this._syncStateMarketRuleRow(row);
    for (const row of root.querySelectorAll(".cf-feature-row")) this._syncFeatureRow(row);
    this._syncStatePreview();
    this._refreshReferenceOptions();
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
    const row = list.lastElementChild;

    if (kind === "marketRule") {
      const id = row?.querySelector("[name='marketRuleId']");
      if (id) id.value = createId("market-rule");
      this._syncMarketRuleRow(row);
    }
    if (kind === "accessRule") {
      const id = row?.querySelector("[name='accessRuleId']");
      if (id) id.value = createId("access-rule");
    }
    if (kind === "ancestry") {
      const id = row?.querySelector("[data-cf-ancestry-id]");
      if (id) id.value = createId("ancestry");
      this._syncAncestryRow(row);
      this._syncAncestryDraftFromDOM("add-row");
      debugLog("add-result", {
        renderSequence: this._renderSequence,
        afterRows: this.element.querySelectorAll(".cf-ancestry-row").length,
        draft: this._ancestryDraft
      });
    }
    if (kind === "district") {
      const id = row?.querySelector("[data-cf-district-id]");
      if (id) id.value = createId("district");
      this._refreshReferenceOptions();
    }
    if (kind === "location") {
      const id = row?.querySelector("[data-cf-location-id]");
      if (id) id.value = createId("location");
      this._refreshReferenceOptions();
    }
    if (kind === "npc") {
      const id = row?.querySelector("[data-cf-npc-id]");
      if (id) id.value = createId("npc");
      this._refreshReferenceOptions();
    }
    if (kind === "law") {
      const id = row?.querySelector("[data-cf-law-id]");
      if (id) id.value = createId("law");
      this._refreshReferenceOptions();
    }
    if (kind === "punishment") {
      const id = row?.querySelector("[data-cf-punishment-id]");
      if (id) id.value = createId("punishment");
      this._refreshReferenceOptions();
    }
    if (kind === "faction") {
      const id = row?.querySelector("[data-cf-faction-id]");
      if (id) id.value = createId("faction");
      this._refreshReferenceOptions();
    }
    if (kind === "stateMarketRule") {
      const id = row?.querySelector("[data-cf-state-rule-id]");
      if (id) id.value = createId("market-rule");
      this._syncStateMarketRuleRow(row);
    }
    if (kind === "stateAccessRule") {
      const id = row?.querySelector("[data-cf-state-access-id]");
      if (id) id.value = createId("access-rule");
    }
    if (kind === "factionState") {
      const id = row?.querySelector("[data-cf-faction-state-id]");
      if (id) id.value = createId("faction-state");
    }

    row?.querySelector("input, textarea, select")?.focus();
    return row;
  }

  _appendFeature() {
    const preset = this.element.querySelector("[data-cf-feature-preset]")?.value || "custom";
    const template = this.element.querySelector("template[data-cf-template='feature']");
    const list = this.element.querySelector("[data-cf-list='feature']");
    if (!template || !list) return;
    list.append(template.content.cloneNode(true));
    const row = list.lastElementChild;
    const id = row?.querySelector("[name='featureId']");
    const type = row?.querySelector("[name='featureType']");
    if (id) id.value = createId("feature");
    if (type) type.value = preset;
    this._syncFeatureRow(row);
    row?.querySelector("[name='featureName']")?.focus();
  }

  _appendStateCondition() {
    const presetType = this.element.querySelector("[data-cf-state-condition-preset]")?.value || "custom";
    const preset = CONDITION_PRESETS[presetType] ?? CONDITION_PRESETS.custom;
    const template = this.element.querySelector("template[data-cf-template='stateCondition']");
    const list = this.element.querySelector("[data-cf-list='stateCondition']");
    if (!template || !list) return;

    list.append(template.content.cloneNode(true));
    const row = list.lastElementChild;
    const id = row?.querySelector("[data-cf-state-condition-id]");
    const type = row?.querySelector("[data-cf-state-condition-type]");
    const label = row?.querySelector("[data-cf-state-condition-label]");
    if (id) id.value = createId("state-condition");
    if (type) type.value = presetType;
    if (label && presetType !== "custom") {
      label.value = game.i18n.localize(preset.labelKey);
    }

    for (const dimension of STATE_DIMENSIONS) {
      const input = row?.querySelector(`[data-cf-state-effect="${dimension}"]`);
      if (input) input.value = String(preset.effects?.[dimension] ?? 0);
    }
    this._syncStatePreview();
    row?.querySelector("[data-cf-state-condition-label]")?.focus();
  }

  _syncStateMarketRuleRow(row) {
    if (!row) return;
    const type = row.querySelector("[data-cf-state-rule-effect-type]")?.value ?? "levelModifier";
    row.querySelector("[data-cf-state-rule-value='numeric']")?.classList.toggle("is-hidden", type === "availability");
    row.querySelector("[data-cf-state-rule-value='availability']")?.classList.toggle("is-hidden", type !== "availability");
  }

  _syncStatePreview() {
    const root = this.element;
    if (!root) return;

    for (const dimension of STATE_DIMENSIONS) {
      const select = root.querySelector(`[name="state${capitalize(dimension)}"]`);
      const baseline = select?.value ?? "normal";
      const baseIndex = Math.max(0, STATE_LEVELS.indexOf(baseline));
      let shift = 0;

      for (const row of root.querySelectorAll(".cf-state-condition-row")) {
        if (row.querySelector("[data-cf-state-condition-enabled]")?.checked === false) continue;
        shift += Number(row.querySelector(`[data-cf-state-effect="${dimension}"]`)?.value ?? 0);
      }

      const index = Math.min(STATE_LEVELS.length - 1, Math.max(0, baseIndex + shift));
      const effective = STATE_LEVELS[index];
      const valueNode = root.querySelector(`[data-cf-state-effective="${dimension}"]`);
      const shiftNode = root.querySelector(`[data-cf-state-shift="${dimension}"]`);

      if (valueNode) valueNode.textContent = game.i18n.localize(`CITYFORGE.StateLevels.${effective}`);
      if (shiftNode) {
        shiftNode.textContent = shift ? `(${formatSigned(shift)})` : "";
        shiftNode.classList.toggle("is-hidden", shift === 0);
      }
    }
  }

  _syncAncestryRow(row) {
    if (!row) return;

    const select = row.querySelector("[data-cf-ancestry-choice]");
    const option = select?.selectedOptions?.[0];
    const nameInput = row.querySelector("[data-cf-ancestry-name]");
    const sourceInput = row.querySelector("[data-cf-ancestry-source]");
    const slugInput = row.querySelector("[data-cf-ancestry-slug]");
    const uuidInput = row.querySelector("[data-cf-ancestry-uuid]");
    if (!select || !option || !nameInput) return;

    const source = option.dataset.source || "custom";
    const previousSource = sourceInput?.value || "custom";
    const custom = source === "custom";

    if (custom) {
      if (previousSource !== "custom") nameInput.value = "";
      nameInput.classList.remove("is-hidden");
      nameInput.disabled = false;
      if (sourceInput) sourceInput.value = "custom";
      if (slugInput) slugInput.value = "";
      if (uuidInput) uuidInput.value = "";
      nameInput.focus();
      return;
    }

    nameInput.classList.add("is-hidden");
    nameInput.disabled = false;
    nameInput.value = option.dataset.name || option.textContent?.trim() || "";
    if (sourceInput) sourceInput.value = source;
    if (slugInput) slugInput.value = option.dataset.slug || (source === "other" ? "other" : "");
    if (uuidInput) uuidInput.value = source === "pf2e" ? (option.dataset.uuid || "") : "";
  }

  _syncAncestryDraftFromDOM(stage = "sync") {
    const root = this.element;
    if (!root) return;

    const domRows = [...root.querySelectorAll(".cf-ancestry-row")].map((row) => ({
      id: row.querySelector("[data-cf-ancestry-id]")?.value || createId("ancestry"),
      name: row.querySelector("[data-cf-ancestry-name]")?.value ?? "",
      percentage: row.querySelector("[data-cf-ancestry-percentage]")?.value ?? "",
      source: row.querySelector("[data-cf-ancestry-source]")?.value ?? "custom",
      slug: row.querySelector("[data-cf-ancestry-slug]")?.value ?? "",
      uuid: row.querySelector("[data-cf-ancestry-uuid]")?.value ?? ""
    }));

    this._ancestryDraft = domRows;
    this._syncAncestryPercentageSummary();

    debugLog(`draft-${stage}`, {
      settlementId: this.settlementId,
      renderSequence: this._renderSequence,
      domRows,
      draft: this._ancestryDraft
    });
  }

  _syncAncestryPercentageSummary() {
    const root = this.element;
    if (!root) return;
    const summary = summarizeAncestryPercentages(this._ancestryDraft ?? []);

    const allocated = root.querySelector("[data-cf-ancestry-allocated]");
    const unallocated = root.querySelector("[data-cf-ancestry-unallocated]");
    const status = root.querySelector("[data-cf-ancestry-allocation-status]");

    if (allocated) allocated.textContent = formatPercentage(summary.allocatedPercentage);
    if (unallocated) unallocated.textContent = formatPercentage(summary.unallocatedPercentage);
    if (status) status.classList.toggle("is-warning", summary.overAllocated);
  }

  async _openUuid(uuid) {
    const value = String(uuid ?? "").trim();
    if (!value) return;
    try {
      const document = await foundry.utils.fromUuid(value);
      if (!document) {
        ui.notifications.warn(game.i18n.localize("CITYFORGE.Locations.LinkNotFound"));
        return;
      }
      document.sheet?.render(true);
    } catch (error) {
      console.warn("PF2e City Forge | Could not open linked document", value, error);
      ui.notifications.warn(game.i18n.localize("CITYFORGE.Locations.LinkNotFound"));
    }
  }

  async _hydrateNpcRow(row, actorUuid) {
    if (!row || !actorUuid) return;
    const name = row.querySelector("[data-cf-npc-actor-name]");
    const image = row.querySelector("[data-cf-npc-actor-img]");
    try {
      const actor = await foundry.utils.fromUuid(actorUuid);
      if (name) name.textContent = actor?.name ?? actorUuid;
      if (image && actor?.img) image.src = actor.img;
    } catch {
      if (name) name.textContent = actorUuid;
    }
  }

  async _hydrateAuthorityField(uuidInput, actorUuid) {
    if (!uuidInput || !actorUuid) return;
    const nameFieldName = String(uuidInput.dataset.cfAuthorityNameField ?? "").trim();
    if (!nameFieldName) return;

    const nameInput = this.element?.querySelector(`[name="${nameFieldName}"]`);
    if (!nameInput) return;

    try {
      const actor = await foundry.utils.fromUuid(actorUuid);
      if (actor?.name) nameInput.value = actor.name;
    } catch {
      // Keep the existing manually entered authority name when the UUID cannot be resolved.
    }
  }

  _collectDistrictReferences() {
    return [...this.element.querySelectorAll(".cf-district-row")].map((row) => ({
      id: row.querySelector("[data-cf-district-id]")?.value ?? "",
      name: row.querySelector("[data-cf-district-name]")?.value?.trim() || game.i18n.localize("CITYFORGE.Locations.UnnamedDistrict")
    })).filter((entry) => entry.id);
  }

  _collectLocationReferences() {
    return [...this.element.querySelectorAll(".cf-location-row")].map((row) => ({
      id: row.querySelector("[data-cf-location-id]")?.value ?? "",
      name: row.querySelector("[data-cf-location-name]")?.value?.trim() || game.i18n.localize("CITYFORGE.Locations.UnnamedLocation"),
      districtId: row.querySelector("[data-cf-location-district-select]")?.value || null
    })).filter((entry) => entry.id);
  }

  _collectNpcReferences() {
    return [...this.element.querySelectorAll(".cf-npc-row")].map((row) => {
      const id = row.querySelector("[data-cf-npc-id]")?.value ?? "";
      const actorName = row.querySelector("[data-cf-npc-actor-name]")?.textContent?.trim() ?? "";
      const role = row.querySelector("[data-cf-npc-role]")?.value?.trim() ?? "";
      const label = [actorName, role].filter(Boolean).join(" · ")
        || game.i18n.localize("CITYFORGE.Locations.UnlinkedNpc");
      return { id, label };
    }).filter((entry) => entry.id);
  }

  _collectPunishmentReferences() {
    return [...this.element.querySelectorAll(".cf-punishment-row")].map((row) => ({
      id: row.querySelector("[data-cf-punishment-id]")?.value ?? "",
      name: row.querySelector("[data-cf-punishment-name]")?.value?.trim()
        || game.i18n.localize("CITYFORGE.Law.UnnamedPunishment")
    })).filter((entry) => entry.id);
  }

  _refreshReferenceOptions() {
    const root = this.element;
    if (!root) return;

    const districts = this._collectDistrictReferences();
    const districtChoices = [
      { value: "", label: game.i18n.localize("CITYFORGE.Locations.NoDistrict") },
      ...districts.map((entry) => ({ value: entry.id, label: entry.name }))
    ];

    for (const select of root.querySelectorAll(
      "[data-cf-location-district-select], [data-cf-npc-district-select], [data-cf-faction-district-select]"
    )) {
      replaceSelectOptions(select, districtChoices, select.value);
    }

    const lawDistrictChoices = [
      { value: "", label: game.i18n.localize("CITYFORGE.Law.SettlementWide") },
      ...districts.map((entry) => ({ value: entry.id, label: entry.name }))
    ];
    for (const select of root.querySelectorAll("[data-cf-law-district-select]")) {
      replaceSelectOptions(select, lawDistrictChoices, select.value);
    }

    const locations = this._collectLocationReferences();
    const districtNames = new Map(districts.map((entry) => [entry.id, entry.name]));
    const locationChoices = [
      { value: "", label: game.i18n.localize("CITYFORGE.Locations.NoLocation") },
      ...locations.map((entry) => ({
        value: entry.id,
        label: entry.districtId
          ? `${districtNames.get(entry.districtId) ?? game.i18n.localize("CITYFORGE.Locations.UnnamedDistrict")} › ${entry.name}`
          : entry.name
      }))
    ];

    for (const select of root.querySelectorAll(
      "[data-cf-npc-location-select], [data-cf-security-headquarters-select], [data-cf-faction-location-select]"
    )) {
      replaceSelectOptions(select, locationChoices, select.value);
    }

    const npcs = this._collectNpcReferences();
    const npcChoices = [
      { value: "", label: game.i18n.localize("CITYFORGE.Politics.NoNpc") },
      ...npcs.map((entry) => ({ value: entry.id, label: entry.label }))
    ];

    for (const select of root.querySelectorAll(
      "[data-cf-security-commander-select], [data-cf-faction-leader-select]"
    )) {
      replaceSelectOptions(select, npcChoices, select.value);
    }

    const punishments = this._collectPunishmentReferences();
    const punishmentChoices = [
      { value: "", label: game.i18n.localize("CITYFORGE.Law.NoPunishment") },
      ...punishments.map((entry) => ({ value: entry.id, label: entry.name }))
    ];

    for (const select of root.querySelectorAll("[data-cf-law-punishment-select]")) {
      replaceSelectOptions(select, punishmentChoices, select.value);
    }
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

  _syncMarketRuleRow(row) {
    if (!row) return;
    const type = row.querySelector("[name='marketRuleEffectType']")?.value ?? "levelModifier";
    row.querySelector("[data-cf-rule-value='numeric']")?.classList.toggle("is-hidden", type === "availability");
    row.querySelector("[data-cf-rule-value='availability']")?.classList.toggle("is-hidden", type !== "availability");
  }

  _syncFeatureRow(row) {
    if (!row) return;
    const type = row.querySelector("[name='featureType']")?.value ?? "custom";
    for (const field of row.querySelectorAll("[data-cf-feature-for]")) {
      const types = String(field.dataset.cfFeatureFor ?? "").split(/\s+/).filter(Boolean);
      field.classList.toggle("is-hidden", !types.includes(type));
    }
    const preset = row.querySelector("[data-cf-feature-preset-text]");
    if (preset) preset.textContent = game.i18n.localize(`CITYFORGE.FeatureTypes.${type}`);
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
    if (next.definition.geography.climate) next.definition.geography.climateLegacy = "";
    next.definition.geography.notes = raw.geographyNotes ?? "";

    next.definition.population.total = Number(raw.populationTotal ?? 0);
    next.definition.population.languages = splitCsv(raw.languages);
    next.definition.population.notes = raw.populationNotes ?? "";

    const ancestryDraftBeforeSave = structuredClone(this._ancestryDraft ?? []);
    const ancestryNormalizedForSave = ancestriesFromDraft(ancestryDraftBeforeSave, createId);

    debugLog("submit-before-validation", {
      settlementId: this.settlementId,
      revision: this._loaded.revision,
      draft: ancestryDraftBeforeSave,
      normalizedForSave: ancestryNormalizedForSave
    });

    next.definition.population.ancestries = ancestryNormalizedForSave;
    next.definition.population.religions = collectReligions(this.element);

    next.definition.governance.form = raw.governanceForm ?? "";
    next.definition.governance.legitimacy = raw.governanceLegitimacy ?? "unknown";
    next.definition.governance.bureaucracy = raw.governanceBureaucracy ?? "normal";
    next.definition.governance.succession = raw.governanceSuccession ?? "";
    next.definition.governance.publicAuthority = {
      ...(next.definition.governance.publicAuthority ?? {}),
      name: raw.publicAuthorityName ?? "",
      title: raw.publicAuthorityTitle ?? "",
      uuid: raw.publicAuthorityUuid || null
    };
    next.definition.governance.hiddenAuthority = {
      ...(next.definition.governance.hiddenAuthority ?? {}),
      name: raw.hiddenAuthorityName ?? "",
      title: raw.hiddenAuthorityTitle ?? "",
      uuid: raw.hiddenAuthorityUuid || null
    };
    next.definition.governance.corruption = {
      level: raw.governanceCorruption ?? "unknown",
      notes: raw.governanceCorruptionNotes ?? ""
    };
    next.definition.governance.description = raw.governanceDescription ?? "";

    next.definition.districts = collectDistricts(this.element);
    next.definition.locations = collectLocations(this.element);
    next.definition.npcs = collectNpcLinks(this.element);

    next.definition.law = {
      complexity: raw.lawComplexity ?? "normal",
      documentation: raw.lawDocumentation ?? "mixed",
      laws: collectLaws(this.element),
      punishments: collectPunishments(this.element),
      notes: raw.lawNotes ?? ""
    };
    next.definition.security = {
      type: raw.securityType ?? "other",
      watchSize: Number(raw.securityWatchSize ?? 0),
      militiaSize: Number(raw.securityMilitiaSize ?? 0),
      readiness: raw.securityReadiness ?? "normal",
      competence: raw.securityCompetence ?? "ordinary",
      commanderNpcId: this.element.querySelector("[data-cf-security-commander-select]")?.value || null,
      headquartersLocationId: this.element.querySelector("[data-cf-security-headquarters-select]")?.value || null,
      fortifications: splitCsv(raw.securityFortifications),
      notes: raw.securityNotes ?? ""
    };
    next.definition.factions = collectFactions(this.element);

    next.definition.threats = collectThreats(this.element);
    next.definition.features = collectFeatures(this.element);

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
    next.definition.economy.categoryRules = collectMarketRules(this.element);
    next.definition.economy.accessRules = collectAccessRules(this.element);
    next.definition.economy.services.spellcasting.enabled = Boolean(this.element.querySelector("[name='spellcastingEnabled']")?.checked);
    next.definition.economy.services.spellcasting.mode = raw.spellcastingMode === "fixed" ? "fixed" : "derived";
    next.definition.economy.services.spellcasting.maxRank = raw.spellcastingMode === "fixed" ? Number(raw.spellcastingMaxRank ?? 0) : null;

    for (const dimension of STATE_DIMENSIONS) {
      next.state[dimension] = raw[`state${capitalize(dimension)}`] ?? "normal";
    }
    next.state.conditions = collectStateConditions(this.element);
    next.state.modifiers = collectStateMarketRules(this.element);
    next.state.accessModifiers = collectStateAccessRules(this.element);
    next.state.factionModifiers = collectFactionStateModifiers(this.element);
    next.state.activeThreats = [...this.element.querySelectorAll("[data-cf-state-threat]:checked")]
      .map((input) => input.value)
      .filter(Boolean);
    next.state.notes = raw.stateNotes ?? "";

    const validation = ValidationService.validate(next);
    if (!validation.valid) {
      ui.notifications.error(game.i18n.localize("CITYFORGE.Errors.InvalidSettlement"));
      return;
    }

    debugLog("submit-after-validation", {
      settlementId: this.settlementId,
      validatedAncestries: validation.settlement.definition.population.ancestries
    });

    const updated = await SettlementService.update(this.settlementId, validation.settlement);

    debugLog("submit-update-return", {
      settlementId: this.settlementId,
      revision: updated.settlement.revision,
      updatedAncestries: updated.settlement.definition.population.ancestries
    });

    const persistedCheck = await SettlementService.get(this.settlementId);
    debugLog("submit-persisted-readback", {
      settlementId: this.settlementId,
      revision: persistedCheck?.settlement?.revision ?? null,
      persistedAncestries: persistedCheck?.settlement?.definition?.population?.ancestries ?? null
    });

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
    ["law-security", "fa-solid fa-scale-balanced", "CITYFORGE.Tabs.LawSecurity"],
    ["economy", "fa-solid fa-coins", "CITYFORGE.Tabs.Economy"],
    ["features", "fa-solid fa-sparkles", "CITYFORGE.Tabs.Features"],
    ["places", "fa-solid fa-map-pin", "CITYFORGE.Tabs.Places"],
    ["npcs", "fa-solid fa-user-group", "CITYFORGE.Tabs.Npcs"],
    ["factions", "fa-solid fa-chess-rook", "CITYFORGE.Tabs.Factions"],
    ["state", "fa-solid fa-wave-square", "CITYFORGE.Tabs.State"],
    ["threats", "fa-solid fa-triangle-exclamation", "CITYFORGE.Tabs.Threats"]
  ].map(([id, icon, key]) => ({
    id,
    icon,
    label: game.i18n.localize(key),
    active: id === activeTab
  }));
}

function makeTabRows(activeTab) {
  const tabs = makeTabs(activeTab);
  return [
    { id: "structure", tabs: tabs.slice(0, 6) },
    { id: "content", tabs: tabs.slice(6) }
  ];
}

function prepareStateDimensions(state, context) {
  return STATE_DIMENSIONS.map((key) => ({
    key,
    name: `state${capitalize(key)}`,
    label: game.i18n.localize(`CITYFORGE.StateDimensions.${key}`),
    options: STATE_LEVELS.map((value) => ({
      value,
      label: game.i18n.localize(`CITYFORGE.StateLevels.${value}`),
      selected: state[key] === value
    })),
    effective: context.dimensions[key].value,
    effectiveLabel: game.i18n.localize(`CITYFORGE.StateLevels.${context.dimensions[key].value}`),
    shift: context.dimensions[key].shift,
    shiftLabel: formatSigned(context.dimensions[key].shift)
  }));
}

function prepareStateCondition(entry) {
  return {
    ...entry,
    typeOptions: enumOptions(STATE_CONDITION_TYPES, entry.type, "StateConditionTypes"),
    severityOptions: enumOptions(STATE_CONDITION_SEVERITIES, entry.severity, "StateConditionSeverities"),
    effects: Object.fromEntries(STATE_DIMENSIONS.map((key) => [key, entry.effects?.[key] ?? 0]))
  };
}

function prepareStateMarketRule(entry) {
  return {
    ...entry,
    numericValue: entry.effect.type === "availability" ? 0 : entry.effect.value,
    effectOptions: marketRuleEffectOptions(entry.effect.type),
    availabilityOptions: availabilityOptions(entry.effect.type === "availability" ? entry.effect.value : "available"),
    selector: prepareSelector(entry.selector)
  };
}

function prepareStateAccessRule(entry) {
  return {
    ...entry,
    grantOptions: accessGrantOptions(entry.grant),
    selector: prepareSelector(entry.selector)
  };
}

function prepareFactionStateModifier(entry, factions) {
  return {
    ...entry,
    factionOptions: factionReferenceOptions(factions, entry.factionId),
    influenceOptions: FACTION_INFLUENCE_SHIFTS.map((value) => ({
      value,
      label: formatSigned(value),
      selected: value === entry.influenceShift
    })),
    stanceOptions: stateStanceOptions(entry.stanceOverride)
  };
}

function stateConditionPresetOptions(selectedValue) {
  return STATE_CONDITION_TYPES.map((value) => ({
    value,
    label: game.i18n.localize(CONDITION_PRESETS[value]?.labelKey ?? `CITYFORGE.StateConditionTypes.${value}`),
    selected: value === selectedValue
  }));
}

function factionReferenceOptions(entries, selectedId) {
  return entries.map((entry) => ({
    value: entry.id,
    label: entry.name || game.i18n.localize("CITYFORGE.State.UnnamedFaction"),
    selected: entry.id === selectedId
  }));
}

function stateStanceOptions(selectedValue) {
  return [
    {
      value: "",
      label: game.i18n.localize("CITYFORGE.State.NoStanceOverride"),
      selected: !selectedValue
    },
    ...["loyal", "supportive", "neutral", "opposed", "hostile"].map((value) => ({
      value,
      label: game.i18n.localize(`CITYFORGE.FactionStances.${value}`),
      selected: value === selectedValue
    }))
  ];
}

function formatSigned(value) {
  const numeric = Number(value ?? 0);
  return numeric > 0 ? `+${numeric}` : String(numeric);
}

function capitalize(value) {
  const text = String(value ?? "");
  return text ? text[0].toUpperCase() + text.slice(1) : "";
}

function prepareMarketRule(entry) {
  return {
    ...entry,
    numericValue: entry.effect.type === "availability" ? 0 : entry.effect.value,
    effectOptions: marketRuleEffectOptions(entry.effect.type),
    availabilityOptions: availabilityOptions(entry.effect.type === "availability" ? entry.effect.value : "available"),
    selector: prepareSelector(entry.selector)
  };
}

function prepareAccessRule(entry) {
  return {
    ...entry,
    grantOptions: accessGrantOptions(entry.grant),
    selector: prepareSelector(entry.selector)
  };
}

function prepareSelector(selector) {
  return {
    sourceKinds: selector.sourceKinds.join(", "),
    itemTypes: selector.itemTypes.join(", "),
    categories: selector.categories.join(", "),
    groups: selector.groups.join(", "),
    traitsAny: selector.traitsAny.join(", "),
    traitsAll: selector.traitsAll.join(", "),
    rarities: selector.rarities.join(", "),
    itemUuids: selector.itemUuids.join(", "),
    traditions: selector.traditions.join(", "),
    slugs: selector.slugs.join(", ")
  };
}

function prepareFeature(feature) {
  return {
    ...feature,
    typeOptions: featureTypeOptions(feature.type),
    itemTypes: feature.parameters.itemTypes.join(", "),
    categories: feature.parameters.categories.join(", "),
    traditions: feature.parameters.traditions.join(", "),
    religion: feature.parameters.religion,
    grantUncommonAccess: feature.parameters.grantUncommonAccess
  };
}

function prepareDistrict(entry) {
  return {
    ...entry,
    traitsText: entry.traits.join(", "),
    typeOptions: districtTypeOptions(entry.type)
  };
}

function prepareLocation(entry, districts) {
  return {
    ...entry,
    traitsText: entry.traits.join(", "),
    typeOptions: locationTypeOptions(entry.type),
    districtOptions: referenceOptions(districts, entry.districtId)
  };
}

async function prepareNpcLink(entry, districts, locations) {
  let actor = null;
  if (entry.actorUuid) {
    try { actor = await foundry.utils.fromUuid(entry.actorUuid); } catch { actor = null; }
  }
  return {
    ...entry,
    actorName: actor?.name ?? entry.actorUuid ?? game.i18n.localize("CITYFORGE.Locations.UnlinkedNpc"),
    actorImg: actor?.img ?? "icons/svg/mystery-man.svg",
    actorMissing: Boolean(entry.actorUuid && !actor),
    importanceOptions: npcImportanceOptions(entry.importance),
    districtOptions: referenceOptions(districts, entry.districtId),
    locationOptions: locationReferenceOptions(locations, districts, entry.locationId)
  };
}

function prepareLaw(entry, districts, punishments) {
  return {
    ...entry,
    categoryOptions: enumOptions(LAW_CATEGORIES, entry.category, "LawCategories"),
    statusOptions: enumOptions(LAW_STATUS, entry.status, "LawStatus"),
    districtOptions: referenceOptions(districts, entry.districtId),
    punishmentOptions: punishments.map((punishment) => ({
      value: punishment.id,
      label: punishment.name || game.i18n.localize("CITYFORGE.Law.UnnamedPunishment"),
      selected: punishment.id === entry.punishmentId
    }))
  };
}

function preparePunishment(entry) {
  return {
    ...entry,
    severityOptions: enumOptions(PUNISHMENT_SEVERITY, entry.severity, "PunishmentSeverity")
  };
}

function prepareFaction(entry, npcLinks, districts, locations) {
  return {
    ...entry,
    typeOptions: enumOptions(FACTION_TYPES, entry.type, "FactionTypes"),
    influenceOptions: enumOptions(FACTION_INFLUENCE, entry.influence, "FactionInfluence"),
    visibilityOptions: enumOptions(FACTION_VISIBILITY, entry.visibility, "FactionVisibility"),
    stanceOptions: enumOptions(FACTION_STANCES, entry.governmentStance, "FactionStances"),
    leaderOptions: npcReferenceOptions(npcLinks, entry.leaderNpcId),
    districtOptions: referenceOptions(districts, entry.districtId),
    locationOptions: locationReferenceOptions(locations, districts, entry.locationId)
  };
}

function enumOptions(values, selectedValue, namespace) {
  return values.map((value) => ({
    value,
    label: game.i18n.localize(`CITYFORGE.${namespace}.${value}`),
    selected: value === selectedValue
  }));
}

function npcReferenceOptions(entries, selectedId) {
  return entries.map((entry) => ({
    value: entry.id,
    label: [entry.role, entry.actorUuid].filter(Boolean).join(" · ")
      || game.i18n.localize("CITYFORGE.Locations.UnlinkedNpc"),
    selected: entry.id === selectedId
  }));
}

function districtTypeOptions(selectedValue) {
  return DISTRICT_TYPES.map((value) => ({
    value,
    label: game.i18n.localize(`CITYFORGE.DistrictTypes.${value}`),
    selected: value === selectedValue
  }));
}

function locationTypeOptions(selectedValue) {
  return LOCATION_TYPES.map((value) => ({
    value,
    label: game.i18n.localize(`CITYFORGE.LocationTypes.${value}`),
    selected: value === selectedValue
  }));
}

function npcImportanceOptions(selectedValue) {
  return NPC_IMPORTANCE.map((value) => ({
    value,
    label: game.i18n.localize(`CITYFORGE.NpcImportance.${value}`),
    selected: value === selectedValue
  }));
}

function referenceOptions(entries, selectedId) {
  return entries.map((entry) => ({
    value: entry.id,
    label: entry.name || game.i18n.localize("CITYFORGE.Locations.UnnamedDistrict"),
    selected: entry.id === selectedId
  }));
}

function locationReferenceOptions(locations, districts, selectedId) {
  const districtNames = new Map(districts.map((entry) => [entry.id, entry.name]));
  return locations.map((entry) => {
    const locationName = entry.name || game.i18n.localize("CITYFORGE.Locations.UnnamedLocation");
    return {
      value: entry.id,
      label: entry.districtId
        ? `${districtNames.get(entry.districtId) || game.i18n.localize("CITYFORGE.Locations.UnnamedDistrict")} › ${locationName}`
        : locationName,
      selected: entry.id === selectedId
    };
  });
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

function marketRuleEffectOptions(selectedValue) {
  return ["levelModifier", "maxLevel", "availability", "priceMultiplier"].map((value) => ({
    value,
    label: game.i18n.localize(`CITYFORGE.RuleEffects.${value}`),
    selected: value === selectedValue
  }));
}

function availabilityOptions(selectedValue) {
  return ["available", "restricted", "unavailable"].map((value) => ({
    value,
    label: game.i18n.localize(`CITYFORGE.Availability.${value}`),
    selected: value === selectedValue
  }));
}

function accessGrantOptions(selectedValue) {
  return ["available", "restricted"].map((value) => ({
    value,
    label: game.i18n.localize(`CITYFORGE.Availability.${value}`),
    selected: value === selectedValue
  }));
}

function featureTypeOptions(selectedValue) {
  return ["learned", "magical-academy", "religious-bias", "artisan-city", "artists-haven", "custom"].map((value) => ({
    value,
    label: game.i18n.localize(`CITYFORGE.FeatureTypes.${value}`),
    selected: value === selectedValue
  }));
}

function splitCsv(value) {
  return String(value ?? "").split(",").map((entry) => entry.trim()).filter(Boolean);
}

function collectReligions(root) {
  return [...root.querySelectorAll(".cf-religion-row")].map((row) => ({
    id: row.querySelector("[name='religionId']")?.value ?? "",
    name: row.querySelector("[name='religionName']")?.value ?? "",
    status: row.querySelector("[name='religionStatus']")?.value ?? "common"
  })).filter((entry) => entry.name.trim());
}

function collectDistricts(root) {
  return [...root.querySelectorAll(".cf-district-row")].map((row) => ({
    id: row.querySelector("[data-cf-district-id]")?.value || createId("district"),
    name: row.querySelector("[data-cf-district-name]")?.value ?? "",
    type: row.querySelector("[data-cf-district-type]")?.value ?? "mixed",
    traits: splitCsv(row.querySelector("[data-cf-district-traits]")?.value),
    description: row.querySelector("[data-cf-district-description]")?.value ?? "",
    sceneUuid: row.querySelector("[data-cf-district-scene]")?.value ?? "",
    journalUuid: row.querySelector("[data-cf-district-journal]")?.value ?? "",
    notes: row.querySelector("[data-cf-district-notes]")?.value ?? ""
  }));
}

function collectLocations(root) {
  return [...root.querySelectorAll(".cf-location-row")].map((row) => ({
    id: row.querySelector("[data-cf-location-id]")?.value || createId("location"),
    name: row.querySelector("[data-cf-location-name]")?.value ?? "",
    type: row.querySelector("[data-cf-location-type]")?.value ?? "landmark",
    districtId: row.querySelector("[data-cf-location-district-select]")?.value || null,
    traits: splitCsv(row.querySelector("[data-cf-location-traits]")?.value),
    description: row.querySelector("[data-cf-location-description]")?.value ?? "",
    sceneUuid: row.querySelector("[data-cf-location-scene]")?.value ?? "",
    journalUuid: row.querySelector("[data-cf-location-journal]")?.value ?? "",
    notes: row.querySelector("[data-cf-location-notes]")?.value ?? ""
  }));
}

function collectNpcLinks(root) {
  return [...root.querySelectorAll(".cf-npc-row")].map((row) => ({
    id: row.querySelector("[data-cf-npc-id]")?.value || createId("npc"),
    actorUuid: row.querySelector("[data-cf-npc-actor-uuid]")?.value || null,
    role: row.querySelector("[data-cf-npc-role]")?.value ?? "",
    importance: row.querySelector("[data-cf-npc-importance]")?.value ?? "supporting",
    districtId: row.querySelector("[data-cf-npc-district-select]")?.value || null,
    locationId: row.querySelector("[data-cf-npc-location-select]")?.value || null,
    notes: row.querySelector("[data-cf-npc-notes]")?.value ?? ""
  }));
}

function collectPunishments(root) {
  return [...root.querySelectorAll(".cf-punishment-row")].map((row) => ({
    id: row.querySelector("[data-cf-punishment-id]")?.value || createId("punishment"),
    name: row.querySelector("[data-cf-punishment-name]")?.value ?? "",
    severity: row.querySelector("[data-cf-punishment-severity]")?.value ?? "moderate",
    description: row.querySelector("[data-cf-punishment-description]")?.value ?? ""
  }));
}

function collectLaws(root) {
  return [...root.querySelectorAll(".cf-law-row")].map((row) => ({
    id: row.querySelector("[data-cf-law-id]")?.value || createId("law"),
    name: row.querySelector("[data-cf-law-name]")?.value ?? "",
    category: row.querySelector("[data-cf-law-category]")?.value ?? "other",
    status: row.querySelector("[data-cf-law-status]")?.value ?? "enforced",
    districtId: row.querySelector("[data-cf-law-district-select]")?.value || null,
    punishmentId: row.querySelector("[data-cf-law-punishment-select]")?.value || null,
    description: row.querySelector("[data-cf-law-description]")?.value ?? "",
    notes: row.querySelector("[data-cf-law-notes]")?.value ?? ""
  }));
}

function collectFactions(root) {
  return [...root.querySelectorAll(".cf-faction-row")].map((row) => ({
    id: row.querySelector("[data-cf-faction-id]")?.value || createId("faction"),
    name: row.querySelector("[data-cf-faction-name]")?.value ?? "",
    type: row.querySelector("[data-cf-faction-type]")?.value ?? "other",
    influence: row.querySelector("[data-cf-faction-influence]")?.value ?? "local",
    visibility: row.querySelector("[data-cf-faction-visibility]")?.value ?? "public",
    governmentStance: row.querySelector("[data-cf-faction-stance]")?.value ?? "neutral",
    leaderNpcId: row.querySelector("[data-cf-faction-leader-select]")?.value || null,
    districtId: row.querySelector("[data-cf-faction-district-select]")?.value || null,
    locationId: row.querySelector("[data-cf-faction-location-select]")?.value || null,
    journalUuid: row.querySelector("[data-cf-faction-journal]")?.value || null,
    goals: row.querySelector("[data-cf-faction-goals]")?.value ?? "",
    methods: row.querySelector("[data-cf-faction-methods]")?.value ?? "",
    resources: row.querySelector("[data-cf-faction-resources]")?.value ?? "",
    territory: row.querySelector("[data-cf-faction-territory]")?.value ?? "",
    notes: row.querySelector("[data-cf-faction-notes]")?.value ?? ""
  }));
}

function collectStateConditions(root) {
  return [...root.querySelectorAll(".cf-state-condition-row")].map((row) => ({
    id: row.querySelector("[data-cf-state-condition-id]")?.value || createId("state-condition"),
    enabled: row.querySelector("[data-cf-state-condition-enabled]")?.checked !== false,
    type: row.querySelector("[data-cf-state-condition-type]")?.value ?? "custom",
    severity: row.querySelector("[data-cf-state-condition-severity]")?.value ?? "moderate",
    label: row.querySelector("[data-cf-state-condition-label]")?.value ?? "",
    effects: Object.fromEntries(
      STATE_DIMENSIONS.map((key) => [
        key,
        Number(row.querySelector(`[data-cf-state-effect="${key}"]`)?.value ?? 0)
      ])
    ),
    source: { type: "manual", id: null, label: "" },
    notes: row.querySelector("[data-cf-state-condition-notes]")?.value ?? ""
  }));
}

function collectStateMarketRules(root) {
  return [...root.querySelectorAll(".cf-state-market-rule-row")].map((row) => {
    const type = row.querySelector("[data-cf-state-rule-effect-type]")?.value ?? "levelModifier";
    const numeric = row.querySelector("[data-cf-state-rule-numeric]")?.value ?? 0;
    const availability = row.querySelector("[data-cf-state-rule-availability]")?.value ?? "available";
    return {
      id: row.querySelector("[data-cf-state-rule-id]")?.value || createId("market-rule"),
      enabled: row.querySelector("[data-cf-state-rule-enabled]")?.checked !== false,
      label: row.querySelector("[data-cf-state-rule-label]")?.value ?? "",
      selector: collectStateSelector(row, "rule"),
      effect: {
        type,
        value: type === "availability" ? availability : Number(numeric)
      },
      source: { type: "state", id: null }
    };
  });
}

function collectStateAccessRules(root) {
  return [...root.querySelectorAll(".cf-state-access-rule-row")].map((row) => ({
    id: row.querySelector("[data-cf-state-access-id]")?.value || createId("access-rule"),
    enabled: row.querySelector("[data-cf-state-access-enabled]")?.checked !== false,
    label: row.querySelector("[data-cf-state-access-label]")?.value ?? "",
    selector: collectStateSelector(row, "access"),
    grant: row.querySelector("[data-cf-state-access-grant]")?.value ?? "available",
    source: { type: "state", id: null }
  }));
}

function collectStateSelector(row, kind) {
  const prefix = `[data-cf-state-${kind}-selector=`;
  return {
    sourceKinds: splitCsv(row.querySelector(`${prefix}"sourceKinds"]`)?.value),
    itemTypes: splitCsv(row.querySelector(`${prefix}"itemTypes"]`)?.value),
    categories: splitCsv(row.querySelector(`${prefix}"categories"]`)?.value),
    groups: splitCsv(row.querySelector(`${prefix}"groups"]`)?.value),
    traitsAny: splitCsv(row.querySelector(`${prefix}"traitsAny"]`)?.value),
    traitsAll: splitCsv(row.querySelector(`${prefix}"traitsAll"]`)?.value),
    rarities: splitCsv(row.querySelector(`${prefix}"rarities"]`)?.value),
    itemUuids: splitCsv(row.querySelector(`${prefix}"itemUuids"]`)?.value),
    traditions: splitCsv(row.querySelector(`${prefix}"traditions"]`)?.value),
    slugs: splitCsv(row.querySelector(`${prefix}"slugs"]`)?.value)
  };
}

function collectFactionStateModifiers(root) {
  return [...root.querySelectorAll(".cf-faction-state-row")].map((row) => ({
    id: row.querySelector("[data-cf-faction-state-id]")?.value || createId("faction-state"),
    enabled: row.querySelector("[data-cf-faction-state-enabled]")?.checked !== false,
    factionId: row.querySelector("[data-cf-faction-state-faction]")?.value || null,
    influenceShift: Number(row.querySelector("[data-cf-faction-state-influence]")?.value ?? 0),
    stanceOverride: row.querySelector("[data-cf-faction-state-stance]")?.value || null,
    label: row.querySelector("[data-cf-faction-state-label]")?.value ?? "",
    source: { type: "manual", id: null, label: "" },
    notes: row.querySelector("[data-cf-faction-state-notes]")?.value ?? ""
  }));
}

function collectThreats(root) {
  return [...root.querySelectorAll(".cf-threat-row")].map((row) => ({
    id: row.querySelector("[name='threatId']")?.value ?? "",
    name: row.querySelector("[name='threatName']")?.value ?? "",
    description: row.querySelector("[name='threatDescription']")?.value ?? ""
  })).filter((entry) => entry.name.trim() || entry.description.trim());
}

function collectMarketRules(root) {
  return [...root.querySelectorAll(".cf-market-rule-row")].map((row) => {
    const type = row.querySelector("[name='marketRuleEffectType']")?.value ?? "levelModifier";
    const numeric = row.querySelector("[name='marketRuleNumericValue']")?.value ?? 0;
    const availability = row.querySelector("[name='marketRuleAvailabilityValue']")?.value ?? "available";
    return {
      id: row.querySelector("[name='marketRuleId']")?.value || createId("market-rule"),
      enabled: row.querySelector("[name='marketRuleEnabled']")?.checked !== false,
      label: row.querySelector("[name='marketRuleLabel']")?.value ?? "",
      selector: collectSelector(row, "marketRule"),
      effect: {
        type,
        value: type === "availability" ? availability : Number(numeric)
      },
      source: { type: "manual", id: null }
    };
  });
}

function collectAccessRules(root) {
  return [...root.querySelectorAll(".cf-access-rule-row")].map((row) => ({
    id: row.querySelector("[name='accessRuleId']")?.value || createId("access-rule"),
    enabled: row.querySelector("[name='accessRuleEnabled']")?.checked !== false,
    label: row.querySelector("[name='accessRuleLabel']")?.value ?? "",
    selector: collectSelector(row, "accessRule"),
    grant: row.querySelector("[name='accessRuleGrant']")?.value ?? "available",
    source: { type: "manual", id: null }
  }));
}

function collectSelector(row, prefix) {
  return {
    sourceKinds: splitCsv(row.querySelector(`[name='${prefix}SourceKinds']`)?.value),
    itemTypes: splitCsv(row.querySelector(`[name='${prefix}ItemTypes']`)?.value),
    categories: splitCsv(row.querySelector(`[name='${prefix}Categories']`)?.value),
    groups: splitCsv(row.querySelector(`[name='${prefix}Groups']`)?.value),
    traitsAny: splitCsv(row.querySelector(`[name='${prefix}TraitsAny']`)?.value),
    traitsAll: splitCsv(row.querySelector(`[name='${prefix}TraitsAll']`)?.value),
    rarities: splitCsv(row.querySelector(`[name='${prefix}Rarities']`)?.value),
    itemUuids: splitCsv(row.querySelector(`[name='${prefix}ItemUuids']`)?.value),
    traditions: splitCsv(row.querySelector(`[name='${prefix}Traditions']`)?.value),
    slugs: splitCsv(row.querySelector(`[name='${prefix}Slugs']`)?.value)
  };
}

function collectFeatures(root) {
  return [...root.querySelectorAll(".cf-feature-row")].map((row) => ({
    id: row.querySelector("[name='featureId']")?.value || createId("feature"),
    enabled: row.querySelector("[name='featureEnabled']")?.checked !== false,
    type: row.querySelector("[name='featureType']")?.value ?? "custom",
    name: row.querySelector("[name='featureName']")?.value ?? "",
    description: row.querySelector("[name='featureDescription']")?.value ?? "",
    parameters: {
      itemTypes: splitCsv(row.querySelector("[name='featureItemTypes']")?.value),
      categories: [],
      traditions: splitCsv(row.querySelector("[name='featureTraditions']")?.value),
      religion: row.querySelector("[name='featureReligion']")?.value ?? "",
      grantUncommonAccess: row.querySelector("[name='featureGrantUncommonAccess']")?.checked === true
    }
  }));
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

function replaceSelectOptions(select, options, selectedValue) {
  select.replaceChildren(...options.map(({ value, label }) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    option.selected = value === selectedValue;
    return option;
  }));
  if (![...select.options].some((option) => option.value === selectedValue)) select.value = "";
}

function readDropData(dataTransfer) {
  const raw = dataTransfer?.getData("text/plain") || dataTransfer?.getData("application/json") || "";
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    const uuid = parsed.uuid || parsed.documentUuid || null;
    return uuid ? { ...parsed, uuid } : null;
  } catch {
    return /^[A-Za-z]+\./.test(raw.trim()) ? { uuid: raw.trim(), type: raw.trim().split(".")[0] } : null;
  }
}

function isUuidKind(data, expected) {
  if (!data?.uuid || !expected) return false;
  return data.type === expected || data.uuid.startsWith(`${expected}.`);
}

function identifyAncestryDraft(entry, catalog) {
  if (entry.source === "other") {
    return {
      ...entry,
      source: "other",
      slug: "other",
      uuid: ""
    };
  }

  const bySlug = catalog.find((option) =>
    option.slug === normalizeAncestrySlug(entry.slug)
    || option.slug === normalizeAncestrySlug(entry.id)
  );
  const byDisplayName = catalog.find((option) =>
    normalizeAncestrySlug(option.name) === normalizeAncestrySlug(entry.name)
  );
  const match = bySlug ?? byDisplayName;

  if (!match && entry.source === "pf2e" && entry.slug) return { ...entry };
  if (!match) return { ...entry, source: "custom", uuid: "" };

  return {
    ...entry,
    name: match.name,
    source: "pf2e",
    slug: match.slug,
    uuid: match.uuid ?? ""
  };
}

function prepareAncestryEditorRow(entry, catalog) {
  const choice = entry.source === "pf2e" && entry.slug
    ? `pf2e:${entry.slug}`
    : entry.source === "other"
      ? "__other__"
      : "__custom__";

  return {
    id: entry.id,
    name: entry.name,
    percentageValue: entry.percentage,
    source: entry.source,
    slug: entry.slug,
    uuid: entry.uuid,
    customNameVisible: choice === "__custom__",
    choices: ancestryChoiceOptions(choice, catalog, entry)
  };
}

function ancestryChoiceOptions(selectedKey, catalog, currentEntry = null) {
  const known = catalog.map((entry) => ({
    key: entry.key,
    name: entry.name,
    source: "pf2e",
    slug: entry.slug,
    uuid: entry.uuid ?? "",
    selected: selectedKey === entry.key
  }));

  if (
    selectedKey.startsWith("pf2e:")
    && !known.some((entry) => entry.key === selectedKey)
    && currentEntry?.slug
  ) {
    known.unshift({
      key: selectedKey,
      name: currentEntry.name || currentEntry.slug,
      source: "pf2e",
      slug: currentEntry.slug,
      uuid: currentEntry.uuid ?? "",
      selected: true
    });
  }

  const options = [
    {
      key: "__other__",
      name: game.i18n.localize("CITYFORGE.Population.OtherAncestries"),
      source: "other",
      slug: "other",
      uuid: "",
      selected: selectedKey === "__other__"
    },
    ...known,
    {
      key: "__custom__",
      name: game.i18n.localize("CITYFORGE.Population.CustomAncestry"),
      source: "custom",
      slug: "",
      uuid: "",
      selected: selectedKey === "__custom__"
    }
  ];

  return options;
}

function formatPercentage(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "0";
  return Number.isInteger(number) ? String(number) : String(number).replace(".", ",");
}

function localizeWarning(warning) {
  switch (warning.code) {
    case "unusual-level-for-type": return game.i18n.localize("CITYFORGE.Validation.UnusualLevel");
    case "ancestry-percent-over-100": return game.i18n.format("CITYFORGE.Validation.AncestryPercentOver100", { total: warning.actual });
    case "artisan-city-missing-category": return game.i18n.localize("CITYFORGE.Validation.ArtisanMissingCategory");
    case "magical-academy-missing-tradition": return game.i18n.localize("CITYFORGE.Validation.AcademyMissingTradition");
    default: return warning.code;
  }
}
