import { NextRequest, NextResponse } from "next/server";
import { createEntrySchema, dateFilterSchema } from "@/lib/validators";
import { getAuthSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { groupEntriesByDate } from "@/lib/entries";

export async function GET(request: NextRequest) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const date = request.nextUrl.searchParams.get("date");
  if (date && !dateFilterSchema.safeParse(date).success) {
    return NextResponse.json({ error: "Invalid date format. Use YYYY-MM-DD." }, { status: 400 });
  }

  let whereClause = {
    userId: session.user.id
  } as {
    userId: string;
    createdAt?: {
      gte: Date;
      lt: Date;
    };
  };

  if (date) {
    const dayStart = new Date(`${date}T00:00:00.000Z`);
    const dayEnd = new Date(dayStart);
    dayEnd.setUTCDate(dayEnd.getUTCDate() + 1);
    whereClause = {
      ...whereClause,
      createdAt: {
        gte: dayStart,
        lt: dayEnd
      }
    };
  }

  const entries = await db.diaryEntry.findMany({
    where: whereClause,
    include: {
      transcriptSegments: {
        orderBy: {
          startMs: "asc"
        }
      }
    },
    orderBy: {
      createdAt: "desc"
    }
  });

  const grouped = groupEntriesByDate(entries);
  return NextResponse.json({
    entries,
    grouped
  });
}

export async function POST(request: NextRequest) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = createEntrySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid request body",
        details: parsed.error.flatten()
      },
      { status: 400 }
    );
  }

  const { title, content, source, transcriptSegments } = parsed.data;
  const entry = await db.diaryEntry.create({
    data: {
      userId: session.user.id,
      title: title?.trim() || null,
      content,
      source,
      transcriptSegments:
        transcriptSegments && transcriptSegments.length > 0
          ? {
              create: transcriptSegments
            }
          : undefined
    },
    include: {
      transcriptSegments: true
    }
  });

  return NextResponse.json({ entry }, { status: 201 });
}
