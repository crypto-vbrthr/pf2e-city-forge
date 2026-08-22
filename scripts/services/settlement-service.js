import { SettlementRepository } from "../repository/settlement-repository.js";
import { createDefaultSettlement } from "../schema/settlement-schema.js";
import { normalizeSettlement } from "../schema/normalizer.js";

export class SettlementService {
  static list() {
    return SettlementRepository.list();
  }

  static get(id) {
    return SettlementRepository.get(id);
  }

  static getByUuid(uuid) {
    return SettlementRepository.getByUuid(uuid);
  }

  static create(data = {}) {
    return SettlementRepository.create(createDefaultSettlement(data));
  }

  static update(id, data, options = {}) {
    return SettlementRepository.update(id, normalizeSettlement(data), options);
  }

  static delete(id) {
    return SettlementRepository.delete(id);
  }

  static exportOne(id) {
    return SettlementRepository.exportOne(id);
  }

  static exportAll() {
    return SettlementRepository.exportAll();
  }

  static importData(payload) {
    return SettlementRepository.importData(payload);
  }
}
