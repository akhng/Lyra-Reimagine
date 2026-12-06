import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { findPlace, locationPoint, nearestPlace, searchPlaces } = await import("./places");

describe("Australian places (ADR 0016)", () => {
  it("finds a suburb by name and postcode", () => {
    expect(findPlace("3121", "richmond")).toMatchObject({ suburb: "Richmond", state: "VIC" });
    expect(findPlace("9999", "Nowhere")).toBeNull();
  });
  it("suggests by postcode or suburb as people type", () => {
    expect(searchPlaces("3121").every((p) => p.postcode === "3121")).toBe(true);
    expect(searchPlaces("Richm").map((p) => p.suburb)).toContain("Richmond");
    expect(searchPlaces("r")).toEqual([]);
  });
  it("places a salon by its suburb, or by its postcode when the suburb isn't matched", () => {
    expect(locationPoint("3053", "Carlton")).not.toBeNull();
    expect(locationPoint("3053", "Studio Lane")).not.toBeNull();
    expect(locationPoint(null, "Carlton")).toBeNull();
  });
  it("turns a phone's reading into the nearest suburb, only inside Australia", () => {
    expect(nearestPlace({ lat: -37.8195, lng: 145.0015 })?.postcode).toBe("3121");
    expect(nearestPlace({ lat: 51.5, lng: -0.12 })).toBeNull();
  });
});
