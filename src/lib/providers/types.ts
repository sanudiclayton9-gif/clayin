export type ProviderResult =
  | { ok: true; reference: string; status: "submitted" | "processing" | "confirmed" }
  | { ok: false; code: string; message: string };

export interface CollectionProvider {
  readonly name: string;
  createCollection(input: { amount: number; currency: "USD" | "ZWG"; reference: string; description: string }): Promise<ProviderResult>;
  verifyCollection(reference: string): Promise<ProviderResult>;
}

export interface PayoutProvider {
  readonly name: string;
  createPayout(input: { amount: number; currency: "USD" | "ZWG"; destination: string; reference: string }): Promise<ProviderResult>;
  verifyPayout(reference: string): Promise<ProviderResult>;
}
