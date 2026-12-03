"use client";

import { useActionState } from "react";
import { signIn } from "./actions";

export default function LoginPage() {
  const [state, action, pending] = useActionState(signIn, undefined);
  return (
    <main style={{ maxWidth: 380 }}>
      <h1>Generator Fleet Tracker</h1>
      <p className="sub">Sign in to continue.</p>
      <form action={action} className="stack panel">
        {state?.error && <p className="error" role="alert">{state.error}</p>}
        <label>Email<input name="email" type="email" autoComplete="username" required /></label>
        <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
        <button type="submit" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
      </form>
    </main>
  );
}
