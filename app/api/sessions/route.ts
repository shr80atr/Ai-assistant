import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q")?.trim() || "";

    const sessions = await prisma.chatSession.findMany({
      where: q
        ? {
            title: {
              contains: q,
            },
          }
        : undefined,
      orderBy: {
        updatedAt: "desc",
      },
      select: {
        id: true,
        title: true,
        model: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({ sessions });
  } catch (err) {
    console.error("GET /api/sessions error:", err);
    return NextResponse.json(
      { error: "Failed to load chat sessions" },
      { status: 500 }
    );
  }
}