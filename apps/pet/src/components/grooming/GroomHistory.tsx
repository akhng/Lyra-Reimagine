import Image from "next/image";
import { useFormatter, useTranslations } from "next-intl";
import { Badge } from "@lyra/ui";
import type { GroomRecord, Photo } from "@/features/grooming/queries";
import { DAY } from "@/i18n/dates";

function useDay() {
  const format = useFormatter();
  return (iso: string) => format.dateTime(new Date(`${iso}T00:00:00Z`), { ...DAY, timeZone: "UTC" });
}

function Thumb({ photo, label }: { photo: Photo; label: string }) {
  const t = useTranslations("groom");
  return photo.url ? (
    <a href={photo.url} target="_blank" rel="noreferrer" className="block">
      <Image src={photo.url} alt={label} width={240} height={240} unoptimized className="aspect-square w-full rounded-[var(--radius-control)] object-cover" />
    </a>
  ) : (
    <span className="grid aspect-square w-full place-items-center rounded-[var(--radius-control)] bg-surface-2 text-xs text-muted">{t("unavailable")}</span>
  );
}

/** Latest groom next to the previous one: the "last time" reference groomers ask for. */
export function GroomComparison({ petName, records }: { petName: string; records: GroomRecord[] }) {
  const t = useTranslations("groom");
  const formatDay = useDay();
  const withAfter = records.filter((r) => r.photos.some((p) => p.kind === "after"));
  const [latest, previous] = withAfter;
  if (!latest) return null;
  const after = (r: GroomRecord) => r.photos.find((p) => p.kind === "after");
  const before = latest.photos.find((p) => p.kind === "before");
  const pair: Array<{ title: string; photo: Photo | undefined }> = previous
    ? [{ title: t("previous", { date: formatDay(previous.groomed_on) }), photo: after(previous) }, { title: t("latest", { date: formatDay(latest.groomed_on) }), photo: after(latest) }]
    : [{ title: t("before", { date: formatDay(latest.groomed_on) }), photo: before }, { title: t("after", { date: formatDay(latest.groomed_on) }), photo: after(latest) }];
  return (
    <section aria-labelledby="compare-title" className="rounded-[var(--radius-card)] border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
      <h2 id="compare-title" className="font-display text-lg font-semibold text-ink">{previous ? t("lastVsThis") : t("beforeAfter")}</h2>
      <div className="mt-3 grid max-w-xl grid-cols-2 gap-3">
        {pair.map(({ title, photo }) => (
          <figure key={title} className="flex flex-col gap-2">
            {photo ? <Thumb photo={photo} label={t("captioned", { pet: petName, title })} /> : <span className="grid aspect-square place-items-center rounded-[var(--radius-control)] bg-surface-2 text-xs text-muted">{t("noPhoto")}</span>}
            <figcaption className="text-xs text-muted">{title}</figcaption>
          </figure>
        ))}
      </div>
      {latest.haircut ? <p className="mt-3 text-sm"><span className="text-muted">{t("latestCut")}</span> {latest.haircut}</p> : null}
    </section>
  );
}

export function GroomHistory({ petName, records, groomerName }: { petName: string; records: GroomRecord[]; groomerName: (id: string | null) => string | null }) {
  const t = useTranslations("groom");
  const formatDay = useDay();
  return (
    <ol className="flex flex-col gap-3">
      {records.map((r) => {
        const details: Array<[string, string | null]> = [
          [t("haircut"), r.haircut], [t("shampoo"), r.shampoo], [t("instructions"), r.customer_instructions], [t("observations"), r.observations], [t("feedback"), r.customer_feedback],
        ];
        return (
          <li key={r.id} className="rounded-[var(--radius-card)] border border-border bg-surface p-4">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-semibold tabular">{formatDay(r.groomed_on)}</h3>
              {r.services_summary ? <Badge tone="primary">{r.services_summary}</Badge> : null}
              <span className="text-sm text-muted">{[groomerName(r.groomer_id), r.duration_minutes ? t("minutes", { count: r.duration_minutes }) : null].filter(Boolean).join(" · ")}</span>
            </div>
            <dl className="mt-2 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
              {details.filter(([, v]) => v).map(([k, v]) => (
                <div key={k}>
                  <dt className="inline text-muted">{k}: </dt>
                  <dd className="inline whitespace-pre-line">{v}</dd>
                </div>
              ))}
            </dl>
            {r.photos.length ? (
              <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6" aria-label={t("photosFrom", { date: formatDay(r.groomed_on) })}>
                {r.photos.map((p, i) => (
                  <li key={p.id}>
                    <Thumb photo={p} label={t("photoLabel", { pet: petName, kind: t(`kind.${p.kind === "before" ? "before" : "after"}`), date: formatDay(r.groomed_on), n: i + 1 })} />
                    <span className="mt-1 block text-xs text-muted">{t(`kindTitle.${p.kind === "before" ? "before" : "after"}`)}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
