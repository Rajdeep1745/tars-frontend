"use client";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";

export function StaffSignIn() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@tars.local");
  const [password, setPassword] = useState("Tars@2026");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const result = await api<{ redirectTo: string }>("/auth/staff/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      router.replace(result.redirectTo);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to sign in.");
    } finally {
      setLoading(false);
    }
  }
  return (
    <form onSubmit={submit} className="mt-[30px] space-y-[18px]">
      <div>
        <label
          className="mb-2 block text-[13px] font-bold text-[#563447]"
          htmlFor="email"
        >
          Work email
        </label>
        <input
          className="w-full rounded-[9px] border border-[#bd557955] bg-white px-[14px] py-[13px] text-[var(--color-ink)] outline-none transition focus:border-[var(--color-rose-500)] focus-visible:ring-2 focus-visible:ring-[var(--color-rose-500)]/30"
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
        />
      </div>
      <div>
        <label
          className="mb-2 block text-[13px] font-bold text-[#563447]"
          htmlFor="password"
        >
          Password
        </label>
        <input
          className="w-full rounded-[9px] border border-[#bd557955] bg-white px-[14px] py-[13px] text-[var(--color-ink)] outline-none transition focus:border-[var(--color-rose-500)] focus-visible:ring-2 focus-visible:ring-[var(--color-rose-500)]/30"
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />
      </div>
      {error && (
        <p
          className="-mt-1 text-[13px] text-[var(--color-danger)]"
          role="alert"
        >
          {error}
        </p>
      )}
      <button
        className="flex w-full items-center justify-center rounded-[10px] bg-gradient-to-r from-[var(--color-wine-900)] to-[var(--color-rose-500)] px-[18px] py-[13px] font-bold text-white shadow-[0_12px_26px_#601d4930] transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-wine-900)] focus-visible:ring-offset-2"
        disabled={loading}
      >
        {loading ? "Signing in…" : "Sign in securely"}
      </button>
      <p className="text-center text-xs leading-relaxed text-[#765566]">
        Demo password: <code>Tars@2026</code>
      </p>
    </form>
  );
}
