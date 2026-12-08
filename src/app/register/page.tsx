import Link from "next/link";
import { RegisterForm } from "./register-form";
import styles from "../auth.module.css";

export const metadata = {
  title: "Daftar - OurWeding",
};

export default function RegisterPage() {
  return (
    <main className={styles.main}>
      <div className={styles.card}>
        <Link href="/" className={styles.brand}>
          Our<span className={styles.accent}>Weding</span>
        </Link>
        <h1 className={styles.title}>Buat akun</h1>
        <p className={styles.subtitle}>
          Mulai buat undangan pernikahan digital Anda.
        </p>
        <RegisterForm />
        <p className={styles.footerText}>
          Sudah punya akun?{" "}
          <Link href="/login" className={styles.link}>
            Masuk
          </Link>
        </p>
      </div>
    </main>
  );
}
