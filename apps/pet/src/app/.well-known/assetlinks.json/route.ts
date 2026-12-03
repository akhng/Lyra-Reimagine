import { serverEnv } from "@lyra/platform/env";
import { assetLinks } from "@/features/app-links/links";

/** Android Digital Asset Links (ADR 0010): an empty list until ANDROID_APP_PACKAGE and ANDROID_APP_SHA256 are set. */
export const dynamic = "force-dynamic";

export function GET() {
  const env = serverEnv();
  return Response.json(assetLinks(env.ANDROID_APP_PACKAGE, env.ANDROID_APP_SHA256), { headers: { "Cache-Control": "public, max-age=3600" } });
}
