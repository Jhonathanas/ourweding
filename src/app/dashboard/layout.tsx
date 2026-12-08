import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { logoutAction } from "@/app/actions/auth";
import styles from "./dashboard.module.css";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link href="/dashboard" className={styles.brand}>
            Our<span className={styles.accent}>Weding</span>
          </Link>
          <nav className={styles.nav}>
            <Link href="/dashboard" className={styles.navLink}>
              Ringkasan
            </Link>
            <Link href="/dashboard/undangan" className={styles.navLink}>
              Undangan
            </Link>
            <Link href="/dashboard/tamu" className={styles.navLink}>
              Tamu
            </Link>
          </nav>
          <div className={styles.userArea}>
            <span className={styles.userName}>{user.name}</span>
            <form action={logoutAction}>
              <button type="submit" className={styles.logoutButton}>
                Keluar
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className={styles.main}>{children}</main>
    </div>
  );
}
