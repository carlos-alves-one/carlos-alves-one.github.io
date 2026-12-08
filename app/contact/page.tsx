import type { Metadata } from 'next'
import {
  RedesignStyle,
  RedesignHeader,
  RedesignFooter,
} from '@/components/RedesignChrome'

export const metadata: Metadata = {
  title: 'Contact | Carlos Alves Consulting',
  description:
    'Get in touch with Carlos Alves Consulting, an independent Data & AI consultancy in London, UK: book a free 30-minute consultation, email carlos.alves.one@gmail.com, or connect on LinkedIn.',
  alternates: { canonical: '/contact/' },
  openGraph: {
    type: 'website',
    url: 'https://carlosalves.uk/contact/',
    title: 'Contact | Carlos Alves Consulting',
    description:
      'Book a free 30-minute walkthrough, email, or connect on LinkedIn — reporting automation, KPI dashboards, invoice reconciliation and forecasting for UK hospitality & catering and health & wellness businesses.',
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
    title: 'Contact | Carlos Alves Consulting',
    description:
      'Book a free 30-minute walkthrough, email, or connect on LinkedIn — reporting automation, KPI dashboards, invoice reconciliation and forecasting for UK hospitality & catering and health & wellness businesses.',
    images: ['https://carlosalves.uk/og/hospitality-catering-v2.png'],
  },
}

/** Page-local extras: the route links inside the cards and the button
 * row in the booking card. Scoped under .rd like RedesignChrome. */
const extraCss = `
.rd .card p + p{margin-top:12px}
.rd .route-link{margin-top:16px}
.rd .route-link a{font-weight:700;font-size:17px;color:var(--accent);text-decoration:none;display:inline-flex;align-items:center;min-height:40px;padding:8px 0;overflow-wrap:anywhere}
.rd .route-link a:hover{text-decoration:underline;text-underline-offset:3px}
.rd .card .btn-row{margin-top:20px}
`

function ContactStyle() {
  return <style dangerouslySetInnerHTML={{ __html: extraCss }} />
}

export default function ContactPage() {
  return (
    <main className="rd min-h-screen">
      <RedesignStyle />
      <ContactStyle />
      <RedesignHeader current="contact" />

      <div className="wrap hero">
        <div className="hero-in">
          <p className="eyebrow">Contact</p>
          <h1>Start with a conversation, not a contract</h1>
          <p className="lede">
            Three ways to reach Carlos Alves Consulting, an independent Data
            &amp; AI consultancy in London, UK: book a free walkthrough, send
            an email, or connect on LinkedIn.
          </p>
        </div>
      </div>

      <section aria-labelledby="routes-h">
        <div className="wrap">
          <div className="sec-head">
            <div className="num">01</div>
            <h2 id="routes-h">How to get in touch</h2>
            <p>
              The walkthrough is the best place to start — it is free, and
              there is no hard sell. Email and LinkedIn are there if you
              prefer them.
            </p>
          </div>
          <div className="grid3">
            <article className="card outcome">
              <p className="kicker">Book · Free</p>
              <h3>Book a free walkthrough</h3>
              <p>
                Share one weekly report on screen — a redacted copy is fine.
                I&rsquo;ll point out the 2–3 changes I would make first, and a
                written summary follows. No files sent, no recording, no hard
                sell.
              </p>
              <p>
                Walkthroughs run on Mondays and Fridays, 3–6pm (UK time), on
                Google Meet.
              </p>
              <p className="btn-row">
                <a className="btn btn-primary" href="/book/">
                  Book a free 30-minute consultation
                </a>
              </p>
            </article>
            <article className="card">
              <p className="kicker">Email</p>
              <h3>Send an email</h3>
              <p>
                Prefer email? Write to me directly — I reply within one
                working day.
              </p>
              <p className="route-link">
                <a href="mailto:carlos.alves.one@gmail.com">
                  carlos.alves.one@gmail.com
                </a>
              </p>
            </article>
            <article className="card">
              <p className="kicker">LinkedIn</p>
              <h3>Connect on LinkedIn</h3>
              <p>
                Follow the work and connect with me on LinkedIn — the
                consultancy&rsquo;s articles and updates are posted there.
              </p>
              <p className="route-link">
                <a
                  href="https://www.linkedin.com/in/carlos-alves-one"
                  target="_blank"
                  rel="noopener"
                >
                  linkedin.com/in/carlos-alves-one →
                </a>
              </p>
            </article>
          </div>
        </div>
      </section>

      <section aria-labelledby="next-h">
        <div className="wrap">
          <div className="panel">
            <h2 id="next-h">What happens next</h2>
            <p>
              Every engagement starts with the free 30-minute walkthrough. If
              you go further, the next step is a Reporting Review — a fixed
              fee, quoted after the walkthrough discussion, once the scope is
              clear. Any build after that is a fixed price agreed before the
              work starts.
            </p>
          </div>
        </div>
      </section>

      <RedesignFooter />
    </main>
  )
}
