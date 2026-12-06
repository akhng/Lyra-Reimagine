/**
 * Friendly, pet-oriented notification text (ADR 0003). Pure: the database
 * stores a kind and a small payload; the wording lives in the messages
 * (`ntext`, ADR 0015) and is rendered in the reader's language when shown,
 * so it can change without touching stored rows.
 */
import type { TextKit } from "../../i18n/kit";

export type NotificationData = { key?: string; points?: number; count?: number; rating?: number; requestId?: string; businessName?: string; businessSlug?: string; timezone?: string; petName?: string; startsAt?: string | null; groomerName?: string | null; appointmentId?: string | null; services?: string[]; conversationId?: string; customerName?: string; refund?: boolean; memberName?: string; role?: string };
export type Rendered = { title: string; body: string; mascot: "coco" | "mochi" | "biscuit" | "luna"; mood: "happy" | "excited" | "curious" | "proud" | "sleepy" };

const ROLES = ["owner", "manager", "groomer", "receptionist"] as const;
const ACHIEVEMENTS = ["first_10", "completed_100", "happy_pets_50", "loyalty_hero", "online_star", "history_keeper", "five_star"] as const;

/** Notification text in the reader's language (the kit carries their translator, `ntext` namespace, and formatter). */
export function renderNotification(kind: string, d: NotificationData, k: TextKit): Rendered {
  const { t } = k;
  const pet = d.petName ?? t("yourPet");
  const at = k.when(d.startsAt, d.timezone);
  const salon = d.businessName ?? t("theSalon");
  const services = (d.services ?? []).length ? k.list(d.services ?? []) : t("aGroom");
  const dot = (...parts: (string | null)[]) => parts.filter(Boolean).join(" · ");
  switch (kind) {
    case "request_new":
      return { title: t("newTitle", { pet }), body: dot(services, at && t("askedFor", { at })), mascot: "luna", mood: "curious" };
    case "request_open":
      return { title: t("openTitle", { pet }), body: `${dot(services, at)} ${t("openBody")}`, mascot: "biscuit", mood: "excited" };
    case "request_assigned":
      return { title: t("assignedTitle", { pet }), body: dot(t("assignedBody"), at), mascot: "biscuit", mood: "curious" };
    case "request_accepted":
      return { title: t("acceptedTitle", { pet, groomer: d.groomerName ?? t("aGroomer") }), body: dot(at, t("acceptedBody")), mascot: "coco", mood: "happy" };
    case "request_unclaimed":
      return { title: t("unclaimedTitle", { pet }), body: t("unclaimedBody"), mascot: "luna", mood: "sleepy" };
    case "request_cancelled":
      return { title: t("cancelledTitle", { pet }), body: t("cancelledBody"), mascot: "mochi", mood: "sleepy" };
    case "request_confirmed":
      return { title: d.groomerName ? t("confirmedTitleBy", { pet, groomer: d.groomerName }) : t("confirmedTitle", { pet }), body: dot(salon, at), mascot: "coco", mood: "excited" };
    case "request_rejected":
      return { title: t("rejectedTitle", { pet, salon }), body: t("rejectedBody"), mascot: "luna", mood: "sleepy" };
    case "request_expired":
      return { title: t("expiredTitle", { pet }), body: t("expiredBody", { salon }), mascot: "luna", mood: "sleepy" };
    case "invitation_accepted": {
      const role = ROLES.find((r) => r === d.role);
      return { title: t("joinedTitle", { name: d.memberName ?? t("someone") }), body: role ? t("joinedBodyAs", { role: t(`role.${role}`) }) : t("joinedBody"), mascot: "coco", mood: "happy" };
    }
    case "business_closed":
      return { title: t("closedTitle", { salon }), body: t(d.refund ? "closedBodyRefund" : "closedBody", { pet }), mascot: "luna", mood: "sleepy" };
    case "request_cancelled_by_salon":
      return { title: t("salonCancelledTitle", { pet, salon }), body: t("salonCancelledBody"), mascot: "mochi", mood: "sleepy" };
    case "grooming_started":
      return { title: t("startedTitle", { pet }), body: t("startedBody", { salon }), mascot: "mochi", mood: "happy" };
    case "grooming_completed":
      return { title: t("completedTitle", { pet }), body: t("completedBody", { salon }), mascot: "coco", mood: "proud" };
    case "appointment_reminder":
      return { title: at ? t("reminderTitle", { pet, at }) : t("reminderTitleSoon", { pet }), body: t("reminderBody", { salon }), mascot: "biscuit", mood: "happy" };
    case "points_earned":
      return { title: t("pointsTitle", { points: d.points ?? 0 }), body: t("pointsBody", { pet, salon }), mascot: "biscuit", mood: "excited" };
    case "birthday":
      return { title: t("birthdayTitle", { pet }), body: t("birthdayBody", { salon, points: d.points ?? 0 }), mascot: "mochi", mood: "excited" };
    case "achievement": {
      if (d.petName) return { title: d.count === 1 ? t("firstGroom", { pet }) : t("milestoneTitle", { pet, count: d.count ?? 0 }), body: t("milestoneBody", { salon }), mascot: "luna", mood: "proud" };
      const key = ACHIEVEMENTS.find((a) => a === d.key);
      return { title: t("achievementTitle"), body: key ? t(`achievement.${key}`) : t("achievementDefault"), mascot: "coco", mood: "proud" };
    }
    case "review_new":
      return { title: t("reviewTitle", { rating: d.rating ?? 0 }), body: t("reviewBody", { pet }), mascot: "coco", mood: "happy" };
    case "message_new":
      return { title: t("messageFrom", { name: d.customerName ?? salon }), body: t("messageBody"), mascot: d.customerName ? "luna" : "mochi", mood: d.customerName ? "curious" : "happy" };
    case "message_reported":
      return { title: t("reportedTitle"), body: t("reportedBody", { name: d.customerName ?? t("aCustomer") }), mascot: "luna", mood: "curious" };
    default:
      return { title: t("update"), body: salon, mascot: "coco", mood: "happy" };
  }
}

/** Where a notification leads. */
export function notificationHref(kind: string, d: NotificationData, audience: "customer" | "staff", slug?: string): string {
  if (kind.startsWith("message_") && d.conversationId) return audience === "customer" ? `/me/messages/${d.conversationId}` : `/b/${slug}/messages/${d.conversationId}`;
  if (audience === "customer") {
    if (kind === "points_earned" || kind === "birthday" || kind === "achievement") return "/me/rewards";
    return d.requestId ? `/me/requests/${d.requestId}` : "/me/bookings";
  }
  if (kind === "review_new") return `/b/${slug}/reviews`;
  if (kind === "achievement") return `/b/${slug}`;
  if (kind === "request_open" || kind === "request_assigned") return `/b/${slug}/shifts`;
  if (kind === "request_accepted" && d.appointmentId) return `/b/${slug}/appointments/${d.appointmentId}`;
  return `/b/${slug}/requests`;
}
