import { describe, expect, it } from "vitest";
import { isMissingRelationError } from "./supabase-errors";

describe("isMissingRelationError", () => {
  it("recognizes missing table responses for the requested relation", () => {
    expect(
      isMissingRelationError(
        {
          code: "PGRST205",
          message: "Could not find the table 'public.variants' in the schema cache",
        },
        "variants",
      ),
    ).toBe(true);
  });

  it("does not suppress unrelated 404s or missing relations", () => {
    expect(isMissingRelationError({ status: 404, message: "Not Found" }, "carts")).toBe(false);
    expect(
      isMissingRelationError({ code: "42P01", message: "relation products missing" }, "carts"),
    ).toBe(false);
  });
});
