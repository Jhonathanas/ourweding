"use client";

import { useActionState } from "react";
import { loginAction, type AuthState } from "@/app/actions/auth";
import styles from "../auth.module.css";

const initialState: AuthState = {};

export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, initialState);

  return (
    <form action={formAction} className={styles.form}>
      {state.error ? <p className={styles.error}>{state.error}</p> : null}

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
          placeholder="Kata sandi Anda"
          required
          autoComplete="current-password"
        />
      </label>

      <button type="submit" className={styles.submit} disabled={pending}>
        {pending ? "Masuk..." : "Masuk"}
      </button>
    </form>
  );
}
