import type { Metadata } from 'next'
import {
  RedesignStyle,
  RedesignHeader,
  RedesignFooter,
} from '@/components/RedesignChrome'

export const metadata: Metadata = {
  title: 'Services | Carlos Alves Consulting',
  description:
    'Business intelligence & reporting, data analytics & insights, AI & business automation and operational cost analysis for UK hospitality & catering and health & wellness businesses — built in the spreadsheets you already use.',
  alternates: { canonical: '/services/' },
  openGraph: {
    type: 'website',
    url: 'https://carlosalves.uk/services/',
    title: 'Services | Carlos Alves Consulting',
    description:
      'Business intelligence & reporting, data analytics & insights, AI & business automation and operational cost analysis for UK hospitality & catering and health & wellness businesses — built in the spreadsheets you already use.',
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
    title: 'Services | Carlos Alves Consulting',
    description:
      'Business intelligence & reporting, data analytics & insights, AI & business automation and operational cost analysis for UK hospitality & catering and health & wellness businesses — built in the spreadsheets you already use.',
    images: ['https://carlosalves.uk/og/hospitality-catering-v2.png'],
  },
}

type Service = {
  id: string
  num: string
  title: string
  whatItIs: string
  whatYouGet: string[]
  outcome: string
}

const services: Service[] = [
  {
    id: 'bi-reporting',
    num: '01',
    title: 'Business Intelligence & Reporting',
    whatItIs:
      'Your weekly numbers — sales, labour and costs — brought together from till and booking exports, supplier invoices and stock counts into one weekly report and KPI dashboard that refresh themselves. No retyping, and nothing new to learn: everything is built in the Excel or Google Sheets you already use.',
    whatYouGet: [
      'A weekly report covering sales, labour and costs, refreshed from your own exports — no manual data entry',
      'KPI dashboards that update automatically: sales versus labour, margins, and performance site by site or practitioner by practitioner',
      'Invoice reconciliation — supplier invoices checked against orders and deliveries, so price changes, short shipments and duplicate charges are caught before payment',
      'Shareable summaries for owners, operations and finance leads',
    ],
    outcome:
      'Monday morning starts with the numbers already done: one trusted view of the week, instead of hours spent copying figures between systems.',
  },
  {
    id: 'analytics-insights',
    num: '02',
    title: 'Data Analytics & Insights',
    whatItIs:
      'A closer look at the numbers you already hold — where margin is made and lost, how sites, rooms and practitioners compare, and what is likely to happen next. Forecasts stay simple and transparent: based on your bookings and your historical sales mix, with logic anyone can check.',
    whatYouGet: [
      'Margin analysis — food and beverage gross margin tracked week by week, with cost and revenue lines side by side',
      'Site-by-site and practitioner-by-practitioner performance, in the same weekly view',
      'Ordering and staffing forecasts, with line-level recommendations your team can follow and audit',
      'Fewer emergency supplier runs and less waste, from forecasts based on bookings and your historical mix',
    ],
    outcome:
      'Decisions made on evidence rather than instinct — orders, rotas and staffing planned ahead, instead of last-minute scrambles.',
  },
  {
    id: 'ai-automation',
    num: '03',
    title: 'AI & Business Automation',
    whatItIs:
      'The repetitive reporting work between your systems — the copying, pasting and reformatting — automated inside the tools you already own, with careful, practical AI where it genuinely helps. Everything runs alongside your existing process first, and a person checks the output before it reaches you.',
    whatYouGet: [
      'Automated workflows connecting your exports, invoices and reports — no new platform to buy, no subscription',
      'A plain-language risk assessment for each AI use case, before anything is switched on',
      'Pilots on low-risk tasks first, before any wider rollout',
      'Human-in-the-loop by design, and GDPR-conscious throughout',
    ],
    outcome:
      'The copy-paste handoffs between systems are eliminated: the report arrives clean, complete and on time, and your team\u2019s hours go on the work that needs people.',
  },
  {
    id: 'cost-analysis',
    num: '04',
    title: 'Operational Cost Analysis',
    whatItIs:
      'A clear view of where the money goes — supplier prices, quantities, waste, and the hours your team spends compiling numbers by hand. Costs are made visible week by week, so problems show up while you can still act on them.',
    whatYouGet: [
      'Line-item price and quantity variance checks on supplier invoices, against orders and deliveries',
      'Costs tracked week by week — protein by protein in the kitchen; by site, room or practitioner in health & wellness',
      'A time-based audit of your weekly reporting work: where your team\u2019s hours actually go',
      'Month-end reconciliation in minutes, not hours — with written notes your team can keep',
    ],
    outcome:
      'Margin problems surface early, overcharges are caught before payment, and month-end stops being a scramble.',
  },
]

export default function ServicesPage() {
  return (
    <main className="rd min-h-screen">
      <RedesignStyle />
      <RedesignHeader current="services" />

      <div className="wrap hero">
        <div className="hero-in">
          <p className="eyebrow">Services</p>
          <h1>Reporting, insight and automation for UK operators</h1>
          <p className="lede">
            Four services for UK hospitality &amp; catering and health &amp;
            wellness businesses — built inside the spreadsheets and systems you
            already use. No new platform, no subscription.
          </p>
        </div>
      </div>

      {services.map((s) => (
        <section key={s.id} aria-labelledby={`${s.id}-h`}>
          <div className="wrap">
            <div className="sec-head">
              <div className="num">{s.num}</div>
              <h2 id={`${s.id}-h`}>{s.title}</h2>
            </div>
            <div className="grid3">
              <article className="card">
                <p className="kicker">What it is</p>
                <p>{s.whatItIs}</p>
              </article>
              <article className="card">
                <p className="kicker">What you get</p>
                <ul>
                  {s.whatYouGet.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </article>
              <article className="card outcome">
                <p className="kicker">The outcome</p>
                <p>{s.outcome}</p>
              </article>
            </div>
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
