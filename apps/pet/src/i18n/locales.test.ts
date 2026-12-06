import { describe, expect, it } from "vitest";
import { isLocale, matchAcceptLanguage } from "./locales";

describe("locales", () => {
  it("matches a browser's preferred language", () => {
    expect(matchAcceptLanguage("zh-CN,zh;q=0.9,en;q=0.8")).toBe("zh-Hans");
    expect(matchAcceptLanguage("vi-VN")).toBe("vi");
    expect(matchAcceptLanguage("ja,en-US;q=0.5")).toBe("ja");
    expect(matchAcceptLanguage("en-US;q=0.4,ko-KR;q=0.9")).toBe("ko");
    expect(matchAcceptLanguage("en-AU,en;q=0.9")).toBe("en");
  });
  it("falls back when nothing matches", () => {
    expect(matchAcceptLanguage("fr-FR,de;q=0.8")).toBeNull();
    expect(matchAcceptLanguage("zh-TW")).toBeNull();
    expect(matchAcceptLanguage("zh-HK,ja;q=0.5")).toBe("ja");
    expect(matchAcceptLanguage("")).toBeNull();
    expect(matchAcceptLanguage(null)).toBeNull();
  });
  it("only accepts supported locales", () => {
    expect(isLocale("zh-Hans")).toBe(true);
    expect(isLocale("fr")).toBe(false);
    expect(isLocale(undefined)).toBe(false);
  });
});
