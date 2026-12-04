import { NextResponse } from "next/server";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL?.trim().replace(/\/+$/, "");

export async function POST(request: Request) {
  if (!API_BASE) return NextResponse.json({ message: "API is not configured" }, { status: 503 });
  try {
    const { email, password, vendor_id } = await request.json();
    const upstream = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, ...(vendor_id ? { vendor_id } : {}) }),
      cache: "no-store",
    });
    const result = await upstream.json();
    const token = result?.data?.token;
    if (upstream.status === 409 && Array.isArray(result?.data?.memberships)) {
      return NextResponse.json({
        message: result.message || "Choose the vendor account to continue",
        memberships: result.data.memberships.map((membership: any) => ({
          vendorId: membership.vendor_id,
          roleName: membership.role_name,
          stores: Array.isArray(membership.stores) ? membership.stores.map((store: any) => ({ id: store.id, name: store.name })) : [],
        })),
      }, { status: 409 });
    }
    if (!upstream.ok || !token) {
      return NextResponse.json({ message: result?.message || "Sign in failed" }, { status: upstream.status || 401 });
    }
    const response = NextResponse.json({
      stores: Array.isArray(result.data.stores) ? result.data.stores.map((store: any) => ({ id: store.id, name: store.name })) : [],
    });
    response.cookies.set("accessToken", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch {
    return NextResponse.json({ message: "Unable to sign in right now" }, { status: 502 });
  }
}
