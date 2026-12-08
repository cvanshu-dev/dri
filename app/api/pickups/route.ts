import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { priceFor } from "@/lib/garment-pricing";

const allowedServices = new Set(["Dry cleaning", "Everyday laundry", "Steam & press", "Not sure yet"]);

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Please submit valid form data." }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Please submit valid form data." }, { status: 400 });
  }

  const data = body as Record<string, unknown>;
  const name = typeof data.name === "string" ? data.name.trim() : "";
  const phone = typeof data.phone === "string" ? data.phone.trim() : "";
  const area = typeof data.area === "string" ? data.area.trim() : "";
  const service = typeof data.service === "string" ? data.service : "";
  const notes = typeof data.notes === "string" ? data.notes.trim() : "";
  const items = Array.isArray(data.items) ? data.items : [];
  const cleanItems = items.map((item: unknown) => {
    if (!item || typeof item !== "object") return null;
    const row = item as Record<string, unknown>;
    const garment = typeof row.garment === "string" ? row.garment.trim() : "";
    const quantity = Number(row.quantity);
    const unitPrice = priceFor(garment, service);
    if (!garment || !Number.isInteger(quantity) || quantity < 1 || quantity > 1000 || unitPrice === null) return null;
    return { description: garment, quantity, unitPrice };
  });

  if (name.length < 2 || name.length > 100) {
    return NextResponse.json({ error: "Enter a name between 2 and 100 characters." }, { status: 400 });
  }
  if (!/^[+0-9()\\s-]{8,20}$/.test(phone)) {
    return NextResponse.json({ error: "Enter a valid phone number." }, { status: 400 });
  }
  if (area.length < 2 || area.length > 160) {
    return NextResponse.json({ error: "Enter your pickup area." }, { status: 400 });
  }
  if (!allowedServices.has(service) || service === "Not sure yet") return NextResponse.json({ error: "Choose one of the listed services." }, { status: 400 });
  if (!cleanItems.length || cleanItems.length > 100 || cleanItems.some(item => item === null)) return NextResponse.json({ error: "Add valid garments and quantities." }, { status: 400 });
  if (notes.length > 1000) {
    return NextResponse.json({ error: "Notes must be 1,000 characters or fewer." }, { status: 400 });
  }

  try {
    const pickup = await prisma.pickupRequest.create({
      data: {
        orderNumber: `DRI-${randomBytes(6).toString("hex").toUpperCase()}`,
        customerName: name,
        phone,
        area,
        service,
        notes: notes || null,
        totalAmount: cleanItems.reduce((sum, item) => sum + item!.quantity * item!.unitPrice, 0),
        items: { create: cleanItems.map(item => ({ description: item!.description, quantity: item!.quantity, unitPrice: item!.unitPrice })) },
      },
      select: { orderNumber: true },
    });
    return NextResponse.json({ ok: true, orderNumber: pickup.orderNumber }, { status: 201 });
  } catch (error) {
    console.error("Pickup request creation failed", error);
    return NextResponse.json({ error: "We couldn't save your request. Please try again shortly." }, { status: 500 });
  }
}
