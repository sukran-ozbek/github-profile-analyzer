import { describe, expect, it } from "vitest";
import { isValidUsername, normalizeUsername } from "./username";

describe("isValidUsername", () => {
  it.each(["octocat", "a", "sukran-ozbek", "A1-b2-C3", "x".repeat(39)])("accepts %s", (name) => {
    expect(isValidUsername(name)).toBe(true);
  });

  it.each(["", "-start", "end-", "double--hyphen", "x".repeat(40), "with space", "dot.name", "../etc", "a/b", "ü"])(
    "rejects %j",
    (name) => {
      expect(isValidUsername(name)).toBe(false);
    },
  );
});

describe("normalizeUsername", () => {
  it.each([
    ["  octocat ", "octocat"],
    ["@octocat", "octocat"],
    ["https://github.com/octocat", "octocat"],
    ["github.com/octocat/hello-world", "octocat"],
    ["https://www.github.com/octocat?tab=repositories", "octocat"],
  ])("%j → %j", (input, expected) => {
    expect(normalizeUsername(input)).toBe(expected);
  });
});
