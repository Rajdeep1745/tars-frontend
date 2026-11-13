import Link from "next/link";


export default function Home() {
  return (
    <main className="landing">
      <nav className="landing-nav">
        <Link href="/" className="brand">
          <span>T</span>
          <b>TARS</b>
        </Link>
        <div>
          <a href="#access">Access portals</a>
          <span className="system-live">
            <i /> System operational
          </span>
        </div>
      </nav>
      <section className="hero">
        <p className="eyebrow">Traffic administration and regulation system</p>
        <h1>
          Safer roads begin with <em>clear operations.</em>
        </h1>
        <p>
          One secure, jurisdiction-aware workspace for traffic enforcement teams
          and the vehicle owners they serve.
        </p>
        <div className="hero-actions">
          <a href="#access" className="button primary">
            Choose access portal <span>→</span>
          </a>
        </div>
      </section>
      <section id="access" className="portal-selector">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Secure access</p>
            <h2>Select your portal</h2>
          </div>
          <p>Each workspace is tailored to your verified role.</p>
        </div>
        <div className="role-grid">
          <Link href="/staff/sign-in" className="role-card">
            <span className="role-icon">⌘</span>
            <p>Authorised personnel</p>
            <h3>Staff operations</h3>
            <span>
              Administrator, manager and officer access <b>→</b>
            </span>
          </Link>
          <Link href="/owner/sign-in" className="role-card owner">
            <span className="role-icon">⌁</span>
            <p>Vehicle records</p>
            <h3>Owner self service</h3>
            <span>
              Challans, payments and notifications <b>→</b>
            </span>
          </Link>
        </div>
      </section>
    </main>
  );
}
