"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { saveInvitationAction, type InvitationFormState } from "@/app/actions/invitation";
import styles from "../dashboard.module.css";

type InvitationValues = {
  coupleName: string;
  title: string;
  slug: string;
  eventDate: string;
  eventTime: string;
  location: string;
  mapsUrl: string;
  message: string;
  isPublished: boolean;
};

const initialState: InvitationFormState = {};

function slugifyPreview(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "")
    .slice(0, 60);
}

export function InvitationForm({
  initialValues,
  saved,
}: {
  initialValues: InvitationValues;
  saved: boolean;
}) {
  const [state, formAction, pending] = useActionState(saveInvitationAction, initialState);
  const [coupleName, setCoupleName] = useState(initialValues.coupleName);
  const [slug, setSlug] = useState(initialValues.slug);
  const [slugTouched, setSlugTouched] = useState(Boolean(initialValues.slug));

  useEffect(() => {
    if (!slugTouched) {
      setSlug(slugifyPreview(coupleName));
    }
  }, [coupleName, slugTouched]);

  const publicPath = useMemo(() => (slug ? `/u/${slug}` : "/u/slug-undangan"), [slug]);

  return (
    <form action={formAction} className={styles.form}>
      {saved && !state.error ? <p className={styles.success}>Undangan berhasil disimpan.</p> : null}
      {state.error ? <p className={styles.error}>{state.error}</p> : null}

      <div className={styles.formGrid}>
        <label className={styles.label}>
          Nama pasangan <span className={styles.required}>*</span>
          <input
            className={styles.input}
            name="coupleName"
            required
            value={coupleName}
            onChange={(e) => setCoupleName(e.target.value)}
            placeholder="Contoh: Budi & Ani"
          />
        </label>

        <label className={styles.label}>
          Judul acara (opsional)
          <input
            className={styles.input}
            name="title"
            defaultValue={initialValues.title}
            placeholder="Contoh: Undangan Pernikahan"
          />
        </label>

        <label className={styles.label}>
          Slug / link undangan <span className={styles.required}>*</span>
          <input
            className={styles.input}
            name="slug"
            required
            value={slug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(slugifyPreview(e.target.value));
            }}
            placeholder="budi-ani"
          />
          <span className={styles.hint}>Link publik: <code className={styles.code}>{publicPath}</code></span>
        </label>

        <label className={styles.label}>
          Tanggal acara <span className={styles.required}>*</span>
          <input
            className={styles.input}
            type="date"
            name="eventDate"
            required
            defaultValue={initialValues.eventDate}
          />
        </label>

        <label className={styles.label}>
          Waktu acara <span className={styles.required}>*</span>
          <input
            className={styles.input}
            type="time"
            name="eventTime"
            required
            defaultValue={initialValues.eventTime}
          />
        </label>

        <label className={styles.label}>
          Lokasi <span className={styles.required}>*</span>
          <input
            className={styles.input}
            name="location"
            required
            defaultValue={initialValues.location}
            placeholder="Contoh: Gedung Serbaguna, Jakarta"
          />
        </label>
      </div>

      <label className={styles.label}>
        Link Google Maps (opsional)
        <input
          className={styles.input}
          name="mapsUrl"
          type="url"
          defaultValue={initialValues.mapsUrl}
          placeholder="https://maps.google.com/..."
        />
      </label>

      <label className={styles.label}>
        Pesan / catatan (opsional)
        <textarea
          className={styles.textarea}
          name="message"
          rows={4}
          defaultValue={initialValues.message}
          placeholder="Tuliskan pesan singkat untuk para tamu..."
        />
      </label>

      <label className={styles.checkboxRow}>
        <input type="checkbox" name="isPublished" defaultChecked={initialValues.isPublished} />
        <span>
          <span className={styles.checkboxLabel}>Publikasikan undangan</span>
          <span className={styles.checkboxHint}>Jika aktif, halaman undangan dapat diakses publik.</span>
        </span>
      </label>

      <div className={styles.formActions}>
        <button type="submit" className={styles.primaryButton} disabled={pending}>
          {pending ? "Menyimpan..." : "Simpan undangan"}
        </button>
      </div>
    </form>
  );
}
