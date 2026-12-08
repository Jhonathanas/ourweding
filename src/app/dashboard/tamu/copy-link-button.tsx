"use client";

import { useState } from "react";
import styles from "../dashboard.module.css";

function normalizeWhatsAppPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("62")) return digits;
  return digits;
}

export function CopyLinkButton({
  url,
  phone,
  guestName,
}: {
  url: string;
  phone?: string | null;
  guestName: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const input = document.createElement("input");
      input.value = url;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  const shareText = `Halo ${guestName}, kami mengundang Anda untuk hadir di acara pernikahan kami. Berikut link undangan personal Anda: ${url}`;
  const waNumber = phone ? normalizeWhatsAppPhone(phone) : "";
  const waUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(shareText)}`;

  return (
    <div className={styles.linkActions}>
      <button type="button" className={styles.smallButton} onClick={handleCopy}>
        {copied ? "Tersalin!" : "Salin link"}
      </button>
      <a
        className={styles.smallButtonOutline}
        href={waUrl}
        target="_blank"
        rel="noreferrer"
      >
        Kirim WhatsApp
      </a>
    </div>
  );
}
