import { validateSettlement } from "../schema/normalizer.js";

export class ValidationService {
  static validate(settlement) {
    return validateSettlement(settlement);
  }
}
