import { describe, expect, it } from "vitest";
import { serverSchema } from "./env";

const KEY = "sb_publishable_abcdefghijklmnopqrstuvwxyz";
const base = { NEXT_PUBLIC_SUPABASE_URL: "https://abc.supabase.co", NEXT_PUBLIC_SUPABASE_ANON_KEY: KEY, SUPABASE_SERVICE_ROLE_KEY: "sb_secret_abcdefghijklmnopqrstuvwxyz" };

describe("server environment", () => {
  it("cleans values pasted with spaces, quotes or trailing slashes", () => {
    const env = serverSchema.parse({ ...base, NEXT_PUBLIC_SUPABASE_URL: " https://abc.supabase.co/ ", NEXT_PUBLIC_SUPABASE_ANON_KEY: `"${KEY}"\n`, APP_URL: "https://pet.vercel.app/" });
    expect(env.NEXT_PUBLIC_SUPABASE_URL).toBe("https://abc.supabase.co");
    expect(env.NEXT_PUBLIC_SUPABASE_ANON_KEY).toBe(KEY);
    expect(env.APP_URL).toBe("https://pet.vercel.app");
  });
  it("defaults APP_URL for local development", () => {
    expect(serverSchema.parse(base).APP_URL).toBe("http://localhost:3200");
  });
  it("reads the mobile app identities, and rejects malformed ones", () => {
    const fp = Array.from({ length: 32 }, (_, i) => i.toString(16).padStart(2, "0")).join(":");
    const env = serverSchema.parse({ ...base, ANDROID_APP_PACKAGE: " au.lyrapet.app ", ANDROID_APP_SHA256: `${fp}, ${fp.toUpperCase()}`, IOS_APP_ID: "ABCDE12345.au.lyrapet.app" });
    expect(env.ANDROID_APP_PACKAGE).toBe("au.lyrapet.app");
    expect(env.ANDROID_APP_SHA256).toEqual([fp.toUpperCase(), fp.toUpperCase()]);
    expect(env.IOS_APP_ID).toBe("ABCDE12345.au.lyrapet.app");
    expect(serverSchema.parse(base).ANDROID_APP_SHA256).toEqual([]);
    expect(serverSchema.parse({ ...base, ANDROID_APP_PACKAGE: "" }).ANDROID_APP_PACKAGE).toBeUndefined();
    expect(serverSchema.safeParse({ ...base, ANDROID_APP_SHA256: "AB:CD" }).success).toBe(false);
    expect(serverSchema.safeParse({ ...base, ANDROID_APP_PACKAGE: "lyrapet" }).success).toBe(false);
    expect(serverSchema.safeParse({ ...base, IOS_APP_ID: "au.lyrapet.app" }).success).toBe(false);
  });
  it("rejects a project URL with a path or plain http", () => {
    expect(serverSchema.safeParse({ ...base, NEXT_PUBLIC_SUPABASE_URL: "https://abc.supabase.co/rest/v1" }).success).toBe(false);
    expect(serverSchema.safeParse({ ...base, NEXT_PUBLIC_SUPABASE_URL: "http://abc.supabase.co" }).success).toBe(false);
  });
});
