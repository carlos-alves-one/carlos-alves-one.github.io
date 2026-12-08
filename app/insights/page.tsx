import type { Metadata } from 'next'
import {
  RedesignStyle,
  RedesignHeader,
  RedesignFooter,
} from '@/components/RedesignChrome'

export const metadata: Metadata = {
  title: 'Insights | Carlos Alves Consulting',
  description:
    'Guides and articles from Carlos Alves Consulting: practical answers on reporting, forecasting, payroll, payments and inventory for UK hospitality & catering and health & wellness operators.',
  alternates: { canonical: '/insights/' },
  openGraph: {
    type: 'website',
    url: 'https://carlosalves.uk/insights/',
    title: 'Insights | Carlos Alves Consulting',
    description:
      'Short, practical answers to the questions operators actually ask — reporting, forecasting, payroll, payments and inventory, written in the language of the week, not in jargon.',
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
    title: 'Insights | Carlos Alves Consulting',
    description:
      'Short, practical answers to the questions operators actually ask — reporting, forecasting, payroll, payments and inventory, written in the language of the week, not in jargon.',
    images: ['https://carlosalves.uk/og/hospitality-catering-v2.png'],
  },
}

/** Page-local extras: the guide cards are whole-card links. Scoped
 * under .rd like RedesignChrome. */
const extraCss = `
.rd a.guide-card{text-decoration:none;display:block}
.rd a.guide-card:hover{border-color:var(--accent)}
.rd .guide-card h3{font-size:19px;line-height:1.35}
.rd .guide-link{font-size:13px;font-weight:700;color:var(--accent);display:inline-block;margin-top:14px}
`

function InsightsStyle() {
  return <style dangerouslySetInnerHTML={{ __html: extraCss }} />
}

const businessIntelligenceGuides = [
  {
    href: '/restaurant-wage-forecast-spreadsheet/',
    title:
      'What should a restaurant wage forecast spreadsheet include, and how do you stop retyping it every week?',
  },
  {
    href: '/hospitality-weekly-multi-site-scorecard/',
    title:
      'What should a weekly multi-site hospitality scorecard show, and is there a template?',
  },
  {
    href: '/gym-financial-forecasting-multi-location/',
    title:
      'How can a multi-location gym owner forecast cash and see margins by location without a finance team?',
  },
]

const practicalGuides = [
  {
    href: '/wedding-venue-crm-payments-forecasting/',
    title:
      'What CRM should a wedding and events venue use to track leads, quotes, payments and revenue forecasts?',
  },
  {
    href: '/gym-non-card-payments-reconcile/',
    title:
      'How can a gym reconcile cash and bank-transfer payments with its gym software without marking each one by hand?',
  },
  {
    href: '/restaurant-payroll-software-tips/',
    title:
      'What restaurant payroll software can handle tips for both restaurants without eating Monday?',
  },
  {
    href: '/bar-owners-moved-off-spreadsheet/',
    title: 'Bar owners who moved off the spreadsheet: what did they go with?',
  },
  {
    href: '/restaurant-tip-pooling-payroll-export/',
    title:
      'How can a restaurant keep tip pooling without calculating it by hand, and get a clean export into payroll?',
  },
  {
    href: '/independent-restaurant-inventory-tools/',
    title:
      'What inventory solution works for an independent restaurant without becoming a chore?',
  },
]

function GuideCard({ href, title }: { href: string; title: string }) {
  return (
    <a className="card guide-card" href={href}>
      <h3>{title}</h3>
      <span className="guide-link">Read the guide →</span>
    </a>
  )
}

export default function InsightsPage() {
  return (
    <main className="rd min-h-screen">
      <RedesignStyle />
      <InsightsStyle />
      <RedesignHeader current="insights" />

      <div className="wrap hero">
        <div className="hero-in">
          <p className="eyebrow">Insights</p>
          <h1>Guides — the ideas behind the work</h1>
          <p className="lede">
            Short, practical answers to the questions operators actually ask
            — written in the language of the week, not in jargon.
          </p>
        </div>
      </div>

      <section aria-labelledby="bi-h">
        <div className="wrap">
          <div className="sec-head">
            <div className="num">01</div>
            <h2 id="bi-h">Business intelligence</h2>
            <p>
              Reporting, scorecards and forecasting — seeing the
              week&rsquo;s numbers clearly, and planning from them.
            </p>
          </div>
          <div className="two">
            {businessIntelligenceGuides.map((g) => (
              <GuideCard key={g.href} href={g.href} title={g.title} />
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="practical-h">
        <div className="wrap">
          <div className="sec-head">
            <div className="num">02</div>
            <h2 id="practical-h">Practical business applications</h2>
            <p>
              Choosing and using the everyday tools of the operation —
              bookings, payments, payroll and stock.
            </p>
          </div>
          <div className="two">
            {practicalGuides.map((g) => (
              <GuideCard key={g.href} href={g.href} title={g.title} />
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="ai-h">
        <div className="wrap">
          <div className="sec-head">
            <div className="num">03</div>
            <h2 id="ai-h">AI developments</h2>
          </div>
          <div className="panel">
            <p>
              Plain-English notes on the AI developments that actually
              matter to UK hospitality and wellness operators will be
              published here.
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="start-h">
        <div className="wrap">
          <div className="panel">
            <h2 id="start-h">Start with a free walkthrough</h2>
            <p>
              Every engagement starts with a free 30-minute walkthrough.
              Bring one weekly report, and we will look at how your reporting
              works now and where the time goes. If you go further, the next
              step is a Reporting Review — a fixed fee, quoted after the
              walkthrough discussion, once the scope is clear. Any build
              after that is a fixed price agreed before the work starts.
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
