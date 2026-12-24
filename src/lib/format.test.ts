import { describe, expect, it } from "vitest";
import { formatCount, formatDate, formatJoined, formatRelative } from "./format";

const NOW = new Date("2026-12-24T12:00:00Z");

describe("formatCount", () => {
  it.each([
    [0, "0"],
    [950, "950"],
    [1234, "1.2K"],
    [15300, "15.3K"],
    [2_500_000, "2.5M"],
  ])("%d → %s", (value, expected) => {
    expect(formatCount(value)).toBe(expected);
  });
});

describe("formatRelative", () => {
  it.each([
    ["2026-12-24T11:59:50Z", "just now"],
    ["2026-12-24T11:58:00Z", "2 minutes ago"],
    ["2026-12-24T09:00:00Z", "3 hours ago"],
    ["2026-12-23T12:00:00Z", "yesterday"],
    ["2026-12-10T12:00:00Z", "2 weeks ago"],
    ["2026-12-24T12:12:00Z", "in 12 minutes"],
    ["2024-12-24T12:00:00Z", "2 years ago"],
  ])("%s → %s", (iso, expected) => {
    expect(formatRelative(iso, NOW)).toBe(expected);
  });
});

describe("formatDate", () => {
  it("formats in UTC so server and browser agree", () => {
    expect(formatDate("2026-12-31T23:30:00Z")).toBe("Dec 31, 2026");
    expect(formatJoined("2019-03-14T09:20:00Z")).toBe("Joined March 2019");
  });
});
