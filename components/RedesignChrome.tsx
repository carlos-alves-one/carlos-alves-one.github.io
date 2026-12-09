/**
 * Redesign chrome — header, footer and shared styles matching the
 * redesigned static homepage (public/index.html) exactly: same header
 * (logo mark + wordmark, icon nav with Services/Sectors dropdowns, gold
 * pill on the current page, gold Book a Consultation button, gold wave
 * line, sticky; hamburger menu on narrow screens), same palette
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

import type { ReactNode } from 'react'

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
.rd header{position:sticky;top:0;z-index:20;background:color-mix(in srgb,var(--bg) 94%,transparent);backdrop-filter:blur(10px);border-bottom:1px solid var(--line);padding-bottom:12px}
.sector-page > .rd:has(> header){position:sticky;top:0;z-index:60}
.sector-page > .rd:has(> header) > header{position:static}
.rd .nav{display:flex;align-items:center;gap:16px;padding-top:12px;padding-bottom:2px;flex-wrap:wrap;position:relative}
.rd header .nav{max-width:1240px}
.rd .brand{display:inline-flex;align-items:center;gap:11px;text-decoration:none;flex:none}
.rd .brand-mark{display:block;width:50px;height:56px;overflow:hidden;background:#ffffff;border-radius:9px;flex:none}
.rd .brand-mark img{display:block;height:56px;width:auto;max-width:none;margin:3px 0 0 -1px}
.rd .brand-text{display:flex;flex-direction:column;line-height:1.15}
.rd .brand-name{font-size:20px;font-weight:700;color:var(--ink);letter-spacing:.01em;white-space:nowrap}
.rd .brand-sub{font-size:13px;color:var(--accent);letter-spacing:.04em;white-space:nowrap}
.rd .navlinks{display:flex;gap:2px;margin-left:auto;flex-wrap:nowrap;align-items:center}
.rd .navlinks> a,.rd .navitem> a{text-decoration:none;font-size:15px;font-weight:600;padding:9px 11px;border-radius:999px;min-height:42px;display:inline-flex;align-items:center;gap:7px;color:var(--ink);white-space:nowrap}
.rd .navlinks svg{width:18px;height:18px;flex:none}
.rd .navlinks> a:hover,.rd .navitem> a:hover{background:var(--surface-2)}
.rd .navlinks a[aria-current="page"]{color:var(--brand);background:rgba(232,164,76,.14);box-shadow:inset 0 0 0 1px var(--brand)}
.rd .navlinks a[aria-current="page"]:hover{background:rgba(232,164,76,.22)}
.rd .navitem{position:relative;display:inline-flex}
.rd .navitem .chev{width:13px;height:13px;transition:transform .18s ease}
.rd .navitem:hover .chev,.rd .navitem:focus-within .chev{transform:rotate(180deg)}
.rd .sub{position:absolute;top:100%;left:50%;transform:translate(-50%,6px);min-width:264px;background:var(--surface-2);border:1px solid var(--line);border-radius:12px;padding:8px;opacity:0;visibility:hidden;transition:opacity .18s ease,transform .18s ease,visibility .18s;box-shadow:0 18px 40px rgba(0,0,0,.35);z-index:30}
.rd .sub::before{content:"";position:absolute;top:-10px;left:0;right:0;height:10px}
.rd .navitem:hover .sub,.rd .navitem:focus-within .sub{opacity:1;visibility:visible;transform:translate(-50%,0)}
.rd .sub a{display:flex;align-items:center;gap:8px;padding:10px 12px;border-radius:8px;text-decoration:none;font-size:14.5px;font-weight:600;color:var(--ink);white-space:nowrap}
.rd .sub a:hover{background:rgba(232,164,76,.15);color:var(--accent)}
.rd .btn-book{background:var(--brand);color:var(--brand-ink);border-radius:12px;padding:12px 20px;font-size:15.5px;min-height:48px;flex:none}
.rd .btn-book svg{width:18px;height:18px;flex:none}
.rd .wave{position:absolute;left:0;right:0;bottom:0;width:100%;height:14px;pointer-events:none}
.rd .navtoggle{position:absolute;opacity:0;width:1px;height:1px;pointer-events:none}
.rd .burger{display:none;width:44px;height:44px;border:1px solid var(--line);border-radius:10px;background:var(--surface);color:var(--ink);align-items:center;justify-content:center;cursor:pointer;flex:none}
.rd .burger svg{width:22px;height:22px}
.rd .burger .ic-close{display:none}
.rd .navtoggle:checked ~ .burger .ic-open{display:none}
.rd .navtoggle:checked ~ .burger .ic-close{display:block}
.rd .mobilemenu{display:none;flex:0 0 100%;flex-direction:column;padding:10px 0 6px;border-top:1px solid var(--line);margin-top:10px}
.rd .mobilemenu a{display:flex;align-items:center;gap:10px;min-height:48px;padding:10px 8px;text-decoration:none;font-weight:600;font-size:16px;color:var(--ink);border-radius:8px}
.rd .mobilemenu a svg{width:19px;height:19px;flex:none}
.rd .mobilemenu a:hover{background:var(--surface-2)}
.rd .mobilemenu a[aria-current="page"]{color:var(--brand)}
.rd .mobilemenu .mm-sub{display:flex;flex-direction:column;margin:0 0 6px 18px;padding-left:14px;border-left:2px solid var(--line)}
.rd .mobilemenu .mm-sub a{min-height:44px;font-size:15px;color:var(--muted);padding:8px}
.rd .navtoggle:checked ~ .mobilemenu{display:flex}
@media (max-width:1150px){
  .rd .navlinks{display:none}
  .rd .burger{display:inline-flex}
  .rd .nav .btn-book{margin-left:auto}
}
@media (max-width:560px){
  .rd header .nav{padding-left:14px;padding-right:14px;gap:9px}
  .rd .brand{gap:8px}
  .rd .brand-mark{width:40px;height:45px}
  .rd .brand-mark img{height:45px;margin-top:2px}
  .rd .brand-name{font-size:16px}
  .rd .brand-sub{font-size:11.5px}
  .rd .nav .btn-book{padding:10px 12px;font-size:13.5px;min-height:44px;border-radius:10px;gap:6px}
  .rd .nav .btn-book svg{width:16px;height:16px}
  .rd .burger{width:40px;height:40px}
}
@media (max-width:420px){
  .rd .nav{gap:8px}
  .rd .brand-mark{width:38px;height:43px}
  .rd .brand-mark img{height:43px}
  .rd .brand-name{font-size:15px}
  .rd .nav .btn-book{padding:9px 10px;font-size:13px}
  .rd .nav .btn-book svg{display:none}
  .rd .burger{width:38px;height:38px}
}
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
@media (max-width:900px){ .rd .two,.rd .grid3{grid-template-columns:1fr} }
`

export function RedesignStyle() {
  return <style dangerouslySetInnerHTML={{ __html: css }} />
}

const iconProps = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const

const ICONS = {
  home: (
    <svg {...iconProps}>
      <path d="M3 11.2 12 3l9 8.2" />
      <path d="M5.5 9.5V21h13V9.5" />
      <path d="M9.5 21v-6h5v6" />
    </svg>
  ),
  layers: (
    <svg {...iconProps}>
      <path d="M12 3 21 8l-9 5-9-5 9-5Z" />
      <path d="m3 13.5 9 5 9-5" />
    </svg>
  ),
  chart: (
    <svg {...iconProps}>
      <path d="M3 3v18h18" />
      <path d="M8 17v-6" />
      <path d="M13 17V7" />
      <path d="M18 17v-9" />
    </svg>
  ),
  news: (
    <svg {...iconProps}>
      <rect x="3" y="4.5" width="15" height="15" rx="2" />
      <path d="M18 9.5h1a2 2 0 0 1 2 2V17a2.5 2.5 0 0 1-2.5 2.5H18" />
      <path d="M6.5 8.5h8M6.5 12h8M6.5 15.5h5" />
    </svg>
  ),
  person: (
    <svg {...iconProps}>
      <circle cx="12" cy="8" r="3.6" />
      <path d="M4.5 20.5c1.4-3.8 4.3-5.5 7.5-5.5s6.1 1.7 7.5 5.5" />
    </svg>
  ),
  mail: (
    <svg {...iconProps}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3.5 7 8.5 6 8.5-6" />
    </svg>
  ),
  calendar: (
    <svg {...iconProps}>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18" />
      <path d="M8 3v4M16 3v4" />
    </svg>
  ),
}

function Chevron() {
  return (
    <svg
      className="chev"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  )
}

type NavChild = { label: string; href: string }
type NavItem = {
  key: string
  label: string
  href: string
  icon: ReactNode
  children?: NavChild[]
}

const NAV_ITEMS: NavItem[] = [
  { key: 'home', label: 'Home', href: '/', icon: ICONS.home },
  {
    key: 'services',
    label: 'Services',
    href: '/services/',
    icon: ICONS.layers,
    children: [
      {
        label: 'Business Intelligence & Reporting',
        href: '/services/#bi-reporting-h',
      },
      {
        label: 'Data Analytics & Insights',
        href: '/services/#analytics-insights-h',
      },
      { label: 'AI & Business Automation', href: '/services/#ai-automation-h' },
      {
        label: 'Operational Cost Analysis',
        href: '/services/#cost-analysis-h',
      },
    ],
  },
  {
    key: 'sectors',
    label: 'Sectors',
    href: '/sectors/',
    icon: ICONS.chart,
    children: [
      { label: 'Hospitality & Catering', href: '/hospitality-catering/' },
      { label: 'Health & Wellness', href: '/health-wellness/' },
    ],
  },
  { key: 'insights', label: 'Insights', href: '/insights/', icon: ICONS.news },
  { key: 'about', label: 'About', href: '/about/', icon: ICONS.person },
  { key: 'contact', label: 'Contact', href: '/contact/', icon: ICONS.mail },
]

export function RedesignHeader({
  current,
  topBar,
}: {
  current?: string
  topBar?: ReactNode
}) {
  return (
    <header>
      {topBar}
      <div className="wrap nav">
        <input
          className="navtoggle"
          type="checkbox"
          id="rd-nav-toggle"
          aria-hidden="true"
          tabIndex={-1}
        />
        <a className="brand" href="/" aria-label="Carlos Alves Consulting — home">
          <span className="brand-mark">
            <img src="/assets/logo-carlos-alves.jpg" alt="Carlos Alves Consulting" />
          </span>
          <span className="brand-text">
            <span className="brand-name">Carlos Alves</span>
            <span className="brand-sub">carlosalves.uk</span>
          </span>
        </a>
        <nav className="navlinks" aria-label="Main">
          {NAV_ITEMS.map((item) =>
            item.children ? (
              <span className="navitem" key={item.key}>
                <a
                  href={item.href}
                  aria-current={current === item.key ? 'page' : undefined}
                >
                  {item.icon}
                  {item.label} <Chevron />
                </a>
                <span className="sub">
                  {item.children.map((child) => (
                    <a key={child.href} href={child.href}>
                      {child.label}
                    </a>
                  ))}
                </span>
              </span>
            ) : (
              <a
                key={item.key}
                href={item.href}
                aria-current={current === item.key ? 'page' : undefined}
              >
                {item.icon}
                {item.label}
              </a>
            ),
          )}
        </nav>
        <a className="btn btn-book" href="/book/">
          {ICONS.calendar}Book a Consultation
        </a>
        <label
          className="burger"
          htmlFor="rd-nav-toggle"
          aria-label="Open or close the menu"
        >
          <svg
            className="ic-open"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            aria-hidden
          >
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
          <svg
            className="ic-close"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            aria-hidden
          >
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </label>
        <div className="mobilemenu">
          {NAV_ITEMS.map((item) => (
            <span key={item.key} style={{ display: 'contents' }}>
              <a
                href={item.href}
                aria-current={current === item.key ? 'page' : undefined}
              >
                {item.icon}
                {item.label}
              </a>
              {item.children ? (
                <span className="mm-sub">
                  {item.children.map((child) => (
                    <a key={child.href} href={child.href}>
                      {child.label}
                    </a>
                  ))}
                </span>
              ) : null}
            </span>
          ))}
        </div>
      </div>
      <svg
        className="wave"
        viewBox="0 0 1200 24"
        preserveAspectRatio="none"
        aria-hidden
        focusable="false"
      >
        <path
          d="M0 15 C 150 6, 300 22, 450 14 S 750 5, 900 13 S 1125 20, 1200 12"
          fill="none"
          stroke="#e8a44c"
          strokeWidth="1.6"
          opacity=".65"
        />
        <path
          d="M0 19 C 180 11, 360 24, 540 17 S 900 9, 1200 17"
          fill="none"
          stroke="#e8a44c"
          strokeWidth="1"
          opacity=".3"
        />
      </svg>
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
