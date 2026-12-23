"use client";
import { useState } from "react";
import css from "./studio.module.css";
export default function Login() {
  const [bad, setBad] = useState(false), [busy, setBusy] = useState(false);
  return (
    <form className={`wrap ${css.gate}`} onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setBad(false);
      const password = new FormData(e.currentTarget).get("password");
      const r = await fetch("/api/studio/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ password }) }).catch(() => null);
      if (r?.ok) location.reload(); else { setBusy(false); setBad(true); }
    }}>
      <h1>Studio</h1>
      <label className={css.field}><span>Password</span><input type="password" name="password" autoComplete="current-password" required autoFocus /></label>
      {bad ? <p role="alert" className={css.err}>That password didn’t work.</p> : null}
      <button className="btn primary" disabled={busy}>{busy ? "Signing in" : "Sign in"}</button>
    </form>
  );
}
