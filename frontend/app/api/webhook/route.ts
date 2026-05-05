import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:4000";

/**
 * Proxy incoming CI webhook POSTs to the Express backend.
 * The backend URL is kept server-side to avoid CORS issues.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.text();
    const headers: Record<string, string> = {
      "Content-Type": req.headers.get("content-type") ?? "application/json",
    };
    // Forward GitHub signature if present
    const sig = req.headers.get("x-hub-signature-256");
    if (sig) headers["x-hub-signature-256"] = sig;

    const upstream = await fetch(`${BACKEND_URL}/api/webhook`, {
      method: "POST",
      headers,
      body,
    });

    const data = await upstream.text();
    return new NextResponse(data, { status: upstream.status });
  } catch (err) {
    console.error("Webhook proxy error:", err);
    return NextResponse.json({ error: "Proxy error" }, { status: 502 });
  }
}
