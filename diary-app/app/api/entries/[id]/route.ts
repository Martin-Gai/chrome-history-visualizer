import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { updateEntrySchema } from "@/lib/validators";

type RouteContext = {
  params: { id: string } | Promise<{ id: string }>;
};

export async function GET(_: NextRequest, context: RouteContext) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;

  const entry = await db.diaryEntry.findFirst({
    where: {
      id,
      userId: session.user.id
    },
    include: {
      transcriptSegments: {
        orderBy: {
          startMs: "asc"
        }
      }
    }
  });

  if (!entry) {
    return NextResponse.json({ error: "Entry not found" }, { status: 404 });
  }

  return NextResponse.json({ entry });
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;

  try {
    const existingEntry = await db.diaryEntry.findFirst({
      where: {
        id,
        userId: session.user.id
      }
    });

    if (!existingEntry) {
      return NextResponse.json({ error: "Entry not found" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = updateEntrySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid request body",
          details: parsed.error.flatten()
        },
        { status: 400 }
      );
    }

    const entry = await db.diaryEntry.update({
      where: {
        id
      },
      data: {
        title: parsed.data.title === undefined ? undefined : parsed.data.title.trim() || null,
        content: parsed.data.content
      },
      include: {
        transcriptSegments: true
      }
    });

    return NextResponse.json({ entry });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Update entry failed",
        detail: error instanceof Error ? error.message : "Unknown server error"
      },
      { status: 500 }
    );
  }
}
