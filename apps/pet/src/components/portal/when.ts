import { getFormatter, getTranslations } from "next-intl/server";
import type { MyRequest } from "@/features/portal/queries";
import { DATE_TIME, WEEKDAY_DAY } from "@/i18n/dates";

/** How a request's timing reads to a pet owner, in the salon's time zone and the owner's language. */
export async function requestWhen(r: Pick<MyRequest, "appointmentStart" | "preferredStart" | "windows" | "timezone">): Promise<string> {
  const [t, format] = await Promise.all([getTranslations("portal"), getFormatter()]);
  const at = (iso: string) => format.dateTime(new Date(iso), { ...DATE_TIME, timeZone: r.timezone });
  if (r.appointmentStart) return at(r.appointmentStart);
  if (r.preferredStart) return t("when.askedFor", { when: at(r.preferredStart) });
  const days = r.windows.map((w) => t("when.dayPart", { day: format.dateTime(new Date(`${w.date}T00:00:00Z`), { ...WEEKDAY_DAY, timeZone: "UTC" }), part: t(`part.${w.part}`) }));
  return t("when.flexible", { days: format.list(days) });
}
