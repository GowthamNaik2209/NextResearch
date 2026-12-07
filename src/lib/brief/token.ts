import { randomBytes } from "node:crypto";

/**
 * A new EmailPref unsubscribe token: 24 random bytes from the OS CSPRNG, base64url (32 chars),
 * the same shape as saved signals' tokens. Every EmailPref row is created with one of these; the
 * column's database default is never relied on.
 */
export const newUnsubscribeToken = () => randomBytes(24).toString("base64url");
