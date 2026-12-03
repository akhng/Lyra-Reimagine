import { describe, expect, it } from "vitest";
import { appleAppSiteAssociation, assetLinks } from "./links";

const FP = "AA:".repeat(31) + "AA";

describe("app links (ADR 0010)", () => {
  it("publishes nothing until the Android app is configured", () => {
    expect(assetLinks(undefined, [FP])).toEqual([]);
    expect(assetLinks("au.lyrapet.app", [])).toEqual([]);
  });

  it("links the Android app to the site and its saved passwords", () => {
    expect(assetLinks("au.lyrapet.app", [FP])).toEqual([
      {
        relation: ["delegate_permission/common.handle_all_urls", "delegate_permission/common.get_login_creds"],
        target: { namespace: "android_app", package_name: "au.lyrapet.app", sha256_cert_fingerprints: [FP] },
      },
    ]);
  });

  it("lists the iOS app's paths only when it's configured", () => {
    expect(appleAppSiteAssociation(undefined)).toEqual({ applinks: { details: [] }, webcredentials: { apps: [] } });
    const doc = appleAppSiteAssociation("ABCDE12345.au.lyrapet.app");
    expect(doc.applinks.details[0]?.appIDs).toEqual(["ABCDE12345.au.lyrapet.app"]);
    expect(doc.applinks.details[0]?.components).toContainEqual({ "/": "/me/*" });
    expect(doc.webcredentials.apps).toEqual(["ABCDE12345.au.lyrapet.app"]);
  });
});
