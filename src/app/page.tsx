import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-dvh overflow-hidden bg-[radial-gradient(circle_at_16%_15%,#167d8d40_0%,transparent_29%),radial-gradient(circle_at_76%_72%,#0b2d3f2e_0%,transparent_35%),#f1f4f4]">
      <nav className="mx-auto flex max-w-[1360px] items-center justify-between px-5 py-5 sm:px-8 sm:py-7">
        <Link href="/" className="inline-flex items-center gap-2.5 text-[15px] font-bold tracking-[0.08em]">
          <span className="grid size-[32px] place-items-center rounded-[10px] bg-[linear-gradient(135deg,var(--color-wine-950),var(--color-rose-500))] font-black text-white shadow-[0_8px_20px_#167d8d33]">T</span>
          <b>TARS</b>
        </Link>
        <div className="flex items-center gap-6 text-[13px] text-[var(--color-muted)]">
          <a
            className="hidden hover:text-[var(--color-wine-900)] sm:block"
            href="#access"
          >
            Access portals
          </a>
          <span className="rounded-full border border-[var(--color-border)] bg-white/80 px-3 py-2 text-[var(--color-muted)] shadow-sm">
            <i className="mr-2 inline-block size-2 rounded-full bg-[var(--color-success)]" />
            System operational
          </span>
        </div>
      </nav>
      <section className="mx-auto grid max-w-[1360px] gap-10 px-5 py-8 sm:px-8 lg:min-h-[calc(100dvh-92px)] lg:grid-cols-2 lg:items-center lg:gap-16 lg:py-10">
        <div className="max-w-[660px] lg:pb-8">
          <p className="m-0 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--color-wine-900)]">Traffic management platform</p>
          <h1 className="my-5 text-[clamp(42px,5.2vw,76px)] font-bold leading-[0.98] tracking-[-0.06em] text-[var(--color-wine-950)]">
            Traffic administration and regulation system
          </h1>
          <p className="max-w-[530px] text-lg font-medium leading-[1.55] text-[var(--color-muted)] sm:text-xl">
            Safer roads begin with clear operations.
          </p>
          <p className="mt-4 max-w-[540px] text-[15px] leading-[1.7] text-[var(--color-muted)]">
            One secure, jurisdiction-aware workspace for traffic enforcement teams and the vehicle owners they serve.
          </p>
          <div className="mt-9 flex items-center">
          <a
            href="#access"
            className="inline-flex min-h-12 items-center justify-center gap-3 rounded-xl bg-[linear-gradient(115deg,var(--color-wine-950),var(--color-rose-700),var(--color-rose-500))] px-5 py-3 font-bold text-white shadow-[0_16px_30px_#167d8d35] transition hover:-translate-y-0.5 hover:shadow-[0_20px_36px_#167d8d45] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-rose-500)] focus-visible:ring-offset-2"
          >
            Choose access portal <span aria-hidden="true">→</span>
          </a>
        </div>
        </div>
        <section id="access" className="rounded-[24px] border border-white/80 bg-white/75 p-5 shadow-[0_22px_60px_#0b2d3f12] backdrop-blur-sm sm:p-7">
          <div className="mb-5 flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="m-0 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--color-wine-900)]">Secure access</p>
            <h2 className="mt-2 text-[27px] font-bold tracking-[-0.04em] text-[var(--color-wine-900)]">
              Select your portal
            </h2>
          </div>
          <p className="m-0 text-sm text-[var(--color-muted)]">
            Each workspace is tailored to your verified role.
          </p>
        </div>
          <div className="grid gap-4 md:grid-cols-2">
          <Link
            href="/staff/sign-in"
            className="group min-h-[220px] rounded-[18px] border border-[var(--color-border)] bg-[linear-gradient(145deg,#fff_0%,#b9e4e8_100%)] p-6 shadow-[0_12px_30px_#0b2d3f0d] transition hover:-translate-y-1 hover:border-[var(--color-rose-500)] hover:shadow-[0_18px_35px_#167d8d20] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-rose-500)]"
          >
            <span
              className="grid size-10 place-items-center rounded-[10px] bg-[color:var(--color-rose-500)]/10 text-[23px] text-[var(--color-wine-900)]"
              aria-hidden="true"
            >
              ↗
            </span>
            <p className="mb-2 mt-5 text-[10px] font-bold uppercase tracking-[0.13em] text-[var(--color-wine-900)]">
              Authorised personnel
            </p>
            <h3 className="mb-[25px] text-[22px] font-semibold tracking-[-0.04em] text-[var(--color-wine-900)]">
              Staff operations
            </h3>
            <span className="text-[13px] text-[#6a4b5c]">
              Administrator, manager and officer access{" "}
              <b className="ml-2 text-[var(--color-wine-900)]">→</b>
            </span>
          </Link>
          <Link
            href="/owner/sign-in"
            className="group min-h-[220px] rounded-[18px] border border-[var(--color-border)] bg-[linear-gradient(145deg,#fff_0%,#167d8d30_100%)] p-6 shadow-[0_12px_30px_#0b2d3f0d] transition hover:-translate-y-1 hover:border-[var(--color-rose-500)] hover:shadow-[0_18px_35px_#167d8d20] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-rose-500)]"
          >
            <span
              className="grid size-10 place-items-center rounded-[10px] bg-[color:var(--color-rose-500)]/10 text-[23px] text-[var(--color-wine-900)]"
              aria-hidden="true"
            >
              →
            </span>
            <p className="mb-2 mt-5 text-[10px] font-bold uppercase tracking-[0.13em] text-[var(--color-wine-900)]">
              Vehicle records
            </p>
            <h3 className="mb-[25px] text-[22px] font-semibold tracking-[-0.04em] text-[var(--color-wine-900)]">
              Owner self service
            </h3>
            <span className="text-[13px] text-[#6a4b5c]">
              Challans, payments and notifications{" "}
              <b className="ml-2 text-[var(--color-wine-900)]">→</b>
            </span>
          </Link>
          </div>
        </section>
      </section>
    </main>
  );
}
