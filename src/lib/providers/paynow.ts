import { UnavailableCollectionProvider } from "./unavailable";

/**
 * Safe integration boundary.
 * Complete this adapter only against current official Paynow documentation
 * and the merchant account's approved capabilities. Never infer success from
 * a browser redirect; verify the provider result server-to-server.
 */
export class PaynowProvider extends UnavailableCollectionProvider {
  constructor() {
    super("Paynow");
  }
}
