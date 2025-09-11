import { Inter } from "next/font/google";
import "./globals.css";
import Footer from "@/components/Footer";
import NavbarWrapper from "@/components/NavbarWrapper";
import { AuthProvider } from '@/lib/AuthContext';
import { TimerProvider } from '@/lib/TimerContext';
import ThemeRegistry from '@/components/ThemeRegistry';
import { AIPanelProvider } from '@/lib/AIPanelContext';
import AIOverlay from '@/components/ai/ChatSidebar';
import StillTherePrompt from '@/components/sessions/StillTherePrompt';

const inter = Inter({
  subsets: ["latin"],
});

export const metadata = {
  title: "Nyfic",
  description: "Track your study sessions and learning",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${inter.className} antialiased min-h-screen bg-black`}>
        <AuthProvider>
          <TimerProvider>
            <AIPanelProvider>
              <ThemeRegistry>
                <NavbarWrapper />
                <main className="px-4 sm:px-6 md:px-8 lg:px-10 xl:px-40">
                  {children}
                </main>
                <Footer />
                <AIOverlay />
                <StillTherePrompt />
              </ThemeRegistry>
            </AIPanelProvider>
          </TimerProvider>
        </AuthProvider>
      </body>
    </html>
  );
}