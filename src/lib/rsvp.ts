import type { RsvpStatus } from "@prisma/client";

export const RSVP_LABELS: Record<RsvpStatus, string> = {
  hadir: "Hadir",
  tidak_hadir: "Tidak hadir",
  ragu: "Ragu",
};

export const RSVP_STATUSES: RsvpStatus[] = ["hadir", "tidak_hadir", "ragu"];

export function isRsvpStatus(value: string): value is RsvpStatus {
  return RSVP_STATUSES.includes(value as RsvpStatus);
}
