import "server-only";
import { createHash, randomBytes } from "node:crypto";

/** A new invite token (in the link) and its SHA-256 hash (the only thing stored). ADR 0012. */
export function newInviteToken(): { token: string; hash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashInviteToken(token) };
}

export function hashInviteToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Tokens are 43 base64url characters; anything else is never looked up. */
export const INVITE_TOKEN = /^[A-Za-z0-9_-]{43}$/;
