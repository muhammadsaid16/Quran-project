import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Header } from '@/components/shell/Header';
import { ServiceWorkerRegistrar } from '@/components/shell/ServiceWorkerRegistrar';

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? 'https://quran-project-opal.vercel.app',
  ),
  title: 'باب الإتقان — مصحف الحفظ والاسترجاع الذكي',
  description:
    'احفظ القرآن الكريم وراجع محفوظك بالتسميع الصوتي وجدول مراجعة يتكيف مع تقدمك.',
  openGraph: {
    type: 'website',
    locale: 'ar_AR',
    siteName: 'باب الإتقان',
    title: 'باب الإتقان | حفظ القرآن ومراجعته',
    description: 'احفظ القرآن الكريم وراجع محفوظك بالتسميع الصوتي وجدول مراجعة يتكيف مع تقدمك.',
    images: [
      {
        url: '/opengraph-image.png',
        width: 1200,
        height: 630,
        alt: 'باب الإتقان، منصة لحفظ القرآن الكريم ومراجعته بالتسميع الصوتي',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'باب الإتقان | حفظ القرآن ومراجعته',
    description: 'احفظ القرآن الكريم وراجع محفوظك بالتسميع الصوتي وجدول مراجعة يتكيف مع تقدمك.',
    images: ['/opengraph-image.png'],
  },
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/icons/icon-192x192.svg',
    apple: '/icons/icon-192x192.svg',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'باب الإتقان',
  },
};

export const viewport: Viewport = {
  themeColor: '#185B4A',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <link rel="manifest" href="/manifest.webmanifest" />
        <link rel="icon" href="/icons/icon-192x192.svg" type="image/svg+xml" />
        <link
          rel="preload"
          href="/fonts/AmiriQuran-Regular.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/fonts/UthmanicHafs1_Ver09_fixed.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/fonts/UthmanTN1_Ver10.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <meta name="mobile-web-app-capable" content="yes" />
      </head>
      <body
        className="min-h-screen bg-mushaf-parchment dark:bg-darkMushaf-bg text-mushaf-ink dark:text-darkMushaf-ink selection:bg-mushaf-gold/30 selection:text-mushaf-ink"
        suppressHydrationWarning
      >
        <Header />
        <a className="skip-link" href="#main-content">الانتقال إلى المحتوى</a>
        <main id="main-content" className="w-full pb-20 lg:pb-0">{children}</main>

        {/* PWA Service Worker Registration (production only) */}
        <ServiceWorkerRegistrar />
      </body>
    </html>
  );
}
