"use client";

import { useEffect, useState } from "react";
import styles from "./invitation.module.css";

type Remaining = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  done: boolean;
};

function computeRemaining(target: number): Remaining {
  if (!Number.isFinite(target)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, done: true };
  }

  const diff = target - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, done: true };
  }

  const totalSeconds = Math.floor(diff / 1000);
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
    done: false,
  };
}

function CountdownUnit({ value, label }: { value: number; label: string }) {
  return (
    <div className={styles.countdownUnit}>
      <span className={styles.countdownValue}>{value}</span>
      <span className={styles.countdownUnitLabel}>{label}</span>
    </div>
  );
}

export function Countdown({ targetIso }: { targetIso: string }) {
  const [remaining, setRemaining] = useState<Remaining | null>(null);

  useEffect(() => {
    const target = new Date(targetIso).getTime();
    const update = () => setRemaining(computeRemaining(target));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [targetIso]);

  return (
    <div className={styles.countdown} aria-live="polite">
      {remaining === null ? (
        <p className={styles.countdownStatus}>Menghitung mundur...</p>
      ) : remaining.done ? (
        <p className={styles.countdownStatus}>
          Acara telah berlangsung. Terima kasih atas doa dan dukungan Anda.
        </p>
      ) : (
        <>
          <p className={styles.countdownLabel}>Menuju hari acara</p>
          <div className={styles.countdownGrid}>
            <CountdownUnit value={remaining.days} label="Hari" />
            <CountdownUnit value={remaining.hours} label="Jam" />
            <CountdownUnit value={remaining.minutes} label="Menit" />
            <CountdownUnit value={remaining.seconds} label="Detik" />
          </div>
        </>
      )}
    </div>
  );
}
