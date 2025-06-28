"use client";
import { usePathname } from 'next/navigation';
import Navbar from './Navbar';
import { useAuth } from '@/lib/AuthContext';

export default function NavbarWrapper() {
  const { user } = useAuth();

  const pathname = usePathname();
  if (!user && pathname === '/' || pathname === '/login' || pathname === '/signup' || pathname === '/privacy' || pathname === '/forgot-password' || pathname ===  '/reset-password' ) {
    return null;
  }
  return (
    <>
      <Navbar />
      <div className="h-0 sm:h-[65px]"></div>
    </>
  );
}