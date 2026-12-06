import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { CalendarPlus, Crown, Mail, MapPin, Pencil, Phone, Plus } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card, CardTitle, EmptyState, buttonVariants } from "@lyra/ui";
import { requireBusiness } from "@lyra/platform/tenancy/context";
import { RedeemPanel } from "@/components/loyalty/RedeemPanel";
import { customerLoyalty, loyaltySettings, rewards as listRewards } from "@/features/loyalty/queries";
import { LEVELS, levelFor } from "@/features/loyalty/engine";
import { can } from "@lyra/platform/tenancy/roles";
import { PageHeader } from "@/components/PageHeader";
import { PetAvatar } from "@/components/PetAvatar";
import { getCustomer } from "@/features/customers/queries";
import { signPaths } from "@/features/grooming/queries";
import { listTeam } from "@/features/team/queries";
import { DAY } from "@/i18n/dates";
import { uuidOr404 } from "@/lib/params";
import { Mascot } from "@/components/mascots/Mascot";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("cust"))("profileTitle") };
}

const LEVEL_KEYS = ["l0", "l1", "l2", "l3", "l4"] as const;
const REASONS = ["appointment", "birthday", "redemption", "reversal", "adjustment"] as const;

export default async function CustomerProfile({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id: rawId } = await params;
  const id = uuidOr404(rawId);
  const { business, role } = await requireBusiness(slug);
  const seeContact = can(role, "customers.contact");
  const [data, team, loyalty, offers, rules] = await Promise.all([getCustomer(business.id, id, seeContact), listTeam(business.id), seeContact ? customerLoyalty(business.id, id) : null, seeContact ? listRewards(business.id, true) : [], loyaltySettings(business.id)]);
  if (!data) notFound();
  const { customer: c, contact, pets } = data;
  const urls = await signPaths(pets.flatMap((p) => (p.photo_path ? [p.photo_path] : [])));
  const groomer = team.find((m) => m.id === c.preferred_groomer_id)?.name;
  const [t, rewardsT, petT, format] = await Promise.all([getTranslations("cust"), getTranslations("portal.rewards"), getTranslations("spet"), getFormatter()]);
  const day = (iso: string) => format.dateTime(new Date(`${iso}T00:00:00Z`), { ...DAY, timeZone: "UTC" });
  const method = (["sms", "email", "phone"] as const).find((m) => m === c.preferred_contact);
  const reasonText = (r: string) => { const k = REASONS.find((x) => x === r); return k ? t(`reason.${k}`) : r; };
  const levelName = (lifetime: number) => rewardsT(`levels.${LEVEL_KEYS[Math.min(levelFor(lifetime).index, LEVELS.length - 1)] ?? "l0"}`);
  const sizeText = (s: string | null) => (s === "toy" || s === "small" || s === "medium" || s === "large" || s === "giant" ? petT(`sizeShort.${s}`) : s);
  const speciesText = (s: string) => petT(`species.${s === "dog" || s === "cat" ? s : "other"}`);
  const address = contact ? [contact.address_line, contact.suburb, contact.state, contact.postcode].filter(Boolean).join(", ") : "";
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5">
      <PageHeader
        back={{ href: `/b/${slug}/customers`, label: t("title") }}
        title={<span className="flex items-center gap-2">{c.first_name} {c.last_name ?? ""}{c.is_vip ? <Badge tone="warning"><Crown className="size-3.5" aria-hidden /> {t("vip")}</Badge> : null}</span>}
        description={t("since", { date: day(c.created_at.slice(0, 10)) })}
        actions={
          <>
            {seeContact && pets.length ? <Link href={`/b/${slug}/appointments/new?customer=${c.id}${pets.length === 1 ? `&pet=${pets[0]?.id ?? ""}` : ""}`} className={buttonVariants()}><CalendarPlus className="size-4" aria-hidden /> {t("book")}</Link> : null}
            {seeContact ? <Link href={`/b/${slug}/customers/${c.id}/edit`} className={buttonVariants({ variant: "secondary" })}><Pencil className="size-4" aria-hidden /> {t("edit")}</Link> : null}
          </>
        }
      />
      <div className="grid gap-5 lg:grid-cols-[1fr_20rem]">
        <section aria-labelledby="pets-title" className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 id="pets-title" className="font-display text-xl font-semibold text-ink">{t("pets")}</h2>
            <Link href={`/b/${slug}/pets/new?customer=${c.id}`} className={buttonVariants({ variant: "secondary" })}><Plus className="size-4" aria-hidden /> {t("addPet")}</Link>
          </div>
          {pets.length === 0 ? (
            <EmptyState art={<Mascot name="coco" mood="curious" className="w-28" />} title={t("noPets")} description={t("noPetsBody")} />
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {pets.map((p) => (
                <li key={p.id}>
                  <Link href={`/b/${slug}/pets/${p.id}`} className="flex items-center gap-3 rounded-[var(--radius-card)] border border-border bg-surface p-4 shadow-[var(--shadow-card)] hover:border-primary">
                    <PetAvatar url={p.photo_path ? (urls.get(p.photo_path) ?? null) : null} species={p.species} />
                    <span className="min-w-0">
                      <span className="block font-semibold">{p.name}</span>
                      <span className="block truncate text-sm text-muted">{[p.breed, sizeText(p.size)].filter(Boolean).join(" · ") || speciesText(p.species)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <div className="flex flex-col gap-4">
          {seeContact ? (
            <Card aria-labelledby="contact-title">
              <CardTitle id="contact-title">{t("contact")}</CardTitle>
              <dl className="mt-3 flex flex-col gap-2 text-sm">
                {contact?.mobile ? <div className="flex items-center gap-2"><dt><Phone className="size-4 text-muted" aria-label={t("mobile")} /></dt><dd><a href={`tel:${contact.mobile.replace(/\s/g, "")}`} className="text-primary-text underline-offset-4 hover:underline">{contact.mobile}</a></dd></div> : null}
                {contact?.email ? <div className="flex items-center gap-2"><dt><Mail className="size-4 text-muted" aria-label={t("email")} /></dt><dd className="break-all"><a href={`mailto:${contact.email}`} className="text-primary-text underline-offset-4 hover:underline">{contact.email}</a></dd></div> : null}
                {address ? <div className="flex items-start gap-2"><dt><MapPin className="size-4 text-muted" aria-label={t("address")} /></dt><dd>{address}</dd></div> : null}
                {!contact?.mobile && !contact?.email && !address ? <p className="text-muted">{t("noContact")}</p> : null}
              </dl>
              <p className="mt-3 text-sm text-muted">{t("prefers", { method: method ? t(`contactMethod.${method}`) : c.preferred_contact })} {c.marketing_consent && c.marketing_consent_at ? t("marketingSince", { date: day(c.marketing_consent_at.slice(0, 10)) }) : t("noMarketing")}</p>
            </Card>
          ) : (
            <Card>
              <p className="text-sm text-muted">{t("contactHidden")}</p>
            </Card>
          )}
          {loyalty && rules.enabled ? (
            <Card aria-labelledby="loyalty-title" className="bg-butter-tint">
              <CardTitle id="loyalty-title">{t("loyalty")}</CardTitle>
              <p className="mt-1 font-display text-4xl font-bold text-ink tabular">{loyalty.balance}</p>
              <p className="text-sm text-ink/80">{t("earnedTotal", { level: levelName(loyalty.lifetime), count: loyalty.lifetime })}</p>
              <div className="mt-3">
                <RedeemPanel slug={slug} customerId={c.id} rewards={offers} balance={loyalty.balance} />
              </div>
              {loyalty.history.length ? (
                <details className="mt-3 text-sm">
                  <summary className="cursor-pointer font-semibold text-primary-text">{t("history")}</summary>
                  <ul className="mt-2 flex flex-col gap-1">
                    {loyalty.history.map((h, i) => (
                      <li key={i} className="flex justify-between gap-2">
                        <span className="text-muted">{h.note ?? reasonText(h.reason)}</span>
                        <span className={h.delta > 0 ? "font-semibold text-success tabular" : "font-semibold text-ink tabular"}>{h.delta > 0 ? `+${h.delta}` : h.delta}</span>
                      </li>
                    ))}
                  </ul>
                </details>
              ) : null}
            </Card>
          ) : null}
          <Card aria-labelledby="notes-title">
            <CardTitle id="notes-title">{t("notes")}</CardTitle>
            <p className="mt-2 text-sm whitespace-pre-line">{c.notes || <span className="text-muted">{t("noNotes")}</span>}</p>
            {groomer ? <p className="mt-3 text-sm text-muted">{t("preferredGroomer", { name: groomer })}</p> : null}
          </Card>
        </div>
      </div>
    </div>
  );
}
