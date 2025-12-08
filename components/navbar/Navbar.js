"use client"
import React, { useState, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/AuthContext';
import { useAIPanel } from '@/lib/AIPanelContext';
import DesktopNav from './DesktopNav';
import MobileNav from './MobileNav';

const Navbar = () => {
  const [isVisible, setIsVisible] = useState(true);
  const lastScrollY = useRef(0);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const { user, signOut } = useAuth();
  const { toggle } = useAIPanel();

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

  // Get user's avatar URL from auth provider
  const getAvatarUrl = () => {
    if (!user) return null;
    const metadata = user.user_metadata || {};
    const directFields = ['avatar_url', 'picture', 'avatar', 'image_url'];
    for (const field of directFields) {
      if (typeof metadata[field] === 'string' && metadata[field]) {
        return metadata[field];
      }
    }

    const providerPriority = ['google', 'github', 'discord', 'notion'];
    for (const provider of providerPriority) {
      const providerMeta = metadata[provider];
      if (providerMeta) {
        if (providerMeta.avatar_url) return providerMeta.avatar_url;
        if (providerMeta.picture) return providerMeta.picture;
        if (providerMeta.avatar) return providerMeta.avatar;
      }
    }

    if (Array.isArray(user.identities) && user.identities.length > 0) {
      const sortedIdentities = [...user.identities].sort((a, b) => {
        const aRank = providerPriority.indexOf(a?.provider ?? '');
        const bRank = providerPriority.indexOf(b?.provider ?? '');
        const normalizedARank = aRank === -1 ? providerPriority.length : aRank;
        const normalizedBRank = bRank === -1 ? providerPriority.length : bRank;
        return normalizedARank - normalizedBRank;
      });
      for (const identity of sortedIdentities) {
        const data = identity?.identity_data || {};
        if (typeof data.avatar_url === 'string' && data.avatar_url) return data.avatar_url;
        if (typeof data.picture === 'string' && data.picture) return data.picture;
        if (typeof data.avatar === 'string' && data.avatar) return data.avatar;
      }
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
