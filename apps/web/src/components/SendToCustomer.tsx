"use client";

// Under an unconfirmed photo: the barber types the customer's number,
// we make a secret link, and the barber sends it from their own WhatsApp (free).
import { useState } from "react";
import { createConfirmLink } from "@/app/dashboard/actions";
import { normalizePhone } from "@/lib/phone";
import { errorMessage, withTimeout } from "@/lib/withTimeout";

export function SendToCustomer({ photoId, barberName }: { photoId: string; barberName: string }) {
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<{ link: string; whatsapp: string } | null>(null);
  const [copied, setCopied] = useState(false);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    const digits = normalizePhone(phone);
    if (!digits) {
      setError("Enter the customer's mobile number, e.g. 98765 43210");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const { error, token } = await withTimeout(createConfirmLink(photoId, digits));
      if (error || !token) {
        setError(error ?? "Couldn't create the link");
        return;
      }
      const link = `${window.location.origin}/confirm/${token}`;
      const text = `Hi! Here's the photo of your haircut by ${barberName}. Tap to confirm it's you and rate the cut (takes 20 seconds): ${link}`;
      setSent({ link, whatsapp: `https://wa.me/${digits}?text=${encodeURIComponent(text)}` });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (!sent) return;
    await navigator.clipboard.writeText(sent.link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (sent) {
    return (
      <div className="mt-2 space-y-2 rounded-xl bg-ok-soft p-3 text-sm">
        <p className="font-medium text-ok">Link ready (works once, for 24 hours)</p>
        <div className="flex flex-wrap gap-2">
          <a href={sent.whatsapp} target="_blank" rel="noopener noreferrer" className="btn-primary px-3 py-2 text-sm">
            Open WhatsApp
          </a>
          <button type="button" onClick={copy} className="btn-ghost px-3 py-2 text-sm">
            {copied ? "Copied ✓" : "Copy link"}
          </button>
        </div>
        <button type="button" onClick={() => setSent(null)} className="text-xs text-muted underline">
          Send to a different number
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={create} className="mt-2 space-y-2">
      <label className="block text-xs font-medium text-muted" htmlFor={`phone-${photoId}`}>
        Send to customer
      </label>
      <div className="flex gap-2">
        <input
          id={`phone-${photoId}`}
          type="tel"
          inputMode="tel"
          autoComplete="off"
          placeholder="Customer's mobile"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="field min-w-0 flex-1 px-3 py-2 text-sm"
        />
        <button disabled={busy} className="btn-primary shrink-0 px-3 py-2 text-sm disabled:opacity-50">
          {busy ? "…" : "Create link"}
        </button>
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </form>
  );
}
