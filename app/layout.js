import { Inter } from "next/font/google";
import "./globals.css";
import Footer from "@/components/Footer";
import NavbarWrapper from "@/components/NavbarWrapper";
import { AuthProvider } from '@/lib/AuthContext';
import { TimerProvider } from '@/lib/TimerContext';
import ThemeRegistry from '@/components/ThemeRegistry';
import { AIPanelProvider } from '@/lib/AIPanelContext';
import AIOverlay from '@/components/ai/ChatSidebar';
import { CustomizationModeProvider } from '@/lib/CustomizationModeContext';
import CustomizationCanvasOverlay from '@/components/customization/CustomizationCanvasOverlay';

const inter = Inter({
  subsets: ["latin"],
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://nyfic.app';

export const metadata = {
  metadataBase: new URL(appUrl),
  title: 'Nyfic - Simple study tracker that shows your progress',
  description:
    'Log sessions, organize topics, and hit weekly goals. Clear streaks and trends in one place.',
  openGraph: {
    title: 'Nyfic - Simple study tracker that shows your progress',
    description:
      'Log sessions, organize topics, and hit weekly goals. Clear streaks and trends in one place.',
    images: [
      {
        url: '/landing/og.png',
        width: 1200,
        height: 630,
        alt: 'Nyfic dashboard',
      },
    ],
    siteName: 'Nyfic',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Nyfic - Simple study tracker that shows your progress',
    description:
      'Log sessions, organize topics, and hit weekly goals. Clear streaks and trends in one place.',
    images: ['/landing/og.png'],
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${inter.className} antialiased min-h-screen bg-black`}>
        <AuthProvider>
          <TimerProvider>
            <AIPanelProvider>
              <CustomizationModeProvider>
                <ThemeRegistry>
                  <NavbarWrapper />
                  <div className="relative">
                    <CustomizationCanvasOverlay />
                    <main className="relative px-4 sm:px-6 md:px-8 lg:px-10 xl:px-40">
                      {children}
                    </main>
                  </div>
                  <Footer />
                  <AIOverlay />
                </ThemeRegistry>
              </CustomizationModeProvider>
            </AIPanelProvider>
          </TimerProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
