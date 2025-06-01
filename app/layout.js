import { Inter } from "next/font/google";
import "./globals.css";
import Footer from "@/components/Footer"
import Navbar from "@/components/Navbar"
import { AuthProvider } from '@/lib/AuthContext';
import { TimerProvider } from '@/lib/TimerContext';
import ThemeRegistry from '@/components/ThemeRegistry';

const inter = Inter({
  subsets: ["latin"],
});

export const metadata = {
  title: "Study Session",
  description: "Track your study sessions and progress",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${inter.className} antialiased min-h-screen bg-black`}>
        <AuthProvider>
          <TimerProvider>
            <ThemeRegistry>
              <Navbar />
              <div className="h-0 sm:h-[65px]"></div>
              <main className="px-4 sm:px-6 md:px-8 lg:px-10 xl:px-40 py-6 md:py-8 lg:py-10">
                {children}
              </main>
              <Footer />
            </ThemeRegistry>
          </TimerProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
