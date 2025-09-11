"use client";
import { usePathname } from 'next/navigation';
import Navbar from './navbar/Navbar';
import { useAuth } from '@/lib/AuthContext';

export default function NavbarWrapper() {
  const { user } = useAuth();

  const pathname = usePathname();
  const publicPaths = pathname === '/' || pathname === '/login' || pathname === '/signup' || pathname === '/privacy' || pathname === '/terms' || pathname === '/forgot-password' || pathname === '/reset-password'
  if (!user && publicPaths) {
    return null;
  }

  return (
    <div id="navbar-container">
      <Navbar />
      <div className="h-0 sm:h-[65px]"></div>
    </div>
  );
}