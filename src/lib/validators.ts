import { z } from "zod";

export const transactionRequestSchema = z.object({
  customerName: z.string().trim().min(2).max(100),
  phone: z.string().trim().regex(/^\+[1-9]\d{7,14}$/, "Use international phone format, e.g. +263771234567"),
  sourceWallet: z.enum(["ecocash_diaspora", "sasai"]),
  sourceCurrency: z.enum(["USD", "ZWG"]),
  amount: z.coerce.number().positive().max(100000),
  payoutMethod: z.enum(["ecocash", "bank"]),
  payoutCurrency: z.enum(["USD", "ZWG"]),
  destination: z.string().trim().min(5).max(120),
  consent: z.literal(true)
});
