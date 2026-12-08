import Link from "next/link";

export function Header() {
  const name = process.env.NEXT_PUBLIC_BUSINESS_NAME || "Diaspora2Local";
  return <header className="container nav">
    <Link href="/" className="brand"><span className="brand-mark">D2</span><span>{name}</span></Link>
    <nav className="nav-links" style={{display:"flex",gap:24,fontSize:14,fontWeight:600}}>
      <Link href="/#how">How it works</Link>
      <Link href="/request">Request a transaction</Link>
      <Link href="/track">Track request</Link>
    </nav>
    <Link className="btn" href="/request">Get started</Link>
  </header>;
}
