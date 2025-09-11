"use client"
import React, { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/AuthContext';
import { useAIPanel } from '@/lib/AIPanelContext';
import DesktopNav from './DesktopNav';
import MobileNav from './MobileNav';

const Navbar = () => {
  const [isVisible, setIsVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showFeedbackPopup, setShowFeedbackPopup] = useState(false);
  const pathname = usePathname();
  const { user, signOut } = useAuth();
  const { toggle } = useAIPanel();

  useEffect(() => {
    const controlNavbar = () => {
      const currentScrollY = window.scrollY;

      if (currentScrollY <= 0) {
        // At the top of the page
        setIsVisible(true);
      } else if (currentScrollY > lastScrollY) {
        // Scrolling down
        setIsVisible(false);
      } else {
        // Scrolling up
        setIsVisible(true);
      }

      setLastScrollY(currentScrollY);
    };

    window.addEventListener('scroll', controlNavbar);

    // Cleanup
    return () => {
      window.removeEventListener('scroll', controlNavbar);
    };
  }, [lastScrollY]);

  // Close mobile menu when route changes
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  // Show feedback popup on dashboard load
  useEffect(() => {
    if (pathname === '/dashboard') {
      setShowFeedbackPopup(true);
      const t = setTimeout(() => setShowFeedbackPopup(false), 4000);
      return () => clearTimeout(t);
    }
  }, [pathname]);

  // Get user's avatar URL from auth provider
  const getAvatarUrl = () => {
    if (!user) return null;

    // Check for Google avatar
    if (user.user_metadata?.avatar_url) {
      return user.user_metadata.avatar_url;
    }

    // Check for GitHub avatar
    if (user.user_metadata?.github?.avatar_url) {
      return user.user_metadata.github.avatar_url;
    }

    return null;
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      // Close any open menus
      setIsMobileMenuOpen(false);
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  return (
    <>
      <DesktopNav
        isVisible={isVisible}
        pathname={pathname}
        toggle={toggle}
        showFeedbackPopup={showFeedbackPopup}
        setShowFeedbackPopup={setShowFeedbackPopup}
        getAvatarUrl={getAvatarUrl}
        handleSignOut={handleSignOut}
      />
      <MobileNav
        isMobileMenuOpen={isMobileMenuOpen}
        setIsMobileMenuOpen={setIsMobileMenuOpen}
        pathname={pathname}
        toggle={toggle}
        handleSignOut={handleSignOut}
      />
    </>
  );
};

export default Navbar;