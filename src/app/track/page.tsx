
"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Header } from "@/components/Header";

type TrackedTransaction = {
  reference: string;
  status: string;
  created_at: string;
  source_amount: number;
  source_currency: string;
  payout_method: string;
};

function TrackContent() {
  const params = useSearchParams();
  const [ref, setRef] = useState(params.get("ref") || "");
  const [data, setData] = useState<TrackedTransaction | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const initialReference = params.get("ref") || "";
    if (!initialReference) return;
    setRef(initialReference);
    let active = true;
    async function loadReturnedPayment() {
      setBusy(true);
      setError("");
      try {
        const res = await fetch(`/api/transactions/${encodeURIComponent(initialReference)}`);
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Request not found");
        if (active) setData(json.transaction as TrackedTransaction);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Unable to track request");
      } finally {
        if (active) setBusy(false);
      }
    }
    loadReturnedPayment();
    return () => { active = false; };
  }, [params]);

  async function lookup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setData(null);

    try {
      const res = await fetch(
        `/api/transactions/${encodeURIComponent(ref)}`
      );
      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error || "Request not found");
      }

      setData(json.transaction as TrackedTransaction);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to track request"
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Header />
      <main
        className="container"
        style={{ maxWidth: 680, padding: "54px 0 100px" }}
      >
        <div className="eyebrow">Transaction tracking</div>
        <h1 style={{ fontSize: 42 }}>Track your request</h1>
        <p className="muted">
          Enter the reference number supplied when you submitted your request.
        </p>

        <form className="card" onSubmit={lookup}>
          <div className="field">
            <label>Transaction reference</label>
            <input
              required
              value={ref}
              onChange={(e) => setRef(e.target.value)}
              placeholder="D2L-XXXXXXXX"
            />
          </div>

          <button className="btn" disabled={busy}>
            {busy ? "Checking…" : "Check status"}
          </button>

          {error && <p style={{ color: "#b42318" }}>{error}</p>}

          {data && (
            <div style={{ marginTop: 22 }}>
              <div className="pill">
                {data.status.replaceAll("_", " ")}
              </div>
              <h3>{data.reference}</h3>
              <p className="muted">
                Created: {new Date(data.created_at).toLocaleString()}
              </p>
              <p>
                Amount requested: {data.source_amount} {data.source_currency}
              </p>
              <p>Payout method: {data.payout_method}</p>
              <p className="muted">
                For privacy, destination details are not displayed on this tracking page.
              </p>
            </div>
          )}
        </form>
      </main>
    </>
  );
}
export default function TrackPage() {
  return (
    <Suspense fallback={<p>Loading tracking page...</p>}>
      <TrackContent />
    </Suspense>
  );
}
