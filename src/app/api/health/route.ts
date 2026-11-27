import { NextResponse } from "next/server";

export async function GET() {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "roam-1b5ac";
  const firebaseEnvConfigured = Boolean(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
      process.env.NEXT_PUBLIC_FIREBASE_APP_ID
  );

  return NextResponse.json({
    status: "ok",
    service: "roam-india-api",
    projectId,
    firebaseEnvConfigured,
    timestamp: new Date().toISOString(),
  });
}
