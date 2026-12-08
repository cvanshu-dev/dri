"use client";

import { useState } from "react";
import { garmentCatalog, priceFor } from "@/lib/garment-pricing";
import { ArrowDownRight, ArrowRight, Check, Clock3, Shirt, Sparkles, Truck, Waves, Menu, X } from "lucide-react";

const services = [
  { name: "Everyday laundry", detail: "Washed, dried and folded with care.", price: "From ₹89/kg", icon: Waves },
  { name: "Dry cleaning", detail: "A little extra care for your best pieces.", price: "From ₹149/item", icon: Shirt },
  { name: "Steam & press", detail: "Crisp, crease-free, ready to wear.", price: "From ₹39/item", icon: Sparkles },
];

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const [selectedService, setSelectedService] = useState("Dry cleaning");
  const [items, setItems] = useState([{garment:"Shirt",quantity:"1"}]);
  const billTotal = items.reduce((sum,item)=>sum+(priceFor(item.garment,selectedService)??0)*Math.max(0,Number(item.quantity)||0),0);
  function updateItem(index:number, patch:Partial<{garment:string;quantity:string}>) { setItems(current=>current.map((item,i)=>i===index?{...item,...patch}:item)); }

  async function submitPickup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries());
    try {
      const response = await fetch("/api/pickups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, service: selectedService, items }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to submit pickup request.");
      setOrderNumber(result.orderNumber);
      setSent(true);
      form.reset();
      setItems([{garment:"Shirt",quantity:"1"}]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen overflow-hidden">
      <div className="bg-[#163c32] px-4 py-2 text-center text-xs font-medium tracking-wide text-[#e5f6ed]">
        Your first pickup, on us — use <span className="font-bold">FRESH10</span> for 10% off
      </div>
      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 md:px-10">
        <a href="#" className="flex items-center gap-2 text-2xl font-black tracking-[-.08em]"><span className="grid h-9 w-9 place-items-center rounded-full bg-[#b8ead5] text-lg">d.</span>dri</a>
        <nav className="hidden items-center gap-8 text-sm font-medium text-[#49615a] md:flex">
          <a href="#services" className="hover:text-[#163c32]">Services</a><a href="#how" className="hover:text-[#163c32]">How it works</a><a href="#care" className="hover:text-[#163c32]">Our care</a><a href="/track" className="hover:text-[#163c32]">Track order</a>
        </nav>
        <a href="#pickup" className="hidden rounded-full bg-[#163c32] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#245849] md:inline-flex">Book a pickup <ArrowRight className="ml-2 h-4 w-4" /></a>
        <button aria-label="Toggle navigation" onClick={() => setMenuOpen(!menuOpen)} className="rounded-full border border-[#dce5df] p-2 md:hidden">{menuOpen ? <X size={20}/> : <Menu size={20}/>}</button>
      </header>
      {menuOpen && <nav className="flex flex-col gap-4 px-6 pb-5 text-sm md:hidden"><a href="#services" onClick={()=>setMenuOpen(false)}>Services</a><a href="#how" onClick={()=>setMenuOpen(false)}>How it works</a><a href="#pickup" onClick={()=>setMenuOpen(false)}>Book a pickup</a></nav>}

      <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-8 md:grid-cols-[1.02fr_.98fr] md:px-10 md:pb-28 md:pt-14">
        <div className="relative z-10">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#d8e7df] bg-white/70 px-3 py-2 text-xs font-semibold text-[#45685a]"><span className="h-2 w-2 rounded-full bg-[#5da987]"/> CLOTHES CARE, MADE EASY</div>
          <h1 className="max-w-2xl text-5xl font-semibold leading-[1.02] tracking-[-.065em] sm:text-6xl md:text-7xl">Good clothes.<br/><span className="font-serif italic font-normal text-[#6a9b83]">Better care.</span></h1>
          <p className="mt-6 max-w-lg text-lg leading-8 text-[#62736c]">Laundry day, minus the laundry. Thoughtful cleaning for the pieces you live in — picked up from your doorstep and returned fresh.</p>
          <div className="mt-8 flex flex-wrap items-center gap-4"><a href="#pickup" className="inline-flex items-center rounded-full bg-[#163c32] px-6 py-4 text-sm font-semibold text-white shadow-lg shadow-[#163c32]/10 transition hover:-translate-y-0.5">Schedule a pickup <ArrowRight className="ml-3 h-4 w-4"/></a><a href="#services" className="inline-flex items-center px-3 py-4 text-sm font-semibold text-[#38564b]">Explore services <ArrowDownRight className="ml-2 h-4 w-4"/></a></div>
          <div className="mt-10 flex items-center gap-4 border-t border-[#dfe6df] pt-6"><div className="flex -space-x-2"><span className="grid h-9 w-9 place-items-center rounded-full border-2 border-[#f7f8f4] bg-[#e9c6a9] text-xs">☺</span><span className="grid h-9 w-9 place-items-center rounded-full border-2 border-[#f7f8f4] bg-[#b9d6c6] text-xs">☺</span><span className="grid h-9 w-9 place-items-center rounded-full border-2 border-[#f7f8f4] bg-[#d8c6e4] text-xs">☺</span></div><div className="text-xs leading-5 text-[#62736c]"><strong className="text-[#163c32]">Care that comes back to you.</strong><br/>Easy booking. Personal attention.</div></div>
        </div>
        <div className="relative mx-auto w-full max-w-[570px]">
          <div className="absolute -right-5 top-8 h-40 w-40 rounded-full bg-[#d9f0e4] blur-2xl"/>
          <div className="relative aspect-[4/4.3] overflow-hidden rounded-[2rem] bg-[#e5eee7] p-5 sm:p-8">
            <div className="absolute inset-0 opacity-70" style={{backgroundImage:"radial-gradient(#a8c8b5 1px, transparent 1px)",backgroundSize:"18px 18px"}}/>
            <div className="absolute left-[12%] top-[12%] h-[72%] w-[76%] rotate-[-5deg] rounded-[45%_45%_18%_18%] bg-[#c4d9cb]"/>
            <div className="absolute left-[24%] top-[18%] h-[64%] w-[54%] rotate-[7deg] rounded-[48%_48%_12%_12%] bg-[#f9f7ed] shadow-xl shadow-[#537563]/15"/>
            <div className="absolute left-[38%] top-[24%] h-[55%] w-[30%] rotate-[7deg] rounded-[45%_45%_12%_12%] bg-[#d5e2d9]"/>
            <div className="absolute bottom-[14%] left-[8%] rounded-2xl bg-white px-4 py-3 shadow-lg shadow-[#476653]/10"><div className="flex items-center gap-2 text-xs font-semibold"><span className="grid h-7 w-7 place-items-center rounded-full bg-[#d9f5e9]"><Check size={14}/></span> Freshness, delivered</div></div>
            <div className="absolute right-[7%] top-[9%] rounded-full bg-[#163c32] px-4 py-2 text-xs font-semibold text-white">Care in every cycle</div>
            <div className="absolute bottom-5 right-6 text-[10px] font-semibold uppercase tracking-[.2em] text-[#6c8b79]">Dri / 01</div>
          </div>
          <div className="absolute -bottom-5 -left-4 flex items-center gap-3 rounded-2xl border border-white bg-white p-4 shadow-xl shadow-[#163c32]/10"><span className="grid h-10 w-10 place-items-center rounded-full bg-[#f2e9d8]"><Truck size={19}/></span><div><p className="text-xs font-bold">At your doorstep</p><p className="mt-1 text-[11px] text-[#7c8c84]">Pickup & delivery made simple</p></div></div>
        </div>
      </section>

      <section id="services" className="bg-white px-5 py-20 md:px-10 md:py-24">
        <div className="mx-auto max-w-7xl"><div className="flex flex-wrap items-end justify-between gap-5"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#719783]">A little care goes a long way</p><h2 className="mt-3 text-4xl font-semibold tracking-[-.055em] md:text-5xl">Care for every kind<br className="hidden sm:block"/> of day.</h2></div><p className="max-w-sm text-sm leading-6 text-[#6d7b74]">From your everyday essentials to the pieces that need a softer touch, we have a clean for that.</p></div>
          <div className="mt-12 grid gap-4 md:grid-cols-3">{services.map(({name,detail,price,icon:Icon},i)=><article key={name} className="group rounded-3xl border border-[#e7ece7] bg-[#fbfcf9] p-7 transition hover:-translate-y-1 hover:border-[#c3ddce]"><div className="flex items-center justify-between"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#e3f2e9] text-[#35634f]"><Icon size={22}/></span><span className="text-xs font-semibold text-[#719783]">0{i+1}</span></div><h3 className="mt-8 text-xl font-semibold tracking-tight">{name}</h3><p className="mt-2 min-h-12 text-sm leading-6 text-[#748078]">{detail}</p><div className="mt-6 flex items-center justify-between border-t border-[#e5ebe5] pt-5"><span className="text-sm font-semibold">{price}</span><a href="#pickup" aria-label={`Book ${name}`} className="grid h-9 w-9 place-items-center rounded-full bg-[#163c32] text-white transition group-hover:bg-[#39715a]"><ArrowRight size={16}/></a></div></article>)}</div>
          <p className="mt-4 text-xs text-[#89958e]">Prices shown are illustrative starting rates. Final pricing depends on garment and care requirements.</p>
        </div>
      </section>

      <section id="how" className="px-5 py-20 md:px-10 md:py-24"><div className="mx-auto max-w-7xl"><div className="mx-auto max-w-xl text-center"><p className="text-xs font-bold uppercase tracking-[.18em] text-[#719783]">The easy part</p><h2 className="mt-3 text-4xl font-semibold tracking-[-.055em]">Three steps. Zero laundry stress.</h2></div><div className="mt-12 grid gap-8 md:grid-cols-3">{[{n:"01",title:"Pick a time",body:"Tell us when and where to collect your clothes."},{n:"02",title:"We do our thing",body:"Our team cleans each piece with the care it deserves."},{n:"03",title:"Fresh is back",body:"Your clothes return clean, cared for and ready to wear."}].map(s=><div key={s.n} className="border-t border-[#d8e3da] pt-5"><span className="text-xs font-bold text-[#7aa58b]">{s.n}</span><h3 className="mt-4 text-xl font-semibold">{s.title}</h3><p className="mt-2 max-w-xs text-sm leading-6 text-[#718078]">{s.body}</p></div>)}</div></div></section>

      <section id="care" className="bg-[#e7f1e9] px-5 py-16 md:px-10"><div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 md:flex-row md:items-center"><div><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.16em] text-[#5e8a70]"><Clock3 size={15}/> More time for your life</div><h2 className="mt-3 max-w-2xl text-3xl font-semibold tracking-[-.05em] md:text-4xl">You have better things to do than laundry.</h2></div><a href="#pickup" className="inline-flex w-fit items-center rounded-full bg-[#163c32] px-6 py-4 text-sm font-semibold text-white">Let us take it from here <ArrowRight className="ml-3 h-4 w-4"/></a></div></section>

      <section id="pickup" className="px-5 py-20 md:px-10 md:py-24"><div className="mx-auto grid max-w-7xl gap-12 md:grid-cols-[.8fr_1.2fr]"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#719783]">Your fresh start</p><h2 className="mt-3 text-4xl font-semibold tracking-[-.055em] md:text-5xl">Book a pickup.</h2><p className="mt-5 max-w-md text-sm leading-7 text-[#6d7b74]">Share a few details and we’ll get in touch to confirm your pickup window. No fuss, no laundry pile.</p><div className="mt-8 flex items-center gap-3 text-sm text-[#426553]"><Truck size={18}/> Doorstep pickup and delivery</div></div>
          <form onSubmit={submitPickup} className="rounded-3xl border border-[#e2e9e2] bg-white p-6 shadow-sm md:p-8">{sent ? <div className="py-12 text-center"><span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#d9f5e9] text-[#286046]"><Check size={26}/></span><h3 className="mt-5 text-2xl font-semibold">Request received!</h3><p className="mt-2 text-sm text-[#718078]">Your request has been saved. Keep this reference: <strong>{orderNumber}</strong>. We’ll contact you to confirm your pickup.</p><button type="button" onClick={()=>setSent(false)} className="mt-6 text-sm font-semibold underline">Submit another request</button></div> : <><div className="grid gap-5 sm:grid-cols-2"><label className="text-xs font-semibold text-[#4b6256]">Your name<input required name="name" placeholder="Full name" className="mt-2 w-full rounded-xl border border-[#dce5dd] bg-[#fbfcfa] px-4 py-3 text-sm outline-none focus:border-[#6d9d80]"/></label><label className="text-xs font-semibold text-[#4b6256]">Phone number<input required name="phone" type="tel" placeholder="+91 98765 43210" className="mt-2 w-full rounded-xl border border-[#dce5dd] bg-[#fbfcfa] px-4 py-3 text-sm outline-none focus:border-[#6d9d80]"/></label><label className="text-xs font-semibold text-[#4b6256]">Pickup area<input required name="area" placeholder="Your locality" className="mt-2 w-full rounded-xl border border-[#dce5dd] bg-[#fbfcfa] px-4 py-3 text-sm outline-none focus:border-[#6d9d80]"/></label><label className="text-xs font-semibold text-[#4b6256]">Service<select name="service" value={selectedService} onChange={e=>setSelectedService(e.target.value)} className="mt-2 w-full rounded-xl border border-[#dce5dd] bg-[#fbfcfa] px-4 py-3 text-sm outline-none focus:border-[#6d9d80]"><option>Dry cleaning</option><option>Everyday laundry</option><option>Steam & press</option></select></label><div className="sm:col-span-2 space-y-3"><div className="flex items-center justify-between"><span className="text-xs font-semibold text-[#4b6256]">Garments</span><button type="button" onClick={()=>setItems(current=>[...current,{garment:"Shirt",quantity:"1"}])} className="rounded-full border border-[#dce5dd] px-3 py-1.5 text-xs font-semibold">＋ Add garment</button></div>{items.map((item,index)=><div key={index} className="grid grid-cols-[1fr_100px_auto] items-end gap-2"><label className="text-xs font-semibold text-[#4b6256]">Garment<select value={item.garment} onChange={e=>updateItem(index,{garment:e.target.value})} className="mt-2 w-full rounded-xl border border-[#dce5dd] bg-[#fbfcfa] px-3 py-3 text-sm">{garmentCatalog.filter(g=>priceFor(g.name.trim(),selectedService)!==null).map(g=><option key={g.name} value={g.name.trim()}>{g.name.trim()} — ₹{priceFor(g.name.trim(),selectedService)}</option>)}</select></label><label className="text-xs font-semibold text-[#4b6256]">Qty<select value={item.quantity} onChange={e=>updateItem(index,{quantity:e.target.value})} className="mt-2 w-full rounded-xl border border-[#dce5dd] bg-[#fbfcfa] px-3 py-3 text-sm">{Array.from({length:100},(_,i)=>i+1).map(n=><option key={n} value={n}>{n}</option>)}</select></label><button type="button" disabled={items.length===1} onClick={()=>setItems(current=>current.filter((_,i)=>i!==index))} className="mb-1 rounded-lg px-2 py-2 text-xs text-red-600 disabled:opacity-30">Remove</button></div>)}</div><div className="rounded-xl bg-[#eef4ef] p-4 text-sm sm:col-span-2">{items.map((item,index)=><div key={index} className="flex justify-between"><span>{item.garment} × {item.quantity}</span><span>₹{((priceFor(item.garment,selectedService)??0)*Number(item.quantity)).toFixed(2)}</span></div>)}<div className="mt-2 border-t pt-2 flex justify-between"><strong>Total</strong><strong>₹{billTotal.toFixed(2)}</strong></div><p className="mt-1 text-xs text-[#718078]">Estimated item total; final adjustments will be confirmed by the shop.</p></div></div><label className="mt-5 block text-xs font-semibold text-[#4b6256]">Anything we should know? <span className="font-normal text-[#9aa59e]">(optional)</span><textarea name="notes" rows={3} placeholder="A preferred day, special garment, or note…" className="mt-2 w-full resize-none rounded-xl border border-[#dce5dd] bg-[#fbfcfa] px-4 py-3 text-sm outline-none focus:border-[#6d9d80]"/></label>{error && <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}<button disabled={saving} type="submit" className="mt-6 inline-flex w-full items-center justify-center rounded-full bg-[#163c32] px-6 py-4 text-sm font-semibold text-white transition hover:bg-[#285847] disabled:cursor-not-allowed disabled:opacity-60">{saving ? "Submitting…" : "Request pickup"} <ArrowRight className="ml-2 h-4 w-4"/></button><p className="mt-3 text-center text-[11px] text-[#9aa59e]">We’ll contact you to confirm availability and pricing.</p></>}</form>
        </div></section>
      <footer className="border-t border-[#e0e7e0] px-5 py-7 md:px-10"><div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 text-xs text-[#7b8981] sm:flex-row"><a href="#" className="font-black tracking-[-.06em] text-[#163c32]">dri.</a><span>Care for every thread. © {new Date().getFullYear()} Dri.</span><span>Service areas and rates to be confirmed.</span></div></footer>
    </main>
  );
}
