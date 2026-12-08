"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { isRsvpStatus } from "@/lib/rsvp";

export type RsvpFormState = {
  error?: string;
  success?: string;
};

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 10;
const submissionLog = new Map<string, number[]>();

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const recent = (submissionLog.get(key) ?? []).filter(
    (timestamp) => now - timestamp < RATE_LIMIT_WINDOW_MS
  );
  if (recent.length >= RATE_LIMIT_MAX) {
    submissionLog.set(key, recent);
    return true;
  }
  recent.push(now);
  submissionLog.set(key, recent);
  return false;
}

export async function submitRsvpAction(
  _prevState: RsvpFormState,
  formData: FormData
): Promise<RsvpFormState> {
  const slug = String(formData.get("slug") || "").trim();
  const token = String(formData.get("token") || "").trim();
  const statusRaw = String(formData.get("status") || "").trim();
  const paxRaw = String(formData.get("pax") || "0").trim();
  const message = String(formData.get("message") || "").trim();

  if (!slug || !token) {
    return { error: "Link RSVP tidak valid." };
  }
  if (!isRsvpStatus(statusRaw)) {
    return { error: "Pilih konfirmasi kehadiran terlebih dahulu." };
  }
  if (message.length > 1000) {
    return { error: "Ucapan / pesan maksimal 1000 karakter." };
  }

  if (isRateLimited(token)) {
    return { error: "Terlalu banyak percobaan. Coba lagi dalam satu menit." };
  }

  const invitation = await prisma.invitation.findUnique({
    where: { slug },
    select: { id: true, isPublished: true },
  });

  if (!invitation) {
    return { error: "Undangan tidak ditemukan." };
  }
  if (!invitation.isPublished) {
    return { error: "Undangan belum dipublikasikan oleh pemiliknya." };
  }

  const guest = await prisma.guest.findFirst({
    where: { token, invitationId: invitation.id },
    select: { id: true, invitationId: true, quota: true },
  });

  if (!guest) {
    return { error: "Link RSVP tidak valid atau sudah tidak berlaku." };
  }

  const pax = statusRaw === "hadir" ? Number(paxRaw) : 0;
  if (!Number.isInteger(pax) || pax < 0) {
    return { error: "Jumlah orang yang hadir tidak valid." };
  }
  if (statusRaw === "hadir" && pax < 1) {
    return { error: "Jumlah orang yang hadir minimal 1." };
  }
  if (pax > guest.quota) {
    return {
      error: `Jumlah orang yang hadir melebihi kuota undangan (${guest.quota} orang).`,
    };
  }

  await prisma.rsvp.upsert({
    where: { guestId: guest.id },
    create: {
      guestId: guest.id,
      invitationId: guest.invitationId,
      status: statusRaw,
      pax,
      message: message || null,
    },
    update: {
      status: statusRaw,
      pax,
      message: message || null,
    },
  });

  revalidatePath(`/u/${slug}`);
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/tamu");

  return {
    success:
      "Terima kasih! Konfirmasi kehadiran Anda telah disimpan. Anda bisa mengubahnya lewat link yang sama.",
  };
}
