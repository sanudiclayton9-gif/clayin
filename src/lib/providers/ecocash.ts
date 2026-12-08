import { UnavailablePayoutProvider } from "./unavailable";

/**
 * EcoCash payout adapter boundary.
 * Requires approved merchant API credentials, provider documentation,
 * sandbox certification and production permission.
 */
export class EcoCashPayoutProvider extends UnavailablePayoutProvider {
  constructor() {
    super("EcoCash Merchant Payout");
  }
}
