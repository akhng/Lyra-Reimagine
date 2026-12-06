import type { TextKit } from "../../i18n/kit";
import type { NotificationData } from "../notifications/templates";
import { formatAud } from "../services/pricing";

/**
 * Customer emails (pure: kind + stored payload in, subject and bodies out).
 * Plain, friendly copy in the recipient's language (`mail` messages, ADR 0015); no customer contact details or
 * pet care notes beyond the pet's name, which the customer gave us. Only the
 * salon's own details (location, phone) appear.
 */
export type EmailData = NotificationData & {
  // Declined
  reason?: string | null;
  refund?: boolean;
  // Accepted
  locationName?: string | null;
  address?: string | null;
  phone?: string | null;
  estimateCents?: number | null;
  estimateFrom?: boolean;
  paid?: boolean;
  cancellationHours?: number;
  // Staff invitation
  role?: string;
  inviterName?: string | null;
  inviteUrl?: string;
};
export type RenderedEmail = { subject: string; text: string; html: string };
type Opts = { appUrl: string; firstName?: string | null; lang: string };
const ROLES = ["owner", "manager", "groomer", "receptionist"] as const;

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/** One block of an email: plain text for the text part, and the same words for HTML (bold label optional). */
type Block = { text: string; label?: string };

function build(k: TextKit, subject: string, opts: Opts, blocks: Block[], link: { href: string; label: string; intro: string }): RenderedEmail {
  const { t } = k;
  const name = opts.firstName?.trim();
  const hi = name ? t("hi", { name }) : t("hiThere");
  const sign = t("signoff");
  const text = [hi, ...blocks.map((b) => (b.label ? `${b.label}: ${b.text}` : b.text)), link.intro, link.href, sign].join("\n\n");
  // Email clients ignore stylesheets and CSS variables, so styles are inline (mirrors --ink and --primary in globals.css).
  const p = (s: string) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.5;color:#2e1f4f">${s}</p>`;
  const html = [
    `<div lang="${escape(opts.lang)}" style="font-family:Nunito,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px">`,
    p(escape(hi)),
    ...blocks.map((b) => p(b.label ? `<strong>${escape(b.label)}:</strong> ${escape(b.text)}` : escape(b.text))),
    p(escape(link.intro)),
    `<p style="margin:0 0 24px"><a href="${escape(link.href)}" style="display:inline-block;padding:12px 24px;border-radius:999px;background:#6a45dd;color:#ffffff;font-weight:700;text-decoration:none">${escape(link.label)}</a></p>`,
    p(escape(sign)),
    `</div>`,
  ].join("");
  return { subject, text, html };
}

/** An email in the recipient's language: the kit carries their translator (`mail` namespace) and formatter. */
export function renderEmail(kind: string, d: EmailData, opts: Opts, k: TextKit): RenderedEmail | null {
  const { t } = k;
  const pet = d.petName ?? t("yourPet");
  const salon = d.businessName ?? t("theSalon");
  const at = k.when(d.startsAt, d.timezone);
  const services = (d.services ?? []).length ? k.list(d.services ?? []) : null;
  const link = d.requestId ? `${opts.appUrl}/me/requests/${d.requestId}` : `${opts.appUrl}/me/bookings`;
  const details: Block[] = [...(services ? [{ label: t("services"), text: services }] : []), ...(at ? [{ label: t("when"), text: at }] : [])];
  const refund: Block[] = d.refund ? [{ text: t("refunded") }] : [];

  if (kind === "request_rejected") {
    const reason = d.reason?.trim() || null;
    return build(k, t("rejectedSubject", { salon, pet }), opts, [{ text: t("rejectedLine", { salon, pet }) }, ...details, ...(reason ? [{ text: t("theirMessage", { reason }) }] : []), ...refund], {
      href: link,
      label: t("seeRequest"),
      intro: t("rejectedIntro"),
    });
  }

  if (kind === "staff_invitation" && d.inviteUrl) {
    const team = d.businessName ?? t("aBusiness");
    const role = ROLES.find((r) => r === d.role);
    const inviter = d.inviterName ?? team;
    return build(
      k,
      d.inviterName ? t("inviteSubject", { inviter: d.inviterName, team }) : t("inviteSubjectAnon", { team }),
      opts,
      [{ text: role ? t("inviteLineRole", { inviter, team, role: t(`role.${role}`) }) : t("inviteLine", { inviter, team }) }, { text: t("inviteHow") }, { text: t("inviteIgnore") }],
      { href: d.inviteUrl, label: t("joinTeam"), intro: t("inviteIntro") },
    );
  }

  if (kind === "business_closed") {
    return build(k, t("closedSubject", { salon, pet }), opts, [{ text: t("closedLine", { salon, pet }) }, ...details, ...refund], {
      href: `${opts.appUrl}/me/salons`,
      label: t("findSalon"),
      intro: t("closedIntro"),
    });
  }

  if (kind === "request_confirmed") {
    const where = [d.locationName, d.address].filter(Boolean).join(", ");
    const amount = d.estimateCents != null ? formatAud(d.estimateCents) : null;
    const price = amount ? (d.estimateFrom ? t("priceFrom", { price: amount }) : amount) : null;
    const hours = d.cancellationHours ?? 0;
    const cancel = hours > 0 ? t(d.paid ? "cancelHoursRefund" : "cancelHours", { hours }) : t(d.paid ? "cancelBeforeRefund" : "cancelBefore");
    return build(
      k,
      at ? t("confirmedSubjectAt", { pet, salon, at }) : t("confirmedSubject", { pet, salon }),
      opts,
      [
        { text: d.groomerName ? t("confirmedLineWith", { salon, pet, groomer: d.groomerName }) : t("confirmedLine", { salon, pet }) },
        ...(at ? [{ label: t("when"), text: at }] : []),
        ...(where ? [{ label: t("where"), text: where }] : []),
        ...(services ? [{ label: t("services"), text: services }] : []),
        ...(price ? [{ label: t("price"), text: d.paid ? t("pricePaid", { price }) : t(d.estimateFrom ? "priceAtSalonMayChange" : "priceAtSalon", { price }) }] : []),
        { text: d.phone ? `${cancel} ${t("callSalon", { salon, phone: d.phone })}` : cancel },
      ],
      { href: link, label: t("seeBooking"), intro: t("confirmedIntro") },
    );
  }

  return null;
}
