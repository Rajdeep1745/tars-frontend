import Link from "next/link";
import { OwnerAccess } from "@/features/auth/owner-access";

export default function OwnerSignInPage() {
  return (
    <main className="grid min-h-dvh bg-[var(--color-cream-50)] md:grid-cols-2">
      <section className="flex min-h-[310px] flex-col justify-between bg-[radial-gradient(circle_at_85%_15%,#b9e4e855_0%,transparent_34%),linear-gradient(155deg,var(--color-wine-950)_0%,var(--color-wine-900)_48%,var(--color-rose-500)_100%)] px-7 py-7 text-white sm:px-12 sm:py-[42px] md:px-[max(8vw,48px)]">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-[15px] font-bold tracking-[0.08em]"
        >
          <span className="grid size-[29px] place-items-center rounded-[9px] bg-[var(--color-cream-100)] font-black text-[var(--color-wine-900)]">
            T
          </span>
          <b>TARS</b>
        </Link>
        <div className="max-w-[500px]">
          <p className="m-0 text-[15px] font-bold uppercase tracking-[0.16em] text-[var(--color-cream-100)]">
            Vehicle owner access
          </p>
          <h1 className="my-4 text-[clamp(40px,4.4vw,65px)] font-bold leading-[1.03] tracking-[-0.065em]">
            Your road records, securely connected.
          </h1>
          <p className="max-w-[430px] leading-[1.7] text-[var(--color-cream-100)]">
            Verify your registered mobile number and driving licence to access
            your linked vehicle records.
          </p>
        </div>
        <div className="hidden text-[15px] text-[var(--color-cream-100)] sm:block">
          <span className="mr-2 inline-grid size-[21px] place-items-center rounded-full bg-emerald-300/15 text-emerald-200">
            ✓
          </span>{" "}
          Your records remain protected through identity verification.
        </div>
      </section>
      <section className="grid place-items-center p-[25px] sm:p-[35px]">
        <div className="w-full max-w-[390px]">
          <p className="m-0 text-[15px] font-bold uppercase tracking-[0.16em] text-[var(--color-wine-900)]">
            Vehicle owner portal
          </p>
          <h2 className="mb-1 mt-2 text-[35px] font-bold tracking-[-0.05em] text-[var(--color-wine-900)]">
            Access your records
          </h2>
          <p className="leading-relaxed text-[#765566]">
            Use the mobile number and driving licence linked to your account.
          </p>
          <OwnerAccess />
          <p className="mt-6 text-center text-[15px] text-[#765566]">
            Authorised staff?{" "}
            <Link
              className="font-semibold text-[var(--color-wine-900)] hover:underline"
              href="/staff/sign-in"
            >
              Staff sign in
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
