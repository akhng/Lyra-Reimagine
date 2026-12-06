"use client";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { Button, FormField, Textarea } from "@lyra/ui";
import { FormStatus } from "@/components/FormBits";
import { replyReviewAction } from "@/features/loyalty/actions";

export function ReviewReply({ slug, reviewId, reply }: { slug: string; reviewId: string; reply: string | null }) {
  const t = useTranslations("rev");
  const common = useTranslations("common");
  const [state, action, pending] = useActionState(replyReviewAction.bind(null, slug, reviewId), undefined);
  return (
    <form action={action} className="flex flex-col gap-2">
      <FormStatus state={state} saved={t("saved")} />
      <FormField id={`reply-${reviewId}`} label={reply ? t("yourReply") : t("replyOptional")}>
        {(p) => <Textarea {...p} name="reply" defaultValue={reply ?? ""} maxLength={1000} rows={2} />}
      </FormField>
      <Button type="submit" variant="secondary" size="sm" disabled={pending} className="self-start">
        {pending ? common("saving") : reply ? t("update") : t("send")}
      </Button>
    </form>
  );
}
