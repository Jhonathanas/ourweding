"use client";

import { useActionState, useState } from "react";
import type { RsvpStatus } from "@prisma/client";
import { submitRsvpAction, type RsvpFormState } from "@/app/actions/rsvp";
import { RSVP_LABELS, RSVP_STATUSES } from "@/lib/rsvp";
import styles from "./invitation.module.css";

type ExistingRsvp = {
  status: RsvpStatus;
  pax: number;
  message: string | null;
} | null;

const initialState: RsvpFormState = {};

export function RsvpForm({
  slug,
  token,
  quota,
  existing,
}: {
  slug: string;
  token: string;
  quota: number;
  existing: ExistingRsvp;
}) {
  const [state, formAction, pending] = useActionState(
    submitRsvpAction,
    initialState
  );
  const [status, setStatus] = useState<RsvpStatus | "">(existing?.status ?? "");

  return (
    <form action={formAction} className={styles.rsvpForm}>
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="token" value={token} />

      {existing ? (
        <p className={styles.rsvpExisting}>
          Anda sudah mengisi konfirmasi. Perbarui jawaban di bawah jika ada
          perubahan.
        </p>
      ) : null}

      {state.error ? <p className={styles.rsvpError}>{state.error}</p> : null}
      {state.success ? (
        <p className={styles.rsvpSuccess}>{state.success}</p>
      ) : null}

      <fieldset className={styles.rsvpFieldset}>
        <legend className={styles.rsvpLegend}>
          Konfirmasi kehadiran <span className={styles.required}>*</span>
        </legend>
        <div className={styles.rsvpOptions}>
          {RSVP_STATUSES.map((value) => (
            <label
              key={value}
              className={`${styles.rsvpOption} ${
                status === value ? styles.rsvpOptionActive : ""
              }`}
            >
              <input
                type="radio"
                name="status"
                value={value}
                required
                checked={status === value}
                onChange={() => setStatus(value)}
              />
              <span>{RSVP_LABELS[value]}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {status === "hadir" ? (
        <label className={styles.rsvpLabel}>
          Jumlah orang yang hadir (maks. {quota})
          <input
            className={styles.rsvpInput}
            type="number"
            name="pax"
            min={1}
            max={quota}
            required
            defaultValue={existing?.status === "hadir" ? existing.pax : 1}
          />
        </label>
      ) : null}

      <label className={styles.rsvpLabel}>
        Ucapan / pesan (opsional)
        <textarea
          className={styles.rsvpTextarea}
          name="message"
          rows={4}
          defaultValue={existing?.message ?? ""}
          placeholder="Tuliskan doa atau pesan untuk mempelai..."
        />
      </label>

      <button type="submit" className={styles.rsvpSubmit} disabled={pending}>
        {pending
          ? "Mengirim..."
          : existing
            ? "Perbarui konfirmasi"
            : "Kirim konfirmasi"}
      </button>
    </form>
  );
}
