/**
 * Date and time styles shared by pages (ADR 0015). Pass them to next-intl's
 * formatter with the salon's time zone, e.g.
 * `format.dateTime(new Date(iso), { ...DATE_TIME, timeZone })`, so dates read
 * naturally in each language.
 */
export const DATE_TIME = { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" } as const;
export const DAY_TIME = { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" } as const;
export const WEEKDAY_DAY = { weekday: "short", day: "numeric", month: "short" } as const;
export const DAY_MONTH = { day: "numeric", month: "short" } as const;
export const DAY = { day: "numeric", month: "short", year: "numeric" } as const;
export const DAY_LONG = { day: "numeric", month: "long", year: "numeric" } as const;
