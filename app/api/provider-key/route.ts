// app/api/provider-key/route.ts
import { cookies } from "next/headers";

const COOKIE_NAME = "nova_provider_api_key";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const apiKey = typeof body.apiKey === "string" ? body.apiKey.trim() : "";

    const cookieStore = await cookies();

    if (!apiKey) {
      cookieStore.delete(COOKIE_NAME);
      return Response.json({ ok: true, hasKey: false });
    }

    cookieStore.set(COOKIE_NAME, apiKey, {
      httpOnly: true,
      sameSite: "strict",
      path: "/",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 30, // 30 days
    });

    return Response.json({ ok: true, hasKey: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to save API key";
    return Response.json({ error: message }, { status: 500 });
  }
}

export async function GET() {
  const cookieStore = await cookies();
  const hasKey = Boolean(cookieStore.get(COOKIE_NAME)?.value);
  return Response.json({ hasKey });
}