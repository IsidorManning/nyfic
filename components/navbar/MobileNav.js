"use client";
import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { IconMenu2, IconX, IconSettings, IconLogout } from "@tabler/icons-react";
import CtaButton from "@/components/CtaButton";
import { mainMenuItems, otherMenuItems, blogMenuItems } from "./navbarItems";

const MobileNav = ({
  isMobileMenuOpen,
  setIsMobileMenuOpen,
  pathname,
  toggle,
  handleSignOut,
}) => {
  const handleItemClick = (item) => {
    if (item.action === "toggleAI") toggle();
    setIsMobileMenuOpen(false);
  };

  const renderNavLink = (item) => {
    const Icon = item.icon;
    const active = pathname === item.href;
    const cls =
      `flex items-center px-4 py-3 rounded-lg text-base font-medium transition-all duration-200 ` +
      (active ? "bg-black-2 text-pink" : "text-white hover:bg-black-2 hover:text-pink");

    if (item.href === "#") {
      return (
        <button key={item.name} onClick={() => handleItemClick(item)} className={cls}>
          <Icon className="w-5 h-5 mr-3" stroke={1.5} />
          <span>{item.name}</span>
        </button>
      );
    }
    return (
      <Link
        key={item.href}
        href={item.href}
        className={cls}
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
          initial={{ opacity: 0, x: "100%" }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: "100%" }}
          transition={{ type: "spring", damping: 25, stiffness: 200 }}
          className="md:hidden fixed inset-0 z-40 bg-black"
        >
          <div className="pt-20 pb-3 space-y-1 px-4">
            {mainMenuItems.map(renderNavLink)}

            <div className="border-t border-theme my-4" />

            {/* AI + (e.g.) Feedback first two as before */}
            {otherMenuItems.slice(0, 2).map(renderNavLink)}

            {/* Blogs inline (no dropdown) */}
            {blogMenuItems.map(renderNavLink)}

            {/* Remaining others (Pricing, About, Session history, etc.) */}
            {otherMenuItems.slice(2).map(renderNavLink)}

            <div className="border-t border-theme my-4" />

            <CtaButton
              withBorder={false}
              className="mb-1 flex w-full items-center rounded-lg px-4 py-3 text-left text-base font-medium text-white transition-all duration-200 hover:bg-black-2 hover:text-pink"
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
              className="flex w-full items-center px-4 py-3 rounded-lg text-left text-base font-medium text-pink transition-all duration-200 hover:brightness-[0.8]"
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
