import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isTrustedPaynowPollUrl, verifyPaynowFields } from "@/lib/paynow";

export const runtime = "nodejs";

function sameMoney(a: string, b: string) {
  const left = Number(a);
  const right = Number(b);
  return Number.isFinite(left) && Number.isFinite(right) && Math.round(left * 100) === Math.round(right * 100);
}

export async function POST(request: Request) {
  try {
    const integrationKey = process.env.PAYNOW_INTEGRATION_KEY;
    if (!integrationKey) return NextResponse.json({ error: "Payment callback is not configured." }, { status: 503 });

    const raw = await request.text();
    const callbackFields = new URLSearchParams(raw);
    if (!verifyPaynowFields(callbackFields, integrationKey)) {
      return NextResponse.json({ error: "Invalid Paynow callback signature." }, { status: 400 });
    }

    const reference = callbackFields.get("reference")?.trim().toUpperCase() || "";
    const callbackAmount = callbackFields.get("amount") || "";
    const callbackPollUrl = callbackFields.get("pollurl") || "";
    const callbackStatus = callbackFields.get("status") || "";
    const paynowReference = callbackFields.get("paynowreference") || "";
    if (!/^D2L-[A-F0-9]{24}$/.test(reference) || !callbackAmount || !callbackPollUrl ||
        !isTrustedPaynowPollUrl(callbackPollUrl)) {
      return NextResponse.json({ error: "Invalid Paynow callback fields." }, { status: 400 });
    }

    const supabase = createAdminClient();
    const { data: transaction, error: lookupError } = await supabase.from("transactions")
      .select("id,reference,source_amount,source_currency,status,paynow_poll_url")
      .eq("reference", reference).maybeSingle();
    if (lookupError) throw lookupError;
    if (!transaction) return NextResponse.json({ error: "Transaction not found." }, { status: 404 });
    if (transaction.source_currency !== "USD" || !sameMoney(String(transaction.source_amount), callbackAmount)) {
      return NextResponse.json({ error: "Payment amount or currency does not match the transaction." }, { status: 409 });
    }
    if (transaction.status === "funds_verified" || transaction.status === "payout_processing" || transaction.status === "completed") {
      return NextResponse.json({ received: true, alreadyProcessed: true });
    }
    if (!transaction.paynow_poll_url || transaction.paynow_poll_url !== callbackPollUrl) {
      return NextResponse.json({ error: "Paynow polling URL does not match the initiated payment." }, { status: 409 });
    }
    if (transaction.status !== "awaiting_funds") {
      return NextResponse.json({ error: "Transaction is not awaiting Paynow funds." }, { status: 409 });
    }

    // A signed callback is not enough on its own: confirm the final status directly with Paynow.
    const pollResponse = await fetch(transaction.paynow_poll_url, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: "",
      signal: AbortSignal.timeout(15000)
    });
    const pollText = await pollResponse.text();
    const pollFields = new URLSearchParams(pollText);
    if (!pollResponse.ok || !verifyPaynowFields(pollFields, integrationKey)) {
      throw new Error("Paynow status poll could not be authenticated.");
    }

    const polledReference = pollFields.get("reference")?.trim().toUpperCase() || "";
    const polledAmount = pollFields.get("amount") || "";
    const polledStatus = pollFields.get("status") || "";
    const confirmedPaynowReference = pollFields.get("paynowreference") || paynowReference;
    if (polledReference !== reference || !sameMoney(polledAmount, String(transaction.source_amount))) {
      return NextResponse.json({ error: "Paynow status does not match the transaction." }, { status: 409 });
    }

    const eventId = `callback:${reference}:${polledStatus}:${confirmedPaynowReference || "none"}`;
    const { error: eventError } = await supabase.from("payment_events").upsert({
      transaction_id: transaction.id,
      provider: "paynow",
      provider_event_id: eventId,
      event_type: `payment_${polledStatus.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`,
      verified: true,
      payload: {
        reference,
        amount: polledAmount,
        currency: "USD",
        callbackStatus,
        polledStatus,
        paynowReference: confirmedPaynowReference || null
      }
    }, { onConflict: "provider,provider_event_id", ignoreDuplicates: true });
    if (eventError) throw eventError;

    if (polledStatus.toLowerCase() === "paid") {
      const { data: updated, error: updateError } = await supabase.from("transactions").update({
        status: "funds_verified",
        paynow_reference: confirmedPaynowReference || null,
        updated_at: new Date().toISOString()
      }).eq("id", transaction.id).eq("status", "awaiting_funds").select("id").maybeSingle();
      if (updateError) throw updateError;
      if (!updated) {
        const { data: latest } = await supabase.from("transactions").select("status").eq("id", transaction.id).maybeSingle();
        if (latest?.status !== "funds_verified" && latest?.status !== "payout_processing" && latest?.status !== "completed") {
          return NextResponse.json({ error: "Payment was verified but transaction needs manual review." }, { status: 409 });
        }
      }
    }

    return NextResponse.json({ received: true, verifiedStatus: polledStatus });
  } catch (error) {
    console.error("paynow_callback_error", error);
    return NextResponse.json({ error: "Paynow callback could not be processed safely." }, { status: 500 });
  }
}
