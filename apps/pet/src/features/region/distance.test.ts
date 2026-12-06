import { describe, expect, it } from "vitest";
import { distanceKm, FAR_KM, isFar, nearestFirst, roundKm } from "./distance";

const richmond = { lat: -37.819, lng: 145.001 };
const carlton = { lat: -37.801, lng: 144.966 };
const geelong = { lat: -38.149, lng: 144.361 };

describe("salon distance (ADR 0016)", () => {
  it("measures straight-line kilometres between postcode points", () => {
    expect(distanceKm(richmond, carlton)).toBeGreaterThan(3);
    expect(distanceKm(richmond, carlton)).toBeLessThan(5);
    expect(distanceKm(richmond, geelong)).toBeGreaterThan(60);
    expect(distanceKm(richmond, richmond)).toBe(0);
  });
  it("calls more than 10 km far, and never an unknown distance", () => {
    expect(FAR_KM).toBe(10);
    expect(isFar(10)).toBe(false);
    expect(isFar(10.4)).toBe(true);
    expect(isFar(null)).toBe(false);
    expect(roundKm(0.2)).toBe(1);
    expect(roundKm(3.6)).toBe(4);
  });
  it("puts the nearest first and unknown distances last", () => {
    expect(nearestFirst([{ km: null, n: "a" }, { km: 40, n: "b" }, { km: 3, n: "c" }]).map((x) => x.n)).toEqual(["c", "b", "a"]);
  });
});
