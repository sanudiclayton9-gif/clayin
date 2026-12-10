import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { paynowHash, validAppCallbackUrl } from "@/lib/paynow";

export const runtime = "nodejs";

function money(value: number | string) {
  return Number(value).toFixed(2);
}

export async function POST(request: Request) {
  try {
    if (process.env.ENABLE_PAYNOW_INITIATION !== "true") {
      return NextResponse.json({ error: "Paynow payments are temporarily unavailable." }, { status: 503 });
    }

    const body = await request.json().catch(() => null);
    const reference = typeof body?.reference === "string" ? body.reference.trim().toUpperCase() : "";
    if (!/^D2L-[A-F0-9]{24}$/.test(reference)) {
      return NextResponse.json({ error: "A valid transaction reference is required." }, { status: 400 });
    }

    const integrationId = process.env.PAYNOW_INTEGRATION_ID;
    const integrationKey = process.env.PAYNOW_INTEGRATION_KEY;
    const appUrl = process.env.NEXT_PUBLIC_APP_URL;
    const resultUrl = process.env.PAYNOW_RESULT_URL;
    const returnUrl = process.env.PAYNOW_RETURN_URL;
    if (!integrationId || !integrationKey || !appUrl || !resultUrl || !returnUrl) {
      return NextResponse.json({ error: "Paynow is not fully configured." }, { status: 503 });
    }
    if (!validAppCallbackUrl(resultUrl, appUrl, "/api/payments/paynow/result")) {
      return NextResponse.json({ error: "Paynow result URL must point to the Clayin payment callback." }, { status: 503 });
    }
    try {
      const returnCandidate = new URL(returnUrl);
      const appCandidate = new URL(appUrl);
      if (returnCandidate.protocol !== "https:" || returnCandidate.origin !== appCandidate.origin) {
        return NextResponse.json({ error: "Paynow return URL must use the Clayin website." }, { status: 503 });
      }
    } catch {
      return NextResponse.json({ error: "Paynow return URL is invalid." }, { status: 503 });
    }

    const supabase = createAdminClient();
    const { data: transaction, error: lookupError } = await supabase.from("transactions")
      .select("id,reference,source_amount,source_currency,status,paynow_browser_url,paynow_poll_url")
      .eq("reference", reference).maybeSingle();
    if (lookupError) throw lookupError;
    if (!transaction) return NextResponse.json({ error: "Transaction not found." }, { status: 404 });
    if (transaction.source_currency !== "USD") {
      return NextResponse.json({ error: "This Paynow integration accepts USD payments only." }, { status: 409 });
    }
    if (transaction.status !== "created" && transaction.status !== "awaiting_funds") {
      return NextResponse.json({ error: "This transaction is not eligible for payment." }, { status: 409 });
    }
    if (transaction.paynow_browser_url && transaction.paynow_poll_url) {
      return NextResponse.json({ browserUrl: transaction.paynow_browser_url, reused: true });
    }

    // Claim the transaction before contacting Paynow to prevent concurrent duplicate payment requests.
    const startedAt = new Date().toISOString();
    const { data: claimed, error: claimError } = await supabase.from("transactions")
      .update({ status: "awaiting_funds", paynow_started_at: startedAt, updated_at: startedAt })
      .eq("id", transaction.id).eq("status", "created").is("paynow_started_at", null)
      .select("id").maybeSingle();
    if (claimError) throw claimError;
    if (!claimed) {
      const { data: latest } = await supabase.from("transactions")
        .select("paynow_browser_url,paynow_poll_url").eq("id", transaction.id).maybeSingle();
      if (latest?.paynow_browser_url && latest?.paynow_poll_url) {
        return NextResponse.json({ browserUrl: latest.paynow_browser_url, reused: true });
      }
      return NextResponse.json({ error: "A payment attempt is already being prepared. Please wait and try again." }, { status: 409 });
    }

    const amount = money(transaction.source_amount);
    const checkoutReturnUrl = new URL("/track", appUrl);
    checkoutReturnUrl.searchParams.set("ref", reference);
    const fields = [
      ["id", integrationId],
      ["reference", reference],
      ["amount", amount],
      ["returnurl", checkoutReturnUrl.toString()],
      ["resulturl", resultUrl],
      ["status", "Message"]
    ] as const;
    const params = new URLSearchParams();
    for (const [key, value] of fields) params.append(key, value);
    params.append("hash", paynowHash(fields.map(([, value]) => value), integrationKey));

    try {
      const response = await fetch("https://www.paynow.co.zw/interface/initiatetransaction", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: params.toString(),
        signal: AbortSignal.timeout(20000)
      });
      const responseText = await response.text();
      const reply = new URLSearchParams(responseText);
      const replyHash = reply.get("hash");
      const replyValues: string[] = [];
      reply.forEach((value, key) => { if (key.toLowerCase() !== "hash") replyValues.push(value); });
      const expectedHash = paynowHash(replyValues, integrationKey);
      if (!response.ok || !replyHash || replyHash.toUpperCase() !== expectedHash ||
          reply.get("status")?.toLowerCase() !== "ok") {
        throw new Error("Paynow did not return a valid signed initiation response.");
      }

      const browserUrl = reply.get("browserurl") || "";
      const pollUrl = reply.get("pollurl") || "";
      const browser = new URL(browserUrl);
      if (browser.protocol !== "https:" || !["paynow.co.zw", "www.paynow.co.zw"].includes(browser.hostname)) {
        throw new Error("Paynow returned an untrusted checkout URL.");
      }
      const poll = new URL(pollUrl);
      if (poll.protocol !== "https:" || !(poll.hostname === "paynow.co.zw" || poll.hostname.endsWith(".paynow.co.zw"))) {
        throw new Error("Paynow returned an untrusted polling URL.");
      }

      const { error: saveError } = await supabase.from("transactions").update({
        paynow_browser_url: browser.toString(),
        paynow_poll_url: poll.toString(),
        updated_at: new Date().toISOString()
      }).eq("id", transaction.id).eq("status", "awaiting_funds");
      if (saveError) throw saveError;

      await supabase.from("payment_events").insert({
        transaction_id: transaction.id,
        provider: "paynow",
        provider_event_id: `init:${reference}`,
        event_type: "payment_initiated",
        verified: true,
        payload: { reference, amount, currency: "USD" }
      });
      return NextResponse.json({ browserUrl: browser.toString() });
    } catch (error) {
      await supabase.from("transactions").update({
        status: "created",
        paynow_started_at: null,
        paynow_browser_url: null,
        paynow_poll_url: null,
        updated_at: new Date().toISOString()
      }).eq("id", transaction.id).eq("status", "awaiting_funds");
      throw error;
    }
  } catch (error) {
    console.error("paynow_start_error", error);
    return NextResponse.json({ error: "Could not start the Paynow payment. No payment confirmation has been recorded." }, { status: 502 });
  }
}
