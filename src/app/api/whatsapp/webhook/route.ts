import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateClayinReply } from "@/lib/clayin-ai";
import { sendWhatsAppMessage } from "@/lib/telerivet";

export const runtime = "nodejs";
export const maxDuration = 10;

function validSecret(received: string, expected: string): boolean {
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

function isE164(value: string): boolean {
  return /^\+[1-9]\d{7,14}$/.test(value);
}

function extractReference(message: string): string | null {
  const match = message.toUpperCase().match(/\b[A-Z0-9][A-Z0-9-]{5,39}\b/);
  return match?.[0] ?? null;
}

export async function POST(request: NextRequest) {
  try {
    const expectedSecret = process.env.TELERIVET_WEBHOOK_SECRET;
    const expectedProject = process.env.TELERIVET_PROJECT_ID;

    if (!expectedSecret || !expectedProject) {
      return NextResponse.json({ error: "Webhook is not configured." }, { status: 503 });
    }

    const contentType = request.headers.get("content-type") ?? "";
    if (
      !contentType.includes("application/x-www-form-urlencoded") &&
      !contentType.includes("multipart/form-data")
    ) {
      return NextResponse.json({ error: "Unsupported content type." }, { status: 415 });
    }

    const form = await request.formData();
    const receivedSecret = String(form.get("secret") ?? "");
    const event = String(form.get("event") ?? "");
    const projectId = String(form.get("project_id") ?? "");
    const messageId = String(form.get("id") ?? "");

    if (!validSecret(receivedSecret, expectedSecret)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }
    if (projectId !== expectedProject) {
      return NextResponse.json({ error: "Invalid project" }, { status: 403 });
    }
    if (event !== "incoming_message") {
      return NextResponse.json({ received: true });
    }
    if (!messageId || messageId.length > 34) {
      return NextResponse.json({ error: "Invalid message ID" }, { status: 400 });
    }

    const payload: Record<string, string> = {};
    for (const key of [
      "event", "project_id", "id", "message_type", "content",
      "from_number", "from_number_e164", "to_number", "phone_id", "time_created",
    ]) {
      const value = form.get(key);
      if (typeof value === "string") payload[key] = value;
    }
    const content = String(form.get("content") ?? "").trim();
    const sender = String(form.get("from_number_e164") ?? form.get("from_number") ?? "").trim();
    const messageType = String(form.get("message_type") ?? "");

    const supabase = createAdminClient();
    const { data: existing, error: lookupError } = await supabase
      .from("webhook_events")
      .select("id, processed_at")
      .eq("provider", "telerivet")
      .eq("event_key", messageId)
      .maybeSingle();

    if (lookupError) {
      console.error("Clayin webhook idempotency check failed:", lookupError.message);
      return NextResponse.json({ error: "Could not check webhook event" }, { status: 500 });
    }
    if (existing?.processed_at) {
      return NextResponse.json({ received: true, duplicate: true });
    }

    let eventRowId = existing?.id;
    if (!eventRowId) {
      const { data: inserted, error: insertError } = await supabase
        .from("webhook_events")
        .insert({
          provider: "telerivet",
          event_key: messageId,
          payload: { ...payload, processing_status: "processing" },
        })
        .select("id")
        .single();

      if (insertError) {
        // Telerivet may retry a delivery while another invocation is processing it.
        if (insertError.code === "23505") {
          return NextResponse.json({ received: true, duplicate: true });
        }
        console.error("Clayin webhook storage failed:", insertError.message);
        return NextResponse.json({ error: "Could not store webhook" }, { status: 500 });
      }
      eventRowId = inserted.id;
    }

    const finishEvent = async (status: string) => {
      await supabase
        .from("webhook_events")
        .update({
          payload: { ...payload, processing_status: status },
          processed_at: new Date().toISOString(),
        })
        .eq("id", eventRowId);
    };

    // Leave the existing Telerivet auto-reply flow untouched until the AI is explicitly enabled.
    if (process.env.ENABLE_CLAYIN_AI !== "true") {
      await finishEvent("stored_ai_disabled");
      return NextResponse.json({ received: true, ai: "disabled" });
    }

    if (!content || content.length > 2000 || !isE164(sender) || messageType === "call") {
      await finishEvent("ignored_unsupported_message");
      return NextResponse.json({ received: true, ignored: true });
    }

    const { data: priorMessages, error: historyError } = await supabase
      .from("whatsapp_messages")
      .select("direction, content")
      .eq("phone_number", sender)
      .order("created_at", { ascending: false })
      .limit(10);

    if (historyError) {
      console.error("Clayin conversation history unavailable:", historyError.message);
      return NextResponse.json({ error: "Conversation history unavailable" }, { status: 500 });
    }

    const history = (priorMessages ?? []).reverse().map((item) => ({
      role: item.direction === "inbound" ? "user" as const : "assistant" as const,
      content: item.content,
    }));
    history.push({ role: "user", content });

    let verifiedTransaction: {
      reference: string;
      status: string;
      updatedAt: string;
    } | null = null;

    const reference = extractReference(content);
    if (reference) {
      const { data: transaction } = await supabase
        .from("transactions")
        .select("reference, status, updated_at")
        .eq("reference", reference)
        .eq("customer_phone", sender)
        .maybeSingle();

      if (transaction) {
        verifiedTransaction = {
          reference: transaction.reference,
          status: transaction.status,
          updatedAt: transaction.updated_at,
        };
      }
    }

    let reply: string;
    try {
      reply = await generateClayinReply({ history, verifiedTransaction });
    } catch (error) {
      console.error("Clayin AI response failed:", error instanceof Error ? error.message : "Unknown error");
      reply = "Thanks for contacting Clayin. I'm having trouble responding right now. Please try again shortly or contact our support team for help. Please never share your wallet PIN, password or OTP.";
    }

    const sent = await sendWhatsAppMessage({ to: sender, message: reply });

    const { error: historyInsertError } = await supabase
      .from("whatsapp_messages")
      .insert([
        { phone_number: sender, direction: "inbound", content, provider_message_id: messageId },
        { phone_number: sender, direction: "outbound", content: reply, provider_message_id: sent.id },
      ]);

    if (historyInsertError) {
      console.error("Clayin conversation history save failed:", historyInsertError.message);
    }

    await finishEvent("replied");
    return NextResponse.json({ received: true, replied: true });
  } catch (error) {
    console.error("Clayin WhatsApp webhook failed:", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Webhook could not be accepted" }, { status: 500 });
  }
}
