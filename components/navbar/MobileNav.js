"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  IconMenu2,
  IconX,
  IconArticle,
  IconSettings,
  IconLogout,
} from '@tabler/icons-react';
import UpgradeButton from '../UpgradeButton';
import { mainMenuItems, otherMenuItems, blogMenuItems } from './navbarItems';

const MobileNav = ({
  isMobileMenuOpen,
  setIsMobileMenuOpen,
  pathname,
  toggle,
  handleSignOut,
}) => {
  const [isMobileBlogOpen, setIsMobileBlogOpen] = useState(false);

  const handleItemClick = (item) => {
    if (item.action === 'toggleAI') {
      toggle();
    }
    setIsMobileMenuOpen(false);
  };

  const renderNavLink = (item) => {
    const Icon = item.icon;
    const commonClass = `flex items-center px-4 py-3 rounded-lg text-base font-medium ${pathname === item.href
      ? 'bg-black-2 text-pink'
      : 'text-white hover:bg-black-2 hover:text-pink'
      } transition-all duration-200`;

    if (item.href === '#') {
      return (
        <button
          key={item.name}
          onClick={() => handleItemClick(item)}
          className={commonClass}
        >
          <Icon className="w-5 h-5 mr-3" stroke={1.5} />
          <span>{item.name}</span>
        </button>
      );
    }

    return (
      <Link
        key={item.href}
        href={item.href}
        className={commonClass}
        onClick={() => handleItemClick(item)}
      >
        <Icon className="w-5 h-5 mr-3" stroke={1.5} />
        <span>{item.name}</span>
      </Link>
    );
  };

  return (
    <>
      <button
        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        className="md:hidden fixed top-4 right-4 z-50 p-2 rounded-md text-main hover:bg-black-black focus:outline-none"
      >
        {isMobileMenuOpen ? <IconX className="h-6 w-6" /> : <IconMenu2 className="h-6 w-6" />}
      </button>
      {isMobileMenuOpen && (
        <motion.div
          initial={{ opacity: 0, x: '100%' }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: '100%' }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          className="md:hidden fixed inset-0 z-40 bg-black"
        >
          <div className="pt-20 pb-3 space-y-1 px-4">
            {mainMenuItems.map(renderNavLink)}
            <div className="border-t border-theme my-4"></div>
            {otherMenuItems.slice(0, 2).map(renderNavLink)}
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
                        onClick={() => setIsMobileMenuOpen(false)}
                      >
                        <Icon className="w-6 h-6" stroke={1.5} />
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
            {otherMenuItems.slice(2).map(renderNavLink)}
            <div className="border-t border-theme my-4"></div>
            <UpgradeButton
              showBorder={false}
              className="flex items-center w-full text-left px-4 py-3 rounded-lg text-base font-medium text-white hover:bg-black-2 hover:text-pink transition-all duration-200 mb-1"
            />
            <Link
              href="/settings"
              className="flex items-center px-4 py-3 rounded-lg text-base font-medium text-white hover:brightness-[0.8] hover:text-pink transition-all duration-200"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              <IconSettings className="w-5 h-5 mr-3" />
              Settings
            </Link>
            <button
              onClick={() => {
                handleSignOut();
                setIsMobileMenuOpen(false);
              }}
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

export default MobileNav;