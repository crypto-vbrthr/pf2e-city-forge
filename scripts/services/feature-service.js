import { createAccessRule, createMarketRule } from "../schema/economy-rules.js";
import { normalizeFeatures } from "../schema/normalizer.js";

export class FeatureService {
  static compileEconomy(features = []) {
    const rules = [];
    const accessRules = [];
    const normalized = normalizeFeatures(features);

    for (const feature of normalized) {
      if (!feature.enabled) continue;

      if (
        feature.type === "artisan-city" &&
        (feature.parameters.itemTypes.length > 0 || feature.parameters.categories.length > 0)
      ) {
        rules.push(createMarketRule({
          id: `feature-rule-${feature.id}`,
          label: feature.name || feature.type,
          selector: {
            itemTypes: [...feature.parameters.itemTypes],
            categories: [...feature.parameters.categories]
          },
          effect: {
            type: "levelModifier",
            value: 4
          },
          source: {
            type: "feature",
            id: feature.id
          }
        }));
      }

      if (
        feature.type === "magical-academy" &&
        feature.parameters.grantUncommonAccess &&
        feature.parameters.traditions.length > 0
      ) {
        accessRules.push(createAccessRule({
          id: `feature-access-${feature.id}`,
          label: feature.name || feature.type,
          selector: {
            sourceKinds: ["spell", "ritual"],
            rarities: ["uncommon"],
            traditions: [...feature.parameters.traditions]
          },
          grant: "available",
          source: {
            type: "feature",
            id: feature.id
          }
        }));
      }
    }

    return { rules, accessRules };
  }

  static toContext(features = []) {
    return normalizeFeatures(features)
      .filter((feature) => feature.enabled)
      .map((feature) => ({
        id: feature.id,
        type: feature.type,
        name: feature.name,
        parameters: structuredClone(feature.parameters)
      }));
  }
}
