"use client";

import { useActionState } from "react";
import { registerAction, type AuthState } from "@/app/actions/auth";
import styles from "../auth.module.css";

const initialState: AuthState = {};

export function RegisterForm() {
  const [state, formAction, pending] = useActionState(registerAction, initialState);

  return (
    <form action={formAction} className={styles.form}>
      {state.error ? <p className={styles.error}>{state.error}</p> : null}

      <label className={styles.label}>
        Nama
        <input
          className={styles.input}
          type="text"
          name="name"
          placeholder="Nama Anda"
          required
          autoComplete="name"
        />
      </label>

      <label className={styles.label}>
        Email
        <input
          className={styles.input}
          type="email"
          name="email"
          placeholder="nama@email.com"
          required
          autoComplete="email"
        />
      </label>

      <label className={styles.label}>
        Kata sandi
        <input
          className={styles.input}
          type="password"
          name="password"
          placeholder="Minimal 8 karakter"
          required
          minLength={8}
          autoComplete="new-password"
        />
      </label>

      <button type="submit" className={styles.submit} disabled={pending}>
        {pending ? "Membuat akun..." : "Daftar"}
      </button>
    </form>
  );
}
