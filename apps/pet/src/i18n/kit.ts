import type { createFormatter } from "next-intl";
import { DATE_TIME } from "./dates";

/**
 * What text templates (notifications, emails) need to write in the reader's
 * language: a translator for one namespace, a date-time formatter and a list
 * formatter. Pure and client-safe, so the same templates serve pages,
 * components and the email sender.
 */
export type Tr = (key: string, values?: Record<string, string | number>) => string;
export type TextKit = { t: Tr; when: (iso: string | null | undefined, timeZone?: string) => string | null; list: (items: string[]) => string };
type Format = Pick<ReturnType<typeof createFormatter>, "dateTime" | "list">;

// next-intl's translators are typed per key; templates pick keys at run time (by notification kind), so they take a loose view.
export function textKit(t: (key: never, values?: never) => string, format: Format): TextKit {
  return {
    t: t as unknown as Tr,
    when: (iso, timeZone = "Australia/Melbourne") => (iso ? format.dateTime(new Date(iso), { ...DATE_TIME, timeZone }) : null),
    list: (items) => format.list(items, { type: "unit", style: "short" }),
  };
}
