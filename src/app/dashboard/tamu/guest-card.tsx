"use client";

import { useActionState } from "react";
import type { RsvpStatus } from "@prisma/client";
import {
  deleteGuestAction,
  updateGuestAction,
  type GuestFormState,
} from "@/app/actions/guest";
import { RSVP_LABELS } from "@/lib/rsvp";
import { CopyLinkButton } from "./copy-link-button";
import styles from "../dashboard.module.css";

type GuestView = {
  id: string;
  name: string;
  phone: string | null;
  quota: number;
  note: string | null;
  token: string;
  rsvp: {
    status: RsvpStatus;
    pax: number;
    message: string | null;
  } | null;
};

const initialState: GuestFormState = {};

function statusClass(status: RsvpStatus | null): string {
  switch (status) {
    case "hadir":
      return styles.statusHadir;
    case "tidak_hadir":
      return styles.statusTidakHadir;
    case "ragu":
      return styles.statusRagu;
    default:
      return styles.statusPending;
  }
}

export function GuestCard({
  guest,
  personalUrl,
}: {
  guest: GuestView;
  personalUrl: string;
}) {
  const [state, formAction, pending] = useActionState(
    updateGuestAction,
    initialState
  );

  return (
    <article className={styles.guestCard}>
      <div className={styles.guestMain}>
        <div className={styles.guestHeader}>
          <div>
            <h3 className={styles.guestName}>{guest.name}</h3>
            <p className={styles.guestMeta}>
              Kuota {guest.quota} orang
              {guest.phone ? ` · ${guest.phone}` : ""}
              {guest.note ? ` · ${guest.note}` : ""}
            </p>
          </div>
          <span
            className={`${styles.statusBadge} ${statusClass(guest.rsvp?.status ?? null)}`}
          >
            {guest.rsvp ? RSVP_LABELS[guest.rsvp.status] : "Belum RSVP"}
            {guest.rsvp?.status === "hadir"
              ? ` · ${guest.rsvp.pax} orang`
              : ""}
          </span>
        </div>

        {guest.rsvp?.message ? (
          <p className={styles.guestNote}>&ldquo;{guest.rsvp.message}&rdquo;</p>
        ) : null}

        <div className={styles.linkBox}>
          <span className={styles.linkLabel}>Link personal</span>
          <code className={styles.linkValue}>{personalUrl}</code>
          <CopyLinkButton
            url={personalUrl}
            phone={guest.phone}
            guestName={guest.name}
          />
        </div>

        <div className={styles.guestFooter}>
          <details className={styles.editDetails}>
            <summary className={styles.editSummary}>Edit data tamu</summary>
            <form action={formAction} className={styles.form}>
              <input type="hidden" name="guestId" value={guest.id} />
              {state.error ? (
                <p className={styles.error}>{state.error}</p>
              ) : null}
              {state.success ? (
                <p className={styles.success}>{state.success}</p>
              ) : null}

              <div className={styles.formGrid}>
                <label className={styles.label}>
                  Nama tamu <span className={styles.required}>*</span>
                  <input
                    className={styles.input}
                    name="name"
                    required
                    minLength={2}
                    defaultValue={guest.name}
                  />
                </label>

                <label className={styles.label}>
                  No. WhatsApp (opsional)
                  <input
                    className={styles.input}
                    name="phone"
                    type="tel"
                    defaultValue={guest.phone ?? ""}
                  />
                </label>

                <label className={styles.label}>
                  Jumlah undangan (orang){" "}
                  <span className={styles.required}>*</span>
                  <input
                    className={styles.input}
                    name="quota"
                    type="number"
                    min={1}
                    max={100}
                    required
                    defaultValue={guest.quota}
                  />
                </label>

                <label className={styles.label}>
                  Catatan (opsional)
                  <input
                    className={styles.input}
                    name="note"
                    defaultValue={guest.note ?? ""}
                  />
                </label>
              </div>

              <div className={styles.formActions}>
                <button
                  type="submit"
                  className={styles.smallButton}
                  disabled={pending}
                >
                  {pending ? "Menyimpan..." : "Simpan perubahan"}
                </button>
              </div>
            </form>
          </details>

          <form action={deleteGuestAction}>
            <input type="hidden" name="guestId" value={guest.id} />
            <button
              type="submit"
              className={styles.dangerButton}
              onClick={(event) => {
                if (
                  !window.confirm(
                    `Hapus tamu "${guest.name}"? Link personal dan RSVP tamu ini juga akan terhapus.`
                  )
                ) {
                  event.preventDefault();
                }
              }}
            >
              Hapus tamu
            </button>
          </form>
        </div>
      </div>
    </article>
  );
}
