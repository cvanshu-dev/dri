import { NextResponse } from "next/server";
import { hasAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  if (!(await hasAdminSession())) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  try {
    const pickups = await prisma.pickupRequest.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
      select: { id: true, orderNumber: true, customerName: true, phone: true, area: true, service: true, notes: true, status: true, createdAt: true },
    });
    return NextResponse.json({ pickups });
  } catch (error) {
    console.error("Admin pickup list failed", error);
    return NextResponse.json({ error: "Unable to load orders." }, { status: 500 });
  }
}
