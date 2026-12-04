"use client";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { useAlert } from "@/components/alert-provider";

export function StaffSignIn() {
  const router = useRouter();
  const { showAlert } = useAlert();
  const [mobile, setMobile] = useState("");
  const [challengeId, setChallengeId] = useState("");
  const [demoCode, setDemoCode] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  async function start(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    try {
      const result = await api<{ challengeId: string; demoCode?: string }>(
        "/auth/staff/start",
        {
          method: "POST",
          body: JSON.stringify({ mobile }),
        },
      );
      setChallengeId(result.challengeId);
      setDemoCode(result.demoCode ?? "");
      showAlert("info", "Verification code is ready. Enter it to continue.");
    } catch (err) {
      showAlert(
        "danger",
        err instanceof ApiError ? err.message : "Unable to start sign-in.",
      );
    } finally {
      setLoading(false);
    }
  }
  async function verify(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    try {
      const result = await api<{ redirectTo: string }>(
        "/auth/staff/verify-otp",
        {
          method: "POST",
          body: JSON.stringify({ challengeId, otp }),
        },
      );
      showAlert("success", "Signed in successfully.");
      router.replace(result.redirectTo);
    } catch (err) {
      showAlert(
        "danger",
        err instanceof ApiError
          ? err.message
          : "The code could not be verified.",
      );
    } finally {
      setLoading(false);
    }
  }

  if (challengeId)
    return (
      <form onSubmit={verify} className="mt-[30px] space-y-[18px]">
        <p className="text-center text-[15px] text-[var(--color-muted)]">
          Enter the six-digit development code shown below for {mobile}.
        </p>
        <label
          className="block text-[15px] font-bold text-[var(--color-ink)]"
          htmlFor="staff-otp"
        >
          One-time password
        </label>
        <input
          id="staff-otp"
          className="w-full rounded-[9px] border border-[var(--color-border)] bg-white px-[14px] py-[13px] text-[var(--color-ink)] outline-none transition focus:border-[var(--color-rose-500)] focus-visible:ring-2 focus-visible:ring-[var(--color-rose-500)]/30"
          inputMode="numeric"
          pattern="[0-9]{6}"
          maxLength={6}
          value={otp}
          onChange={(event) => setOtp(event.target.value.replace(/\D/g, ""))}
          autoFocus
          required
        />
        {demoCode && (
          <p className="rounded-md bg-[var(--color-cream-100)]/50 p-2 text-center text-[15px] text-[var(--color-wine-900)]">
            Development code: <strong>{demoCode}</strong>
          </p>
        )}
        <button
          className="flex w-full items-center justify-center rounded-[10px] bg-[linear-gradient(115deg,var(--color-wine-950),var(--color-rose-700),var(--color-rose-500))] px-[18px] py-[13px] font-bold text-white shadow-[0_12px_26px_#167d8d30] transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-rose-500)] focus-visible:ring-offset-2"
          disabled={loading}
        >
          {loading ? "Verifying…" : "Verify and continue"}
        </button>
        <button
          type="button"
          className="w-full py-3 text-[15px] text-[var(--color-wine-900)] underline-offset-4 hover:underline"
          onClick={() => {
            setChallengeId("");
            setOtp("");
          }}
        >
          Use a different number
        </button>
      </form>
    );
  return (
    <form onSubmit={start} className="mt-[30px] space-y-[18px]">
      <div>
        <label
          className="mb-2 block text-[15px] font-bold text-[var(--color-ink)]"
          htmlFor="staff-mobile"
        >
          Mobile number
        </label>
        <input
          className="w-full rounded-[9px] border border-[var(--color-border)] bg-white px-[14px] py-[13px] text-[var(--color-ink)] outline-none transition focus:border-[var(--color-rose-500)] focus-visible:ring-2 focus-visible:ring-[var(--color-rose-500)]/30"
          id="staff-mobile"
          type="tel"
          inputMode="numeric"
          pattern="[0-9]{10}"
          maxLength={10}
          value={mobile}
          onChange={(e) => setMobile(e.target.value.replace(/\D/g, ""))}
          autoComplete="tel"
          required
        />
      </div>
      <button
        className="flex w-full items-center justify-center rounded-[10px] bg-[linear-gradient(115deg,var(--color-wine-950),var(--color-rose-700),var(--color-rose-500))] px-[18px] py-[13px] font-bold text-white shadow-[0_12px_26px_#167d8d30] transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-rose-500)] focus-visible:ring-offset-2"
        disabled={loading}
      >
        {loading ? "Sending code…" : "Continue to verification"}
      </button>
    </form>
  );
}
