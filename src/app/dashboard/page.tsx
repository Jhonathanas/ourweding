import Link from "next/link";
import type { RsvpStatus } from "@prisma/client";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { RSVP_LABELS } from "@/lib/rsvp";
import styles from "./dashboard.module.css";

export const metadata = {
  title: "Dashboard - OurWeding",
};

function formatDateTime(date: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function statusClass(status: RsvpStatus): string {
  switch (status) {
    case "hadir":
      return styles.statusHadir;
    case "tidak_hadir":
      return styles.statusTidakHadir;
    default:
      return styles.statusRagu;
  }
}

export default async function DashboardPage() {
  const user = await requireUser();

  const invitation = await prisma.invitation.findUnique({
    where: { userId: user.id },
    select: { id: true, slug: true, coupleName: true, isPublished: true },
  });

  let totalGuests = 0;
  let rsvps: Array<{
    id: string;
    status: RsvpStatus;
    pax: number;
    message: string | null;
    updatedAt: Date;
    guest: { name: string };
  }> = [];

  if (invitation) {
    [totalGuests, rsvps] = await Promise.all([
      prisma.guest.count({ where: { invitationId: invitation.id } }),
      prisma.rsvp.findMany({
        where: { invitationId: invitation.id },
        orderBy: { updatedAt: "desc" },
        select: {
          id: true,
          status: true,
          pax: true,
          message: true,
          updatedAt: true,
          guest: { select: { name: true } },
        },
      }),
    ]);
  }

  const countByStatus = (status: RsvpStatus) =>
    rsvps.filter((rsvp) => rsvp.status === status).length;

  const hadirCount = countByStatus("hadir");
  const tidakHadirCount = countByStatus("tidak_hadir");
  const raguCount = countByStatus("ragu");
  const respondedCount = rsvps.length;
  const estimatedAttendees = rsvps
    .filter((rsvp) => rsvp.status === "hadir")
    .reduce((total, rsvp) => total + rsvp.pax, 0);
  const recentRsvps = rsvps.slice(0, 8);

  return (
    <div className={styles.container}>
      <div className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>Dashboard</p>
          <h1 className={styles.pageTitle}>Halo, {user.name}</h1>
          <p className={styles.pageSubtitle}>
            Kelola undangan pernikahan dan pantau RSVP tamu Anda di sini.
          </p>
        </div>
        {invitation ? (
          <a
            href={`/u/${invitation.slug}`}
            className={styles.secondaryButton}
            target="_blank"
            rel="noreferrer"
          >
            Lihat undangan
          </a>
        ) : null}
      </div>

      {invitation ? (
        <div className={styles.infoBanner}>
          Undangan <strong>{invitation.coupleName}</strong> saat ini berstatus{" "}
          <strong>{invitation.isPublished ? "publik" : "draft"}</strong>.
          {invitation.isPublished ? null : (
            <>
              {" "}
              Aktifkan publikasi di halaman{" "}
              <Link href="/dashboard/undangan" className={styles.inlineLink}>
                Undangan
              </Link>{" "}
              agar tamu bisa mengisi RSVP.
            </>
          )}
        </div>
      ) : null}

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <p className={styles.statLabel}>Total Tamu</p>
          <p className={styles.statValue}>{totalGuests}</p>
        </div>
        <div className={styles.statCard}>
          <p className={styles.statLabel}>Sudah Respons</p>
          <p className={styles.statValue}>{respondedCount}</p>
        </div>
        <div className={styles.statCard}>
          <p className={styles.statLabel}>Hadir</p>
          <p className={styles.statValue}>{hadirCount}</p>
        </div>
        <div className={styles.statCard}>
          <p className={styles.statLabel}>Tidak Hadir</p>
          <p className={styles.statValue}>{tidakHadirCount}</p>
        </div>
        <div className={styles.statCard}>
          <p className={styles.statLabel}>Ragu</p>
          <p className={styles.statValue}>{raguCount}</p>
        </div>
        <div className={styles.statCard}>
          <p className={styles.statLabel}>Estimasi Orang Hadir</p>
          <p className={styles.statValue}>{estimatedAttendees}</p>
        </div>
      </div>

      {!invitation ? (
        <section className={styles.section}>
          <div className={styles.emptyState}>
            <h3 className={styles.emptyTitle}>Undangan belum dibuat</h3>
            <p className={styles.emptyText}>
              Lengkapi detail undangan Anda, lalu tambahkan daftar tamu untuk
              mendapatkan link personal per tamu.
            </p>
            <Link href="/dashboard/undangan" className={styles.primaryButton}>
              Buat / edit undangan
            </Link>
          </div>
        </section>
      ) : totalGuests === 0 ? (
        <section className={styles.section}>
          <div className={styles.emptyState}>
            <h3 className={styles.emptyTitle}>Belum ada tamu</h3>
            <p className={styles.emptyText}>
              Tambahkan tamu ke undangan Anda untuk mendapatkan link personal
              dan mulai menerima RSVP.
            </p>
            <Link href="/dashboard/tamu" className={styles.primaryButton}>
              Tambah tamu
            </Link>
          </div>
        </section>
      ) : null}

      <section className={styles.section}>
        <div className={styles.sectionHeaderRow}>
          <div>
            <h2 className={styles.sectionTitle}>RSVP Terbaru</h2>
            <p className={styles.sectionSubtitle}>
              Ucapan dan konfirmasi kehadiran yang terakhir diperbarui.
            </p>
          </div>
          <Link href="/dashboard/tamu" className={styles.inlineLink}>
            Lihat semua tamu
          </Link>
        </div>

        {recentRsvps.length === 0 ? (
          <div className={styles.emptyList}>
            <p>
              Belum ada RSVP masuk.
              {invitation
                ? " Bagikan link personal tamu untuk mulai menerima konfirmasi."
                : ""}
            </p>
          </div>
        ) : (
          <div className={styles.rsvpList}>
            {recentRsvps.map((rsvp) => (
              <article key={rsvp.id} className={styles.rsvpItem}>
                <div className={styles.rsvpHeader}>
                  <div>
                    <h3 className={styles.rsvpName}>{rsvp.guest.name}</h3>
                    <p className={styles.rsvpMeta}>
                      Diperbarui {formatDateTime(rsvp.updatedAt)}
                      {rsvp.status === "hadir"
                        ? ` · ${rsvp.pax} orang hadir`
                        : ""}
                    </p>
                  </div>
                  <span
                    className={`${styles.statusBadge} ${statusClass(rsvp.status)}`}
                  >
                    {RSVP_LABELS[rsvp.status]}
                  </span>
                </div>
                {rsvp.message ? (
                  <p className={styles.rsvpMessage}>
                    &ldquo;{rsvp.message}&rdquo;
                  </p>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
