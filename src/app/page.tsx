import Link from "next/link";
import { Header } from "@/components/Header";
import { ArrowRight, ShieldCheck, MessageCircle, Wallet, Clock3 } from "lucide-react";

export default function HomePage() {
  return <>
    <Header />
    <main>
      <section className="container" style={{padding:"64px 0 72px"}}>
        <div className="grid-2" style={{alignItems:"center"}}>
          <div>
            <div className="eyebrow">Simple • Transparent • Community-focused</div>
            <h1 style={{fontSize:"clamp(42px,6vw,68px)",lineHeight:1.04,margin:"18px 0"}}>A simpler way to request local payment support.</h1>
            <p className="muted" style={{fontSize:18,lineHeight:1.7,maxWidth:560}}>Diaspora2Local is building a WhatsApp-first service to help customers request supported payment and payout services. Availability depends on approved provider integrations.</p>
            <div style={{display:"flex",gap:12,flexWrap:"wrap",marginTop:28}}>
              <Link className="btn" href="/request">Create a request <ArrowRight size={17}/></Link>
              <Link className="btn secondary" href="/#how">How it works</Link>
            </div>
            <p className="muted" style={{fontSize:12,marginTop:18}}>No wallet PINs or passwords are requested. Never send your secret credentials to anyone.</p>
          </div>
          <div className="card" style={{background:"linear-gradient(145deg,#e7f6ed,#fff)",padding:30}}>
            <div className="pill">Designed for Zimbabwe</div>
            <div style={{fontSize:24,fontWeight:800,fontFamily:"Manrope",marginTop:22}}>Your request, clearly tracked.</div>
            <div style={{display:"grid",gap:14,marginTop:24}}>
              {[
                ["01","Submit your details","Choose the service and payout destination."],
                ["02","Review the quote","See the applicable rate, fees and conditions."],
                ["03","Verification","Funds must be independently verified by an authorised provider."],
                ["04","Payout status","Track the request and receive a confirmation."]
              ].map(([n,t,d])=><div key={n} style={{display:"flex",gap:14,alignItems:"flex-start"}}><div className="brand-mark" style={{width:32,height:32,flexShrink:0}}>{n}</div><div><b>{t}</b><div className="muted" style={{fontSize:13,marginTop:3}}>{d}</div></div></div>)}
            </div>
          </div>
        </div>
      </section>
      <section id="how" style={{background:"#edf4ef",padding:"58px 0"}}>
        <div className="container">
          <div className="eyebrow">How it works</div>
          <h2 style={{fontSize:36,margin:"10px 0 26px"}}>Clear steps. No guesswork.</h2>
          <div className="grid-3">
            <div className="card"><MessageCircle color="#08794d"/><h3>WhatsApp-first</h3><p className="muted">A familiar conversation-led experience, with a website as another access point.</p></div>
            <div className="card"><ShieldCheck color="#08794d"/><h3>Verified payments</h3><p className="muted">A screenshot is not proof. Provider confirmation is required before funds can move.</p></div>
            <div className="card"><Clock3 color="#08794d"/><h3>Trackable requests</h3><p className="muted">Each request receives a reference so its status can be followed.</p></div>
          </div>
        </div>
      </section>
      <section className="container" style={{padding:"58px 0"}}>
        <div className="card" style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:24,flexWrap:"wrap"}}>
          <div><div className="eyebrow">Start here</div><h2 style={{fontSize:30,margin:"8px 0"}}>Need help with a transaction?</h2><p className="muted" style={{margin:0}}>Submit a request and our team will confirm which routes are currently available.</p></div>
          <Link href="/request" className="btn">Create request <ArrowRight size={17}/></Link>
        </div>
      </section>
    </main>
    <footer className="container muted" style={{padding:"22px 0 38px",fontSize:12}}>© {new Date().getFullYear()} Diaspora2Local. Services are subject to provider availability, approval and applicable law.</footer>
  </>;
}
