import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function GET(_: Request, context: {params:{reference:string}}) {
  try {
    const reference = context.params.reference.toUpperCase();
    if (!/^D2L-[A-F0-9]{24}$/.test(reference)) return NextResponse.json({error:"Invalid reference format"},{status:400});
    const supabase=createAdminClient();
    const {data,error}=await supabase.from("transactions")
      .select("reference,status,source_amount,source_currency,payout_method,payout_currency,created_at")
      .eq("reference",reference).maybeSingle();
    if(error) throw error;
    if(!data) return NextResponse.json({error:"Request not found"},{status:404});
    return NextResponse.json({transaction:data});
  } catch {
    return NextResponse.json({error:"Tracking is temporarily unavailable"},{status:503});
  }
}
