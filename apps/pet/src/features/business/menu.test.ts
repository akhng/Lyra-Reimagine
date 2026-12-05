import { describe, expect, it } from "vitest";
import { MENU_SECTIONS, menuFor } from "./menu";

describe("menuFor", () => {
  it("shows owners and managers everything", () => {
    expect(menuFor("owner")).toEqual(MENU_SECTIONS);
    expect(menuFor("manager")).toEqual(MENU_SECTIONS);
  });
  it("hides Manage Payments from the front desk", () => {
    expect(menuFor("receptionist")).not.toContain("payments");
    expect(menuFor("receptionist")).toContain("requests");
  });
  it("gives groomers only what their day needs", () => {
    expect(menuFor("groomer")).toEqual(["dashboard", "calendar", "messages", "shifts", "pets", "grooming"]);
  });
  it("treats an unknown role like the front desk, never like an owner", () => {
    expect(menuFor("someone")).not.toContain("payments");
  });
});
