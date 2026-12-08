import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { Countdown } from "./countdown";
import { RsvpForm } from "./rsvp-form";
import styles from "./invitation.module.css";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ t?: string }>;
};

function formatEventDate(date: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function formatEventDateTime(date: Date, time: string): string {
  return `${formatEventDate(date)} • ${time} WIB`;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const invitation = await prisma.invitation.findUnique({
    where: { slug },
    select: { coupleName: true, title: true, isPublished: true },
  });

  if (!invitation) return { title: "Undangan tidak ditemukan - OurWeding" };

  return {
    title: `${invitation.title ? `${invitation.title} - ` : ""}${invitation.coupleName} | OurWeding`,
    description: `Undangan pernikahan ${invitation.coupleName}`,
    robots: invitation.isPublished ? { index: true, follow: true } : { index: false, follow: false },
  };
}

export default async function PublicInvitationPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const { t } = await searchParams;

  const invitation = await prisma.invitation.findUnique({
    where: { slug },
  });

  if (!invitation) notFound();

  const guestToken = t?.trim() || null;
  const guest = guestToken
    ? await prisma.guest.findFirst({
        where: { token: guestToken, invitationId: invitation.id },
        select: {
          id: true,
          name: true,
          quota: true,
          rsvp: {
            select: { status: true, pax: true, message: true },
          },
        },
      })
    : null;

  const canRsvp = invitation.isPublished && Boolean(guest);
  const eventDateIso = invitation.eventDate.toISOString().slice(0, 10);
  const targetIso = `${eventDateIso}T${invitation.eventTime}:00+07:00`;

  return (
    <main className={styles.main}>
      <div className={styles.card}>
        <p className={styles.eyebrow}>Undangan Pernikahan</p>
        <h1 className={styles.coupleName}>{invitation.coupleName}</h1>
        {invitation.title ? <p className={styles.title}>{invitation.title}</p> : null}

        {!invitation.isPublished ? (
          <div className={styles.noticeWarning}>
            Undangan ini masih berstatus <strong>draft</strong> dan belum dipublikasikan.
          </div>
        ) : null}

        {guest ? (
          <div className={styles.greeting}>
            <p className={styles.greetingLabel}>Yth.</p>
            <p className={styles.greetingName}>{guest.name}</p>
            <p className={styles.greetingNote}>Kami mengundang Anda untuk hadir di acara kami.</p>
          </div>
        ) : (
          <div className={styles.notice}>
            Halaman ini menampilkan undangan umum. Untuk konfirmasi kehadiran (RSVP), gunakan link personal yang
            dibagikan oleh pemilik undangan.
          </div>
        )}

        <Countdown targetIso={targetIso} />

        <section className={styles.details}>
          <div className={styles.detailItem}>
            <p className={styles.detailLabel}>Tanggal & Waktu</p>
            <p className={styles.detailValue}>{formatEventDateTime(invitation.eventDate, invitation.eventTime)}</p>
          </div>
          <div className={styles.detailItem}>
            <p className={styles.detailLabel}>Lokasi</p>
            <p className={styles.detailValue}>{invitation.location}</p>
            {invitation.mapsUrl ? (
              <a className={styles.mapLink} href={invitation.mapsUrl} target="_blank" rel="noreferrer">
                Buka di Google Maps
              </a>
            ) : null}
          </div>
        </section>

        {invitation.message ? (
          <section className={styles.messageBox}>
            <p className={styles.detailLabel}>Pesan</p>
            <p className={styles.messageText}>{invitation.message}</p>
          </section>
        ) : null}

        <section className={styles.rsvpSection} id="rsvp">
          <h2 className={styles.sectionTitle}>Konfirmasi Kehadiran (RSVP)</h2>
          {canRsvp && guest && guestToken ? (
            <RsvpForm
              slug={slug}
              token={guestToken}
              quota={guest.quota}
              existing={guest.rsvp}
            />
          ) : invitation.isPublished ? (
            <div className={styles.rsvpPlaceholderMuted}>
              RSVP hanya tersedia melalui link personal tamu.
            </div>
          ) : (
            <div className={styles.rsvpPlaceholderMuted}>
              RSVP akan tersedia setelah undangan dipublikasikan.
            </div>
          )}
        </section>

        <p className={styles.footer}>Dibuat dengan <span className={styles.footerBrand}>OurWeding</span></p>
      </div>
    </main>
  );
}
