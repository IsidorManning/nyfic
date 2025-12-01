"use client";
import { usePathname } from 'next/navigation';
import Navbar from './navbar/Navbar';
import { useAuth } from '@/lib/AuthContext';
import CustomizationTopBar from '@/components/customization/CustomizationTopBar';
import { useCustomizationMode } from '@/lib/CustomizationModeContext';

export default function NavbarWrapper() {
  const { user } = useAuth();

  const pathname = usePathname();
  const { isEditing } = useCustomizationMode();
  const publicPaths =
    pathname === '/' ||
    pathname === '/login' ||
    pathname === '/signup' ||
    pathname === '/privacy' ||
    pathname === '/terms' ||
    pathname === '/forgot-password' ||
    pathname === '/reset-password' ||
    pathname === '/pricing';
  if (!user && publicPaths) {
    return null;
  }

  return (
    <div id="navbar-container">
      {isEditing ? <CustomizationTopBar /> : <Navbar />}
    </div>
  );
}
