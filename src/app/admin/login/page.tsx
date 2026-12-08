"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";

export default function AdminLogin() {
  const [email,setEmail]=useState(""); const [password,setPassword]=useState("");
  const [error,setError]=useState(""); const [busy,setBusy]=useState(false);
  const router=useRouter();
  async function submit(e:React.FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    try {
      const supabase=createClient();
      const {error}=await supabase.auth.signInWithPassword({email,password});
      if(error) throw error;
      router.push("/admin"); router.refresh();
    } catch(err) {setError(err instanceof Error?err.message:"Login failed");}
    finally {setBusy(false);}
  }
  return <main className="container" style={{maxWidth:480,padding:"90px 0"}}><Link href="/" className="muted">← Website</Link><div className="card" style={{marginTop:20}}><div className="eyebrow">Restricted access</div><h1>Admin sign in</h1><form onSubmit={submit}><div className="field"><label>Email</label><input type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></div><div className="field"><label>Password</label><input type="password" required value={password} onChange={e=>setPassword(e.target.value)}/></div><button className="btn" style={{width:"100%"}} disabled={busy}>{busy?"Signing in…":"Sign in"}</button>{error&&<p style={{color:"#b42318"}}>{error}</p>}</form></div></main>;
}
