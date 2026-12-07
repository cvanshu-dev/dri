"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

type Pickup = { id: string; orderNumber: string; customerName: string; phone: string; area: string; service: string; notes: string | null; status: string; createdAt: string };
const statuses = ["REQUESTED", "CONFIRMED", "PICKED_UP", "PROCESSING", "READY", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"];
const statusLabels: Record<string, string> = { REQUESTED: "Requested", CONFIRMED: "Confirmed", PICKED_UP: "Picked up", PROCESSING: "Processing", READY: "Ready", OUT_FOR_DELIVERY: "Out for delivery", DELIVERED: "Delivered", CANCELLED: "Cancelled" };

export default function AdminPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [orders, setOrders] = useState<Pickup[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState("ALL");
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newOrder, setNewOrder] = useState({ customerName: "", phone: "", area: "", service: "Dry cleaning", notes: "" });

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/pickups");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load orders.");
      setOrders(data.pickups);
      setAuthenticated(true);
      setError("");
    } catch (err) {
      setAuthenticated(false);
      setError(err instanceof Error ? err.message : "Could not load orders.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void loadOrders(); }, [loadOrders]);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError("");
    try {
      const response = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Login failed.");
      setPassword(""); await loadOrders();
    } catch (err) { setError(err instanceof Error ? err.message : "Login failed."); }
    finally { setLoading(false); }
  }

  async function createWalkIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setCreating(true); setError("");
    try {
      const response = await fetch("/api/admin/pickups", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(newOrder) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not create order.");
      setOrders(current => [data.pickup, ...current].slice(0, 200));
      setNewOrder({ customerName: "", phone: "", area: "", service: "Dry cleaning", notes: "" });
      setShowCreate(false);
    } catch (err) { setError(err instanceof Error ? err.message : "Could not create order."); }
    finally { setCreating(false); }
  }

  async function updateStatus(id: string, status: string) {
    setError("");
    try {
      const response = await fetch(`/api/admin/pickups/${encodeURIComponent(id)}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Status update failed.");
      setOrders(current => current.map(order => order.id === id ? { ...order, status: data.pickup.status } : order));
    } catch (err) { setError(err instanceof Error ? err.message : "Status update failed."); }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthenticated(false); setOrders([]);
  }

  const visible = filter === "ALL" ? orders : orders.filter(order => order.status === filter);

  if (!authenticated) return <main className="min-h-screen bg-[#f7f8f4] px-5 py-16 text-[#163c32]"><div className="mx-auto max-w-md"><a href="/" className="text-sm font-semibold">← Dri home</a><h1 className="mt-10 text-3xl font-semibold">Staff sign in</h1><p className="mt-3 text-sm leading-6 text-[#6d7b74]">Sign in with your administrator email and password.</p><form onSubmit={login} className="mt-7 rounded-3xl border border-[#e2e9e2] bg-white p-6"><label className="text-xs font-semibold">Email address<input type="email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)} className="mt-2 w-full rounded-xl border border-[#dce5dd] px-4 py-3 text-sm outline-none focus:border-[#6d9d80]"/></label><label className="mt-4 block text-xs font-semibold">Password<input type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} className="mt-2 w-full rounded-xl border border-[#dce5dd] px-4 py-3 text-sm outline-none focus:border-[#6d9d80]"/></label>{error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}<button disabled={loading} className="mt-5 w-full rounded-full bg-[#163c32] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60">{loading ? "Signing in…" : "Sign in"}</button></form></div></main>;

  return <main className="min-h-screen bg-[#f7f8f4] px-4 py-8 text-[#163c32] md:px-8"><div className="mx-auto max-w-7xl"><header className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#719783]">Dri operations</p><h1 className="mt-2 text-3xl font-semibold tracking-[-.04em]">Pickup orders</h1><p className="mt-1 text-sm text-[#718078]">{orders.length} recent orders</p></div><div className="flex gap-2"><button onClick={() => setShowCreate(value => !value)} className="rounded-full bg-[#719783] px-4 py-2 text-sm font-semibold text-white">＋ Walk-in order</button><button onClick={() => void loadOrders()} className="rounded-full border border-[#dce5dd] bg-white px-4 py-2 text-sm font-semibold">Refresh</button><button onClick={() => void logout()} className="rounded-full bg-[#163c32] px-4 py-2 text-sm font-semibold text-white">Sign out</button></div></header>
    {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
    {showCreate && <form onSubmit={createWalkIn} className="mt-6 rounded-2xl border border-[#dce5dd] bg-white p-5"><div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Create walk-in order</h2><button type="button" onClick={() => setShowCreate(false)} className="text-sm text-[#718078]">Close</button></div><p className="mt-1 text-xs text-[#718078]">For customers who place an order in-store. No online receipt or customer account is required.</p><div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-xs font-semibold">Customer name<input required minLength={2} maxLength={100} value={newOrder.customerName} onChange={e => setNewOrder({...newOrder, customerName:e.target.value})} className="mt-1 w-full rounded-lg border border-[#dce5dd] px-3 py-2 text-sm"/></label><label className="text-xs font-semibold">Phone<input required value={newOrder.phone} onChange={e => setNewOrder({...newOrder, phone:e.target.value})} className="mt-1 w-full rounded-lg border border-[#dce5dd] px-3 py-2 text-sm"/></label><label className="text-xs font-semibold">Area / address<input required minLength={2} maxLength={160} value={newOrder.area} onChange={e => setNewOrder({...newOrder, area:e.target.value})} className="mt-1 w-full rounded-lg border border-[#dce5dd] px-3 py-2 text-sm"/></label><label className="text-xs font-semibold">Service<select value={newOrder.service} onChange={e => setNewOrder({...newOrder, service:e.target.value})} className="mt-1 w-full rounded-lg border border-[#dce5dd] px-3 py-2 text-sm"><option>Dry cleaning</option><option>Everyday laundry</option><option>Steam &amp; press</option><option>Not sure yet</option></select></label><label className="text-xs font-semibold sm:col-span-2">Notes (optional)<textarea maxLength={1000} value={newOrder.notes} onChange={e => setNewOrder({...newOrder, notes:e.target.value})} className="mt-1 w-full rounded-lg border border-[#dce5dd] px-3 py-2 text-sm"/></label></div><button disabled={creating} className="mt-4 rounded-full bg-[#163c32] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{creating ? "Creating…" : "Create order"}</button></form>}
    <div className="mt-7 flex flex-wrap gap-2"><button onClick={() => setFilter("ALL")} className={`rounded-full px-4 py-2 text-xs font-semibold ${filter === "ALL" ? "bg-[#163c32] text-white" : "bg-white text-[#52685b]"}`}>All</button>{statuses.map(status => <button key={status} onClick={() => setFilter(status)} className={`rounded-full px-4 py-2 text-xs font-semibold ${filter === status ? "bg-[#163c32] text-white" : "bg-white text-[#52685b]"}`}>{statusLabels[status]}</button>)}</div>
    <div className="mt-5 overflow-hidden rounded-2xl border border-[#e2e9e2] bg-white"><div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm"><thead className="bg-[#eef4ef] text-xs uppercase tracking-wide text-[#62766a]"><tr><th className="px-4 py-3">Order / Date</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Pickup</th><th className="px-4 py-3">Service / Notes</th><th className="px-4 py-3">Status</th></tr></thead><tbody className="divide-y divide-[#edf1ed]">{visible.map(order => <tr key={order.id} className="align-top"><td className="px-4 py-4"><p className="font-semibold">{order.orderNumber}</p><p className="mt-1 text-xs text-[#89958e]">{new Date(order.createdAt).toLocaleString()}</p></td><td className="px-4 py-4"><p className="font-medium">{order.customerName}</p><p className="mt-1 text-xs text-[#718078]">{order.phone}</p></td><td className="px-4 py-4">{order.area}</td><td className="px-4 py-4"><p>{order.service}</p>{order.notes && <p className="mt-1 max-w-xs whitespace-pre-wrap text-xs text-[#718078]">{order.notes}</p>}</td><td className="px-4 py-4"><select aria-label={`Status for ${order.orderNumber}`} value={order.status} onChange={event => void updateStatus(order.id, event.target.value)} className="rounded-lg border border-[#dce5dd] bg-white px-3 py-2 text-xs font-semibold">{statuses.map(status => <option key={status} value={status}>{statusLabels[status]}</option>)}</select></td></tr>)}</tbody></table>{!visible.length && <p className="px-5 py-12 text-center text-sm text-[#89958e]">{loading ? "Loading orders…" : "No orders in this view."}</p>}</div></div><p className="mt-4 text-xs text-[#89958e]">Showing at most the latest 200 orders. Status changes are immediately reflected in customer tracking.</p></div></main>;
}
