import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import ja from "../../messages/ja.json";
import ko from "../../messages/ko.json";
import vi from "../../messages/vi.json";
import zh from "../../messages/zh-Hans.json";

type Tree = { [k: string]: string | Tree };
const FILES: Record<string, Tree> = { en, "zh-Hans": zh, vi, ja, ko };

function flatten(tree: Tree, prefix = ""): Record<string, string> {
  return Object.fromEntries(Object.entries(tree).flatMap(([k, v]) => (typeof v === "string" ? [[`${prefix}${k}`, v]] : Object.entries(flatten(v, `${prefix}${k}.`)))));
}
// Argument names ({name}, {count, plural, …}) and rich-text tags (<strong>…</strong>).
const args = (m: string) => [...new Set([...m.matchAll(/\{\s*(\w+)\s*[,}]/g)].map((x) => x[1]))].sort();
const tags = (m: string) => [...new Set([...m.matchAll(/<(\w+)>/g)].map((x) => x[1]))].sort();
const english = flatten(en);

describe("translations (ADR 0015)", () => {
  for (const [locale, tree] of Object.entries(FILES)) {
    const messages = flatten(tree);
    it(`${locale} has exactly the English keys`, () => {
      expect(Object.keys(messages).sort()).toEqual(Object.keys(english).sort());
    });
    it(`${locale} keeps every placeholder and tag, and every message formats`, () => {
      const t = createTranslator({ locale, messages: tree, onError: (e) => { throw e; } });
      for (const [key, message] of Object.entries(messages)) {
        const source = english[key] ?? "";
        expect(args(message), `${locale} ${key}`).toEqual(args(source));
        expect(tags(message), `${locale} ${key}`).toEqual(tags(source));
        expect(message.trim(), `${locale} ${key} is empty`).not.toBe("");
        const values = Object.fromEntries([...args(message).map((a) => [a, 1]), ...tags(message).map((g) => [g, (c: string) => c])]);
        // @ts-expect-error -- keys are checked at runtime here, not against the English types
        expect(() => t.markup(key, values), `${locale} ${key}`).not.toThrow();
      }
    });
  }
});
