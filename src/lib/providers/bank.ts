import { UnavailablePayoutProvider } from "./unavailable";

export class BankPayoutProvider extends UnavailablePayoutProvider {
  constructor() {
    super("Bank payout");
  }
}
