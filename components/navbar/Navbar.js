"use client"
import React, { useState, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/AuthContext';
import { useAIPanel } from '@/lib/AIPanelContext';
import DesktopNav from './DesktopNav';
import MobileNav from './MobileNav';
import { useNotificationComponent } from '@/lib/TimerContext';

const Navbar = () => {
  const [isVisible, setIsVisible] = useState(true);
  const lastScrollY = useRef(0);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showFeedbackNotification, setShowFeedbackNotification] = useState(false);
  const pathname = usePathname();
  const { user, signOut } = useAuth();
  const { toggle } = useAIPanel();
  const Notification = useNotificationComponent();

  useEffect(() => {
    const controlNavbar = () => {
      const currentScrollY = window.scrollY;

      if (currentScrollY <= 0) {
        // At the top of the page
        setIsVisible(true);
      } else if (currentScrollY > lastScrollY.current) {
        // Scrolling down
        setIsVisible(false);
      } else {
        // Scrolling up
        setIsVisible(true);
      }

      lastScrollY.current = currentScrollY;
    };

    window.addEventListener('scroll', controlNavbar);

    // Cleanup
    return () => {
      window.removeEventListener('scroll', controlNavbar);
    };
  }, []);

  // Close mobile menu when route changes
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  // Show feedback popup on dashboard load
  useEffect(() => {
    if (pathname === '/dashboard') {
      setShowFeedbackNotification(true);
      const t = setTimeout(() => setShowFeedbackNotification(false), 4000);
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

  const feedbackNotification = (
    <Notification
      variant="inline"
      isVisible={showFeedbackNotification}
      onClose={() => setShowFeedbackNotification(false)}
      duration={5000}
      position="bottom"
      className="w-56"
      arrow="up"
    >
      <p className="text-[14px]">Send in your thoughts or ideas!</p>
    </Notification>
  );

  return (
    <>
      <DesktopNav
        isVisible={isVisible}
        pathname={pathname}
        toggle={toggle}
        feedbackNotification={feedbackNotification}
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