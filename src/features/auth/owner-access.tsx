"use client";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { useAlert } from "@/components/alert-provider";

type Stage = "identity" | "otp";
type Mode = "sign_in" | "sign_up";
export function OwnerAccess() {
  const router = useRouter();
  const { showAlert } = useAlert();
  const [stage, setStage] = useState<Stage>("identity");
  const [mode, setMode] = useState<Mode>("sign_in");
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("9876543210");
  const [licenceNumber, setLicence] = useState("KA01 20210001234");
  const [challengeId, setChallengeId] = useState("");
  const [otp, setOtp] = useState("");
  const [demoCode, setDemoCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (error) showAlert("danger", error);
  }, [error, showAlert]);
  async function start(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const result = await api<{ challengeId: string; demoCode?: string }>(
        mode === "sign_up" ? "/auth/owner/signup/start" : "/auth/owner/start",
        {
          method: "POST",
          body: JSON.stringify({
            name: mode === "sign_up" ? name.trim() : undefined,
            mobile,
            licenceNumber,
          }),
        },
      );
      setChallengeId(result.challengeId);
      setDemoCode(result.demoCode ?? "");
      setStage("otp");
      showAlert("info", "Verification code is ready. Enter it to continue.");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "We could not start verification.",
      );
    } finally {
      setLoading(false);
    }
  }
  async function verify(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const result = await api<{ redirectTo: string }>(
        mode === "sign_up"
          ? "/auth/owner/signup/verify-otp"
          : "/auth/owner/verify-otp",
        { method: "POST", body: JSON.stringify({ challengeId, otp }) },
      );
      showAlert(
        "success",
        mode === "sign_up"
          ? "Owner account created."
          : "Signed in successfully.",
      );
      router.replace(result.redirectTo);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "The code could not be verified.",
      );
    } finally {
      setLoading(false);
    }
  }
  if (stage === "otp")
    return (
      <form onSubmit={verify} className="mt-[30px] space-y-[18px]">
        <p className="text-center text-[15px] leading-relaxed text-[var(--color-muted)]">
          Enter the six-digit development code shown below.
        </p>
        <div>
          <label
            className="mb-2 block text-[15px] font-bold text-[var(--color-ink)]"
            htmlFor="otp"
          >
            One-time password
          </label>
          <input
            className="w-full rounded-[9px] border border-[var(--color-border)] bg-white px-[14px] py-[13px] text-[var(--color-ink)] outline-none transition focus:border-[var(--color-rose-500)] focus-visible:ring-2 focus-visible:ring-[var(--color-rose-500)]/30"
            id="otp"
            inputMode="numeric"
            pattern="[0-9]{6}"
            maxLength={6}
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
            autoFocus
            required
          />
        </div>
        {demoCode && (
          <p className="rounded-md bg-[var(--color-cream-100)]/50 p-2 text-center text-[15px] text-[var(--color-wine-900)]">
            Development code: <strong>{demoCode}</strong>
          </p>
        )}
        <button
          className="flex w-full items-center justify-center rounded-[10px] bg-[linear-gradient(115deg,var(--color-wine-950),var(--color-rose-700),var(--color-rose-500))] px-[18px] py-[13px] font-bold text-white shadow-[0_12px_26px_#167d8d30] transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-rose-500)] focus-visible:ring-offset-2"
          disabled={loading}
        >
          {loading
            ? "Verifying…"
            : mode === "sign_up"
              ? "Create account"
              : "Verify and continue"}
        </button>
        <button
          className="w-full py-3 text-[15px] text-[var(--color-wine-900)] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-wine-900)]"
          type="button"
          onClick={() => setStage("identity")}
        >
          Use different details
        </button>
      </form>
    );
  return (
    <form onSubmit={start} className="mt-[30px] space-y-[18px]">
      <h3 className="text-xl font-bold text-[var(--color-wine-900)]">
        {mode === "sign_up" ? "Create a vehicle owner account" : "Sign in"}
      </h3>
      {mode === "sign_up" && (
        <div>
          <label
            className="mb-2 block text-[15px] font-bold text-[var(--color-ink)]"
            htmlFor="owner-name"
          >
            Vehicle owner name
          </label>
          <input
            className="w-full rounded-[9px] border border-[var(--color-border)] bg-white px-[14px] py-[13px] text-[var(--color-ink)] outline-none transition focus:border-[var(--color-rose-500)] focus-visible:ring-2 focus-visible:ring-[var(--color-rose-500)]/30"
            id="owner-name"
            autoComplete="name"
            minLength={2}
            maxLength={100}
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
          />
        </div>
      )}
      <div>
        <label
          className="mb-2 block text-[15px] font-bold text-[var(--color-ink)]"
          htmlFor="mobile"
        >
          Mobile number
        </label>
        <input
          className="w-full rounded-[9px] border border-[var(--color-border)] bg-white px-[14px] py-[13px] text-[var(--color-ink)] outline-none transition focus:border-[var(--color-rose-500)] focus-visible:ring-2 focus-visible:ring-[var(--color-rose-500)]/30"
          id="mobile"
          inputMode="numeric"
          maxLength={10}
          value={mobile}
          onChange={(e) => setMobile(e.target.value.replace(/\D/g, ""))}
          required
        />
      </div>
      <div>
        <label
          className="mb-2 block text-[15px] font-bold text-[var(--color-ink)]"
          htmlFor="licence"
        >
          Driving licence number
        </label>
        <input
          className="w-full rounded-[9px] border border-[var(--color-border)] bg-white px-[14px] py-[13px] text-[var(--color-ink)] outline-none transition focus:border-[var(--color-rose-500)] focus-visible:ring-2 focus-visible:ring-[var(--color-rose-500)]/30"
          id="licence"
          value={licenceNumber}
          onChange={(e) => setLicence(e.target.value)}
          required
        />
      </div>
      <button
        className="flex w-full items-center justify-center rounded-[10px] bg-[linear-gradient(115deg,var(--color-wine-950),var(--color-rose-700),var(--color-rose-500))] px-[18px] py-[13px] font-bold text-white shadow-[0_12px_26px_#167d8d30] transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-rose-500)] focus-visible:ring-offset-2"
        disabled={loading}
      >
        {loading
          ? "Checking details…"
          : mode === "sign_up"
            ? "Continue to sign up"
            : "Continue to verification"}
      </button>
      <p className="text-center text-[15px] leading-relaxed text-[var(--color-muted)]">
        {mode === "sign_up"
          ? "Your driving licence number will be shared across all vehicles you add."
          : "We use both verified details together to protect your vehicle records."}
      </p>
      <button
        type="button"
        onClick={() => {
          setMode(mode === "sign_in" ? "sign_up" : "sign_in");
          setName("");
          setMobile("");
          setLicence("");
          setError("");
        }}
        className="min-h-11 w-full rounded-lg border border-teal-800 px-4 text-[15px] font-bold text-teal-900 transition hover:bg-teal-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
      >
        {mode === "sign_up" ? "Back to sign in" : "New owner? Sign up"}
      </button>
    </form>
  );
}
