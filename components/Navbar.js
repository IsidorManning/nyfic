"use client"
import React, { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import {
  IconMenu2,
  IconX,
  IconUserCircle,
  IconSettings,
  IconLogout,
  IconDashboard,
  IconClock,
  IconBook,
  IconTarget,
  IconChartBar,
  IconMessage,
  IconArticle,
  IconList,
  IconFolder,
  IconSparkles,
  IconTag,
  IconCode,
  IconHeart,
} from "@tabler/icons-react";
import { IconButton } from '@mui/material';
import UnderlineLink from './animations/UnderlineLink';
import { useAuth } from '@/lib/AuthContext';
import { useAIPanel } from '@/lib/AIPanelContext';
import Link from 'next/link';
import Image from 'next/image';
import CustomTooltip from '@/components/CustomTooltip';
import { motion } from 'framer-motion';
import UpgradeButton from './UpgradeButton';
import Popup from './Popup';
import NewPing from './NewPing';

const Navbar = () => {
  const [isVisible, setIsVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showFeedbackPopup, setShowFeedbackPopup] = useState(false);
  const [isBlogDropdownOpen, setIsBlogDropdownOpen] = useState(false);
  const [isMobileBlogOpen, setIsMobileBlogOpen] = useState(false);
  const pathname = usePathname();
  const { user, signOut } = useAuth();
  const { toggle } = useAIPanel();

  const mainMenuItems = [
    {
      name: 'Dashboard',
      href: '/dashboard',
      icon: IconDashboard,
      tooltip: 'Dashboard: View your study overview and recent activity'
    },
    {
      name: 'Sessions',
      href: '/sessions',
      icon: IconClock,
      tooltip: 'Study Timers: Start a new study session or continue your current one'
    },
    /* { 
      name: 'Schedules', 
      href: '/schedules', 
      icon: IconCalendar,
      tooltip: 'Plan and manage your study schedule'
    },*/
    {
      name: 'Topics',
      href: '/topics',
      icon: IconBook,
      tooltip: 'Topic Knowledge: Organize and track your study topics'
    },
    {
      name: 'Materials',
      href: '/quizzes',
      icon: IconFolder,
      tooltip: 'Quizzes: Upload study materials, generate flashcards, take quizzes and practice mock-up exams',
      new: true,
    },
    {
      name: 'Goals',
      href: '/goals',
      icon: IconTarget,
      tooltip: 'Goals: Set and monitor your study goals'
    },
    {
      name: 'Analytics',
      href: '/analytics',
      icon: IconChartBar,
      tooltip: 'Analytics: View detailed insights about your study patterns',
      new: true,
    },
  ];

  const otherMenuItems = [
    {
      name: 'AI Assistant',
      href: '#',
      icon: IconSparkles,
      tooltip: 'Your Mentor: Open the AI helper (Ctrl+I)',
      onClick: () => toggle(),
      new: true,
    },
    {
      name: 'Feedback',
      href: '/feedback',
      icon: IconMessage,
      tooltip: 'Feedback: Share your thoughts and suggestions'
    },
    {
      name: 'Pricing',
      href: '/pricing',
      icon: IconTag,
      tooltip: 'Pricing: View plans and upgrade'
    },
    {
      name: 'History',
      href: '/history',
      icon: IconList,
      tooltip: 'History: View your past study sessions',
      new: true,
    },
  ];

  const blogMenuItems = [
    {
      name: 'Development Blog',
      href: '/blog/development',
      icon: IconCode,
      tooltip: 'Development Blog: Product updates and changes'
    },
    {
      name: 'Nyfic Blog',
      href: '/blog/nyfic',
      icon: IconHeart,
      tooltip: 'Nyfic Blog: Study journeys and tips'
    }
  ];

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

  const renderNavItem = (item) => {
    const Icon = item.icon;
    const isFeedback = item.href === '/feedback';
    return (
      <div className="relative">
        <CustomTooltip title={item.tooltip} placement="bottom">
          <IconButton
            onClick={item.onClick}
            component={item.href !== '#' ? Link : 'button'}
            href={item.href !== '#' ? item.href : undefined}
            sx={{
              color: pathname === item.href ? '#CEABB1' : '#F8F8F8',
              '&:hover': {
                color: '#CEABB1',
                backgroundColor: 'transparent'
              }
            }}
            size="large"
          >
            <Icon className="w-6 h-6" stroke={1.5} />
          </IconButton>
        </CustomTooltip>
        {item.new && <NewPing />}
        {isFeedback && (
          <Popup
            isVisible={showFeedbackPopup}
            onClose={() => setShowFeedbackPopup(false)}
            duration={5000}
            position="bottom"
            className="w-56"
            arrow='up'
          >
            <p className='text-[14px]'
            >Send in your thoughts or ideas and I&apos;ll implement them!</p>
          </Popup>
        )}
      </div>
    );
  };

  const renderBlogDropdown = () => (
    <div
      key="blog"
      className="relative"
      onMouseEnter={() => setIsBlogDropdownOpen(true)}
      onMouseLeave={() => setIsBlogDropdownOpen(false)}
    >
      <IconButton
        onClick={() => setIsBlogDropdownOpen((prev) => !prev)}
        sx={{
          color: isBlogDropdownOpen ? '#CEABB1' : '#F8F8F8',
          '&:hover': {
            color: '#CEABB1',
            backgroundColor: 'transparent'
          }
        }}
        size="large"
      >
        <IconArticle className="w-6 h-6" stroke={1.5} />
      </IconButton>
      <NewPing />
      <div
        className={`absolute left-1/2 -translate-x-1/2 mt-2 flex space-x-2 bg-black border border-theme rounded-md p-2 transition-all duration-200 ${isBlogDropdownOpen ? 'opacity-100 visible translate-y-0' : 'opacity-0 invisible -translate-y-2'}`}
      >
        {blogMenuItems.map((item) => {
          const Icon = item.icon;
          return (
            <CustomTooltip key={item.href} title={item.tooltip} placement="bottom">
              <IconButton
                component={Link}
                href={item.href}
                sx={{
                  color: '#F8F8F8',
                  '&:hover': { color: '#CEABB1', backgroundColor: 'transparent' }
                }}
                size="large"
              >
                <Icon className="w-5 h-5" stroke={1.5} />
              </IconButton>
            </CustomTooltip>
          );
        })}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Navbar */}
      <nav className={`
        bg-black fixed top-0 left-0 right-0 z-[50]
        border-b border-theme px-0
        transition-transform duration-300 ease-in-out
        ${isVisible ? 'translate-y-0' : '-translate-y-full'}
        hidden md:block
      `}>
        <div className="mx-auto px-4">
          <div className="flex items-center justify-between h-[65px]">
            {/* Logo */}
            <div>
              <UnderlineLink
                className="mr-4 font-bold text-xl text-white"
                href="/"
                textColor="text-white"
              >
                Nyfic
              </UnderlineLink>
            </div>

            {/* Desktop Navigation */}
            <div className="flex items-center space-x-1 text-white">
              {mainMenuItems.map((item) => (
                <React.Fragment key={item.href}>
                  {renderNavItem(item)}
                </React.Fragment>
              ))}
              <div className="border-l border-theme h-6 mx-2"></div>

              {otherMenuItems.map((item, idx) => (
                <React.Fragment key={item.href}>
                  {renderNavItem(item)}
                  {idx === 1 && renderBlogDropdown()}
                </React.Fragment>
              ))}
            </div>

            {/* User Menu */}
            <div className="relative group">

              <IconButton
                sx={{
                  color: '#FFFFFF',
                  '&:hover': {
                    backgroundColor: 'transparent'
                  }
                }}
                className="focus:outline-none"
              >
                {getAvatarUrl() ? (
                  <Image
                    src={getAvatarUrl()}
                    alt="Account"
                    width={32}
                    height={32}
                    className="rounded-full object-cover transition-transform duration-200 group-hover:scale-110"
                  />
                ) : (
                  <IconUserCircle className="h-8 w-8 text-white transition-transform duration-200 group-hover:scale-110" stroke={1.5} />
                )}
              </IconButton>

              {/* Dropdown Menu */}
              <div className="absolute right-0 mt-2 w-48 rounded-md shadow-lg bg-black border border-theme opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 ease-in-out transform origin-top-right">
                <div className="py-1" role="menu" aria-orientation="vertical">
                  <Link
                    href="/settings"
                    className="flex items-center px-4 py-2 text-sm text-white hover:bg-black-2 transition-colors duration-200"
                    role="menuitem"
                  >
                    <IconSettings className="w-4 h-4 mr-2" />
                    Settings
                  </Link>
                  <button
                    onClick={handleSignOut}
                    className="flex items-center hover:cursor-pointer w-full text-left px-4 py-2 text-sm text-white hover:bg-black-2 transition-colors duration-200"
                    role="menuitem"
                  >
                    <IconLogout className="w-4 h-4 mr-2 hover:cursor-pointer" />
                    Sign out
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Menu Button */}
      <button
        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        className="md:hidden fixed top-4 right-4 z-50 p-2 rounded-md text-main hover:bg-black-black focus:outline-none"
      >
        {isMobileMenuOpen ? (
          <IconX className="h-6 w-6" />
        ) : (
          <IconMenu2 className="h-6 w-6" />
        )}
      </button>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <motion.div
          initial={{ opacity: 0, x: '100%' }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: '100%' }}
          transition={{ type: "spring", damping: 25, stiffness: 200 }}
          className="md:hidden fixed inset-0 z-40 bg-black"
        >
          <div className="pt-20 pb-3 space-y-1 px-4">
            {mainMenuItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center px-4 py-3 rounded-lg text-base font-medium ${pathname === item.href
                    ? 'bg-black-2 text-pink'
                    : 'text-white hover:bg-black-2 hover:text-pink'
                    } transition-all duration-200`}
                >
                  <Icon className="w-5 h-5 mr-3" stroke={1.5} />
                  <span>{item.name}</span>
                </Link>
              );
            })}
            <div className="border-t border-theme my-4"></div>
            {otherMenuItems.slice(0, 2).map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center px-4 py-3 rounded-lg text-base font-medium ${pathname === item.href
                    ? 'bg-black-2 text-pink'
                    : 'text-white hover:bg-black-2 hover:text-pink'
                    } transition-all duration-200`}
                >
                  <Icon className="w-5 h-5 mr-3" stroke={1.5} />
                  <span>{item.name}</span>
                </Link>
              );
            })}
            <div>
              <button
                onClick={() => setIsMobileBlogOpen(!isMobileBlogOpen)}
                className="flex items-center w-full px-4 py-3 rounded-lg text-base font-medium text-white hover:bg-black-2 hover:text-pink transition-all duration-200"
              >
                <IconArticle className="w-5 h-5 mr-3" stroke={1.5} />
                <span>Blogs</span>
              </button>
              {isMobileBlogOpen && (
                <div className="flex justify-center gap-4 mt-2">
                  {blogMenuItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className="p-2 rounded-lg text-white hover:text-pink transition-colors duration-200"
                      >
                        <Icon className="w-6 h-6" stroke={1.5} />
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
            {otherMenuItems.slice(2).map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center px-4 py-3 rounded-lg text-base font-medium ${pathname === item.href
                    ? 'bg-black-2 text-pink'
                    : 'text-white hover:bg-black-2 hover:text-pink'
                    } transition-all duration-200`}
                >
                  <Icon className="w-5 h-5 mr-3" stroke={1.5} />
                  <span>{item.name}</span>
                </Link>
              );
            })}
            <div className="border-t border-theme my-4"></div>
            <UpgradeButton
              showBorder={false}
              className="flex items-center w-full text-left px-4 py-3 rounded-lg text-base font-medium text-white hover:bg-black-2 hover:text-pink transition-all duration-200 mb-1" />            <Link
                href="/settings"
                className="flex items-center px-4 py-3 rounded-lg text-base font-medium text-white hover:brightness-[0.8] hover:text-pink transition-all duration-200"
              >
              <IconSettings className="w-5 h-5 mr-3" />
              Settings
            </Link>
            <button
              onClick={handleSignOut}
              className="flex items-center w-full text-left px-4 py-3 rounded-lg text-base font-medium text-pink hover:brightness-[0.8] transition-all duration-200"
            >
              <IconLogout className="w-5 h-5 mr-3" />
              Sign out
            </button>
          </div>
        </motion.div>
      )}
    </>
  );
};

export default Navbar;