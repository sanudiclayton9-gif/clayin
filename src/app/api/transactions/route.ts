import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { transactionRequestSchema } from "@/lib/validators";
import { calculateQuote } from "@/lib/quotes";
import { randomBytes } from "crypto";
import { encryptSensitiveValue } from "@/lib/crypto";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = transactionRequestSchema.safeParse(raw);
    if (!parsed.success) return NextResponse.json({error:parsed.error.issues[0]?.message||"Invalid request"},{status:400});

    const supabase = createAdminClient();
    const input = parsed.data;

    // Only explicitly activated rates/fees may be used. Never invent a rate.
    let approvedRate = 1;
    if (input.sourceCurrency !== input.payoutCurrency) {
      const { data: rateRow, error: rateError } = await supabase.from("exchange_rates")
        .select("rate").eq("from_currency",input.sourceCurrency).eq("to_currency",input.payoutCurrency)
        .eq("active",true).lte("valid_from",new Date().toISOString()).order("valid_from",{ascending:false}).limit(1).maybeSingle();
      if (rateError || !rateRow) return NextResponse.json({error:"This currency route is not currently configured. Please contact support."},{status:409});
      approvedRate = Number(rateRow.rate);
    }

    const { data: feeRow } = await supabase.from("service_fees").select("flat_fee,percentage")
      .eq("currency",input.payoutCurrency).eq("active",true).limit(1).maybeSingle();

    const quote = calculateQuote({
      amount: input.amount,
      rate: approvedRate,
      flatFee: Number(feeRow?.flat_fee ?? 0),
      percentageFee: Number(feeRow?.percentage ?? 0)
    });

    const reference = `D2L-${randomBytes(12).toString("hex").toUpperCase()}`;
    const { error } = await supabase.from("transactions").insert({
      reference,
      customer_name: input.customerName,
      customer_phone: input.phone,
      source_wallet: input.sourceWallet,
      source_currency: input.sourceCurrency,
      source_amount: input.amount,
      payout_method: input.payoutMethod,
      payout_currency: input.payoutCurrency,
      payout_destination: encryptSensitiveValue(input.destination),
      exchange_rate: quote.rate,
      service_fee: quote.fee,
      payout_amount: quote.payout,
      status: "created"
    });
    if (error) throw error;

    await supabase.from("audit_logs").insert({
      action:"transaction_request_created", entity_type:"transaction", entity_id:reference,
      metadata:{source_wallet:input.sourceWallet,amount:input.amount,currency:input.sourceCurrency}
    });

    return NextResponse.json({
      reference,
      message:"Your request has been recorded. This is not confirmation that funds have been received or that a payout has been made. Our team will confirm the currently authorised route."
    },{status:201});
  } catch (error) {
    console.error("transaction_create_error",error);
    return NextResponse.json({error:"The service is not fully configured. Please try again later or contact support."},{status:503});
  }
}
