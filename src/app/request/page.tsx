"use client";

import { useState } from "react";
import Link from "next/link";
import { Header } from "@/components/Header";

type FormResult = { reference?: string; message?: string; error?: string };

export default function RequestPage() {
  const [form,setForm] = useState({
    customerName:"", phone:"+263", sourceWallet:"ecocash_diaspora", sourceCurrency:"USD",
    amount:"", payoutMethod:"ecocash", payoutCurrency:"USD", destination:"", consent:false
  });
  const [result,setResult] = useState<FormResult|null>(null);
  const [busy,setBusy] = useState(false);
  const [paying,setPaying] = useState(false);
  const [paymentError,setPaymentError] = useState("");
  const update = (key:string,value:string|boolean) => setForm(old=>({...old,[key]:value}));

  async function submit(e:React.FormEvent) {
    e.preventDefault(); setBusy(true); setResult(null); setPaymentError("");
    try {
      const res = await fetch("/api/transactions",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(form)});
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create request.");
      setResult({reference:data.reference,message:data.message});
    } catch(err) { setResult({error:err instanceof Error?err.message:"Unexpected error"}); }
    finally { setBusy(false); }
  }

  async function payWithPaynow() {
    if (!result?.reference) return;
    setPaying(true); setPaymentError("");
    try {
      const res = await fetch("/api/payments/paynow/start", {
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({reference:result.reference})
      });
      const data = await res.json();
      if (!res.ok || !data.browserUrl) throw new Error(data.error || "Could not open Paynow checkout.");
      window.location.assign(data.browserUrl);
    } catch(err) {
      setPaymentError(err instanceof Error?err.message:"Paynow checkout could not be started.");
      setPaying(false);
    }
  }

  return <>
    <Header/>
    <main className="container" style={{padding:"42px 0 80px",maxWidth:760}}>
      <Link href="/" className="muted" style={{fontSize:13}}>← Back home</Link>
      <div className="eyebrow" style={{marginTop:22}}>Customer request</div>
      <h1 style={{fontSize:42,margin:"8px 0"}}>Create a transaction request</h1>
      <p className="muted" style={{lineHeight:1.6}}>Submit your details for a quote and availability check. USD requests can continue to the authorised Paynow checkout when the route is enabled. A browser redirect alone is not proof of payment.</p>
      <form className="card" onSubmit={submit} style={{marginTop:24}}>
        <div className="grid-2">
          <div className="field"><label>Full name</label><input required value={form.customerName} onChange={e=>update("customerName",e.target.value)} placeholder="Your full name"/></div>
          <div className="field"><label>WhatsApp phone (+country code)</label><input required value={form.phone} onChange={e=>update("phone",e.target.value)} placeholder="+263771234567"/></div>
          <div className="field"><label>Source wallet</label><select value={form.sourceWallet} onChange={e=>update("sourceWallet",e.target.value)}><option value="ecocash_diaspora">EcoCash Diaspora (availability to be confirmed)</option><option value="sasai">Sasai (availability to be confirmed)</option></select></div>
          <div className="field"><label>Amount currency</label><select value="USD" disabled><option>USD</option></select><small className="muted">Paynow collection is currently authorised for USD only.</small></div>
          <div className="field"><label>Amount</label><input required type="number" min="1" step="0.01" value={form.amount} onChange={e=>update("amount",e.target.value)} placeholder="e.g. 50"/></div>
          <div className="field"><label>Payout method</label><select value={form.payoutMethod} onChange={e=>update("payoutMethod",e.target.value)}><option value="ecocash">Local EcoCash (subject to approval)</option><option value="bank">Bank account (subject to availability)</option></select></div>
          <div className="field"><label>Payout currency</label><select value={form.payoutCurrency} onChange={e=>update("payoutCurrency",e.target.value)}><option>USD</option><option>ZWG</option></select></div>
          <div className="field"><label>Destination details</label><input required value={form.destination} onChange={e=>update("destination",e.target.value)} placeholder="EcoCash number or bank details"/></div>
        </div>
        <label style={{display:"flex",gap:10,alignItems:"flex-start",fontWeight:500,lineHeight:1.5,margin:"8px 0 20px"}}><input type="checkbox" checked={form.consent} onChange={e=>update("consent",e.target.checked)} style={{width:18,marginTop:2}}/>I confirm these details are accurate and understand that this is a request, not a completed transfer. I will only use official payment instructions.</label>
        <button className="btn" disabled={busy||!form.consent} style={{width:"100%"}}>{busy?"Submitting…":"Submit request"}</button>
        {result?.reference&&<div className="card" style={{marginTop:18,background:"#eff9f2"}}>
          <b>Request received</b>
          <p>Your reference is <strong>{result.reference}</strong>.</p>
          <p className="muted">{result.message}</p>
          {form.sourceCurrency==="USD" ? <button type="button" className="btn" onClick={payWithPaynow} disabled={paying} style={{width:"100%",marginTop:10}}>{paying?"Opening Paynow…":"Continue to Paynow (USD)"}</button> : <p className="muted">Paynow checkout is currently available for USD transactions only.</p>}
          {paymentError&&<p style={{color:"#b42318",marginTop:12}}>{paymentError}</p>}
          <Link className="btn secondary" href={`/track?ref=${result.reference}`} style={{marginTop:12}}>Track request</Link>
        </div>}
        {result?.error&&<p style={{color:"#b42318",marginTop:14}}>{result.error}</p>}
      </form>
    </main>
  </>;
}
