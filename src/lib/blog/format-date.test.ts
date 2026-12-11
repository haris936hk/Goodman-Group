import { describe, expect, it } from "vitest";

import { formatPublishedDate } from "./format-date";

describe("formatPublishedDate", () => {
  it("formats a valid ISO date in UTC", () => {
    expect(formatPublishedDate("2026-10-30T00:00:00.000Z")).toEqual({
      machineDate: "2026-10-30T00:00:00.000Z",
      label: "October 30, 2026",
    });
  });

  it("returns null for empty or invalid values", () => {
    expect(formatPublishedDate(null)).toBeNull();
    expect(formatPublishedDate(undefined)).toBeNull();
    expect(formatPublishedDate("")).toBeNull();
    expect(formatPublishedDate("not-a-date")).toBeNull();
  });
});
