import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getAppUrl } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { GuestCard } from "./guest-card";
import { GuestForm } from "./guest-form";
import styles from "../dashboard.module.css";

export const metadata = {
  title: "Tamu - OurWeding",
};

export default async function TamuPage({
  searchParams,
}: {
  searchParams: Promise<{ deleted?: string }>;
}) {
  const user = await requireUser();
  const { deleted } = await searchParams;

  const invitation = await prisma.invitation.findUnique({
    where: { userId: user.id },
    select: {
      id: true,
      slug: true,
      isPublished: true,
      guests: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          name: true,
          phone: true,
          quota: true,
          note: true,
          token: true,
          rsvp: {
            select: { status: true, pax: true, message: true },
          },
        },
      },
    },
  });

  const baseUrl = getAppUrl().replace(/\/+$/, "");
  const guestCount = invitation?.guests.length ?? 0;
  const respondedCount =
    invitation?.guests.filter((guest) => guest.rsvp).length ?? 0;

  return (
    <div className={styles.container}>
      <div className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>Dashboard</p>
          <h1 className={styles.pageTitle}>Daftar Tamu</h1>
          <p className={styles.pageSubtitle}>
            Tambahkan tamu untuk mendapatkan link undangan personal. Setiap tamu
            memiliki link dan token RSVP sendiri.
          </p>
        </div>
        {invitation ? (
          <div className={styles.headerStats}>
            <span className={styles.countBadge}>{guestCount} tamu</span>
            <span className={styles.countBadgeMuted}>
              {respondedCount} sudah RSVP
            </span>
          </div>
        ) : null}
      </div>

      {deleted === "1" ? (
        <p className={styles.success}>Tamu berhasil dihapus.</p>
      ) : null}

      {!invitation ? (
        <section className={styles.section}>
          <div className={styles.emptyState}>
            <h3 className={styles.emptyTitle}>Buat undangan terlebih dahulu</h3>
            <p className={styles.emptyText}>
              Daftar tamu terhubung dengan undangan Anda. Lengkapi detail
              undangan, lalu kembali ke halaman ini untuk menambah tamu.
            </p>
            <Link href="/dashboard/undangan" className={styles.primaryButton}>
              Buat undangan
            </Link>
          </div>
        </section>
      ) : (
        <>
          {!invitation.isPublished ? (
            <div className={styles.infoBanner}>
              Undangan Anda masih berstatus <strong>draft</strong>. Link tamu
              sudah bisa dibuka, tetapi form RSVP baru aktif setelah undangan
              dipublikasikan di halaman{" "}
              <Link href="/dashboard/undangan" className={styles.inlineLink}>
                Undangan
              </Link>
              .
            </div>
          ) : null}

          <section className={styles.section}>
            <div className={styles.sectionHeaderRow}>
              <div>
                <h2 className={styles.sectionTitle}>Tambah tamu</h2>
                <p className={styles.sectionSubtitle}>
                  Sistem akan otomatis membuat link undangan personal untuk tamu
                  ini.
                </p>
              </div>
            </div>
            <GuestForm />
          </section>

          <section className={styles.section}>
            <div className={styles.sectionHeaderRow}>
              <div>
                <h2 className={styles.sectionTitle}>Daftar tamu</h2>
                <p className={styles.sectionSubtitle}>
                  Bagikan link personal lewat WhatsApp atau salin manual.
                </p>
              </div>
              <span className={styles.countBadge}>{guestCount} tamu</span>
            </div>

            {guestCount === 0 ? (
              <div className={styles.emptyList}>
                <p>Belum ada tamu. Tambahkan tamu pertama Anda di atas.</p>
              </div>
            ) : (
              <div className={styles.guestList}>
                {invitation.guests.map((guest) => (
                  <GuestCard
                    key={guest.id}
                    guest={guest}
                    personalUrl={`${baseUrl}/u/${invitation.slug}?t=${guest.token}`}
                  />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
