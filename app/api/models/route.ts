import { cookies } from "next/headers";

const COOKIE_NAME = "nova_provider_api_key";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const cookieStore = await cookies();
    const cookieApiKey = cookieStore.get(COOKIE_NAME)?.value?.trim();

    const apiKey =
      cookieApiKey ||
      (typeof body.apiKey === "string" && body.apiKey.trim()) ||
      req.headers.get("x-api-key")?.trim() ||
      process.env.OPENAI_API_KEY?.trim();

    const rawBaseUrl =
      (typeof body.baseUrl === "string" && body.baseUrl.trim()) ||
      req.headers.get("x-base-url")?.trim() ||
      process.env.OPENAI_BASE_URL?.trim() ||
      "https://api.tars.chat";

    if (!apiKey) {
      return Response.json({ error: "API Key is required" }, { status: 400 });
    }

    const baseUrl = rawBaseUrl.replace(/\/+$/, "");
    const modelsUrl = baseUrl.endsWith("/v1")
      ? `${baseUrl}/models`
      : `${baseUrl}/v1/models`;

    const res = await fetch(modelsUrl, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
    });

    const data = await res.json();
    if (!res.ok) {
      return Response.json(
        { error: data?.error?.message || "Failed to fetch models" },
        { status: res.status }
      );
    }

    const models: string[] = Array.isArray(data?.data)
      ? data.data
          .map((m: { id?: string }) => m.id)
          .filter(
            (id: unknown): id is string => typeof id === "string" && id.length > 0
          )
      : [];

    return Response.json({ models });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to fetch models";
    return Response.json({ error: message }, { status: 500 });
  }
}