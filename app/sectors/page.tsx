import type { Metadata } from 'next'
import {
  RedesignStyle,
  RedesignHeader,
  RedesignFooter,
} from '@/components/RedesignChrome'

export const metadata: Metadata = {
  title: 'Sectors | Carlos Alves Consulting',
  description:
    'Reporting, insight and automation for two UK sectors in equal depth: hospitality & catering, and health & wellness — weekly reports built in the spreadsheets you already use.',
  alternates: { canonical: '/sectors/' },
  openGraph: {
    type: 'website',
    url: 'https://carlosalves.uk/sectors/',
    title: 'Sectors | Carlos Alves Consulting',
    description:
      'Reporting, insight and automation for two UK sectors in equal depth: hospitality & catering, and health & wellness — weekly reports built in the spreadsheets you already use.',
    siteName: 'Carlos Alves Consulting',
    locale: 'en_GB',
    images: [
      {
        url: 'https://carlosalves.uk/og/hospitality-catering-v2.png',
        width: 1200,
        height: 627,
        alt: 'Carlos Alves Consulting — Weekly reports without the retyping. Free 30-min Weekly-Report Walkthrough.',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Sectors | Carlos Alves Consulting',
    description:
      'Reporting, insight and automation for two UK sectors in equal depth: hospitality & catering, and health & wellness — weekly reports built in the spreadsheets you already use.',
    images: ['https://carlosalves.uk/og/hospitality-catering-v2.png'],
  },
}

/** Page-local extras: the sector photo and link rows, matching the
 * homepage's sector cards. Scoped under .rd like RedesignChrome. */
const extraCss = `
.rd .sector-photo{margin:0 0 28px}
.rd .sector-photo img{display:block;width:100%;height:auto;border-radius:14px}
.rd .sector-link{margin-top:22px}
.rd .sector-link a{font-weight:700;font-size:17px;color:var(--accent);text-decoration:none;display:inline-flex;align-items:center;min-height:40px;padding:8px 0}
.rd .sector-link a:hover{text-decoration:underline;text-underline-offset:3px}
`

function SectorsStyle() {
  return <style dangerouslySetInnerHTML={{ __html: extraCss }} />
}

type Sector = {
  id: string
  name: string
  href: string
  linkLabel: string
  photo: { src: string; alt: string; width: number; height: number }
  intro: string
  challenges: string[]
  services: string[]
  outcome: string
}

const sectors: Sector[] = [
  {
    id: 'hospitality-catering',
    name: 'Hospitality & Catering',
    href: '/hospitality-catering/',
    linkLabel: 'Explore hospitality & catering',
    photo: {
      src: '/assets/harbour-kitchen.webp',
      alt: 'A chef carefully plating dishes along a kitchen pass during service',
      width: 1600,
      height: 1066,
    },
    intro:
      'For restaurants, bars, cafés, caterers and venues: tills, rotas, stock, margins and supplier invoices — costs, orders and sales in one weekly report.',
    challenges: [
      'The weekly report is retyped by hand from till, ordering and invoice exports — hours of copying before anyone sees a number',
      'Costs, orders and sales sit in separate systems, so margin problems only surface at month-end, when it is too late to act',
      'Supplier price changes, short shipments and duplicate charges slip through and are paid without being checked',
    ],
    services: [
      'Reporting automation — weekly sales, labour and cost reports refreshed from your own exports, with one view of spend, orders and stock across sites or events',
      'Business dashboards — site-by-site and event-by-event performance, with food and beverage gross margin tracked week by week',
      'Forecasting & planning — simple ordering forecasts based on bookings and your historical sales mix, with line-level recommendations anyone can check',
      'Invoice processing — supplier invoices checked against orders and deliveries, so variances are caught before payment',
    ],
    outcome:
      'Monday morning starts with the numbers already done: one trusted weekly report, margins visible while you can still act on them, and month-end reconciliation in minutes, not hours.',
  },
  {
    id: 'health-wellness',
    name: 'Health & Wellness',
    href: '/health-wellness/',
    linkLabel: 'Explore health & wellness',
    photo: {
      src: '/assets/fernwell-room.webp',
      alt: 'A calm, plant-filled wellness treatment room with a prepared massage table and soft natural light',
      width: 1125,
      height: 750,
    },
    intro:
      'For UK private clinics and dental practices, gyms and fitness studios, care homes and home care teams, and wellness coaches and therapists: diaries, rotas, rooms and practitioners — costs, appointments and staffing in one weekly report.',
    challenges: [
      'Numbers are chased across booking systems, rotas and spreadsheets every week, then retyped into the weekly report by hand',
      'Appointments, staffing and costs live in separate exports, so no one sees the whole week in one place',
      'Demand and staffing are planned at the last minute, leaving rota and supply scrambles when bookings shift',
    ],
    services: [
      'Reporting automation — weekly activity, labour and cost reports refreshed from booking exports, invoices and rota files, without retyping',
      'Business dashboards — appointments versus labour, utilisation, and performance site by site or practitioner by practitioner, in the same weekly view',
      'Forecasting & planning — demand and staffing forecasts based on bookings, seasonality and your historical mix, with recommendations your managers can follow and audit',
      'Invoice processing — supplier and contractor invoices checked against orders and deliveries, so variances are caught before payment',
    ],
    outcome:
      'One weekly view of the whole operation: appointments, staffing and costs together, rotas planned ahead instead of scrambled together, and decisions made on evidence rather than instinct.',
  },
]

export default function SectorsPage() {
  return (
    <main className="rd min-h-screen">
      <RedesignStyle />
      <SectorsStyle />
      <RedesignHeader current="sectors" />

      <div className="wrap hero">
        <div className="hero-in">
          <p className="eyebrow">Sectors</p>
          <h1>Two sectors, in equal depth</h1>
          <p className="lede">
            The practice is built for two UK sectors — hospitality &amp;
            catering, and health &amp; wellness. Each has its own challenges,
            its own weekly numbers and its own page, in its own language.
          </p>
        </div>
      </div>

      {sectors.map((s) => (
        <section key={s.id} aria-labelledby={`${s.id}-h`}>
          <div className="wrap">
            <div className="sec-head">
              <h2 id={`${s.id}-h`}>{s.name}</h2>
              <p>{s.intro}</p>
            </div>
            <figure className="sector-photo">
              <img
                src={s.photo.src}
                alt={s.photo.alt}
                width={s.photo.width}
                height={s.photo.height}
                loading="lazy"
              />
            </figure>
            <div className="grid3">
              <article className="card">
                <p className="kicker">The challenges</p>
                <ul>
                  {s.challenges.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </article>
              <article className="card">
                <p className="kicker">Relevant services</p>
                <ul>
                  {s.services.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </article>
              <article className="card outcome">
                <p className="kicker">The outcome</p>
                <p>{s.outcome}</p>
              </article>
            </div>
            <p className="sector-link">
              <a href={s.href}>{s.linkLabel} →</a>
            </p>
          </div>
        </section>
      ))}

      <section aria-labelledby="start-h">
        <div className="wrap">
          <div className="panel">
            <h2 id="start-h">Start with a free walkthrough</h2>
            <p>
              Every engagement starts with a free 30-minute walkthrough. Bring
              one weekly report, and we will look at how your reporting works
              now and where the time goes. If you go further, the next step is a
              Reporting Review — a fixed fee, quoted after the walkthrough
              discussion, once the scope is clear. Any build after that is a
              fixed price agreed before the work starts.
            </p>
            <div className="contact-row">
              <a className="btn btn-primary" href="/book/">
                Book a free 30-minute consultation
              </a>
            </div>
          </div>
        </div>
      </section>

      <RedesignFooter />
    </main>
  )
}
