import { convertToModelMessages, streamText, type UIMessage } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { prisma } from "@/lib/prisma";

const apiKey = process.env.OPENAI_API_KEY;
const baseURL = process.env.OPENAI_BASE_URL || "https://api.tars.chat/v1";

const tars = createOpenAI({
  apiKey,
  baseURL,
});

function extractTextFromUIMessage(msg: UIMessage): string {
  return (msg.parts || [])
    .filter((p): p is { type: "text"; text: string } => p.type === "text")
    .map((p) => p.text)
    .join("");
}

export async function POST(req: Request) {
  try {
    if (!apiKey) {
      return new Response("OPENAI_API_KEY is missing in environment variables.", {
        status: 500,
      });
    }

    const body = await req.json();
    const {
      messages = [],
      model = "gpt-6.2-astra",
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
      model: tars.chat(model),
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
      onError: (error) => {
        console.error("Tars Stream Error:", error);
        return error instanceof Error ? error.message : String(error);
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown server error";
    console.error("Tars API Error:", err);
    return new Response(message, { status: 500 });
  }
}