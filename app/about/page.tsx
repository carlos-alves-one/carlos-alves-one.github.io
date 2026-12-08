import type { Metadata } from 'next'
import {
  RedesignStyle,
  RedesignHeader,
  RedesignFooter,
} from '@/components/RedesignChrome'

export const metadata: Metadata = {
  title: 'About | Carlos Alves Consulting',
  description:
    'Carlos Alves: five years buying £100k of stock a month at Aqua Restaurant Group, an MSc in Data Science & AI with Distinction from Goldsmiths, and now an independent Data & AI consultant for UK hospitality & catering and health & wellness businesses.',
  alternates: { canonical: '/about/' },
  openGraph: {
    type: 'website',
    url: 'https://carlosalves.uk/about/',
    title: 'About | Carlos Alves Consulting',
    description:
      'Hospitality purchasing manager turned data scientist. Reporting automation, KPI dashboards, invoice reconciliation and forecasting for UK hospitality & catering and health & wellness businesses.',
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
    title: 'About | Carlos Alves Consulting',
    description:
      'Hospitality purchasing manager turned data scientist. Reporting automation, KPI dashboards, invoice reconciliation and forecasting for UK hospitality & catering and health & wellness businesses.',
    images: ['https://carlosalves.uk/og/hospitality-catering-v2.png'],
  },
}

/** Page-local extras: breathing room between paragraphs inside a card,
 * and the career timeline list. Scoped under .rd like RedesignChrome. */
const extraCss = `
.rd .card p + p{margin-top:12px}
.rd .card p + ul{margin-top:12px}
.rd .timeline{list-style:none;margin:0;padding:0}
.rd .timeline li{margin-bottom:16px}
.rd .timeline li:last-child{margin-bottom:0}
.rd .timeline .when{font-size:12px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:var(--accent);display:block;margin-bottom:2px}
.rd .timeline strong{color:var(--ink)}
`

function AboutStyle() {
  return <style dangerouslySetInnerHTML={{ __html: extraCss }} />
}

const timeline = [
  {
    when: '2001–2008',
    title: 'Small software company, Portugal — Founder',
    desc: 'Learned to build systems end-to-end and explain them to non-technical customers.',
  },
  {
    when: '2008–2013',
    title: 'Aqua Restaurant Group, London — Purchasing Manager',
    desc: 'Two restaurants and six bars on one site — £100k of beverages a month. I keyed in every invoice by hand and ran the monthly stocktake myself.',
  },
  {
    when: '2013–2017',
    title: 'Money exchange & coffee shop, London — Operations & compliance',
    desc: 'Daily operations, cash reconciliation and regulatory compliance. Every penny reconciled, every day.',
  },
  {
    when: '2019–2024',
    title: 'Goldsmiths, University of London',
    desc: 'BSc Computer Science (First) and MSc Data Science & AI (Distinction) — five years of rigorous training in algorithms, data pipelines and practical machine learning.',
  },
  {
    when: '2024–present',
    title: 'Carlos Alves Consulting, London',
    desc: 'Independent Data & AI consultant helping UK hospitality & catering and health & wellness businesses replace hand-compiled weekly reports with automated, self-refreshing reporting.',
  },
]

export default function AboutPage() {
  return (
    <main className="rd min-h-screen">
      <RedesignStyle />
      <AboutStyle />
      <RedesignHeader current="about" />

      <div className="wrap hero">
        <div className="hero-in">
          <p className="eyebrow">About</p>
          <h1>Hospitality experience, backed by AI training</h1>
          <p className="lede">
            Carlos Alves is an independent Data &amp; AI consultant in London.
            He spent five years buying £100k of stock a month at Aqua
            Restaurant Group — reconciling tills, chasing invoices and running
            stocktakes from the operator&rsquo;s side of the desk — and pairs
            that experience with an MSc in Data Science &amp; AI with
            Distinction from Goldsmiths.
          </p>
        </div>
      </div>

      <section aria-labelledby="background-h">
        <div className="wrap">
          <div className="sec-head">
            <div className="num">01</div>
            <h2 id="background-h">Professional background</h2>
            <p>
              Most hospitality weekly reports are late, and nobody is sure
              they&rsquo;re right. I know — I used to be the person typing
              them.
            </p>
          </div>
          <div className="two">
            <article className="card">
              <p className="kicker">The story</p>
              <p>
                Hospitality purchasing manager turned data scientist. Across
                two restaurants and six bars, I bought £100k of stock a month,
                keyed in every invoice by hand and ran the monthly stocktake
                myself. That is where the frustration behind this business
                comes from.
              </p>
              <p>
                Today I build the reporting that does that work automatically —
                reporting automation, KPI dashboards, invoice reconciliation
                and forecasting for UK hospitality &amp; catering and health
                &amp; wellness businesses — inside the tools you already own.
                No new platform, no subscription, and you keep everything I
                build.
              </p>
            </article>
            <article className="card">
              <p className="kicker">Career timeline</p>
              <ul className="timeline">
                {timeline.map((t) => (
                  <li key={t.when}>
                    <span className="when">{t.when}</span>
                    <strong>{t.title}.</strong> {t.desc}
                  </li>
                ))}
              </ul>
            </article>
          </div>
        </div>
      </section>

      <section aria-labelledby="qualifications-h">
        <div className="wrap">
          <div className="sec-head">
            <div className="num">02</div>
            <h2 id="qualifications-h">Data Science &amp; AI qualifications</h2>
            <p>
              Five years of formal study at Goldsmiths, University of London —
              completed alongside, and aimed squarely at, real operational
              work.
            </p>
          </div>
          <div className="grid3">
            <article className="card">
              <p className="kicker">MSc</p>
              <h3>Data Science &amp; AI — Distinction</h3>
              <p>
                Goldsmiths, University of London. Advanced training in machine
                learning, data pipelines and applied AI.
              </p>
            </article>
            <article className="card">
              <p className="kicker">BSc</p>
              <h3>Computer Science — First Class</h3>
              <p>
                Goldsmiths, University of London. The grounding in algorithms
                and software that the automation work is built on.
              </p>
            </article>
            <article className="card outcome">
              <p className="kicker">Applied, not academic</p>
              <p>
                The training is put to work on operations: reporting
                automation, KPI dashboards, invoice reconciliation and
                forecasting that owners, operations and finance leads can
                check and trust.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section aria-labelledby="approach-h">
        <div className="wrap">
          <div className="sec-head">
            <div className="num">03</div>
            <h2 id="approach-h">Consulting approach</h2>
            <p>
              Every engagement starts free, in small stages agreed in writing.
              No subscription, no platform to buy, and full ownership of
              anything I build. AI is human-in-the-loop by design, and
              GDPR-conscious throughout.
            </p>
          </div>
          <div className="grid3">
            <article className="card">
              <p className="kicker">Step 1 · Free</p>
              <h3>30-minute walkthrough</h3>
              <p>
                Share one weekly report on screen — a redacted copy is fine.
                I&rsquo;ll point out the 2–3 changes I would make first, and a
                written summary follows. No files sent, no recording, no hard
                sell.
              </p>
            </article>
            <article className="card">
              <p className="kicker">Step 2 · Fixed fee</p>
              <h3>Reporting Review</h3>
              <p>
                The diagnostic: hours timed with the person who actually runs
                the process, a map of where errors can creep in each week, and
                a prioritised plan of concrete actions. The fee is quoted
                after the walkthrough discussion, once the scope is clear.
              </p>
            </article>
            <article className="card">
              <p className="kicker">Step 3 · Fixed price</p>
              <h3>Build, test &amp; handover</h3>
              <p>
                Automated reporting built inside your existing tools, tested
                on your real exports before handover, with written notes so
                your team can run and adapt it themselves. The price is agreed
                before the work starts — and you own everything outright.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section aria-labelledby="tools-h">
        <div className="wrap">
          <div className="sec-head">
            <div className="num">04</div>
            <h2 id="tools-h">Technology and tools</h2>
            <p>
              Deliberately ordinary technology: the spreadsheets and systems
              you already use, connected carefully — nothing new for your team
              to learn or pay for.
            </p>
          </div>
          <div className="grid3">
            <article className="card">
              <p className="kicker">Built in</p>
              <h3>Excel &amp; Google Sheets</h3>
              <p>
                Reports and dashboards are built in the Excel or Google Sheets
                you already use, and refresh themselves from your own exports
                — no retyping, and nothing new to learn.
              </p>
            </article>
            <article className="card">
              <p className="kicker">Connected to</p>
              <h3>Your existing systems</h3>
              <p>
                Till and booking exports, supplier invoices, ordering and
                stock counts — the figures your business already produces,
                brought together into one weekly view.
              </p>
            </article>
            <article className="card">
              <p className="kicker">Where it helps</p>
              <h3>Careful, practical AI</h3>
              <p>
                AI is used where it genuinely helps, with a plain-language risk
                assessment before anything is switched on, pilots on low-risk
                tasks first, and a person checking the output before it
                reaches you.
              </p>
            </article>
          </div>
        </div>
      </section>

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
