import { cookies } from "next/headers";
import { convertToModelMessages, streamText, type UIMessage } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { prisma } from "@/lib/prisma";

const PROVIDER_KEY_COOKIE = "nova_provider_api_key";
const DEFAULT_BASE_URL =
  process.env.OPENAI_BASE_URL || "https://1xai.ir/v1";

function normalizeBaseUrl(rawUrl: string | null | undefined): string {
  const trimmed = (rawUrl || DEFAULT_BASE_URL).trim().replace(/\/+$/, "");
  return trimmed || DEFAULT_BASE_URL;
}

function extractTextFromUIMessage(msg: UIMessage): string {
  return (msg.parts || [])
    .filter((p): p is { type: "text"; text: string } => p.type === "text")
    .map((p) => p.text)
    .join("");
}

export async function POST(req: Request) {
  try {
    const cookieStore = await cookies();
    const cookieApiKey = cookieStore.get(PROVIDER_KEY_COOKIE)?.value?.trim();
    const headerBaseUrl = req.headers.get("x-base-url")?.trim();

    const apiKey = cookieApiKey || process.env.OPENAI_API_KEY?.trim();
    const baseURL = normalizeBaseUrl(headerBaseUrl);

    if (!apiKey) {
      return new Response(
        "API Key is missing. Save it in Assistant Settings or set OPENAI_API_KEY in .env.",
        { status: 400 }
      );
    }

    const provider = createOpenAI({
      apiKey,
      baseURL,
    });

    const body = await req.json();
    const {
      messages = [],
      model = "gpt-5.5",
      system = "You are a helpful assistant.",
      sessionId,
    }: {
      messages: UIMessage[];
      model?: string;
      system?: string;
      sessionId?: string | null;
    } = body;

    const lastMessage = messages[messages.length - 1];
    const lastUserText =
      lastMessage?.role === "user" ? extractTextFromUIMessage(lastMessage) : "";

    let activeSessionId = sessionId ?? null;

    if (!activeSessionId) {
      const created = await prisma.chatSession.create({
        data: {
          title: lastUserText ? lastUserText.slice(0, 40) : "New Chat",
          model,
          systemPrompt: system,
        },
      });
      activeSessionId = created.id;
    } else {
      await prisma.chatSession.upsert({
        where: { id: activeSessionId },
        update: { model, systemPrompt: system },
        create: {
          id: activeSessionId,
          title: lastUserText ? lastUserText.slice(0, 40) : "New Chat",
          model,
          systemPrompt: system,
        },
      });
    }

    if (lastUserText) {
      await prisma.chatMessage.create({
        data: {
          sessionId: activeSessionId,
          role: "user",
          content: lastUserText,
        },
      });
    }

    const result = streamText({
      model: provider.chat(model),
      system,
      messages: await convertToModelMessages(messages),
      onFinish: async ({ text }) => {
        if (text && activeSessionId) {
          await prisma.chatMessage.create({
            data: {
              sessionId: activeSessionId,
              role: "assistant",
              content: text,
            },
          });
        }
      },
    });

    return result.toUIMessageStreamResponse({
      headers: {
        "X-Chat-Session-Id": activeSessionId,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown server error";
    console.error("POST /api/chat error:", err);
    return new Response(message, { status: 500 });
  }
}