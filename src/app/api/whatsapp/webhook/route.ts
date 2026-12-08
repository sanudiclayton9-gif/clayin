import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(request: NextRequest) {
  const mode=request.nextUrl.searchParams.get("hub.mode");
  const token=request.nextUrl.searchParams.get("hub.verify_token");
  const challenge=request.nextUrl.searchParams.get("hub.challenge");
  if(mode==="subscribe" && token && token===process.env.WHATSAPP_VERIFY_TOKEN && challenge) {
    return new NextResponse(challenge,{status:200});
  }
  return NextResponse.json({error:"Webhook verification failed"},{status:403});
}

export async function POST(request: NextRequest) {
  try {
    const payload=await request.json();
    // Store inbound webhook for later processing. Signature verification using
    // Meta app secret must be implemented before production activation.
    const entry=payload?.entry?.[0]?.id || `unparsed-${Date.now()}`;
    const supabase=createAdminClient();
    await supabase.from("webhook_events").upsert({
      provider:"whatsapp",
      event_key:String(entry),
      payload
    },{onConflict:"provider,event_key",ignoreDuplicates:true});
    return NextResponse.json({received:true});
  } catch {
    return NextResponse.json({error:"Webhook could not be accepted"},{status:400});
  }
}
