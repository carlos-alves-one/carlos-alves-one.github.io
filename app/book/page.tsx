import type { Metadata } from 'next'
import SiteHeader from '@/components/SiteHeader'
import Footer from '@/components/Footer'
import BackToTop from '@/components/BackToTop'

export const metadata: Metadata = {
  title: 'Book your free Weekly-Report Walkthrough | Carlos Alves Consulting',
  description:
    'Book a free 30-minute Weekly-Report Walkthrough with Carlos Alves Consulting. Walkthroughs run on Mondays and Fridays, 3pm–6pm, on Google Meet.',
  alternates: { canonical: '/book/' },
  openGraph: {
    type: 'website',
    url: 'https://carlosalves.uk/book/',
    title: 'Book your free Weekly-Report Walkthrough | Carlos Alves Consulting',
    description:
      'Book a free 30-minute Weekly-Report Walkthrough with Carlos Alves Consulting. Walkthroughs run on Mondays and Fridays, 3pm–6pm, on Google Meet.',
    siteName: 'Carlos Alves Consulting',
    locale: 'en_GB',
  },
  twitter: {
    card: 'summary',
    title: 'Book your free Weekly-Report Walkthrough | Carlos Alves Consulting',
    description:
      'Book a free 30-minute Weekly-Report Walkthrough with Carlos Alves Consulting. Walkthroughs run on Mondays and Fridays, 3pm–6pm, on Google Meet.',
  },
}

const BOOKING_URL = 'https://calendar.app.google/C1hnZvX1jpWYd2bv6'

export default function BookPage() {
  return (
    <main className="min-h-screen bg-[#0e3733] text-[#f2f7f2] sector-page">
      <SiteHeader />

      <section className="pt-32 pb-16 px-7 sm:px-10 lg:px-16">
        <div className="max-w-3xl mx-auto text-center">
          <p className="section-eyebrow">Book a walkthrough</p>
          <h1 className="text-4xl md:text-5xl font-bold text-[#f2f7f2] leading-tight">
            Book your free Weekly-Report Walkthrough
          </h1>
          <p className="mt-5 text-lg md:text-xl text-[#d7e8df] leading-relaxed">
            You&rsquo;ve passed our security check. Booking is through Google
            Calendar &mdash; pick the time that suits you.
          </p>
          <p className="mt-4 text-base md:text-lg text-[#d7e8df] leading-relaxed">
            Walkthroughs run on Mondays and Fridays, 3pm&ndash;6pm, on Google
            Meet. The call lasts 30 minutes and is free.
          </p>

          <div className="mt-9">
            <a
              href={BOOKING_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary"
            >
              Continue to booking
            </a>
          </div>

          <p className="mt-10 text-sm text-[#d7e8df]">
            Prefer email? Write to{' '}
            <a
              href="mailto:carlos.alves.one@gmail.com"
              className="underline decoration-[#f0b269] underline-offset-2 text-[#f2f7f2] hover:text-white"
            >
              carlos.alves.one@gmail.com
            </a>
          </p>
        </div>
      </section>

      <Footer />
      <BackToTop />
    </main>
  )
}
