"use client";
import React from "react";
import Link from "next/link";
import { IconArticle, IconDots } from "@tabler/icons-react";
import UnderlineLink from "@/components/UnderlineLink";
import CustomTooltip from "@/components/CustomTooltip";
import NewPing from "../NewPing";
import UserMenu from "./UserMenu";
import { mainMenuItems, sessionItems, otherMenuItems, blogMenuItems } from "./navbarItems";
import NavbarDropdown from "./NavbarDropdown";

export default function DesktopNav({
  isVisible,
  pathname,
  toggle,
  feedbackNotification,
  getAvatarUrl,
  handleSignOut,
}) {
  const handleItemClick = (item) => {
    if (item.action === "toggleAI") toggle();
    if (item.onClick) item.onClick();
  };

  // Core = just the app sections + AI; History is NOT core anymore
  const coreOther = otherMenuItems.filter((i) => i.action === "toggleAI");
  const extras = otherMenuItems.filter(
    (i) => i.href !== "#" && i.action !== "toggleAI"
  ); // Feedback, Pricing, About, Session history

  const renderNavItem = (item) => {
    const Icon = item.icon;
    const isActive = pathname === item.href;
    const isFeedback = item.href === "/feedback";

    const base = "group flex items-center rounded-xl px-2 py-1.5 transition-colors";
    const color = isActive
      ? "bg-neutral-900 text-white"
      : "text-neutral-200 hover:text-white";

    const Contents = (
      <>
        <Icon className="h-5 w-5 shrink-0" stroke={1.5} />
        <span
          className={[
            "ml-2 truncate text-xs",
            "hidden xl:block",
            isActive ? "lg:inline" : "lg:hidden",
          ].join(" ")}
          style={{ maxWidth: "12ch" }}
        >
          {item.name}
        </span>
      </>
    );

    return (
      <div key={item.href + item.name} className="relative">
        <CustomTooltip content={item.tooltip} placement="bottom">
          {item.href !== "#" ? (
            <Link href={item.href} aria-label={item.name} className={`${base} ${color}`}>
              {Contents}
            </Link>
          ) : (
            <button
              type="button"
              aria-label={item.name}
              onClick={() => handleItemClick(item)}
              className={`${base} ${color}`}
            >
              {Contents}
            </button>
          )}
        </CustomTooltip>
        {item.new && <NewPing />}
        {isFeedback && feedbackNotification}
      </div>
    );
  };

  return (
    <nav
      className={`fixed left-0 right-0 top-0 z-[50] hidden border-b border-theme bg-black/70 backdrop-blur md:block transition-transform duration-300 ease-in-out ${isVisible ? "translate-y-0" : "-translate-y-full"
        }`}
    >
      <div className="mx-auto px-4">
        <div className="flex h-[50px] items-center justify-between">
          <UnderlineLink
            className="mr-4 text-xl font-bold text-white"
            href="/"
            noIcon
            text="Nyfic"
          />

          <div className="flex min-w-0 items-center gap-1 text-white">
            {mainMenuItems.map((item) => {
              if (item.href === "/sessions") {
                const sessionsActive = sessionItems.some((i) => i.href === pathname);
                return (
                  <NavbarDropdown
                    key="sessions-dropdown"
                    icon={item.icon}
                    label={item.name}
                    items={sessionItems}
                    align="center"
                    active={sessionsActive}
                  />
                );
              }
              return renderNavItem(item);
            })}
            {coreOther.map((item) => renderNavItem(item))}

            <div className="mx-2 h-6 border-l border-theme" />

            {/* Blogs dropdown (reusable component) */}
            <NavbarDropdown
              icon={IconArticle}
              label="Blogs"
              items={blogMenuItems}
              align="center"
            />

            {/* More dropdown: ONLY extras (no blogs here anymore) */}
            <NavbarDropdown
              icon={IconDots}
              label="More"
              items={extras}
              align="right"
              className="ml-1"
            />
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <Link
                href="/feedback"
                className="text-sm font-medium text-neutral-200 transition-colors hover:text-white"
              >
                Feedback
              </Link>
              {feedbackNotification}
            </div>
            <UserMenu getAvatarUrl={getAvatarUrl} handleSignOut={handleSignOut} />
          </div>
        </div>
      </div>
    </nav>
  );
}
