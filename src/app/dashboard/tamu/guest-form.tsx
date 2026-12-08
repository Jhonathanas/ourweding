"use client";

import { useActionState } from "react";
import { createGuestAction, type GuestFormState } from "@/app/actions/guest";
import styles from "../dashboard.module.css";

const initialState: GuestFormState = {};

export function GuestForm() {
  const [state, formAction, pending] = useActionState(
    createGuestAction,
    initialState
  );

  return (
    <form action={formAction} className={styles.form}>
      {state.success ? <p className={styles.success}>{state.success}</p> : null}
      {state.error ? <p className={styles.error}>{state.error}</p> : null}

      <div className={styles.formGrid}>
        <label className={styles.label}>
          Nama tamu <span className={styles.required}>*</span>
          <input
            className={styles.input}
            name="name"
            required
            minLength={2}
            placeholder="Contoh: Budi Santoso"
          />
        </label>

        <label className={styles.label}>
          No. WhatsApp (opsional)
          <input
            className={styles.input}
            name="phone"
            type="tel"
            placeholder="Contoh: 08123456789"
          />
        </label>

        <label className={styles.label}>
          Jumlah undangan (orang) <span className={styles.required}>*</span>
          <input
            className={styles.input}
            name="quota"
            type="number"
            min={1}
            max={100}
            defaultValue={1}
            required
          />
        </label>

        <label className={styles.label}>
          Catatan (opsional)
          <input
            className={styles.input}
            name="note"
            placeholder="Contoh: Keluarga, teman kantor"
          />
        </label>
      </div>

      <div className={styles.formActions}>
        <button type="submit" className={styles.primaryButton} disabled={pending}>
          {pending ? "Menambahkan..." : "Tambah tamu"}
        </button>
      </div>
    </form>
  );
}
