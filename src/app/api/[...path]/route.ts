import type { NextRequest } from "next/server";

/**
 * Passes /api/… on to the server on Cloudflare (functions/, server/), so visitors only ever talk to the public address.
 * pages.dev does not open on some networks in Turkey; this request is made by the host, not by the visitor.
 */
const SERVER = process.env.RELAY_TO ?? "https://portfolio-zey.pages.dev";
const MAX_BODY = 4096;

export const dynamic = "force-dynamic";

const refuse = (status: number, error: string) => Response.json({ error }, { status, headers: { "cache-control": "no-store" } });

async function relay(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const path = (await params).path.join("/");
  if (!/^[a-z]+(\/[a-z]+)?$/.test(path)) return refuse(404, "There is no such address.");

  // the shared secret lets the server believe who the visitor is, for the limits per visitor; Vercel itself sets x-real-ip
  const headers: Record<string, string> = { "x-relay-key": process.env.RELAY_KEY ?? "", "x-relay-visitor": request.headers.get("x-real-ip") ?? "" };
  for (const name of ["origin", "content-type", "cookie"]) {
    const value = request.headers.get(name);
    if (value) headers[name] = value;
  }
  const body = request.method === "POST" ? await request.text() : undefined;
  if (body && body.length > MAX_BODY) return refuse(413, "That is too long.");

  try {
    const answer = await fetch(`${SERVER}/api/${path}`, { method: request.method, headers, body, redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(15_000) });
    const out = new Headers();
    for (const name of ["content-type", "cache-control", "x-content-type-options", "set-cookie"]) {
      const value = answer.headers.get(name);
      if (value) out.set(name, value);
    }
    return new Response(await answer.text(), { status: answer.status, headers: out });
  } catch (e) {
    console.error("relay", path, e);
    return refuse(502, "Something went wrong. Please try again in a moment.");
  }
}

export const GET = relay;
export const POST = relay;
