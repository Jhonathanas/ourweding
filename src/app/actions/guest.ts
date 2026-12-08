"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateGuestToken } from "@/lib/token";

export type GuestFormState = {
  error?: string;
  success?: string;
};

type GuestInput = {
  name: string;
  phone: string | null;
  quota: number;
  note: string | null;
};

function parseGuestInput(formData: FormData): GuestInput | { error: string } {
  const name = String(formData.get("name") || "").trim();
  const phoneRaw = String(formData.get("phone") || "").trim();
  const quotaRaw = String(formData.get("quota") || "1").trim();
  const note = String(formData.get("note") || "").trim();

  if (!name) {
    return { error: "Nama tamu wajib diisi." };
  }
  if (name.length < 2) {
    return { error: "Nama tamu minimal 2 karakter." };
  }

  if (phoneRaw && !/^[0-9+\-\s()]{6,30}$/.test(phoneRaw)) {
    return { error: "Nomor WhatsApp tidak valid." };
  }

  const quota = Number(quotaRaw);
  if (!Number.isInteger(quota) || quota < 1 || quota > 100) {
    return { error: "Jumlah undangan harus berupa angka 1 sampai 100." };
  }

  return {
    name,
    phone: phoneRaw || null,
    quota,
    note: note || null,
  };
}

async function getOwnedInvitation(userId: string) {
  return prisma.invitation.findUnique({
    where: { userId },
    select: { id: true, slug: true },
  });
}

function revalidateGuestPages(slug: string) {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/tamu");
  revalidatePath(`/u/${slug}`);
}

export async function createGuestAction(
  _prevState: GuestFormState,
  formData: FormData
): Promise<GuestFormState> {
  const user = await requireUser();
  const invitation = await getOwnedInvitation(user.id);

  if (!invitation) {
    return {
      error: "Buat dan simpan undangan terlebih dahulu sebelum menambah tamu.",
    };
  }

  const input = parseGuestInput(formData);
  if ("error" in input) return { error: input.error };

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      await prisma.guest.create({
        data: {
          invitationId: invitation.id,
          name: input.name,
          phone: input.phone,
          quota: input.quota,
          note: input.note,
          token: generateGuestToken(),
        },
      });
      revalidateGuestPages(invitation.slug);
      return { success: `Tamu ${input.name} berhasil ditambahkan.` };
    } catch (error) {
      const isTokenCollision =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002" &&
        String(error.meta?.target ?? "").includes("token");
      if (!isTokenCollision) throw error;
    }
  }

  return { error: "Gagal membuat link tamu. Silakan coba lagi." };
}

export async function updateGuestAction(
  _prevState: GuestFormState,
  formData: FormData
): Promise<GuestFormState> {
  const user = await requireUser();
  const guestId = String(formData.get("guestId") || "").trim();
  if (!guestId) {
    return { error: "Data tamu tidak ditemukan." };
  }

  const guest = await prisma.guest.findFirst({
    where: { id: guestId, invitation: { userId: user.id } },
    select: {
      id: true,
      invitation: { select: { slug: true } },
      rsvp: { select: { status: true, pax: true } },
    },
  });

  if (!guest) {
    return { error: "Data tamu tidak ditemukan." };
  }

  const input = parseGuestInput(formData);
  if ("error" in input) return { error: input.error };

  if (
    guest.rsvp?.status === "hadir" &&
    input.quota < guest.rsvp.pax
  ) {
    return {
      error: `Kuota tidak boleh lebih kecil dari jumlah yang sudah dikonfirmasi hadir (${guest.rsvp.pax} orang).`,
    };
  }

  await prisma.guest.update({
    where: { id: guest.id },
    data: {
      name: input.name,
      phone: input.phone,
      quota: input.quota,
      note: input.note,
    },
  });

  revalidateGuestPages(guest.invitation.slug);
  return { success: "Data tamu berhasil diperbarui." };
}

export async function deleteGuestAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const guestId = String(formData.get("guestId") || "").trim();

  const guest = guestId
    ? await prisma.guest.findFirst({
        where: { id: guestId, invitation: { userId: user.id } },
        select: { id: true, invitation: { select: { slug: true } } },
      })
    : null;

  if (guest) {
    await prisma.guest.delete({ where: { id: guest.id } });
    revalidateGuestPages(guest.invitation.slug);
  }

  redirect("/dashboard/tamu?deleted=1");
}
