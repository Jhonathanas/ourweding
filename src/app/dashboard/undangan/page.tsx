import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { InvitationForm } from "./invitation-form";
import styles from "../dashboard.module.css";

export const metadata = {
  title: "Undangan - OurWeding",
};

function formatDateInput(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export default async function UndanganPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string }>;
}) {
  const user = await requireUser();
  const { saved } = await searchParams;

  const invitation = await prisma.invitation.findUnique({
    where: { userId: user.id },
  });

  const initialValues = {
    coupleName: invitation?.coupleName ?? "",
    title: invitation?.title ?? "",
    slug: invitation?.slug ?? "",
    eventDate: invitation ? formatDateInput(invitation.eventDate) : "",
    eventTime: invitation?.eventTime ?? "",
    location: invitation?.location ?? "",
    mapsUrl: invitation?.mapsUrl ?? "",
    message: invitation?.message ?? "",
    isPublished: invitation?.isPublished ?? false,
  };

  return (
    <div className={styles.container}>
      <div className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>Dashboard</p>
          <h1 className={styles.pageTitle}>Undangan</h1>
          <p className={styles.pageSubtitle}>
            Atur detail undangan pernikahan Anda. Satu akun dapat membuat satu
            undangan.
          </p>
        </div>
        {invitation ? (
          <a
            href={`/u/${invitation.slug}`}
            className={styles.secondaryButton}
            target="_blank"
            rel="noreferrer"
          >
            Pratinjau undangan
          </a>
        ) : null}
      </div>

      <section className={styles.section}>
        <div className={styles.sectionHeaderRow}>
          <div>
            <h2 className={styles.sectionTitle}>Detail Undangan</h2>
            <p className={styles.sectionSubtitle}>
              Isi informasi dasar yang akan tampil di halaman undangan.
            </p>
          </div>
          {invitation ? (
            <span className={invitation.isPublished ? styles.badgePublished : styles.badgeDraft}>
              {invitation.isPublished ? "Publik" : "Draft"}
            </span>
          ) : null}
        </div>

        <InvitationForm initialValues={initialValues} saved={saved === "1"} />
      </section>
    </div>
  );
}
