import Link from "next/link";
import { StaffSignIn } from "@/features/auth/staff-sign-in";

export default function StaffSignInPage() {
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
          <p className="m-0 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--color-cream-100)]">
            Operational access
          </p>
          <h1 className="my-4 text-[clamp(40px,4.4vw,65px)] font-bold leading-[1.03] tracking-[-0.065em]">
            Built for accountable road safety.
          </h1>
          <p className="max-w-[430px] leading-[1.7] text-[var(--color-cream-100)]">
            Protected access for authorised TARS administration and field
            operations teams.
          </p>
        </div>
        <div className="hidden text-[13px] text-[var(--color-cream-100)] sm:block">
          <span className="mr-2 inline-grid size-[21px] place-items-center rounded-full bg-emerald-300/15 text-emerald-200">
            ✓
          </span>{" "}
          Every sensitive action is logged and scoped to your role.
        </div>
      </section>
      <section className="grid place-items-center p-[25px] sm:p-[35px]">
        <div className="w-full max-w-[390px]">
          <p className="m-0 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--color-wine-900)]">
            Staff portal
          </p>
          <h2 className="mb-1 mt-2 text-[35px] font-bold tracking-[-0.05em] text-[var(--color-wine-900)]">
            Welcome back
          </h2>
          <p className="leading-relaxed text-[#765566]">
            Sign in with your authorised TARS account.
          </p>
          <StaffSignIn />
          <p className="mt-6 text-center text-[13px] text-[#765566]">
            Looking for your vehicle records?{" "}
            <Link
              className="font-semibold text-[var(--color-wine-900)] hover:underline"
              href="/owner/sign-in"
            >
              Owner sign in
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
