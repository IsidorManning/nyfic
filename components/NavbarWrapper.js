"use client";
import { usePathname } from 'next/navigation';
import Navbar from './navbar/Navbar';
import { useAuth } from '@/lib/AuthContext';
import CustomizationTopBar, { CUSTOMIZATION_TOP_BAR_HEIGHT } from '@/components/customization/CustomizationTopBar';
import { useCustomizationMode } from '@/lib/CustomizationModeContext';

export default function NavbarWrapper() {
  const { user } = useAuth();

  const pathname = usePathname();
  const { isEditing } = useCustomizationMode();
  const publicPaths = pathname === '/' || pathname === '/login' || pathname === '/signup' || pathname === '/privacy' || pathname === '/terms' || pathname === '/forgot-password' || pathname === '/reset-password'
  if (!user && publicPaths) {
    return null;
  }

  return (
    <div id="navbar-container">
      {isEditing ? <CustomizationTopBar /> : <Navbar />}
      <div
        className={isEditing ? '' : 'h-0 sm:h-[65px]'}
        style={isEditing ? { height: `${CUSTOMIZATION_TOP_BAR_HEIGHT}px` } : undefined}
      ></div>
    </div>
  );
}
