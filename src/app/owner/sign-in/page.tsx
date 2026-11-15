import Link from "next/link";
import { OwnerAccess } from "@/features/auth/owner-access";

export default function OwnerSignInPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center bg-[radial-gradient(circle_at_50%_0,#ea9d9d90_0%,transparent_48%),var(--color-cream-100)] p-5 sm:p-[30px]">
      <Link
        href="/"
        className="inline-flex self-start items-center gap-2.5 text-[15px] font-bold tracking-[0.08em]"
      >
        <span className="grid size-[29px] place-items-center rounded-[9px] bg-[var(--color-wine-900)] font-black text-[var(--color-cream-100)]">
          T
        </span>
        <b>TARS</b>
      </Link>
      <section className="mt-14 w-full max-w-[445px] rounded-[18px] border border-[var(--color-border)] bg-[var(--color-cream-50)] p-[25px] shadow-[0_30px_70px_#601d4920] sm:mt-[10vh] sm:p-[35px]">
        <p className="m-0 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--color-wine-900)]">
          Vehicle owner access
        </p>
        <h1 className="mb-1 mt-2 font-serif text-[38px] font-semibold leading-[1.08] tracking-[-0.05em] text-[var(--color-wine-900)]">
          Your road records, in one secure place.
        </h1>
        <p className="leading-relaxed text-[#765566]">
          Verify your mobile number and driving licence to see records for your
          linked vehicles.
        </p>
        <OwnerAccess />
        <p className="mt-6 text-center text-[13px] text-[#765566]">
          Authorised staff?{" "}
          <Link
            className="font-semibold text-[var(--color-wine-900)] hover:underline"
            href="/staff/sign-in"
          >
            Staff sign in
          </Link>
        </p>
      </section>
      <p className="mt-6 text-center text-xs text-[#6f4a5e]">
        🔒 Your details are encrypted and used only to verify account access.
      </p>
    </main>
  );
}
