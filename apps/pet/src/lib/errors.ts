import "server-only";
import { getTranslations } from "next-intl/server";

// Keys are chosen at run time (from schemas, maps and database codes), so this takes a loose view of the translator.
type Loose = { (key: string, values?: Record<string, string | number>): string; has(key: string): boolean };
const errorsT = async () => (await getTranslations("errors")) as unknown as Loose;

/**
 * A server message in the person's language (ADR 0015). Server actions,
 * schemas and error maps hold keys into the `errors` messages; anything else
 * (such as a database code with no message) falls back to `fallback`.
 */
export async function tx(key: string | null | undefined, fallback = "saveFailed", values?: Record<string, string | number>): Promise<string> {
  const t = await errorsT();
  return key && t.has(key) ? t(key, values) : t(fallback);
}

/** Zod issues as field messages in the person's language: each issue's message is a key into `errors`. */
export async function fieldText(issues: Array<{ path: PropertyKey[]; message: string; params?: unknown }>): Promise<Record<string, string>> {
  const t = await errorsT();
  return Object.fromEntries(
    issues.map((i) => {
      // Some checks carry values for their message (e.g. a number limit), passed as issue params.
      const values = (i.params && typeof i.params === "object" ? i.params : undefined) as Record<string, string | number> | undefined;
      return [String(i.path[0]), t.has(i.message) ? t(i.message, values) : t("checkField")];
    }),
  );
}
