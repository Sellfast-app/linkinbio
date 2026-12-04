import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL?.trim().replace(/\/+$/, "");

async function proxy(request: Request, storeId: string, method: "GET" | "PUT") {
  const token = (await cookies()).get("accessToken")?.value;
  if (!token) return NextResponse.json({ message: "Sign in to manage this profile" }, { status: 401 });
  if (!API_BASE) return NextResponse.json({ message: "API is not configured" }, { status: 503 });
  try {
    const upstream = await fetch(`${API_BASE}/api/linkinbio/${encodeURIComponent(storeId)}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, ...(method === "PUT" ? { "Content-Type": "application/json" } : {}) },
      ...(method === "PUT" ? { body: await request.text() } : {}),
      cache: "no-store",
    });
    const data = await upstream.json();
    return NextResponse.json(data, { status: upstream.status });
  } catch {
    return NextResponse.json({ message: "Unable to reach the profile service" }, { status: 502 });
  }
}

export async function GET(request: Request, context: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await context.params;
  return proxy(request, storeId, "GET");
}

export async function PUT(request: Request, context: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await context.params;
  return proxy(request, storeId, "PUT");
}
