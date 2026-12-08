/**
 * Redesign chrome — header, footer and shared styles matching the
 * redesigned static homepage (public/index.html) exactly: same nav
 * (Home | Services | Sectors | About | Insights | Contact), same palette
 * (deep green #0e3733, gold #e8a44c, white/cream), same typography and
 * spacing, same simple footer (copyright, Privacy, LinkedIn).
 *
 * The CSS is the homepage's own stylesheet, scoped under .rd so it does
 * not leak into the older app pages. Plain (unlayered) CSS so these rules
 * win over Tailwind's layered utilities, as with .sector-page in
 * globals.css. Standing rule: no dark text on dark green — text on green
 * is white or gold; dark text appears only on the gold buttons, exactly
 * as on the homepage.
 */

const css = `
.rd{
  --bg:#0e3733; --surface:#15413c; --surface-2:#1d4f47; --ink:#f2f7f2; --muted:#d7e8df; --line:#2e6258;
  --brand:#e8a44c; --brand-ink:#241503; --accent:#f0b269;
  --radius:14px; --radius-s:10px;
  background:var(--bg); color:var(--ink);
  font-family:system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  line-height:1.6; font-size:16.5px;
}
.rd *, .rd *::before, .rd *::after{box-sizing:border-box}
.rd h1,.rd h2,.rd h3{font-family:ui-serif, Georgia, Cambria, "Times New Roman", Times, serif;line-height:1.12;margin:0;font-weight:600;letter-spacing:-0.01em}
.rd p{margin:0}
.rd a{color:inherit}
.rd .wrap{max-width:1120px;margin:0 auto;padding-left:clamp(24px,5vw,44px);padding-right:clamp(24px,5vw,44px)}
@media (max-width:560px){ .rd .wrap{padding-left:max(26px, env(safe-area-inset-left));padding-right:max(26px, env(safe-area-inset-right))} }
.rd header{position:sticky;top:0;z-index:20;background:color-mix(in srgb,var(--bg) 92%,transparent);backdrop-filter:blur(10px);border-bottom:1px solid var(--line)}
.rd .nav{display:flex;align-items:center;gap:18px;padding-top:14px;padding-bottom:14px;flex-wrap:wrap}
.rd .brand-logo{display:inline-flex;align-items:center;background:#ffffff;border-radius:10px;padding:6px 10px}
.rd .brand-logo img{display:block;height:60px;width:auto}
@media (max-width:767px){.rd .brand-logo img{height:52px}}
.rd .navlinks{display:flex;gap:4px;margin-left:auto;flex-wrap:wrap;align-items:center}
.rd .navlinks a{text-decoration:none;font-size:15px;font-weight:600;padding:10px 13px;border-radius:999px;min-height:40px;display:inline-flex;align-items:center}
.rd .navlinks a:hover{background:var(--surface-2)}
.rd .navlinks a[aria-current="page"]{color:var(--accent)}
.rd .btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;text-decoration:none;font-weight:700;font-size:16px;padding:14px 26px;border-radius:999px;min-height:48px;border:1px solid transparent;cursor:pointer}
.rd .btn-primary{background:var(--brand);color:var(--brand-ink)}
.rd .hero{padding-top:clamp(56px,9vw,104px);padding-bottom:clamp(48px,7vw,80px)}
.rd .hero-in{max-width:820px}
.rd .eyebrow{font-size:13px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--accent);margin-bottom:18px}
.rd h1{font-size:clamp(42px,6.2vw,68px)}
.rd .lede{margin-top:22px;font-size:clamp(18px,2.4vw,21px);color:var(--muted);max-width:36em}
.rd section{padding:clamp(52px,7vw,84px) 0}
.rd .sec-head{max-width:680px;margin-bottom:30px}
.rd .sec-head h2{font-size:clamp(30px,4vw,42px);margin-bottom:10px}
.rd .sec-head p{color:var(--muted);font-size:17px}
.rd .num{font-family:ui-serif, Georgia, Cambria, "Times New Roman", Times, serif;font-size:32px;color:var(--accent);font-weight:700;margin-bottom:8px;line-height:1.12}
.rd .two{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.rd .grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}
.rd .card{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);padding:30px}
.rd .card h3{font-size:22px;margin-bottom:10px}
.rd .card p{color:var(--muted);font-size:16px}
.rd .kicker{font-size:12px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:var(--accent);margin-bottom:10px}
.rd .card ul{margin:0;padding-left:20px;color:var(--muted);font-size:16px}
.rd .card ul li{margin-bottom:8px}
.rd .card ul li:last-child{margin-bottom:0}
.rd .card ul li strong{color:var(--ink)}
.rd .outcome p{color:var(--ink);font-size:17px}
.rd .panel{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);padding:clamp(28px,4vw,40px)}
.rd .panel h2{font-size:clamp(30px,4vw,42px);margin-bottom:10px}
.rd .panel p{color:var(--muted);font-size:17px;max-width:46em}
.rd .contact-row{display:flex;gap:12px;flex-wrap:wrap;margin-top:24px;align-items:center}
.rd footer{border-top:1px solid var(--line);padding:28px 0 40px;color:#d7e8df;font-size:14.5px}
.rd footer .wrap{display:flex;gap:14px;flex-wrap:wrap;justify-content:space-between;align-items:center}
.rd footer a{font-weight:600;text-decoration:underline;text-underline-offset:2px}
@media (max-width:900px){ .rd .two,.rd .grid3{grid-template-columns:1fr} .rd .navlinks{margin-left:0} }
`

export function RedesignStyle() {
  return <style dangerouslySetInnerHTML={{ __html: css }} />
}

const NAV_ITEMS = [
  { key: 'home', label: 'Home', href: '/' },
  { key: 'services', label: 'Services', href: '/services/' },
  { key: 'sectors', label: 'Sectors', href: '/sectors/' },
  { key: 'about', label: 'About', href: '/about/' },
  { key: 'insights', label: 'Insights', href: '/insights/' },
  { key: 'contact', label: 'Contact', href: '/contact/' },
]

export function RedesignHeader({ current }: { current?: string }) {
  return (
    <header>
      <div className="wrap nav">
        <a className="brand" href="/" aria-label="Carlos Alves Consulting — home">
          <span className="brand-logo">
            <img
              src="/assets/logo-carlos-alves.jpg"
              alt="Carlos Alves Consulting — carlosalves.uk"
            />
          </span>
        </a>
        <nav className="navlinks" aria-label="Main">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.key}
              href={item.href}
              aria-current={current === item.key ? 'page' : undefined}
            >
              {item.label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  )
}

export function RedesignFooter() {
  return (
    <footer>
      <div className="wrap">
        <span>
          © Carlos Alves Consulting — Independent Data &amp; AI consultancy,
          London, UK.
        </span>
        <span>
          <a href="/privacy">Privacy</a> ·{' '}
          <a
            href="https://www.linkedin.com/in/carlos-alves-one"
            target="_blank"
            rel="noopener"
          >
            LinkedIn
          </a>
        </span>
      </div>
    </footer>
  )
}
