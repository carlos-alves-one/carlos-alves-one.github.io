import type { Metadata } from 'next'
import SiteHeader from '@/components/SiteHeader'
import Footer from '@/components/Footer'
import BackToTop from '@/components/BackToTop'

export const metadata: Metadata = {
  title: 'Privacy policy | Carlos Alves Consulting',
  description:
    'How Carlos Alves Consulting handles personal information: website enquiries, the Mira video greeter, and the WHOOP application used with Carlos\u2019s own WHOOP account.',
  alternates: { canonical: '/privacy/' },
  openGraph: {
    type: 'website',
    url: 'https://carlosalves.uk/privacy/',
    title: 'Privacy policy | Carlos Alves Consulting',
    description:
      'How Carlos Alves Consulting handles personal information: website enquiries, the Mira video greeter, and the WHOOP application used with Carlos\u2019s own WHOOP account.',
    siteName: 'Carlos Alves Consulting',
    locale: 'en_GB',
  },
  twitter: {
    card: 'summary',
    title: 'Privacy policy | Carlos Alves Consulting',
    description:
      'How Carlos Alves Consulting handles personal information: website enquiries, the Mira video greeter, and the WHOOP application used with Carlos\u2019s own WHOOP account.',
  },
}

const linkClass =
  'underline decoration-[#f0b269] underline-offset-2 text-[#f2f7f2] hover:text-white'

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-[#0e3733] text-[#f2f7f2] sector-page">
      <SiteHeader />

      <section className="pt-32 pb-10 px-7 sm:px-10 lg:px-16">
        <div className="max-w-3xl mx-auto text-center">
          <p className="section-eyebrow">Privacy</p>
          <h1 className="text-4xl md:text-5xl font-bold text-[#f2f7f2] leading-tight">
            Privacy policy
          </h1>
          <p className="mt-5 text-lg md:text-xl text-[#d7e8df] leading-relaxed">
            What personal information we collect, why, and what your rights are
            &mdash; in plain English.
          </p>
          <p className="mt-4 text-sm text-[#b0d2c2]">Last updated: 7 December 2026</p>
        </div>
      </section>

      <section className="pb-16 px-7 sm:px-10 lg:px-16">
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="rounded-2xl bg-[#15413c] border border-[#2e6258] p-6 sm:p-8">
            <h2 className="text-2xl font-bold text-[#f2f7f2]">Who we are</h2>
            <p className="mt-3 text-[15px] md:text-base leading-relaxed text-[#d7e8df]">
              Carlos Alves Consulting (&ldquo;we&rdquo;, &ldquo;us&rdquo;) runs the
              website at carlosalves.uk and is the data controller for the personal
              information described on this page. If you have any question about
              this policy, or about your information, email{' '}
              <a href="mailto:carlos.alves.one@gmail.com" className={linkClass}>
                carlos.alves.one@gmail.com
              </a>
              .
            </p>
          </div>

          <div className="rounded-2xl bg-[#15413c] border border-[#2e6258] p-6 sm:p-8">
            <h2 className="text-2xl font-bold text-[#f2f7f2]">
              If you contact us through the website
            </h2>
            <p className="mt-3 text-[15px] md:text-base leading-relaxed text-[#d7e8df]">
              The contact form on this website asks for your name, your email
              address and your message. The form is delivered to us by email
              through FormSubmit, a form-delivery service. We use what you send
              only to reply to your enquiry. We do not add you to a mailing list,
              and we do not pass your details to anyone else for marketing.
            </p>
          </div>

          <div className="rounded-2xl bg-[#15413c] border border-[#2e6258] p-6 sm:p-8">
            <h2 className="text-2xl font-bold text-[#f2f7f2]">
              The video greeter (Mira)
            </h2>
            <p className="mt-3 text-[15px] md:text-base leading-relaxed text-[#d7e8df]">
              Some pages of this website offer an optional video greeter, Mira, who
              answers quick questions about our services. If you choose to talk to
              Mira, your conversation &mdash; including your voice &mdash; is
              recorded and processed by Nuance Labs, the company behind the
              greeter, under its own{' '}
              <a
                href="https://app.nuancelabs.ai/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className={linkClass}
              >
                Privacy Policy
              </a>
              , which is also linked next to the greeter before you start. A text
              transcript of the conversation is also sent to Carlos Alves
              Consulting, so that Carlos can review what visitors ask and follow up
              on enquiries. If you would rather not be recorded, please use the
              contact form instead.
            </p>
          </div>

          <div className="rounded-2xl bg-[#15413c] border border-[#2e6258] p-6 sm:p-8">
            <h2 className="text-2xl font-bold text-[#f2f7f2]">The WHOOP application</h2>
            <p className="mt-3 text-[15px] md:text-base leading-relaxed text-[#d7e8df]">
              Carlos Alves also uses a small application that connects to his own
              WHOOP account. The application is authorised through WHOOP&rsquo;s
              own sign-in (OAuth) flow, with the account holder&rsquo;s consent,
              and it can only read data &mdash; it cannot change anything in the
              account. With that consent, it reads:
            </p>
            <ul className="mt-3 list-disc pl-6 space-y-2 text-[15px] md:text-base leading-relaxed text-[#d7e8df]">
              <li>
                <strong className="text-[#f2f7f2]">Recovery data:</strong> recovery
                score, heart rate variability and resting heart rate.
              </li>
              <li>
                <strong className="text-[#f2f7f2]">Sleep data:</strong> how long
                the account holder slept, sleep performance and time in each sleep
                stage.
              </li>
              <li>
                <strong className="text-[#f2f7f2]">Cycle data:</strong> daily
                strain.
              </li>
              <li>
                <strong className="text-[#f2f7f2]">Basic profile details:</strong>{' '}
                name and email address.
              </li>
            </ul>
            <p className="mt-3 text-[15px] md:text-base leading-relaxed text-[#d7e8df]">
              The only purpose is to produce a personal morning health brief for
              the account holder. The data is never sold, never shared with third
              parties, never used for advertising or marketing, and never used to
              make decisions about anyone else.
            </p>
            <p className="mt-3 text-[15px] md:text-base leading-relaxed text-[#d7e8df]">
              Access tokens are held in secure storage. The account holder can
              revoke the application&rsquo;s access at any time in their WHOOP
              account settings, which ends the application&rsquo;s access. Briefs
              already produced are the account holder&rsquo;s own records.
            </p>
          </div>

          <div className="rounded-2xl bg-[#15413c] border border-[#2e6258] p-6 sm:p-8">
            <h2 className="text-2xl font-bold text-[#f2f7f2]">Your rights</h2>
            <p className="mt-3 text-[15px] md:text-base leading-relaxed text-[#d7e8df]">
              Under UK data protection law (UK GDPR), you have the right to ask for
              a copy of the personal information we hold about you, to have it
              corrected, or to have it deleted. To use any of these rights, email{' '}
              <a href="mailto:carlos.alves.one@gmail.com" className={linkClass}>
                carlos.alves.one@gmail.com
              </a>{' '}
              and we will deal with your request. You also have the right to
              complain to the Information Commissioner&rsquo;s Office (ICO) if you
              are unhappy with how your information has been handled.
            </p>
          </div>

          <div className="rounded-2xl bg-[#15413c] border border-[#2e6258] p-6 sm:p-8">
            <h2 className="text-2xl font-bold text-[#f2f7f2]">Changes to this policy</h2>
            <p className="mt-3 text-[15px] md:text-base leading-relaxed text-[#d7e8df]">
              If this policy changes, the new version will be posted on this page
              and the &ldquo;Last updated&rdquo; date above will change.
            </p>
          </div>
        </div>
      </section>

      <Footer />
      <BackToTop />
    </main>
  )
}
