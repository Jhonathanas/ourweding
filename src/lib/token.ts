import { randomBytes } from "crypto";

/**
 * Membuat token acak yang aman untuk link tamu.
 * Dipakai saat membuat data tamu agar link RSVP tidak mudah ditebak.
 */
export function generateGuestToken(length = 24): string {
  return randomBytes(length).toString("base64url");
}
