import { NextResponse } from "next/server";
import { hasAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await hasAdminSession())) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const { id } = await context.params;
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid payment details." }, { status: 400 }); }
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid payment details." }, { status: 400 });
  const data = body as Record<string, unknown>;
  const amount = Number(data.amount);
  const method = typeof data.paymentMethod === "string" && ["CASH","UPI","CARD","BANK_TRANSFER"].includes(data.paymentMethod) ? data.paymentMethod : null;
  if (!Number.isFinite(amount) || amount <= 0 || !method) return NextResponse.json({ error: "Enter a valid payment amount and method." }, { status: 400 });
  try {
    const pickup = await prisma.$transaction(async tx => {
      const order = await tx.pickupRequest.findUnique({ where: { id }, select: { totalAmount: true, paidAmount: true } });
      if (!order) throw new Error("NOT_FOUND");
      const nextPaid = Number(order.paidAmount) + amount;
      if (nextPaid > Number(order.totalAmount)) throw new Error("OVERPAYMENT");
      return tx.pickupRequest.update({ where: { id }, data: { paidAmount: nextPaid, paymentMethod: method }, select: { id: true, paidAmount: true, totalAmount: true, paymentMethod: true } });
    });
    return NextResponse.json({ pickup });
  } catch (error) {
    if (error instanceof Error && error.message === "OVERPAYMENT") return NextResponse.json({ error: "Payment cannot exceed the remaining balance." }, { status: 400 });
    return NextResponse.json({ error: "Unable to record payment for this order." }, { status: 404 });
  }
}
