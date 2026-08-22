import { SettlementService } from "../services/settlement-service.js";
import { SettlementEditor } from "./settlement-editor.js";
import { SettlementGenerator } from "./settlement-generator.js";
import { SettlementTemplateService } from "../services/settlement-template-service.js";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

export class SettlementBrowser extends HandlebarsApplicationMixin(ApplicationV2) {
  static #instance = null;
  static #hooksBound = false;

  static DEFAULT_OPTIONS = {
    id: "pf2e-city-forge-browser",
    classes: ["pf2e-city-forge", "city-forge-browser"],
    position: { width: 920, height: 680 },
    window: {
      title: "CITYFORGE.Browser.Title",
      icon: "fa-solid fa-city",
      resizable: true
    },
    actions: {
      create: this._onCreate,
      generate: this._onGenerate,
      open: this._onOpen,
      remove: this._onRemove,
      exportOne: this._onExportOne,
      saveTemplate: this._onSaveTemplate,
      exportAll: this._onExportAll,
      import: this._onImport
    }
  };

  static PARTS = {
    main: {
      template: "modules/pf2e-city-forge/templates/settlement-browser.hbs",
      scrollable: [".cf-settlement-list"]
    }
  };

  static open(options = {}) {
    this.#bindRefreshHooks();
    if (!this.#instance) this.#instance = new this(options);
    this.#instance.render({ force: true });
    return this.#instance;
  }

  static refresh() {
    if (this.#instance?.rendered) this.#instance.render({ force: true });
  }

  static #bindRefreshHooks() {
    if (this.#hooksBound) return;
    this.#hooksBound = true;
    for (const hook of [
      "pf2eCityForge.settlementCreated",
      "pf2eCityForge.settlementUpdated",
      "pf2eCityForge.settlementDeleted"
    ]) Hooks.on(hook, () => this.refresh());
  }

  async _prepareContext(options) {
    const base = await super._prepareContext(options);
    const rows = await SettlementService.list();
    return {
      ...base,
      isGM: game.user.isGM,
      empty: rows.length === 0,
      settlements: rows.map(({ settlement }) => ({
        id: settlement.id,
        name: settlement.definition.identity.name,
        typeId: settlement.definition.identity.type,
        type: game.i18n.localize(`CITYFORGE.Types.${settlement.definition.identity.type}`),
        icon: settlementTypeIcon(settlement.definition.identity.type),
        level: settlement.definition.identity.level,
        population: settlement.definition.population.total,
        revision: settlement.revision,
        region: settlement.definition.geography.region,
        climate: settlement.definition.geography.climate
          ? game.i18n.localize(`CITYFORGE.ClimateZones.${settlement.definition.geography.climate}`)
          : "",
        activeConditions: settlement.state.conditions.filter((entry) => entry.enabled !== false).length,
        searchText: [
          settlement.definition.identity.name,
          settlement.definition.geography.region,
          settlement.definition.identity.type,
          game.i18n.localize(`CITYFORGE.Types.${settlement.definition.identity.type}`),
          settlement.definition.geography.climate,
          settlement.definition.geography.climate
            ? game.i18n.localize(`CITYFORGE.ClimateZones.${settlement.definition.geography.climate}`)
            : ""
        ].filter(Boolean).join(" ").toLocaleLowerCase(),
        canEdit: game.user.isGM
      }))
    };
  }

  async _onRender(context, options) {
    await super._onRender(context, options);
    const input = this.element.querySelector("input[data-role='import-file']");
    if (input && !input.dataset.bound) {
      input.dataset.bound = "true";
      input.addEventListener("change", async () => {
        const file = input.files?.[0];
        if (!file) return;
        try {
          const text = await foundry.utils.readTextFromFile(file);
          const payload = JSON.parse(text);
          const created = await SettlementService.importData(payload);
          ui.notifications.info(game.i18n.format("CITYFORGE.Notifications.Imported", { count: created.length }));
          await this.render({ force: true });
        } catch (error) {
          console.error("pf2e-city-forge | Import failed", error);
          ui.notifications.error(error.message ?? game.i18n.localize("CITYFORGE.Errors.InvalidImport"));
        } finally {
          input.value = "";
        }
      });
    }

    this.#bindFilters();
  }

  #bindFilters() {
    const root = this.element;
    if (!root) return;

    const search = root.querySelector("[data-role='browser-search']");
    const type = root.querySelector("[data-role='browser-type']");
    const sort = root.querySelector("[data-role='browser-sort']");
    const cards = [...root.querySelectorAll(".cf-settlement-card")];
    const count = root.querySelector("[data-role='browser-count']");

    const apply = () => {
      const query = String(search?.value ?? "").trim().toLocaleLowerCase();
      const typeFilter = String(type?.value ?? "");
      const sortMode = String(sort?.value ?? "name");

      const visible = cards.filter((card) => {
        const matchesText = !query || String(card.dataset.search ?? "").includes(query);
        const matchesType = !typeFilter || card.dataset.type === typeFilter;
        card.hidden = !(matchesText && matchesType);
        return matchesText && matchesType;
      });

      const list = root.querySelector(".cf-settlement-list");
      if (list) {
        const sorted = [...visible].sort((a, b) => {
          if (sortMode === "level-desc") return Number(b.dataset.level) - Number(a.dataset.level);
          if (sortMode === "population-desc") return Number(b.dataset.population) - Number(a.dataset.population);
          return String(a.dataset.name ?? "").localeCompare(String(b.dataset.name ?? ""), game.i18n.lang);
        });
        for (const card of sorted) list.append(card);
      }

      if (count) {
        count.textContent = game.i18n.format("CITYFORGE.Browser.ResultCount", {
          count: visible.length,
          total: cards.length
        });
      }
    };

    search?.addEventListener("input", apply);
    type?.addEventListener("change", apply);
    sort?.addEventListener("change", apply);
    apply();
  }

  static async _onCreate() {
    const row = await SettlementService.create({
      definition: {
        identity: {
          name: game.i18n.localize("CITYFORGE.Defaults.NewSettlement")
        }
      }
    });
    await this.render({ force: true });
    return SettlementEditor.open(row.settlement.id);
  }

  static async _onGenerate() {
    return SettlementGenerator.open();
  }

  static async _onOpen(_event, target) {
    const id = target.dataset.settlementId;
    if (id) return SettlementEditor.open(id);
  }

  static async _onRemove(_event, target) {
    const id = target.dataset.settlementId;
    const row = id ? await SettlementService.get(id) : null;
    if (!row) return;
    const ok = window.confirm(game.i18n.format("CITYFORGE.Confirm.Delete", { name: row.settlement.definition.identity.name }));
    if (!ok) return;
    await SettlementService.delete(id);
    ui.notifications.info(game.i18n.localize("CITYFORGE.Notifications.Deleted"));
    await this.render({ force: true });
  }

  static async _onSaveTemplate(_event, target) {
    const id = target.dataset.settlementId;
    const row = id ? await SettlementService.get(id) : null;
    if (!row) return;

    const defaultName = game.i18n.format("CITYFORGE.Generator.TemplateNameDefault", {
      name: row.settlement.definition.identity.name
    });
    const name = window.prompt(game.i18n.localize("CITYFORGE.Generator.TemplateNamePrompt"), defaultName);
    if (!name?.trim()) return;

    const template = await SettlementTemplateService.saveFromSettlement(row.settlement, name.trim());
    ui.notifications.info(game.i18n.format("CITYFORGE.Generator.TemplateSaved", {
      name: template.label
    }));
    SettlementGenerator.refresh();
  }

  static async _onExportOne(_event, target) {
    const id = target.dataset.settlementId;
    if (!id) return;
    const payload = await SettlementService.exportOne(id);
    const slug = slugify(payload.settlement.definition.identity.name || "settlement");
    foundry.utils.saveDataToFile(JSON.stringify(payload, null, 2), "application/json", `city-forge-${slug}.json`);
  }

  static async _onExportAll() {
    const payload = await SettlementService.exportAll();
    foundry.utils.saveDataToFile(JSON.stringify(payload, null, 2), "application/json", "city-forge-settlements.json");
  }

  static _onImport() {
    this.element.querySelector("input[data-role='import-file']")?.click();
  }
}

function slugify(value) {
  return String(value).normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_-]+/g, "-").toLowerCase() || "settlement";
}


function settlementTypeIcon(type) {
  switch (type) {
    case "hamlet": return "fa-house";
    case "village": return "fa-house-chimney";
    case "town": return "fa-building";
    case "metropolis": return "fa-city";
    default: return "fa-location-dot";
  }
}
