"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { garmentCatalog, priceFor } from "@/lib/garment-pricing";

type Pickup = { id: string; orderNumber: string; customerName: string; phone: string; area: string; service: string; notes: string | null; status: string; createdAt: string; source?: string; totalAmount?: string | number; paidAmount?: string | number; paymentMethod?: string | null; items?: { id: string; description: string; quantity: number; unitPrice: string | number }[] };
const onlineStatuses = ["REQUESTED", "CONFIRMED", "PICKED_UP", "PROCESSING", "READY", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"];
const walkInStatuses = ["PROCESSING", "READY", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"];
const statuses = onlineStatuses;
const statusesForOrder = (order: Pickup) => order.source === "WALK_IN" ? walkInStatuses : onlineStatuses;
const statusLabels: Record<string, string> = { REQUESTED: "Requested", CONFIRMED: "Confirmed", PICKED_UP: "Picked up", PROCESSING: "Processing", READY: "Ready", OUT_FOR_DELIVERY: "Out for delivery", DELIVERED: "Delivered", CANCELLED: "Cancelled" };

export default function AdminPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [orders, setOrders] = useState<Pickup[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState("ALL");
  const [sourceFilter, setSourceFilter] = useState("ALL");
  const [newOnlineOrders, setNewOnlineOrders] = useState<Pickup[]>([]);
  const knownOrderIds = useRef<Set<string> | null>(null);
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [paymentInputs, setPaymentInputs] = useState<Record<string,string>>({});
  const [creating, setCreating] = useState(false);
  const [newOrder, setNewOrder] = useState({ customerName: "", phone: "", area: "", service: "Dry cleaning", notes: "", paidAmount: "0", paymentMethod: "CASH" });
  const [draftItems, setDraftItems] = useState([{description:"Shirt",quantity:"1"}]);
  const orderTotal = draftItems.reduce((sum,item)=>sum+(priceFor(item.description,newOrder.service)??0)*Math.max(0,Number(item.quantity)||0),0);
  const balanceDue = Math.max(0,orderTotal-Math.max(0,Number(newOrder.paidAmount)||0));

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/pickups");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load orders.");
      const incoming = data.pickups as Pickup[];
      if (knownOrderIds.current) {
        const freshOnline = incoming.filter(order => order.source !== "WALK_IN" && !knownOrderIds.current!.has(order.id));
        if (freshOnline.length) {
          setNewOnlineOrders(current => [...freshOnline, ...current].slice(0, 20));
          if ("Notification" in window && Notification.permission === "granted") {
            freshOnline.forEach(order => new Notification("New online order", { body: `${order.orderNumber} · ${order.customerName}` }));
          }
        }
      }
      knownOrderIds.current = new Set(incoming.map(order => order.id));
      setOrders(incoming);
      setAuthenticated(true);
      setError("");
    } catch (err) {
      setAuthenticated(false);
      setError(err instanceof Error ? err.message : "Could not load orders.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void loadOrders(); }, [loadOrders]);

  useEffect(() => {
    if (!authenticated) return;
    const interval = window.setInterval(() => { void loadOrders(); }, 15000);
    return () => window.clearInterval(interval);
  }, [authenticated, loadOrders]);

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
      const response = await fetch("/api/admin/pickups", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...newOrder, source: "WALK_IN", items: draftItems.map(item=>({description:item.description,quantity:Number(item.quantity)})), paidAmount: Number(newOrder.paidAmount) }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not create order.");
      setOrders(current => [data.pickup, ...current].slice(0, 200));
      setNewOrder({ customerName: "", phone: "", area: "", service: "Dry cleaning", notes: "", paidAmount: "0", paymentMethod: "CASH" }); setDraftItems([{description:"Shirt",quantity:"1"}]);
      setShowCreate(false);
    } catch (err) { setError(err instanceof Error ? err.message : "Could not create order."); }
    finally { setCreating(false); }
  }

  async function recordPayment(order: Pickup) {
    const amount = Number(paymentInputs[order.id] || 0);
    if (!Number.isFinite(amount) || amount <= 0) { setError("Enter a payment amount greater than zero."); return; }
    try {
      const response = await fetch(`/api/admin/pickups/${encodeURIComponent(order.id)}/payment`, {method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({amount,paymentMethod:order.paymentMethod || "CASH"})});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not record payment.");
      setOrders(current=>current.map(row=>row.id===order.id?{...row,paidAmount:data.pickup.paidAmount,paymentMethod:data.pickup.paymentMethod}:row));
      setPaymentInputs(current=>({...current,[order.id]:""})); setError("");
    } catch(err) { setError(err instanceof Error?err.message:"Could not record payment."); }
  }

  async function acceptOnlineOrder(order: Pickup) { await updateStatus(order.id, "CONFIRMED"); }

  async function updateStatus(id: string, status: string) {
    setError("");
    try {
      const response = await fetch(`/api/admin/pickups/${encodeURIComponent(id)}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Status update failed.");
      setOrders(current => current.map(order => order.id === id ? { ...order, status: data.pickup.status } : order));
    } catch (err) { setError(err instanceof Error ? err.message : "Status update failed."); }
  }

  function whatsappLink(order: Pickup) {
    const stage = order.status;
    const phone = order.phone.replace(/\D/g, "");
    // Always format as India (+91); accept 10-digit, leading-zero, or already-prefixed input.
    const nationalNumber = phone.startsWith("91") && phone.length === 12 ? phone.slice(2) : phone.startsWith("0") && phone.length === 11 ? phone.slice(1) : phone.slice(-10);
    const normalizedPhone = `91${nationalNumber}`;
    const items = order.items?.map(item => `• ${item.description} × ${item.quantity}`).join("\n") || order.service;
    const total = Number(order.totalAmount || 0);
    const paid = Number(order.paidAmount || 0);
    const balance = Math.max(0, total - paid);
    const messages: Record<string, string> = {
      REQUESTED: `Hello ${order.customerName}, we received your laundry order request ${order.orderNumber}.\nItems: ${items}\nService: ${order.service}\nEstimated total: ₹${total.toFixed(2)}\nPlease reply YES to confirm this order. We will accept and schedule it after your confirmation. If you did not place this request, please reply NO.\nDri`,
      PICKED_UP: `Hello ${order.customerName}, your order ${order.orderNumber} has been picked up. We’ll keep you updated on its progress.\nDri`,
      PROCESSING: `Hello ${order.customerName}, your order ${order.orderNumber} is now being processed.\nDri`,
      READY: `Hello ${order.customerName}, your order ${order.orderNumber} is ready for collection.\nTotal: ₹${total.toFixed(2)} | Paid: ₹${paid.toFixed(2)} | Balance: ₹${balance.toFixed(2)}\nPlease contact us to arrange collection.\nDri`,
      OUT_FOR_DELIVERY: `Hello ${order.customerName}, your order ${order.orderNumber} is out for delivery.\nBalance due: ₹${balance.toFixed(2)}\nDri`,
      DELIVERED: `Hello ${order.customerName}, order ${order.orderNumber} has been marked delivered.\nTotal: ₹${total.toFixed(2)} | Paid: ₹${paid.toFixed(2)} | Balance: ₹${balance.toFixed(2)}\nThank you for choosing Dri!`
    };
    return `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(messages[stage] || messages.REQUESTED)}`;
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthenticated(false); setOrders([]);
  }

  const pendingOnlineOrders = orders.filter(order => order.source !== "WALK_IN" && order.status === "REQUESTED");
  const visible = orders.filter(order => !(order.source !== "WALK_IN" && order.status === "REQUESTED") && (sourceFilter === "ALL" || (sourceFilter === "ONLINE" ? order.source !== "WALK_IN" : order.source === "WALK_IN")) && (filter === "ALL" || order.status === filter) && (!search.trim() || `${order.orderNumber} ${order.customerName} ${order.phone}`.toLowerCase().includes(search.trim().toLowerCase())));
  const activeCount = orders.filter(order => !["REQUESTED", "DELIVERED", "CANCELLED"].includes(order.status)).length;
  const totalSales = orders.reduce((sum, order) => sum + Number(order.totalAmount || 0), 0);
  const outstanding = orders.reduce((sum, order) => sum + Math.max(0, Number(order.totalAmount || 0) - Number(order.paidAmount || 0)), 0);

  if (!authenticated) return <main className="min-h-screen bg-[#f7f8f4] px-5 py-16 text-[#163c32]"><div className="mx-auto max-w-md"><a href="/" className="text-sm font-semibold">← Dri home</a><h1 className="mt-10 text-3xl font-semibold">Staff sign in</h1><p className="mt-3 text-sm leading-6 text-[#6d7b74]">Sign in with your administrator email and password.</p><form onSubmit={login} className="mt-7 rounded-3xl border border-[#e2e9e2] bg-white p-6"><label className="text-xs font-semibold">Email address<input type="email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)} className="mt-2 w-full rounded-xl border border-[#dce5dd] px-4 py-3 text-sm outline-none focus:border-[#6d9d80]"/></label><label className="mt-4 block text-xs font-semibold">Password<input type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} className="mt-2 w-full rounded-xl border border-[#dce5dd] px-4 py-3 text-sm outline-none focus:border-[#6d9d80]"/></label>{error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}<button disabled={loading} className="mt-5 w-full rounded-full bg-[#163c32] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60">{loading ? "Signing in…" : "Sign in"}</button></form></div></main>;

  return <main className="min-h-screen bg-[#f7f8f4] px-4 py-8 text-[#163c32] md:px-8"><div className="mx-auto max-w-7xl"><header className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#719783]">Dri operations</p><h1 className="mt-2 text-3xl font-semibold tracking-[-.04em]">Pickup orders</h1><p className="mt-1 text-sm text-[#718078]">{orders.length} recent orders</p></div><div className="flex gap-2"><button onClick={() => setShowCreate(value => !value)} className="rounded-full bg-[#719783] px-4 py-2 text-sm font-semibold text-white">＋ Walk-in order</button><button onClick={() => { if ("Notification" in window && Notification.permission === "default") void Notification.requestPermission(); void loadOrders(); }} className="rounded-full border border-[#dce5dd] bg-white px-4 py-2 text-sm font-semibold">Refresh</button><button onClick={() => void logout()} className="rounded-full bg-[#163c32] px-4 py-2 text-sm font-semibold text-white">Sign out</button></div></header>
    {pendingOnlineOrders.length > 0 && <section role="alert" className="mt-5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-950"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-semibold">🔔 {pendingOnlineOrders.length} online order{pendingOnlineOrders.length === 1 ? "" : "s"} awaiting confirmation</p><p className="mt-1 text-sm">These requests stay here until you confirm them. They are excluded from All orders until accepted.</p></div><button onClick={() => document.getElementById("online-requests")?.scrollIntoView({behavior:"smooth"})} className="rounded-full bg-amber-900 px-4 py-2 text-xs font-semibold text-white">Review requests</button></div></section>}
    {pendingOnlineOrders.length > 0 && <section id="online-requests" className="mt-5 rounded-2xl border border-amber-200 bg-white p-5"><div className="flex items-center justify-between gap-3"><div><h2 className="text-lg font-semibold">Online requests · {pendingOnlineOrders.length}</h2><p className="mt-1 text-sm text-[#718078]">Message the customer on WhatsApp and accept only after they confirm.</p></div></div><div className="mt-4 grid gap-3">{pendingOnlineOrders.map(order=><article key={order.id} className="rounded-xl border border-[#e2e9e2] bg-[#fffdf7] p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-semibold">{order.orderNumber} · {order.customerName}</p><p className="mt-1 text-xs text-[#718078]">{order.phone} · {order.area} · {new Date(order.createdAt).toLocaleString()}</p><p className="mt-2 text-sm">{order.items?.map(item=>`${item.description} × ${item.quantity}`).join(", ") || order.service}</p><p className="mt-1 text-sm font-semibold">₹{Number(order.totalAmount||0).toFixed(2)}</p></div><div className="flex flex-wrap gap-2"><a href={whatsappLink(order)} target="_blank" rel="noreferrer" className="rounded-full border border-[#b8d5c0] bg-[#f0f8f1] px-3 py-2 text-xs font-semibold text-[#176b3a]">WhatsApp: ask to confirm</a><button type="button" onClick={()=>void acceptOnlineOrder(order)} className="rounded-full bg-[#163c32] px-4 py-2 text-xs font-semibold text-white">Accept confirmed order</button></div></div></article>)}</div></section>}
    {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
    {showCreate && <form onSubmit={createWalkIn} className="mt-6 rounded-2xl border border-[#dce5dd] bg-white p-5"><div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Create walk-in order</h2><button type="button" onClick={() => setShowCreate(false)} className="text-sm text-[#718078]">Close</button></div><p className="mt-1 text-xs text-[#718078]">For customers who place an order in-store. No online receipt or customer account is required.</p><div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-xs font-semibold">Customer name<input required minLength={2} maxLength={100} value={newOrder.customerName} onChange={e => setNewOrder({...newOrder, customerName:e.target.value})} className="mt-1 w-full rounded-lg border border-[#dce5dd] px-3 py-2 text-sm"/></label><label className="text-xs font-semibold">Phone<input required value={newOrder.phone} onChange={e => setNewOrder({...newOrder, phone:e.target.value})} className="mt-1 w-full rounded-lg border border-[#dce5dd] px-3 py-2 text-sm"/></label><label className="text-xs font-semibold">Area / address<input required minLength={2} maxLength={160} value={newOrder.area} onChange={e => setNewOrder({...newOrder, area:e.target.value})} className="mt-1 w-full rounded-lg border border-[#dce5dd] px-3 py-2 text-sm"/></label><label className="text-xs font-semibold">Service<select value={newOrder.service} onChange={e => setNewOrder({...newOrder, service:e.target.value})} className="mt-1 w-full rounded-lg border border-[#dce5dd] px-3 py-2 text-sm"><option>Dry cleaning</option><option>Everyday laundry</option><option>Steam &amp; press</option></select></label><div className="sm:col-span-2 space-y-3"><div className="flex justify-between"><span className="text-xs font-semibold">Garment items</span><button type="button" onClick={()=>setDraftItems(current=>[...current,{description:"Shirt",quantity:"1"}])} className="rounded-full border px-3 py-1.5 text-xs">＋ Add item</button></div>{draftItems.map((item,index)=><div key={index} className="grid grid-cols-[1fr_90px_auto] gap-2 items-end"><label className="text-xs font-semibold">Garment<select value={item.description} onChange={e=>setDraftItems(current=>current.map((row,i)=>i===index?{...row,description:e.target.value}:row))} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm">{garmentCatalog.filter(g=>priceFor(g.name.trim(),newOrder.service)!==null).map(g=><option key={g.name} value={g.name.trim()}>{g.name.trim()} — ₹{priceFor(g.name.trim(),newOrder.service)}</option>)}</select></label><label className="text-xs font-semibold">Qty<select value={item.quantity} onChange={e=>setDraftItems(current=>current.map((row,i)=>i===index?{...row,quantity:e.target.value}:row))} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm">{Array.from({length:100},(_,i)=>i+1).map(n=><option key={n}>{n}</option>)}</select></label><button type="button" disabled={draftItems.length===1} onClick={()=>setDraftItems(current=>current.filter((_,i)=>i!==index))} className="text-xs text-red-600 disabled:opacity-30">Remove</button></div>)}</div><div className="sm:col-span-2 rounded-lg bg-[#eef4ef] p-3 text-sm">{draftItems.map((item,index)=><div key={index} className="flex justify-between"><span>{item.description} × {item.quantity}</span><span>₹{((priceFor(item.description,newOrder.service)??0)*Number(item.quantity)).toFixed(2)}</span></div>)}<div className="mt-2 border-t pt-2 flex justify-between font-semibold"><span>Total</span><span>₹{orderTotal.toFixed(2)}</span></div></div><label className="text-xs font-semibold">Amount received now (₹)<input required type="number" min="0" max={orderTotal} step="0.01" value={newOrder.paidAmount} onChange={e=>setNewOrder({...newOrder,paidAmount:e.target.value})} className="mt-1 w-full rounded-lg border border-[#dce5dd] px-3 py-2 text-sm"/></label><div className="rounded-lg bg-[#eef4ef] p-3 text-sm"><p>Paid: ₹{Math.max(0,Number(newOrder.paidAmount)||0).toFixed(2)}</p><p className="font-semibold">Balance due: ₹{balanceDue.toFixed(2)}</p><button type="button" onClick={()=>setNewOrder({...newOrder,paidAmount:"0"})} className="mt-2 text-xs underline">Pay later / collect on completion</button></div><label className="text-xs font-semibold">Payment method<select value={newOrder.paymentMethod} onChange={e => setNewOrder({...newOrder, paymentMethod:e.target.value})} className="mt-1 w-full rounded-lg border border-[#dce5dd] px-3 py-2 text-sm"><option value="CASH">Cash</option><option value="UPI">UPI</option><option value="CARD">Card</option><option value="BANK_TRANSFER">Bank transfer</option></select></label><label className="text-xs font-semibold sm:col-span-2">Notes (optional)<textarea maxLength={1000} value={newOrder.notes} onChange={e => setNewOrder({...newOrder, notes:e.target.value})} className="mt-1 w-full rounded-lg border border-[#dce5dd] px-3 py-2 text-sm"/></label></div><button disabled={creating} className="mt-4 rounded-full bg-[#163c32] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{creating ? "Creating…" : "Create order"}</button></form>}
    <div className="mt-6 grid gap-3 sm:grid-cols-3"><div className="rounded-2xl border border-[#e2e9e2] bg-white p-4"><p className="text-xs text-[#718078]">Active orders</p><p className="mt-2 text-2xl font-semibold">{activeCount}</p></div><div className="rounded-2xl border border-[#e2e9e2] bg-white p-4"><p className="text-xs text-[#718078]">Order value (recent 200)</p><p className="mt-2 text-2xl font-semibold">₹{totalSales.toFixed(2)}</p></div><div className="rounded-2xl border border-[#e2e9e2] bg-white p-4"><p className="text-xs text-[#718078]">Outstanding balance</p><p className="mt-2 text-2xl font-semibold">₹{outstanding.toFixed(2)}</p></div></div>
    <input aria-label="Search orders" placeholder="Search order number, customer or phone…" value={search} onChange={event => setSearch(event.target.value)} className="mt-6 w-full rounded-xl border border-[#dce5dd] bg-white px-4 py-3 text-sm outline-none focus:border-[#6d9d80]"/>
    <div className="mt-7 flex flex-wrap gap-2"><button onClick={() => setSourceFilter("ALL")} className={`rounded-full px-4 py-2 text-xs font-semibold ${sourceFilter === "ALL" ? "bg-[#163c32] text-white" : "bg-white text-[#52685b]"}`}>All accepted orders</button><button onClick={() => setSourceFilter("ONLINE")} className={`rounded-full px-4 py-2 text-xs font-semibold ${sourceFilter === "ONLINE" ? "bg-[#163c32] text-white" : "bg-white text-[#52685b]"}`}>Accepted online</button><button onClick={() => setSourceFilter("WALK_IN")} className={`rounded-full px-4 py-2 text-xs font-semibold ${sourceFilter === "WALK_IN" ? "bg-[#163c32] text-white" : "bg-white text-[#52685b]"}`}>Walk-in orders</button>}</div>
    <div className="mt-5 overflow-hidden rounded-2xl border border-[#e2e9e2] bg-white"><div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm"><thead className="bg-[#eef4ef] text-xs uppercase tracking-wide text-[#62766a]"><tr><th className="px-4 py-3">Order / Date</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Pickup</th><th className="px-4 py-3">Service / Notes</th><th className="px-4 py-3">Billing</th><th className="px-4 py-3"><label className="flex items-center gap-2">Status<select aria-label="Filter orders by status" value={filter} onChange={event => setFilter(event.target.value)} className="rounded-md border border-[#dce5dd] bg-white px-2 py-1 text-xs normal-case tracking-normal"><option value="ALL">All statuses</option>{statuses.map(status => <option key={status} value={status}>{statusLabels[status]}</option>)}</select></label></th></tr></thead><tbody className="divide-y divide-[#edf1ed]">{visible.map(order => <tr key={order.id} className="align-top"><td className="px-4 py-4"><p className="font-semibold">{order.orderNumber}</p><p className="mt-1 text-xs text-[#89958e]">{new Date(order.createdAt).toLocaleString()}</p></td><td className="px-4 py-4"><p className="font-medium">{order.customerName}</p><p className="mt-1 text-xs text-[#718078]">{order.phone}</p></td><td className="px-4 py-4">{order.area}</td><td className="px-4 py-4"><p>{order.service}</p>{order.notes && <p className="mt-1 max-w-xs whitespace-pre-wrap text-xs text-[#718078]">{order.notes}</p>}</td><td className="px-4 py-4"><p className="font-semibold">₹{Number(order.totalAmount || 0).toFixed(2)}</p><p className="mt-1 text-xs text-[#718078]">Paid ₹{Number(order.paidAmount || 0).toFixed(2)}</p><p className="text-xs text-[#a16a35]">Due ₹{Math.max(0, Number(order.totalAmount || 0) - Number(order.paidAmount || 0)).toFixed(2)}</p>{Math.max(0,Number(order.totalAmount||0)-Number(order.paidAmount||0))>0 && <div className="mt-2 flex gap-1"><input aria-label={`Payment amount for ${order.orderNumber}`} type="number" min="0.01" step="0.01" max={Math.max(0,Number(order.totalAmount||0)-Number(order.paidAmount||0))} value={paymentInputs[order.id]||""} onChange={e=>setPaymentInputs(current=>({...current,[order.id]:e.target.value}))} placeholder="Collect ₹" className="w-20 rounded border px-2 py-1 text-xs"/><button type="button" onClick={()=>void recordPayment(order)} className="rounded bg-[#163c32] px-2 py-1 text-xs text-white">Add</button></div>}{order.source === "WALK_IN" && <span className="mt-1 inline-block rounded-full bg-[#eef4ef] px-2 py-1 text-[10px] font-semibold">Walk-in</span>}</td><td className="px-4 py-4"><select aria-label={`Status for ${order.orderNumber}`} value={order.status} onChange={event => void updateStatus(order.id, event.target.value)} className="rounded-lg border border-[#dce5dd] bg-white px-3 py-2 text-xs font-semibold">{statusesForOrder(order).map(status => <option key={status} value={status}>{statusLabels[status]}</option>)}</select><a href={whatsappLink(order)} target="_blank" rel="noreferrer" className="mt-2 inline-flex rounded-full border border-[#b8d5c0] bg-[#f0f8f1] px-3 py-1.5 text-xs font-semibold text-[#176b3a]">WhatsApp update</a></td></tr>)}</tbody></table>{!visible.length && <p className="px-5 py-12 text-center text-sm text-[#89958e]">{loading ? "Loading orders…" : "No orders in this view."}</p>}</div></div><p className="mt-4 text-xs text-[#89958e]">Showing at most the latest 200 orders. Status changes are immediately reflected in customer tracking.</p></div></main>;
}
