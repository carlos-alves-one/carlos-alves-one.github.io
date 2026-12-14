import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'], display: 'swap' })

const siteUrl = 'https://carlosalves.uk'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'Carlos Alves Consulting — Data & AI for UK operators',
  description:
    'Independent Data & AI consultancy for UK hospitality and health & wellness businesses: reporting automation, KPI dashboards, invoice reconciliation and forecasting — built in the spreadsheets you already use.',
  keywords:
    'hospitality reporting automation, health wellness reporting, UK catering dashboards, clinic reporting spreadsheets, spreadsheet automation, invoice reconciliation, forecasting, data science consulting London',
  authors: [{ name: 'Carlos Alves' }],
  creator: 'Carlos Alves',
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    url: siteUrl,
    title: 'Carlos Alves Consulting — Data & AI for UK operators',
    description:
      'Independent Data & AI consultancy for UK hospitality and health & wellness businesses: reporting automation, KPI dashboards, invoice reconciliation and forecasting — built in the spreadsheets you already use.',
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
    title: 'Carlos Alves Consulting — Data & AI for UK operators',
    description:
      'Independent Data & AI consultancy for UK hospitality and health & wellness businesses: reporting automation, KPI dashboards, invoice reconciliation and forecasting — built in the spreadsheets you already use.',
    images: ['https://carlosalves.uk/og/hospitality-catering-v2.png'],
  },
  icons: { icon: '/assets/logo-carlos-alves.jpg' },
}

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'ProfessionalService',
      name: 'Carlos Alves Consulting',
      url: siteUrl,
      description:
        'Independent Data & AI consultancy for UK hospitality and health & wellness businesses: reporting automation, KPI dashboards, invoice reconciliation and forecasting.',
      areaServed: { '@type': 'Country', name: 'United Kingdom' },
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'London',
        addressCountry: 'GB',
      },
      email: 'carlos.alves.one@gmail.com',
      // Reddit link removed 24 Nov 2026 at Carlos's request; the account shows as banned.
      sameAs: [
        'https://www.linkedin.com/in/carlos-alves-one',
        'https://x.com/Mr_CarlosAlves',
        'https://www.tiktok.com/@mrcarlosalves',
        'https://www.instagram.com/carlosalves.uk',
      ],
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Services',
        itemListElement: [
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Business Intelligence & Reporting',
              url: `${siteUrl}/services/#bi-reporting`,
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Data Analytics & Insights',
              url: `${siteUrl}/services/#analytics-insights`,
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'AI & Business Automation',
              url: `${siteUrl}/services/#ai-automation`,
            },
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Operational Cost Analysis',
              url: `${siteUrl}/services/#cost-analysis`,
            },
          },
          {
            '@type': 'Offer',
            name: 'Free 30-minute walkthrough',
            description:
              'Every engagement starts with a free 30-minute walkthrough of one weekly report — no cost and no obligation. Any further work is a fixed fee or a fixed price, quoted and agreed before the work starts; no amounts are published.',
            itemOffered: {
              '@type': 'Service',
              name: 'Weekly-report walkthrough',
              url: `${siteUrl}/book/`,
            },
          },
        ],
      },
      founder: {
        '@type': 'Person',
        name: 'Carlos Alves',
        jobTitle: 'Independent Data & AI Consultant',
        alumniOf: {
          '@type': 'CollegeOrUniversity',
          name: 'Goldsmiths, University of London',
        },
      },
    },
  ],
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="scroll-smooth">
      <head>
        {/* Google tag (gtag.js) — GA4 property G-9LX674D488 */}
        <script async src="https://www.googletagmanager.com/gtag/js?id=G-9LX674D488" />
        <script
          dangerouslySetInnerHTML={{
            __html: `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', 'G-9LX674D488');`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className={inter.className}>{children}</body>
    </html>
  )
}
