import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendWhatsAppMessage } from "@/lib/telerivet";

export const runtime = "nodejs";

function validSecret(received: string, expected: string): boolean {
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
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
    if (!messageId || messageId.length > 100) {
      return NextResponse.json({ error: "Invalid message ID" }, { status: 400 });
    }

    const payload = Object.fromEntries(
      Array.from(form.entries()).filter(([, value]) => typeof value === "string")
    );
    const supabase = createAdminClient();

    // Insert first so Telerivet retries cannot trigger duplicate replies.
    const { error: insertError } = await supabase
      .from("webhook_events")
      .insert({ provider: "telerivet", event_key: messageId, payload });

    if (insertError) {
      if (insertError.code === "23505") {
        return NextResponse.json({ received: true, duplicate: true });
      }
      console.error("Telerivet webhook storage failed:", insertError.message);
      return NextResponse.json({ error: "Could not store webhook" }, { status: 500 });
    }

    // Replies are disabled by default. Enable only after rotating the API key
    // and testing with an authorised account.
    const autoReplyEnabled =
      process.env.ENABLE_WHATSAPP_OUTBOUND === "true" &&
      process.env.ENABLE_WHATSAPP_AUTO_REPLY === "true";

    if (autoReplyEnabled) {
      // Telerivet provides the normalized E.164 sender in from_number_e164.
      const sender = String(
        form.get("from_number_e164") ?? form.get("from_number") ?? ""
      );
      if (/^\+[1-9]\d{7,14}$/.test(sender)) {
        try {
          await sendWhatsAppMessage({
            to: sender,
            message:
              "Thanks for contacting Clayin. We’ve received your WhatsApp message. A support team member will assist you. Please do not send passwords, PINs, or verification codes here.",
          });
          await supabase
            .from("webhook_events")
            .update({ processed_at: new Date().toISOString() })
            .eq("provider", "telerivet")
            .eq("event_key", messageId);
        } catch (sendError) {
          console.error(
            "Telerivet auto-reply failed:",
            sendError instanceof Error ? sendError.message : "Unknown error"
          );
        }
      } else {
        console.error("Telerivet auto-reply skipped: sender number is not valid E.164.");
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error(
      "Telerivet webhook handler failed:",
      error instanceof Error ? error.message : "Unknown error"
    );
    return NextResponse.json({ error: "Webhook could not be accepted" }, { status: 400 });
  }
}
