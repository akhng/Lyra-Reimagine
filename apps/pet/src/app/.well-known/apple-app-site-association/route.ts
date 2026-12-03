import { serverEnv } from "@lyra/platform/env";
import { appleAppSiteAssociation } from "@/features/app-links/links";

/** Apple App Site Association (ADR 0010): served as JSON without an extension, as Apple requires. */
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json(appleAppSiteAssociation(serverEnv().IOS_APP_ID), { headers: { "Cache-Control": "public, max-age=3600" } });
}
