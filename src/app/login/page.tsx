import Link from "next/link";
import { LoginForm } from "./login-form";
import styles from "../auth.module.css";

export const metadata = {
  title: "Masuk - OurWeding",
};

export default function LoginPage() {
  return (
    <main className={styles.main}>
      <div className={styles.card}>
        <Link href="/" className={styles.brand}>
          Our<span className={styles.accent}>Weding</span>
        </Link>
        <h1 className={styles.title}>Masuk</h1>
        <p className={styles.subtitle}>Kelola undangan dan RSVP Anda.</p>
        <LoginForm />
        <p className={styles.footerText}>
          Belum punya akun?{" "}
          <Link href="/register" className={styles.link}>
            Daftar
          </Link>
        </p>
      </div>
    </main>
  );
}
