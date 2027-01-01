'use client'

import { useEffect } from 'react'

// Website greeter (Mira) for the sector pages.
//
// The live panel is driven by the shared vanilla loader at
// /greeter/greeter.js (the same file the static homepage uses), which reads
// /greeter-config.json, pre-checks that a conversation can start, and only
// then offers a Start button. The written greeter below is plain rendered
// HTML: it is on the page permanently, API or no API, exactly as the
// approved fallback plan requires. This component never holds the Nuance
// API key; a server-side token service mints short-lived session tokens.

const BOOKING_URL = 'https://carlosalves.uk/book/'

const QA: Array<[string, string]> = [
  [
    'What happens in the walkthrough?',
    'Thirty minutes, free. Carlos reviews how your reporting works now and shows where the weekly time goes. No obligation to go further.',
  ],
  [
    'What is the Reporting Review?',
    'The paid step after the walkthrough: a fixed fee, quoted after discussion, once the scope is clear. Any build after it is a fixed price agreed before the work starts.',
  ],
  [
    'How much does it cost?',
    'The greeter never quotes prices. Reviews are a fixed fee quoted after discussion; builds are a fixed price before starting — and Carlos quotes personally.',
  ],
  [
    'Who is Carlos?',
    'An independent Data & AI consultant for UK hospitality and health & wellness businesses. His background includes five years buying at Aqua Restaurant Group and an MSc in Data Science & AI with Distinction from Goldsmiths.',
  ],
  [
    'Do you work outside hospitality and wellness?',
    'Those are the two sectors the practice is built for. Anything else is a question for Carlos himself, via the contact form.',
  ],
  [
    'Are the case studies real clients?',
    "No — the site's case studies use sample data, and Mira describes them that way if asked. She never invents clients, results or testimonials.",
  ],
  [
    'Is she a real person?',
    'No. She says so at the start of every conversation: an automated greeter, not a person and not Carlos.',
  ],
]

const SECTOR_LINES: Record<string, string> = {
  hospitality:
    "You're reading the hospitality & catering page — Mira can talk through how the reporting works for restaurants, hotels, cafés and caterers, or you can read the same answers below.",
  health:
    "You're reading the health & wellness page — Mira can talk through how the reporting works for clinics, gyms, studios and care providers, or you can read the same answers below. She talks about bookings, reporting and operations only — never treatment or care.",
}

export default function Greeter({ sector }: { sector: 'hospitality' | 'health' }) {
  useEffect(() => {
    if (!document.querySelector('link[data-greeter-css]')) {
      const link = document.createElement('link')
      link.rel = 'stylesheet'
      link.href = '/greeter/greeter.css?v=20270101-eg1'
      link.setAttribute('data-greeter-css', '')
      document.head.appendChild(link)
    }
    if (!document.querySelector('script[data-greeter-js]')) {
      const script = document.createElement('script')
      script.src = '/greeter/greeter.js?v=20270101-eg1'
      script.async = true
      script.setAttribute('data-greeter-js', '')
      document.body.appendChild(script)
    }
  }, [])

  return (
    <section id="greeter" className="gr-section" data-greeter data-sector={sector} aria-labelledby="greeter-h">
      <div className="gr-wrap">
        <p className="gr-kicker">New · A second way in</p>
        <h2 id="greeter-h">Prefer to talk? Ask Mira, our greeter</h2>
        <p className="gr-lede">
          Mira is an automated greeter — not a person, and not Carlos. She answers quick
          questions about the work in a short face-to-face conversation, and points you to
          the free 30-minute walkthrough. Your camera stays off; the conversation uses
          your microphone only.
        </p>
        <p className="gr-sector-line">{SECTOR_LINES[sector]}</p>

        <div className="gr-grid">
          <div className="gr-panel" data-gr-live>
            <div className="gr-stage">
              <video data-gr-video playsInline autoPlay aria-label="Mira, the website greeter" />
              <audio data-gr-audio autoPlay />
              <div className="gr-stage-note" data-gr-stage-note>
                <p className="gr-stage-title">Mira will appear here</p>
                <p>
                  An automated greeter for Carlos Alves Consulting — not a person, and
                  not Carlos.
                </p>
              </div>
              <span className="gr-badge">Beta — video carries a small watermark</span>
            </div>
            <p className="gr-caption" data-gr-caption aria-live="polite">
              Captions appear here as Mira speaks, so the key points carry with the
              sound off.
            </p>
            <p className="gr-status" data-gr-status>
              Checking whether Mira is free…
            </p>
            <div className="gr-gate" data-gr-gate hidden>
              <div className="gr-turnstile" data-gr-turnstile />
              <div className="gr-fields" data-gr-fields hidden>
                <div className="gr-field">
                  <label htmlFor="gr-name">
                    Your first name, so Mira knows who she’s talking to
                  </label>
                  <input
                    id="gr-name"
                    data-gr-name
                    type="text"
                    autoComplete="given-name"
                    maxLength={40}
                    placeholder="e.g. Jo"
                  />
                </div>
                <div className="gr-field">
                  <label htmlFor="gr-email">
                    Your email — Mira sends a short code to it to check it’s
                    yours
                  </label>
                  <input
                    id="gr-email"
                    data-gr-email
                    type="email"
                    autoComplete="email"
                    maxLength={254}
                    placeholder="you@example.co.uk"
                  />
                  <p className="gr-field-note" data-gr-email-note hidden>
                    That email doesn’t look quite right — check it and try
                    again.
                  </p>
                  <p className="gr-field-help">
                    Only used to check it’s really you and so Carlos can
                    reply to you. Never shared.
                  </p>
                </div>
                <p className="gr-field-help">
                  Before you start, Mira checks your email with a short
                  code — it takes a moment.
                </p>
              </div>
              <div className="gr-code-step" data-gr-code-step hidden>
                <p className="gr-code-sent">
                  We’ve sent a 6-digit code to{' '}
                  <strong data-gr-code-email>your email address</strong>.
                  Type it here — it arrives within a minute or two. Check
                  your spam folder if you can’t see it.
                </p>
                <div className="gr-field">
                  <label htmlFor="gr-code">Your 6-digit code</label>
                  <input
                    id="gr-code"
                    data-gr-code
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    placeholder="123456"
                  />
                </div>
                <p className="gr-field-note" data-gr-code-note hidden />
                <button
                  type="button"
                  className="gr-btn gr-code-check"
                  data-gr-code-check
                >
                  Check code and start
                </button>
                <p className="gr-code-links">
                  <button
                    type="button"
                    className="gr-linkbtn"
                    data-gr-code-resend
                    disabled
                  >
                    Send a new code
                  </button>
                  <button
                    type="button"
                    className="gr-linkbtn"
                    data-gr-code-change
                  >
                    Use a different email
                  </button>
                </p>
              </div>
            </div>
            <div className="gr-actions">
              <button type="button" className="gr-btn" data-gr-start hidden>
                Start conversation
              </button>
              <button type="button" className="gr-btn gr-btn-ghost" data-gr-end hidden>
                End conversation
              </button>
            </div>
            <p className="gr-busy" data-gr-busy hidden>
              Mira is with another visitor just now, or has reached today&apos;s limit.
              You can read the answers below,{' '}
              <a href={BOOKING_URL}>book the free 30-minute walkthrough</a>, or{' '}
              <a href="#contact">write via the contact form</a> — Carlos replies by email.
            </p>
            <p className="gr-busy" data-gr-off hidden>
              Mira is not available at the moment — her video service is being
              updated, and she will be back soon. You can read the answers below,{' '}
              <a href={BOOKING_URL}>book the free 30-minute walkthrough</a>, or{' '}
              <a href="#contact">write via the contact form</a> — Carlos replies by email.
            </p>
            <p className="gr-note">
              Each conversation is capped at 10 minutes; a typical visit takes under
              two. Mira is powered by Nuance Labs, which records and processes
              conversations, including your voice, under its{' '}
              <a
                href="https://app.nuancelabs.ai/privacy"
                target="_blank"
                rel="noopener"
                style={{ color: '#f0b269', fontWeight: 700 }}
              >
                Privacy Policy
              </a>
              . A transcript of the conversation is also sent to Carlos Alves
              Consulting, so Carlos can review what visitors ask. Before the
              conversation starts, your email address is checked with a short
              code sent via Resend, our email provider — the address is used
              only to check it is yours and so Carlos can follow up. By
              tapping Check code and start, you agree to that recording and
              transcript.
            </p>
          </div>

          <div className="gr-written">
            <h3>If you&apos;d rather read than talk</h3>
            <blockquote>
              “Hello, and welcome to Carlos Alves Consulting. I&apos;m an automated
              greeter — not a person, and not Carlos — here to answer quick questions
              about the work and how to book a free walkthrough.”
            </blockquote>
            <p>
              Carlos helps UK hospitality and health &amp; wellness businesses stop
              retyping the same numbers every week. The work covers reporting
              automation, KPI dashboards, invoice reconciliation and forecasting —
              built around the systems you already use.
            </p>
            <p>
              It starts with a free 30-minute walkthrough. Carlos looks at how your
              reporting works now and shows you, on your own numbers, where the time is
              going. There is no obligation to go further.
            </p>
            <p>
              If you do go further, the next step is a Reporting Review — a fixed fee,
              quoted after the walkthrough discussion, once the scope is clear. Any
              build after that is a fixed price agreed before the work starts. Prices
              are never quoted by the greeter: they depend on the work, and Carlos
              quotes them himself.
            </p>
            <div className="gr-ctas">
              <a className="gr-btn" href={BOOKING_URL}>
                Book the free walkthrough
              </a>
              <a className="gr-btn gr-btn-ghost" href="#contact">
                Use the contact form instead
              </a>
            </div>
            <p className="gr-small">
              Contact is by email — there is no published phone number.
            </p>
            <dl className="gr-qa">
              {QA.map(([q, a]) => (
                <div key={q}>
                  <dt>{q}</dt>
                  <dd>{a}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  )
}

