import Link from "next/link";
import styles from "./page.module.css";

export default function Home() {
  return (
    <main className={styles.main}>
      <div className={styles.container}>
        <p className={styles.badge}>Undangan Pernikahan Digital</p>
        <h1 className={styles.title}>
          Our<span className={styles.accent}>Weding</span>
        </h1>
        <p className={styles.subtitle}>
          Buat undangan pernikahan digital yang cantik, bagikan link personal ke
          setiap tamu, dan kelola RSVP dengan mudah — semuanya dalam satu tempat.
        </p>
        <div className={styles.actions}>
          <Link href="/register" className={styles.primaryButton}>
            Buat Undangan
          </Link>
          <Link href="/login" className={styles.secondaryButton}>
            Masuk
          </Link>
        </div>
        <div className={styles.features}>
          <div className={styles.feature}>
            <h3>Link Unik per Tamu</h3>
            <p>Setiap tamu mendapat tautan personal untuk konfirmasi kehadiran.</p>
          </div>
          <div className={styles.feature}>
            <h3>Kelola RSVP</h3>
            <p>Pantau siapa yang hadir, tidak hadir, atau masih ragu.</p>
          </div>
          <div className={styles.feature}>
            <h3>Mudah Dibagikan</h3>
            <p>Bagikan undangan lewat WhatsApp atau chat dengan sekali salin.</p>
          </div>
        </div>
        <p className={styles.note}>Gratis untuk memulai.</p>
      </div>
    </main>
  );
}
