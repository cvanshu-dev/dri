import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const orderNumber = searchParams.get("orderNumber")?.trim() ?? "";
  const phone = searchParams.get("phone")?.trim() ?? "";

  if (!/^DRI-[A-Z0-9]+$/.test(orderNumber) || !/^[+0-9()\s-]{8,20}$/.test(phone)) {
    return NextResponse.json({ error: "Enter a valid order reference and phone number." }, { status: 400 });
  }

  try {
    const order = await prisma.pickupRequest.findFirst({
      where: { orderNumber, phone },
      select: { orderNumber: true, service: true, status: true, createdAt: true, updatedAt: true },
    });
    if (!order) {
      return NextResponse.json({ error: "We couldn't find an order matching those details." }, { status: 404 });
    }
    return NextResponse.json({ order });
  } catch (error) {
    console.error("Order tracking lookup failed", error);
    return NextResponse.json({ error: "Tracking is temporarily unavailable." }, { status: 500 });
  }
}
