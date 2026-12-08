import { NextResponse } from "next/server";
import { hasAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { priceFor } from "@/lib/garment-pricing";

const allowedServices = new Set(["Dry cleaning", "Everyday laundry", "Steam & press", "Not sure yet"]);

export async function POST(request: Request) {
  if (!(await hasAdminSession())) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid order details." }, { status: 400 });
  const data = body as Record<string, unknown>;
  const customerName = typeof data.customerName === "string" ? data.customerName.trim() : "";
  const phone = typeof data.phone === "string" ? data.phone.trim() : "";
  const area = typeof data.area === "string" ? data.area.trim() : "";
  const service = typeof data.service === "string" ? data.service : "";
  const notes = typeof data.notes === "string" ? data.notes.trim() : "";
  const items = Array.isArray(data.items) ? data.items : [];
  const source = data.source === "WALK_IN" ? "WALK_IN" : "ONLINE";
  const paymentMethod = typeof data.paymentMethod === "string" && ["CASH", "UPI", "CARD", "BANK_TRANSFER"].includes(data.paymentMethod) ? data.paymentMethod : null;
  const paidAmount = Number(data.paidAmount ?? 0);
  if (!Number.isFinite(paidAmount) || paidAmount < 0) return NextResponse.json({ error: "Enter a valid paid amount." }, { status: 400 });
  if (items.length < 1) return NextResponse.json({ error: "Add at least one garment to the order." }, { status: 400 });
  if (items.length > 100) return NextResponse.json({ error: "An order can contain at most 100 line items." }, { status: 400 });
  const cleanItems = items.map((item: unknown) => {
    if (!item || typeof item !== "object") return null;
    const row = item as Record<string, unknown>;
    const description = typeof row.description === "string" ? row.description.trim() : "";
    const quantity = Number(row.quantity);
    const unitPrice = priceFor(description, service);
    if (!description || description.length > 120 || !Number.isInteger(quantity) || quantity < 1 || quantity > 1000 || unitPrice === null) return null;
    return { description, quantity, unitPrice };
  });
  if (cleanItems.some(item => item === null)) return NextResponse.json({ error: "Choose a valid garment and service, and check quantities." }, { status: 400 });
  const totalAmount = cleanItems.reduce((sum, item) => sum + item!.quantity * item!.unitPrice, 0);
  if (paidAmount > totalAmount) return NextResponse.json({ error: "Paid amount cannot exceed the order total." }, { status: 400 });
  if (customerName.length < 2 || customerName.length > 100) return NextResponse.json({ error: "Enter a customer name (2–100 characters)." }, { status: 400 });
  if (!/^[+0-9()\s-]{8,20}$/.test(phone)) return NextResponse.json({ error: "Enter a valid phone number." }, { status: 400 });
  if (area.length < 2 || area.length > 160) return NextResponse.json({ error: "Enter the customer's area." }, { status: 400 });
  if (!allowedServices.has(service)) return NextResponse.json({ error: "Choose a listed service." }, { status: 400 });
  if (notes.length > 1000) return NextResponse.json({ error: "Notes must be 1,000 characters or fewer." }, { status: 400 });
  try {
    const pickup = await prisma.pickupRequest.create({
      data: { orderNumber: `DRI-${(await import("node:crypto")).randomBytes(6).toString("hex").toUpperCase()}`, customerName, phone, area, service, notes: notes || null, source, status: source === "WALK_IN" ? "PROCESSING" : "REQUESTED", totalAmount, paidAmount, paymentMethod, items: { create: cleanItems.map(item => ({ description: item!.description, quantity: item!.quantity, unitPrice: item!.unitPrice })) } },
      select: { id: true, orderNumber: true, customerName: true, phone: true, area: true, service: true, notes: true, status: true, createdAt: true, source: true, totalAmount: true, paidAmount: true, paymentMethod: true, items: true },
    });
    return NextResponse.json({ pickup }, { status: 201 });
  } catch (error) {
    console.error("Walk-in order creation failed", error);
    return NextResponse.json({ error: "Unable to create this order." }, { status: 500 });
  }
}

export async function GET() {
  if (!(await hasAdminSession())) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  try {
    const pickups = await prisma.pickupRequest.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
      select: { id: true, orderNumber: true, customerName: true, phone: true, area: true, service: true, notes: true, status: true, createdAt: true, source: true, totalAmount: true, paidAmount: true, paymentMethod: true, items: true },
    });
    return NextResponse.json({ pickups });
  } catch (error) {
    console.error("Admin pickup list failed", error);
    return NextResponse.json({ error: "Unable to load orders." }, { status: 500 });
  }
}
