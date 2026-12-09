import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { timingSafeEqual } from "crypto";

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
      return NextResponse.json(
        { error: "Webhook is not configured." },
        { status: 503 }
      );
    }

    const contentType = request.headers.get("content-type") ?? "";

    if (
      !contentType.includes("application/x-www-form-urlencoded") &&
      !contentType.includes("multipart/form-data")
    ) {
      return NextResponse.json(
        { error: "Unsupported content type." },
        { status: 415 }
      );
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
      return NextResponse.json(
        { error: "Invalid message ID" },
        { status: 400 }
      );
    }

    const payload = Object.fromEntries(
      Array.from(form.entries()).filter(
        ([, value]) => typeof value === "string"
      )
    );

    const supabase = createAdminClient();

    const { error } = await supabase
      .from("webhook_events")
      .upsert(
        {
          provider: "telerivet",
          event_key: messageId,
          payload,
        },
        {
          onConflict: "provider,event_key",
          ignoreDuplicates: true,
        }
      );

    if (error) {
      console.error("Telerivet webhook storage failed:", error.message);
      return NextResponse.json(
        { error: "Could not store webhook" },
        { status: 500 }
      );
    }

    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json(
      { error: "Webhook could not be accepted" },
      { status: 400 }
    );
  }
}
