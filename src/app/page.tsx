import Link from "next/link";

const brand =
  "inline-flex items-center gap-2.5 text-[15px] font-bold tracking-[0.08em]";
const emblem =
  "grid size-[29px] place-items-center rounded-[9px] bg-[var(--color-wine-900)] font-black text-[var(--color-cream-100)]";
const eyebrow =
  "m-0 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--color-wine-900)]";

export default function Home() {
  return (
    <main className="min-h-dvh overflow-hidden bg-[radial-gradient(circle_at_12%_8%,#ffebb8aa_0%,transparent_26%),radial-gradient(circle_at_82%_6%,#bd557950_0%,transparent_30%),radial-gradient(circle_at_58%_100%,#ea9d9d4d_0%,transparent_32%),#fff]">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8 sm:py-[25px]">
        <Link href="/" className={brand}>
          <span className={emblem}>T</span>
          <b>TARS</b>
        </Link>
        <div className="flex items-center gap-6 text-[13px] text-[#6a4b5c]">
          <a
            className="hidden hover:text-[var(--color-wine-900)] sm:block"
            href="#access"
          >
            Access portals
          </a>
          <span className="rounded-full border border-[var(--color-border)] bg-white/70 px-3 py-2 text-[#6a4b5c]">
            <i className="mr-2 inline-block size-2 rounded-full bg-[var(--color-success)]" />
            System operational
          </span>
        </div>
      </nav>
      <section className="mx-auto max-w-4xl px-5 pb-20 pt-24 text-center sm:px-8 sm:pb-[110px] sm:pt-[130px]">
        <p className={eyebrow}>Traffic administration and regulation system</p>
        <h1 className="my-5 font-serif text-5xl font-semibold leading-[1.02] tracking-[-0.065em] text-[var(--color-wine-900)] sm:mb-6 sm:text-[clamp(48px,7vw,82px)]">
          Safer roads begin with{" "}
          <em className="bg-gradient-to-r from-[var(--color-wine-900)] to-[var(--color-rose-500)] bg-clip-text not-italic text-transparent">
            clear operations.
          </em>
        </h1>
        <p className="mx-auto max-w-[610px] text-base leading-[1.65] text-[#6a4b5c] sm:text-lg">
          One secure, jurisdiction-aware workspace for traffic enforcement teams
          and the vehicle owners they serve.
        </p>
        <div className="mt-9 flex items-center justify-center">
          <a
            href="#access"
            className="inline-flex items-center justify-center gap-3.5 rounded-[10px] bg-gradient-to-r from-[var(--color-wine-900)] to-[var(--color-rose-500)] px-[18px] py-[13px] font-bold text-white shadow-[0_12px_26px_#601d4930] transition hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-wine-900)] focus-visible:ring-offset-2"
          >
            Choose access portal <span aria-hidden="true">→</span>
          </a>
        </div>
      </section>
      <section
        id="access"
        className="mx-auto max-w-[1100px] px-5 pb-10 sm:px-8 sm:pb-[70px]"
      >
        <div className="mb-6 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className={eyebrow}>Secure access</p>
            <h2 className="mt-2 font-serif text-[27px] font-semibold tracking-[-0.04em] text-[var(--color-wine-900)]">
              Select your portal
            </h2>
          </div>
          <p className="m-0 text-sm text-[#6a4b5c]">
            Each workspace is tailored to your verified role.
          </p>
        </div>
        <div className="grid gap-[17px] md:grid-cols-2">
          <Link
            href="/staff/sign-in"
            className="group min-h-[210px] rounded-[15px] border border-[var(--color-border)] bg-[linear-gradient(145deg,#fffdf8_0%,#ffebb8b3_100%)] p-[27px] shadow-[0_12px_30px_#601d490d] transition hover:-translate-y-1 hover:border-[var(--color-rose-500)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-wine-900)]"
          >
            <span
              className="grid size-10 place-items-center rounded-[10px] bg-[color:var(--color-rose-500)]/10 text-[23px] text-[var(--color-wine-900)]"
              aria-hidden="true"
            >
              ⌘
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
            className="group min-h-[210px] rounded-[15px] border border-[var(--color-border)] bg-[linear-gradient(145deg,#fff8e9_0%,#ffe1cf_100%)] p-[27px] shadow-[0_12px_30px_#601d490d] transition hover:-translate-y-1 hover:border-[var(--color-rose-500)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-wine-900)]"
          >
            <span
              className="grid size-10 place-items-center rounded-[10px] bg-[color:var(--color-rose-500)]/10 text-[23px] text-[var(--color-wine-900)]"
              aria-hidden="true"
            >
              ⌁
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
    </main>
  );
}
