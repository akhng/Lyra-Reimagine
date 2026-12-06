/** Shared form helpers for server actions. */
export type FormState = { ok?: boolean; error?: string; fields?: Record<string, string>; id?: string } | undefined;


/** Text from a form field: trimmed, "" when missing. */
export const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

/** Empty string → null, for optional columns. */
export const orNull = (v: string) => (v === "" ? null : v);
