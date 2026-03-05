import { describe, expect, it } from "vitest";
import { createEntrySchema, dateFilterSchema } from "@/lib/validators";

describe("createEntrySchema", () => {
  it("accepts valid entry payload", () => {
    const result = createEntrySchema.safeParse({
      title: "Daily note",
      content: "Today I learned something new.",
      source: "typed",
      transcriptSegments: []
    });
    expect(result.success).toBe(true);
  });

  it("rejects empty content", () => {
    const result = createEntrySchema.safeParse({
      title: "x",
      content: "",
      source: "typed"
    });
    expect(result.success).toBe(false);
  });
});

describe("dateFilterSchema", () => {
  it("accepts YYYY-MM-DD", () => {
    expect(dateFilterSchema.safeParse("2026-03-05").success).toBe(true);
  });

  it("rejects non-standard date", () => {
    expect(dateFilterSchema.safeParse("03/05/2026").success).toBe(false);
  });
});
