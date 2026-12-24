import { describe, expect, it } from "vitest";
import { getDemoProfile } from "./demo";

describe("getDemoProfile", () => {
  it("is a complete profile marked as demo data", () => {
    const profile = getDemoProfile();
    expect(profile.meta.source).toBe("demo");
    expect(profile.languages.length).toBeGreaterThan(2);
    expect(profile.topRepos).toHaveLength(6);
    expect(profile.activity.length).toBeGreaterThan(5);
    // The fork in the sample data must not count as an own repository.
    expect(profile.stats.forkedRepos).toBe(1);
  });

  it("is the same on every call, so pages render deterministically", () => {
    expect(getDemoProfile()).toEqual(getDemoProfile());
  });
});
