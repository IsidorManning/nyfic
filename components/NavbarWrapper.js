"use client";
import { usePathname } from 'next/navigation';
import Navbar from './Navbar';

export default function NavbarWrapper() {
  const pathname = usePathname();
  if (pathname === '/') {
    return null;
  }
  return (
    <>
      <Navbar />
      <div className="h-0 sm:h-[65px]"></div>
    </>
  );
}