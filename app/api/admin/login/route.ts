import { NextResponse } from "next/server";
import { createAdminSession, adminCookieName, adminSessionSeconds } from "@/lib/admin-auth";
import { timingSafeEqual } from "node:crypto";

export async function POST(request: Request) {
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  const supplied = body && typeof body === "object" && "secret" in body && typeof body.secret === "string" ? body.secret : "";
  const expected = process.env.ADMIN_API_SECRET ?? "";
  if (expected.length < 32) return NextResponse.json({ error: "Admin access is not configured on this server." }, { status: 503 });
  const a = Buffer.from(supplied);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return NextResponse.json({ error: "Incorrect admin secret." }, { status: 401 });
  const response = NextResponse.json({ ok: true });
  response.cookies.set(adminCookieName, createAdminSession(), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict",
    path: "/", maxAge: adminSessionSeconds,
  });
  return response;
}
