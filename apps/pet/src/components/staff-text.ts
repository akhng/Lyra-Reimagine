import type { useTranslations } from "next-intl";

type StaffT = ReturnType<typeof useTranslations<"staff">>;
type SchedT = ReturnType<typeof useTranslations<"sched">>;
const ROLES = ["owner", "manager", "receptionist", "groomer"] as const;
const STATUSES = ["booked", "confirmed", "checked_in", "in_progress", "completed", "cancelled", "no_show"] as const;

/** A team role ("Front desk", "前台"…), or the raw value for one we don't know. */
export const roleText = (t: StaffT, role: string) => ((ROLES as readonly string[]).includes(role) ? t(`roles.${role as (typeof ROLES)[number]}`) : role);

/** An appointment status in the reader's language. */
export const apptStatusText = (t: StaffT, status: string) => ((STATUSES as readonly string[]).includes(status) ? t(`apptStatus.${status as (typeof STATUSES)[number]}`) : status);

/** A status as it reads mid-sentence ("Mark completed", "标记为已完成"). */
export const markText = (t: SchedT, status: string) => t("markAs", { status: (STATUSES as readonly string[]).includes(status) ? t(`statusLower.${status as (typeof STATUSES)[number]}`) : status });

/** The lower-case status alone, for sentences that put it at the end. */
export const statusLowerText = (t: SchedT, status: string) => ((STATUSES as readonly string[]).includes(status) ? t(`statusLower.${status as (typeof STATUSES)[number]}`) : status);
