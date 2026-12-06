import { createFormatter, createTranslator } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import en from "../../../messages/en.json";
import zh from "../../../messages/zh-Hans.json";

let messages: typeof en = en;
let locale = "en";
vi.mock("next-intl/server", () => ({
  getTranslations: async (namespace: "account") => createTranslator({ locale, messages, namespace }),
  getFormatter: async () => createFormatter({ locale }),
}));

const { deletionBlocker } = await import("./blocker");
const summary = (soleOwnerOf: string[]) => ({ soleOwnerOf, staffOf: 0, cancels: 0, staying: [] });

describe("deletion blocker (ADR 0009)", () => {
  it("blocks only the sole owner of a business, naming every business", async () => {
    expect(await deletionBlocker(summary([]))).toBeNull();
    expect(await deletionBlocker(summary(["Paws"]))).toMatch(/only owner of Paws\./);
    expect(await deletionBlocker(summary(["Neat", "Paws"]))).toMatch(/only owner of Neat and Paws\./);
  });

  it("speaks the person's language", async () => {
    messages = zh;
    locale = "zh-Hans";
    expect(await deletionBlocker(summary(["Neat", "Paws"]))).toMatch(/Neat和Paws/);
  });
});
