"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import { IconButton } from '@mui/material';
import { IconArticle } from '@tabler/icons-react';
import UnderlineLink from '@/components/UnderlineLink';
import CustomTooltip from '@/components/CustomTooltip';
import InlinePopup from '../InlinePopup';
import NewPing from '../NewPing';
import UserMenu from './UserMenu';
import { mainMenuItems, otherMenuItems, blogMenuItems } from './navbarItems';

const DesktopNav = ({
  isVisible,
  pathname,
  toggle,
  showFeedbackPopup,
  setShowFeedbackPopup,
  getAvatarUrl,
  handleSignOut,
}) => {
  const [isBlogDropdownOpen, setIsBlogDropdownOpen] = useState(false);

  const handleItemClick = (item) => {
    if (item.action === 'toggleAI') {
      toggle();
    } else if (item.onClick) {
      item.onClick();
    }
  };

  const renderNavItem = (item) => {
    const Icon = item.icon;
    const isFeedback = item.href === '/feedback';
    const componentType = item.href !== '#' ? Link : 'button';

    return (
      <div className="relative">
        <CustomTooltip content={item.tooltip} placement="bottom">
          <IconButton
            onClick={() => handleItemClick(item)}
            component={componentType}
            href={item.href !== '#' ? item.href : undefined}
            sx={{
              color: pathname === item.href ? '#CEABB1' : '#F8F8F8',
              '&:hover': {
                color: '#CEABB1',
                backgroundColor: 'transparent',
              },
            }}
            size="large"
          >
            <Icon className="w-6 h-6" stroke={1.5} />
          </IconButton>
        </CustomTooltip>
        {item.new && <NewPing />}
        {isFeedback && (
          <InlinePopup
            isVisible={showFeedbackPopup}
            onClose={() => setShowFeedbackPopup(false)}
            duration={5000}
            position="bottom"
            className="w-56"
            arrow="up"
          >
            <p className="text-[14px]">Send in your thoughts or ideas!</p>
          </InlinePopup>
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
            backgroundColor: 'transparent',
          },
        }}
        size="large"
      >
        <IconArticle className="w-6 h-6" stroke={1.5} />
      </IconButton>
      <NewPing />
      <div
        className={`absolute left-1/2 -translate-x-1/2 mt-2 flex space-x-2 bg-black border border-theme rounded-md p-2 transition-all duration-200 ${isBlogDropdownOpen ? 'opacity-100 visible translate-y-0' : 'opacity-0 invisible -translate-y-2'
          }`}
      >
        {blogMenuItems.map((item) => {
          const Icon = item.icon;
          return (
            <CustomTooltip key={item.href} content={item.tooltip} placement="bottom">
              <IconButton
                component={Link}
                href={item.href}
                sx={{
                  color: '#F8F8F8',
                  '&:hover': { color: '#CEABB1', backgroundColor: 'transparent' },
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
    <nav
      className={`bg-black fixed top-0 left-0 right-0 z-[50] border-b border-theme px-0 transition-transform duration-300 ease-in-out ${isVisible ? 'translate-y-0' : '-translate-y-full'
        } hidden md:block`}
    >
      <div className="mx-auto px-4">
        <div className="flex items-center justify-between h-[65px]">
          <div>
            <UnderlineLink
              className="mr-4 font-bold text-xl text-white"
              href="/"
              noIcon
              text="Nyfic"
            >
              Nyfic
            </UnderlineLink>
          </div>

          <div className="flex items-center space-x-1 text-white">
            {mainMenuItems.map((item) => (
              <React.Fragment key={item.href}>{renderNavItem(item)}</React.Fragment>
            ))}
            <div className="border-l border-theme h-6 mx-2"></div>
            {otherMenuItems.map((item, idx) => (
              <React.Fragment key={item.href}>
                {renderNavItem(item)}
                {idx === 1 && renderBlogDropdown()}
              </React.Fragment>
            ))}
          </div>

          <UserMenu getAvatarUrl={getAvatarUrl} handleSignOut={handleSignOut} />
        </div>
      </div>
    </nav>
  );
};

export default DesktopNav;