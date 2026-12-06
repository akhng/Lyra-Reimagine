import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";

/**
 * Server messages are keys into `errors` (ADR 0015). Every key a schema, error
 * map or action uses must exist, or people would see the fallback message.
 */
const FEATURES = join(__dirname, "../features");
const sources = readdirSync(FEATURES, { recursive: true, encoding: "utf8" })
  .filter((f) => /(actions|schemas|service)\.ts$/.test(f) && !f.startsWith("portal") && !f.startsWith("auth"))
  .map((f) => readFileSync(join(FEATURES, f), "utf8"));
const patterns = [
  /\btx\("(\w+)"/g, // await tx("key")
  /\.(?:min|max|regex|refine|email|length)\([^"()]*"(\w+)"\)/g, // zod checks
  /\), "(\w+)"\)/g, // .refine((v) => …, "key")
  /message: "(\w+)"/g, // zod options and custom issues
  /const (?:CLASH|FORBIDDEN) = "(\w+)"/g,
];
// Values of the *_ERRORS maps (database code → key).
const mapped = (s: string) => [...s.matchAll(/_ERRORS[^=]*= \{([^}]*)\}/g)].flatMap((m) => [...(m[1] ?? "").matchAll(/: "(\w+)"/g)].map((v) => v[1] ?? ""));
const used = [...new Set(sources.flatMap((s) => [...patterns.flatMap((p) => [...s.matchAll(p)].map((m) => m[1] ?? "")), ...mapped(s)]))].filter((k) => /^[a-z][a-zA-Z0-9]+$/.test(k));

describe("server messages (ADR 0015)", () => {
  it("finds the keys", () => {
    expect(used.length).toBeGreaterThan(100);
  });
  it("has a message for every key", () => {
    const missing = used.filter((k) => !(k in en.errors));
    expect(missing).toEqual([]);
  });
});
