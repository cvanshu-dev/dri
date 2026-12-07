import { NextResponse } from "next/server";
import { hasAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { OrderStatus } from "@prisma/client";

const statuses = new Set(Object.values(OrderStatus));

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await hasAdminSession())) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const { id } = await context.params;
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  const status = body && typeof body === "object" && "status" in body && typeof body.status === "string" ? body.status : "";
  if (!statuses.has(status as OrderStatus)) return NextResponse.json({ error: "Invalid order status." }, { status: 400 });
  try {
    const pickup = await prisma.pickupRequest.update({ where: { id }, data: { status: status as OrderStatus }, select: { id: true, status: true } });
    return NextResponse.json({ pickup });
  } catch (error) {
    console.error("Admin pickup update failed", error);
    return NextResponse.json({ error: "Unable to update this order." }, { status: 404 });
  }
}
