import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

const COOKIE_NAME = "roam_admin_session";
const DEFAULT_ADMIN_USER = process.env.ADMIN_USERNAME || "admin";
const DEFAULT_ADMIN_PASS = process.env.ADMIN_PASSWORD || "admin123";

function getSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.ADMIN_PASSWORD ||
    "roam-india-admin-secret-key"
  );
}

function signPayload(payloadB64: string): string {
  return crypto
    .createHmac("sha256", getSecret())
    .update(payloadB64)
    .digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyToken(token: string | undefined): {
  username: string;
  exp: number;
} | null {
  if (!token || !token.includes(".")) return null;
  const [payloadB64, sig] = token.split(".");
  if (!payloadB64 || !sig) return null;
  const expectedSig = signPayload(payloadB64);
  if (!safeEqual(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    ) as { username?: string; exp?: number };
    if (!parsed.username || !parsed.exp || Date.now() > parsed.exp) {
      return null;
    }
    return { username: parsed.username, exp: parsed.exp };
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const token = req.cookies.get(COOKIE_NAME)?.value;
  const session = verifyToken(token);
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 200 });
  }
  return NextResponse.json({
    authenticated: true,
    user: {
      uid: "admin-root",
      name: "Roam Admin",
      email: session.username,
      phone: "+91 80 4123 8890",
      city: "Bengaluru, KA",
      dlNumber: "ADMIN-VERIFIED",
      role: "admin",
      kycVerified: true,
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      username?: string;
      password?: string;
    };
    const username = (body.username || "").trim();
    const password = body.password || "";

    if (!username || !password) {
      return NextResponse.json(
        { ok: false, error: "Username and password are required." },
        { status: 400 }
      );
    }

    const userMatch = safeEqual(
      username.toLowerCase(),
      DEFAULT_ADMIN_USER.toLowerCase()
    );
    const passMatch = safeEqual(password, DEFAULT_ADMIN_PASS);

    if (!userMatch || !passMatch) {
      return NextResponse.json(
        { ok: false, error: "Invalid admin username or password." },
        { status: 401 }
      );
    }

    const exp = Date.now() + 1000 * 60 * 60 * 12; // 12 hours
    const payloadB64 = Buffer.from(
      JSON.stringify({ username: DEFAULT_ADMIN_USER, exp }),
      "utf8"
    ).toString("base64url");
    const token = `${payloadB64}.${signPayload(payloadB64)}`;

    const res = NextResponse.json({
      ok: true,
      user: {
        uid: "admin-root",
        name: "Roam Admin",
        email: DEFAULT_ADMIN_USER,
        phone: "+91 80 4123 8890",
        city: "Bengaluru, KA",
        dlNumber: "ADMIN-VERIFIED",
        role: "admin",
        kycVerified: true,
      },
    });

    res.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12,
    });

    return res;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request." },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
