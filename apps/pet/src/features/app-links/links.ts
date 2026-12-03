/**
 * Digital Asset Links (Android) and Apple App Site Association (iOS) documents (ADR 0010). They
 * tell each platform that the Lyra Pet app may open this site's links, and, for the Android Trusted
 * Web Activity, that it may show the site full screen without a browser bar.
 */
export type AssetLink = { relation: string[]; target: { namespace: "android_app"; package_name: string; sha256_cert_fingerprints: string[] } };

export function assetLinks(packageName: string | undefined, fingerprints: string[]): AssetLink[] {
  if (!packageName || fingerprints.length === 0) return [];
  return [
    {
      relation: ["delegate_permission/common.handle_all_urls", "delegate_permission/common.get_login_creds"],
      target: { namespace: "android_app", package_name: packageName, sha256_cert_fingerprints: fingerprints },
    },
  ];
}

/** Paths the iOS app opens itself. Staff pages and payments stay in the browser view inside the app. */
const IOS_PATHS = ["/me/*", "/book/*", "/home", "/login", "/signup", "/auth/*"];

export function appleAppSiteAssociation(appId: string | undefined) {
  const apps = appId ? [appId] : [];
  return {
    applinks: { details: apps.map((id) => ({ appIDs: [id], components: IOS_PATHS.map((path) => ({ "/": path })) })) },
    webcredentials: { apps },
  };
}
