"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isValidSlug, slugify } from "@/lib/slug";

export type InvitationFormState = {
  error?: string;
  success?: string;
};

function parseDateOnly(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

function isValidTime(value: string): boolean {
  return /^([01]\d|2[0-3]):([0-5]\d)$/.test(value);
}

function normalizeMapsUrl(value: string): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

export async function saveInvitationAction(
  _prevState: InvitationFormState,
  formData: FormData
): Promise<InvitationFormState> {
  const user = await requireUser();

  const coupleName = String(formData.get("coupleName") || "").trim();
  const title = String(formData.get("title") || "").trim();
  const eventDateRaw = String(formData.get("eventDate") || "").trim();
  const eventTime = String(formData.get("eventTime") || "").trim();
  const location = String(formData.get("location") || "").trim();
  const mapsUrlRaw = String(formData.get("mapsUrl") || "").trim();
  const message = String(formData.get("message") || "").trim();
  const slugInput = String(formData.get("slug") || "").trim();
  const isPublished = formData.get("isPublished") === "on";

  if (!coupleName || !eventDateRaw || !eventTime || !location) {
    return { error: "Nama pasangan, tanggal, waktu, dan lokasi wajib diisi." };
  }
  if (coupleName.length < 3) {
    return { error: "Nama pasangan minimal 3 karakter." };
  }

  const eventDate = parseDateOnly(eventDateRaw);
  if (!eventDate) {
    return { error: "Format tanggal tidak valid." };
  }
  if (!isValidTime(eventTime)) {
    return { error: "Format waktu tidak valid. Gunakan format HH:MM." };
  }

  const slug = slugify(slugInput || coupleName);
  if (!isValidSlug(slug)) {
    return {
      error:
        "Slug tidak valid. Gunakan huruf kecil, angka, dan tanda minus (minimal 3 karakter).",
    };
  }

  const mapsUrl = normalizeMapsUrl(mapsUrlRaw);
  if (mapsUrlRaw && !mapsUrl) {
    return { error: "Link Google Maps tidak valid." };
  }

  const existing = await prisma.invitation.findUnique({
    where: { userId: user.id },
    select: { id: true },
  });

  const slugOwner = await prisma.invitation.findUnique({
    where: { slug },
    select: { id: true },
  });
  if (slugOwner && slugOwner.id !== existing?.id) {
    return { error: "Slug sudah digunakan. Silakan pilih slug lain." };
  }

  const data = {
    slug,
    coupleName,
    title: title || null,
    eventDate,
    eventTime,
    location,
    mapsUrl,
    message: message || null,
    isPublished,
  };

  if (existing) {
    await prisma.invitation.update({
      where: { id: existing.id },
      data,
    });
  } else {
    await prisma.invitation.create({
      data: {
        userId: user.id,
        ...data,
      },
    });
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/undangan");
  revalidatePath(`/u/${slug}`);

  redirect("/dashboard/undangan?saved=1");
}
