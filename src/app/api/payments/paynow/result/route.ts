import { NextResponse } from "next/server";

/**
 * Callback placeholder.
 * Do not update a transaction to funds_verified here until the callback has
 * been authenticated and a server-to-server status check confirms settlement.
 */
export async function POST() {
  return NextResponse.json({
    received:false,
    code:"PAYNOW_ADAPTER_NOT_IMPLEMENTED",
    message:"No payment status was changed. Complete official callback verification and status lookup before enabling."
  },{status:501});
}
