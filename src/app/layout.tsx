import type { Metadata } from 'next';
import { Inter, IBM_Plex_Sans_Thai, Geist_Mono } from 'next/font/google';
import { LanguageProvider } from '@/lib/i18n';
import './globals.css';

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
  display: 'swap',
});

const ibmPlexSansThai = IBM_Plex_Sans_Thai({
  variable: '--font-ibm-thai',
  subsets: ['thai', 'latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Incident Response Dashboard',
  description:
    'Incident Response, Alert Triage & Case Management Dashboard powered by Wazuh & Suricata.',
  icons: {
    icon: './logo.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="th"
      className={`${inter.variable} ${ibmPlexSansThai.variable} ${geistMono.variable} antialiased`}
    >
      <body className="min-h-screen bg-[#f7f8fc] text-[#343741]">
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
