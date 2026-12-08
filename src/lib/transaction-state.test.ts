import { describe, expect, it } from "vitest";
import { canTransition } from "./transaction-state";

describe("transaction transitions", () => {
  it("allows verified funds to enter payout processing", () => {
    expect(canTransition("funds_verified","payout_processing")).toBe(true);
  });
  it("does not allow completed transactions to be reopened", () => {
    expect(canTransition("completed","payout_processing")).toBe(false);
  });
});
