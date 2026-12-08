import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const auth = await requireAdmin();
  if (!auth.ok) redirect("/admin/login");
  const supabase = createAdminClient();
  const { data: transactions } = await supabase.from("transactions")
    .select("reference,customer_name,source_amount,source_currency,payout_amount,payout_currency,status,payout_method,created_at")
    .order("created_at",{ascending:false}).limit(100);
  const rows = transactions || [];
  const completed = rows.filter(t=>t.status==="completed").length;
  const pending = rows.filter(t=>["created","awaiting_funds","funds_verified","payout_processing","under_review"].includes(t.status)).length;
  return <main className="container" style={{padding:"36px 0 80px"}}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:16,flexWrap:"wrap"}}>
      <div><div className="eyebrow">Operations</div><h1 style={{fontSize:40,margin:"6px 0"}}>Admin dashboard</h1><p className="muted">Signed in as {auth.admin.email} · role: {auth.admin.role}</p></div>
      <Link href="/" className="btn secondary">View website</Link>
    </div>
    <div className="grid-3" style={{margin:"24px 0"}}>
      <div className="card"><div className="muted">Requests loaded</div><div className="stat">{rows.length}</div></div>
      <div className="card"><div className="muted">Completed in latest 100</div><div className="stat">{completed}</div></div>
      <div className="card"><div className="muted">Pending / review</div><div className="stat">{pending}</div></div>
    </div>
    <div className="card"><h2 style={{marginTop:0}}>Recent transactions</h2><div style={{overflowX:"auto"}}><table><thead><tr><th>Reference</th><th>Customer</th><th>Requested</th><th>Payout</th><th>Method</th><th>Status</th><th>Date</th></tr></thead><tbody>{rows.map(t=><tr key={t.reference}><td><b>{t.reference}</b></td><td>{t.customer_name||"—"}</td><td>{t.source_amount} {t.source_currency}</td><td>{t.payout_amount} {t.payout_currency}</td><td>{t.payout_method}</td><td><span className="pill">{t.status.replaceAll("_"," ")}</span></td><td>{new Date(t.created_at).toLocaleDateString()}</td></tr>)}{rows.length===0&&<tr><td colSpan={7}>No transactions yet.</td></tr>}</tbody></table></div></div>
    <p className="muted" style={{fontSize:12,marginTop:18}}>This dashboard is an operational MVP. Add audited admin actions, role-specific permissions, exports and reconciliation workflows before production use.</p>
  </main>;
}
