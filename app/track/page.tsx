"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

type Order = { orderNumber: string; service: string; status: string; createdAt: string; updatedAt: string };

const steps = ["REQUESTED", "CONFIRMED", "PICKED_UP", "PROCESSING", "READY", "OUT_FOR_DELIVERY", "DELIVERED"];
const labels: Record<string, string> = {
  REQUESTED: "Request received",
  CONFIRMED: "Pickup confirmed",
  PICKED_UP: "Picked up",
  PROCESSING: "Being cleaned",
  READY: "Ready",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function track(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setOrder(null);
    try {
      const params = new URLSearchParams({ orderNumber: orderNumber.trim().toUpperCase(), phone: phone.trim() });
      const response = await fetch(`/api/pickups/track?${params}`);
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to find your order.");
      setOrder(result.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Tracking failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const currentStep = order ? steps.indexOf(order.status) : -1;

  return (
    <main className="min-h-screen bg-[#f7f8f4] px-5 py-12 text-[#163c32]">
      <div className="mx-auto max-w-xl">
        <Link href="/" className="text-sm font-semibold">← Back to Dri</Link>
        <p className="mt-10 text-xs font-bold uppercase tracking-[.18em] text-[#719783]">Order updates</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-[-.05em]">Track your order.</h1>
        <p className="mt-4 text-sm leading-6 text-[#6d7b74]">Use the order reference from your pickup confirmation and the phone number you booked with.</p>
        <form onSubmit={track} className="mt-8 rounded-3xl border border-[#e2e9e2] bg-white p-6">
          <label className="block text-xs font-semibold">Order reference
            <input required value={orderNumber} onChange={e => setOrderNumber(e.target.value)} placeholder="DRI-XXXXXXXX" className="mt-2 w-full rounded-xl border border-[#dce5dd] bg-[#fbfcfa] px-4 py-3 text-sm outline-none focus:border-[#6d9d80]"/>
          </label>
          <label className="mt-5 block text-xs font-semibold">Booking phone number
            <input required type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+91 98765 43210" className="mt-2 w-full rounded-xl border border-[#dce5dd] bg-[#fbfcfa] px-4 py-3 text-sm outline-none focus:border-[#6d9d80]"/>
          </label>
          {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
          <button disabled={loading} className="mt-6 w-full rounded-full bg-[#163c32] px-6 py-4 text-sm font-semibold text-white disabled:opacity-60">{loading ? "Checking…" : "Track order"}</button>
        </form>
        {order && <section className="mt-6 rounded-3xl border border-[#e2e9e2] bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><p className="text-xs text-[#7b8981]">Order</p><h2 className="mt-1 text-xl font-semibold">{order.orderNumber}</h2><p className="mt-1 text-sm text-[#6d7b74]">{order.service}</p></div>
            <span className="rounded-full bg-[#e3f2e9] px-3 py-2 text-xs font-bold">{labels[order.status] ?? order.status}</span>
          </div>
          {order.status === "CANCELLED" ? <p className="mt-6 text-sm text-[#6d7b74]">This order has been cancelled. Please contact us if you need help.</p> : <ol className="mt-7 space-y-4">{steps.map((step, index) => <li key={step} className="flex items-center gap-3 text-sm"><span className={`grid h-7 w-7 place-items-center rounded-full text-xs font-bold ${index <= currentStep ? "bg-[#163c32] text-white" : "bg-[#edf1ed] text-[#829087]"}`}>{index + 1}</span><span className={index <= currentStep ? "font-semibold" : "text-[#89958e]"}>{labels[step]}</span></li>)}</ol>}
          <p className="mt-6 border-t border-[#edf1ed] pt-4 text-xs text-[#89958e]">Last updated {new Date(order.updatedAt).toLocaleString()}</p>
        </section>}
      </div>
    </main>
  );
}
