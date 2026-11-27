import { NextRequest, NextResponse } from "next/server";

const DEFAULT_PROJECT_ID =
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "roam-1b5ac";

type FirestoreValue =
  | { stringValue: string }
  | { integerValue: string }
  | { doubleValue: number }
  | { booleanValue: boolean }
  | { nullValue: null }
  | { mapValue: { fields?: Record<string, FirestoreValue> } }
  | { arrayValue: { values?: FirestoreValue[] } };

function decodeFirestoreValue(val: FirestoreValue): unknown {
  if ("stringValue" in val) return val.stringValue;
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return Number(val.doubleValue);
  if ("booleanValue" in val) return val.booleanValue;
  if ("nullValue" in val) return null;
  if ("arrayValue" in val) {
    return (val.arrayValue.values || []).map(decodeFirestoreValue);
  }
  if ("mapValue" in val) {
    const out: Record<string, unknown> = {};
    const fields = val.mapValue.fields || {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = decodeFirestoreValue(v);
    }
    return out;
  }
  return null;
}

function encodeFirestoreValue(val: unknown): FirestoreValue {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === "boolean") return { booleanValue: val };
  if (typeof val === "number") {
    return Number.isInteger(val)
      ? { integerValue: String(val) }
      : { doubleValue: val };
  }
  if (typeof val === "string") return { stringValue: val };
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map(encodeFirestoreValue) } };
  }
  if (typeof val === "object") {
    const fields: Record<string, FirestoreValue> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) {
        fields[k] = encodeFirestoreValue(v);
      }
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

function decodeDoc(docObj: {
  name?: string;
  fields?: Record<string, FirestoreValue>;
}): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (docObj.name) {
    const parts = docObj.name.split("/");
    out.id = parts[parts.length - 1];
  }
  const fields = docObj.fields || {};
  for (const [k, v] of Object.entries(fields)) {
    out[k] = decodeFirestoreValue(v);
  }
  return out;
}

function firestoreBase(projectId: string) {
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/(default)/documents`;
}

async function fetchCollection(
  projectId: string,
  collectionName: string,
  apiKey?: string
): Promise<{
  items: Record<string, unknown>[];
  error?: string;
}> {
  const cleanKey =
    apiKey && !apiKey.toLowerCase().startsWith("your_") ? apiKey : undefined;
  const keyParam = cleanKey ? `?key=${encodeURIComponent(cleanKey)}` : "";
  const url = `${firestoreBase(projectId)}/${collectionName}${keyParam}`;
  try {
    const res = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      const message =
        body?.error?.message || `Firestore HTTP ${res.status} on ${collectionName}`;
      return { items: [], error: message };
    }
    const json = (await res.json()) as {
      documents?: Array<{
        name?: string;
        fields?: Record<string, FirestoreValue>;
      }>;
    };
    return {
      items: (json.documents || []).map(decodeDoc),
    };
  } catch (err) {
    return {
      items: [],
      error: err instanceof Error ? err.message : "Network error",
    };
  }
}

export async function GET(req: NextRequest) {
  const projectId =
    req.nextUrl.searchParams.get("projectId") || DEFAULT_PROJECT_ID;
  const apiKey =
    req.headers.get("x-firebase-api-key") ||
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    undefined;

  const [vehiclesRes, bookingsRes, customersRes, paymentsRes, branchesRes, settingsRes] =
    await Promise.all([
      fetchCollection(projectId, "vehicles", apiKey),
      fetchCollection(projectId, "bookings", apiKey),
      fetchCollection(projectId, "customers", apiKey),
      fetchCollection(projectId, "payments", apiKey),
      fetchCollection(projectId, "branches", apiKey),
      fetchCollection(projectId, "settings", apiKey),
    ]);

  const errors = [
    vehiclesRes.error,
    bookingsRes.error,
    customersRes.error,
    paymentsRes.error,
    branchesRes.error,
  ].filter(Boolean);

  if (errors.length === 5) {
    return NextResponse.json(
      {
        connected: false,
        projectId,
        error: errors[0],
        data: {
          vehicles: [],
          bookings: [],
          customers: [],
          payments: [],
          branches: [],
          settings: null,
        },
      },
      { status: 200 }
    );
  }

  const globalSettings =
    settingsRes.items.find((s) => s.id === "global") || null;

  return NextResponse.json({
    connected: true,
    projectId,
    error: errors[0] || null,
    data: {
      vehicles: vehiclesRes.items,
      bookings: bookingsRes.items,
      customers: customersRes.items,
      payments: paymentsRes.items,
      branches: branchesRes.items,
      settings: globalSettings,
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      projectId?: string;
      apiKey?: string;
      collection: string;
      docId: string;
      method?: "SET" | "DELETE";
      payload?: Record<string, unknown>;
    };

    const projectId = body.projectId || DEFAULT_PROJECT_ID;
    const apiKey =
      body.apiKey || process.env.NEXT_PUBLIC_FIREBASE_API_KEY || undefined;
    const keyParam = apiKey ? `?key=${encodeURIComponent(apiKey)}` : "";
    const docUrl = `${firestoreBase(projectId)}/${encodeURIComponent(
      body.collection
    )}/${encodeURIComponent(body.docId)}${keyParam}`;

    if (body.method === "DELETE") {
      const delRes = await fetch(docUrl, { method: "DELETE" });
      if (!delRes.ok) {
        const errJson = await delRes.json().catch(() => ({}));
        return NextResponse.json(
          { ok: false, error: errJson?.error?.message || `HTTP ${delRes.status}` },
          { status: delRes.status }
        );
      }
      return NextResponse.json({ ok: true });
    }

    const encoded = encodeFirestoreValue(body.payload || {});
    const fields =
      "mapValue" in encoded ? encoded.mapValue.fields || {} : {};

    const patchRes = await fetch(docUrl, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fields }),
    });

    if (!patchRes.ok) {
      const errJson = await patchRes.json().catch(() => ({}));
      return NextResponse.json(
        { ok: false, error: errJson?.error?.message || `HTTP ${patchRes.status}` },
        { status: patchRes.status }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Bad request" },
      { status: 400 }
    );
  }
}
