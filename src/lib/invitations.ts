import { prisma } from "@/lib/prisma";

export async function getInvitationByUserId(userId: string) {
  return prisma.invitation.findUnique({
    where: { userId },
  });
}

export async function getInvitationBySlug(slug: string) {
  return prisma.invitation.findUnique({
    where: { slug },
    include: {
      guests: {
        select: { id: true },
      },
    },
  });
}
