"use client";
import { Camera } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { setPetPhotoAction } from "@/features/pets/actions";
import { MAX_PHOTO_MB, PHOTO_ACCEPT, photoIssue, uploadPhoto } from "@/lib/upload";

/** Change a pet's profile photo. */
export function PetPhotoUpload({ slug, businessId, petId }: { slug: string; businessId: string; petId: string }) {
  const t = useTranslations("pets.photo");
  const staff = useTranslations("spet.photo");
  const id = useId();
  const router = useRouter();
  const [status, setStatus] = useState<{ busy: boolean; error: string | null }>({ busy: false, error: null });
  async function onChange(file: File | undefined) {
    if (!file) return;
    const issue = photoIssue(file);
    if (issue) return setStatus({ busy: false, error: issue === "type" ? t("badType", { file: file.name }) : t("tooBig", { file: file.name, mb: MAX_PHOTO_MB }) });
    setStatus({ busy: true, error: null });
    const path = await uploadPhoto(`${businessId}/pets/${petId}`, file);
    const ok = path ? (await setPetPhotoAction(slug, petId, path)).ok : false;
    setStatus({ busy: false, error: ok ? null : t("failed") });
    if (ok) router.refresh();
  }
  return (
    <div>
      <label htmlFor={id} className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-[var(--radius-control)] border border-border bg-surface px-4 text-sm font-medium hover:bg-surface-2 focus-within:ring-2 focus-within:ring-primary/30">
        <Camera className="size-4" aria-hidden /> {status.busy ? t("uploading") : staff("change")}
        <input id={id} type="file" accept={PHOTO_ACCEPT} className="sr-only" disabled={status.busy} onChange={(e) => void onChange(e.target.files?.[0])} />
      </label>
      {status.error ? (
        <p role="alert" className="mt-2 text-sm text-danger">
          {status.error}
        </p>
      ) : null}
    </div>
  );
}
