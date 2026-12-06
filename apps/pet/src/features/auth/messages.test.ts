import { describe, expect, it } from "vitest";
import { signInMessage, signUpMessage } from "./messages";

describe("auth messages", () => {
  it("only blames the password for a genuine mismatch", () => {
    expect(signInMessage({ code: "invalid_credentials", status: 400, message: "Invalid login credentials" })).toBe("badCredentials");
    expect(signInMessage({ status: 401, message: "Invalid API key" })).toBe("signInFailed");
    expect(signInMessage({ message: "fetch failed" })).toBe("signInFailed");
  });
  it("explains unconfirmed email and rate limits", () => {
    expect(signInMessage({ code: "email_not_confirmed", status: 400, message: "Email not confirmed" })).toBe("notConfirmed");
    expect(signInMessage({ status: 429, message: "Too many requests" })).toBe("tooMany");
  });
  it("never reveals an existing account on sign-up", () => {
    expect(signUpMessage({ code: "user_already_exists", status: 422, message: "User already registered" })).toBeNull();
    expect(signUpMessage({ code: "over_email_send_rate_limit", status: 429, message: "email rate limit exceeded" })).toBe("tooManyEmails");
    expect(signUpMessage({ status: 401, message: "Invalid API key" })).toBe("signUpFailed");
  });
});
