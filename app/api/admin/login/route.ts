import { NextResponse } from "next/server";
import { scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { createAdminSession, adminCookieName, adminSessionSeconds } from "@/lib/admin-auth";

const scryptAsync = promisify(scrypt);

async function verifyPassword(password: string, stored: string) {
  const [salt, expectedHex, extra] = stored.split(":");
  if (!salt || !expectedHex || extra !== undefined || !/^[a-f0-9]{128}$/i.test(expectedHex)) return false;
  try {
    const actual = (await scryptAsync(password, salt, 64)) as Buffer;
    const expected = Buffer.from(expectedHex, "hex");
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const data = body && typeof body === "object" && !Array.isArray(body) ? body as Record<string, unknown> : {};
  const email = typeof data.email === "string" ? data.email.trim().toLowerCase() : "";
  const password = typeof data.password === "string" ? data.password : "";
  const expectedEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase() ?? "";
  const passwordHash = process.env.ADMIN_PASSWORD_HASH ?? "";

  if (!expectedEmail || !passwordHash) {
    return NextResponse.json({ error: "Admin email and password hash are not configured on this server." }, { status: 503 });
  }

  const emailMatches = Buffer.from(email).length === Buffer.from(expectedEmail).length &&
    timingSafeEqual(Buffer.from(email), Buffer.from(expectedEmail));
  const passwordMatches = await verifyPassword(password, passwordHash);

  if (!emailMatches || !passwordMatches) {
    return NextResponse.json({ error: "Incorrect email or password." }, { status: 401 });
  }

  let session: string;
  try {
    session = createAdminSession();
  } catch {
    return NextResponse.json({ error: "Admin session signing is not configured." }, { status: 503 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(adminCookieName, session, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: adminSessionSeconds,
  });
  return response;
}
