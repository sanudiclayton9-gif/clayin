import type { CollectionProvider, PayoutProvider, ProviderResult } from "./types";

const unavailable = (provider: string): ProviderResult => ({
  ok: false,
  code: "PROVIDER_NOT_CONFIGURED",
  message: `${provider} integration is not configured or approved. No money was moved.`
});

export class UnavailableCollectionProvider implements CollectionProvider {
  readonly name: string;
  constructor(name: string) { this.name = name; }
  async createCollection(): Promise<ProviderResult> { return unavailable(this.name); }
  async verifyCollection(): Promise<ProviderResult> { return unavailable(this.name); }
}

export class UnavailablePayoutProvider implements PayoutProvider {
  readonly name: string;
  constructor(name: string) { this.name = name; }
  async createPayout(): Promise<ProviderResult> { return unavailable(this.name); }
  async verifyPayout(): Promise<ProviderResult> { return unavailable(this.name); }
}
