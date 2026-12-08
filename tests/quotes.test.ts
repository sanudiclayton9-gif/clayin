import { describe, expect, it } from "vitest";
import { calculateQuote } from "../src/lib/quotes";

describe("calculateQuote", () => {
  it("calculates gross, fee and payout", () => {
    expect(calculateQuote({amount:100,rate:1,flatFee:1,percentageFee:2}))
      .toEqual({gross:100,fee:3,payout:97,rate:1});
  });
  it("rejects invalid amounts", () => {
    expect(() => calculateQuote({amount:-1,rate:1,flatFee:0,percentageFee:0})).toThrow();
  });
});
