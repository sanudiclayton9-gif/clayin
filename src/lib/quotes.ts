export type Currency = "USD" | "ZWG";

export type QuoteInput = {
  amount: number;
  rate: number;
  flatFee: number;
  percentageFee: number;
};

export function calculateQuote(input: QuoteInput) {
  const { amount, rate, flatFee, percentageFee } = input;
  if (![amount, rate, flatFee, percentageFee].every(Number.isFinite)) {
    throw new Error("Quote values must be valid numbers.");
  }
  if (amount <= 0 || rate <= 0 || flatFee < 0 || percentageFee < 0 || percentageFee > 100) {
    throw new Error("Invalid quote parameters.");
  }
  const gross = amount * rate;
  const fee = flatFee + gross * (percentageFee / 100);
  const payout = Math.max(0, gross - fee);
  return {
    gross: roundMoney(gross),
    fee: roundMoney(fee),
    payout: roundMoney(payout),
    rate
  };
}

function roundMoney(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
