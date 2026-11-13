"use client";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";

export function StaffSignIn() {
  const router = useRouter(); const [email, setEmail] = useState("admin@tars.local"); const [password, setPassword] = useState("Tars@2026"); const [error, setError] = useState(""); const [loading, setLoading] = useState(false);
  async function submit(event: FormEvent) { event.preventDefault(); setLoading(true); setError(""); try { const result = await api<{ redirectTo: string }>("/auth/staff/login", { method: "POST", body: JSON.stringify({ email, password }) }); router.replace(result.redirectTo); } catch (err) { setError(err instanceof ApiError ? err.message : "Unable to sign in."); } finally { setLoading(false); } }
  return <form onSubmit={submit} className="auth-form">
    <div className="field"><label htmlFor="email">Work email</label><input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required /></div>
    <div className="field"><label htmlFor="password">Password</label><input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required /></div>
    {error && <p className="form-error" role="alert">{error}</p>}
    <button className="button primary full" disabled={loading}>{loading ? "Signing in…" : "Sign in securely"}</button>
    <p className="form-note">Demo password: <code>Tars@2026</code></p>
  </form>;
}
