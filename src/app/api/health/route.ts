import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status:"ok",
    app:"Diaspora2Local",
    livePayoutsEnabled:process.env.ENABLE_LIVE_PAYOUTS==="true",
    paynowInitiationEnabled:process.env.ENABLE_PAYNOW_INITIATION==="true",
    whatsappOutboundEnabled:process.env.ENABLE_WHATSAPP_OUTBOUND==="true",
    note:"A healthy app does not imply payment providers are connected or authorised."
  });
}
