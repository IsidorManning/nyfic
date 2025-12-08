"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { IconArticle, IconDots, IconBrush, IconLogout, IconSettings, IconUserCircle } from "@tabler/icons-react";
import { motion } from "framer-motion";
import {
  mainMenuItems,
  sessionItems,
  otherMenuItems,
  blogMenuItems,
  type NavItem,
} from "./navbarItems";
import { useCustomizationMode } from "@/lib/CustomizationModeContext";
import NavDropdown from "./NavDropdown";
import { PinkHolo } from "@/components/ui";
import { useCustomizationNudge, type CustomizationSurfaceId } from "@/lib/hooks/useCustomizationNudge";

type DesktopNavProps = {
  isVisible: boolean;
  pathname: string;
  toggle: () => void;
  getAvatarUrl: () => string | null;
  handleSignOut: () => void;
};

const DesktopNav = ({
  isVisible,
  pathname,
  toggle,
  getAvatarUrl,
  handleSignOut,
}: DesktopNavProps) => {
  const router = useRouter();
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const { isEditing, activeSurfaceId, enterEditMode, exitEditMode, surfaces } = useCustomizationMode();

  const currentSurfaceId = useMemo<CustomizationSurfaceId | null>(() => {
    if (pathname.startsWith("/sessions")) return "sessions";
    if (pathname.startsWith("/dashboard")) return "dashboard";
    return null;
  }, [pathname]);

  const canCustomize = Boolean(currentSurfaceId && surfaces[currentSurfaceId]);
  const isCurrentSurfaceActive = Boolean(
    currentSurfaceId && isEditing && activeSurfaceId === currentSurfaceId,
  );
  const surfaceForNudge = canCustomize ? currentSurfaceId : null;
  const { shouldHighlight, markSurfaceSeen } = useCustomizationNudge(surfaceForNudge);

  const handleCustomizeToggle = () => {
    if (!currentSurfaceId) return;
    if (isCurrentSurfaceActive) {
      exitEditMode();
    } else {
      void markSurfaceSeen(currentSurfaceId);
      enterEditMode(currentSurfaceId);
    }
  };

  const handleItemClick = (item: NavItem) => {
    if (item.action === "toggleAI") toggle();
    if (item.onClick) item.onClick();
  };

  const handleMenuOpen = (menu: string) => setOpenMenu(menu);
  const handleMenuClose = () => setOpenMenu(null);

  const handleDropdownAction = (item: NavItem) => {
    if (item.action) {
      handleItemClick(item);
    } else if (item.onClick) {
      item.onClick();
    } else if (item.href) {
      router.push(item.href);
    }
    handleMenuClose();
  };

  const aiMentorItem = otherMenuItems.find((i) => i.action === "toggleAI");
  const extras = otherMenuItems.filter((i) => i.href !== "#" && i.action !== "toggleAI");
  const accountMenuItems = useMemo(
    () => [
      {
        name: "Settings",
        href: "/settings",
        icon: IconSettings,
        tooltip: "Account settings",
      },
      {
        name: "Sign out",
        href: "#signout",
        icon: IconLogout,
        tooltip: "Sign out",
        onClick: handleSignOut,
      },
    ],
    [handleSignOut],
  );

  const avatarUrl = getAvatarUrl();
  const accountTrigger = avatarUrl ? (
    <Image
      src={avatarUrl}
      alt="Account"
      width={28}
      height={28}
      className="rounded-full object-cover transition-transform duration-200 hover:scale-105"
    />
  ) : (
    <IconUserCircle
      className="h-7 w-7 text-white transition-transform duration-200 hover:scale-105"
      stroke={1.5}
    />
  );

  const renderNavItem = (item: NavItem) => {
    const Icon = item.icon;
    const isActive = pathname === item.href;

    const base = "bg-black group flex items-center rounded-xl px-2 py-1.5 transition-colors";
    const color = isActive ? "bg-neutral-900 text-white" : "text-neutral-200";

    const Contents = (
      <>
        <Icon className="h-5 w-5 shrink-0" stroke={1.5} />
        <span
          className={["ml-2 truncate text-xs", "hidden xl:block", isActive ? "lg:inline" : "lg:hidden"].join(
            " "
          )}
          style={{ maxWidth: "12ch" }}
        >
          {item.name}
        </span>
      </>
    );

    return (
      <div key={item.href + item.name} className="relative">
        {item.href !== "#" ? (
          <Link href={item.href} aria-label={item.name} className={`${base} ${color}`}>
            {Contents}
          </Link>
        ) : (
          <button type="button" aria-label={item.name} onClick={() => handleItemClick(item)} className={`${base} ${color}`}>
            {Contents}
          </button>
        )}
      </div>
    );
  };

  const renderAiMentorButton = () => {
    if (!aiMentorItem) return null;
    const Icon = aiMentorItem.icon;
    return (
      <button
        type="button"
        onClick={() => handleItemClick(aiMentorItem)}
        className="flex items-center rounded-xl border border-white/20 px-3 py-1.5 text-xs font-medium text-white transition-all hover:border-white/50 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
      >
        <Icon className="mr-1.5 h-4 w-4 text-pink" stroke={1.5} />
        AI Mentor
      </button>
    );
  };

  return (
    <motion.nav
      className="fixed left-0 right-0 top-0 z-[50] hidden border-b border-theme bg-black backdrop-blur md:block"
      style={{
        paddingLeft: "var(--slidein-sidebar-offset, 0px)",
        paddingRight: "var(--slidein-sidebar-offset-right, 0px)",
        transition: "padding-left 0.3s ease, padding-right 0.3s ease",
      }}
      initial={false}
      animate={isVisible ? "visible" : "hidden"}
      variants={{
        visible: { y: 0 },
        hidden: { y: "-100%" },
      }}
      transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
    >
      <div className="mx-auto px-4">
        <div className="flex h-[50px] items-center justify-between">
          <Link className="mr-4 text-xl font-bold text-white" href="/">
            Nyfic
          </Link>

          <div className="flex min-w-0 items-center gap-1 text-white">
            {mainMenuItems.map((item) => {
              if (item.href === "/sessions") {
                const sessionsActive = sessionItems.some((i) => i.href === pathname);
                return (
                  <NavDropdown
                    key="sessions-dropdown"
                    id="sessions"
                    icon={item.icon}
                    label={item.name}
                    items={sessionItems}
                    align="center"
                    active={sessionsActive}
                    open={openMenu === "sessions"}
                    onOpen={() => handleMenuOpen("sessions")}
                    onClose={handleMenuClose}
                    onAction={handleDropdownAction}
                  />
                );
              }
              return renderNavItem(item);
            })}

            <div className="mx-2 h-6 border-l border-theme" />

            <NavDropdown
              id="blogs"
              icon={IconArticle}
              label="Blogs"
              items={blogMenuItems}
              align="center"
              open={openMenu === "blogs"}
              onOpen={() => handleMenuOpen("blogs")}
              onClose={handleMenuClose}
              onAction={handleDropdownAction}
            />

            <NavDropdown
              id="more"
              icon={IconDots}
              label="More"
              items={extras}
              align="right"
              className="ml-1"
              open={openMenu === "more"}
              onOpen={() => handleMenuOpen("more")}
              onClose={handleMenuClose}
              onAction={handleDropdownAction}
            />
          </div>

          <div className="flex items-center gap-3">
            {renderAiMentorButton()}
            {canCustomize && (
              <PinkHolo
                active={Boolean(shouldHighlight && !isCurrentSurfaceActive)}
                style={{ display: "inline-flex", width: "auto" }}
              >
                <button
                  type="button"
                  onClick={handleCustomizeToggle}
                  aria-pressed={isCurrentSurfaceActive}
                  className={`flex items-center rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${isCurrentSurfaceActive
                    ? "border-pink-500 bg-pink-500/20 text-white"
                    : "border-white/20 text-white hover:border-white/50"
                    }`}
                >
                  <IconBrush className="mr-1.5 h-4 w-4" stroke={1.5} />
                  {isCurrentSurfaceActive ? "Editing..." : "Customize"}
                </button>
              </PinkHolo>
            )}
            <div className="relative">
              <Link
                href="/feedback"
                className="text-sm font-medium text-neutral-200 transition-colors hover:text-white"
              >
                Feedback
              </Link>
            </div>
            <NavDropdown
              id="account"
              label="Account"
              items={accountMenuItems}
              align="right"
              open={openMenu === "account"}
              onOpen={() => handleMenuOpen("account")}
              onClose={handleMenuClose}
              onAction={handleDropdownAction}
              triggerContent={accountTrigger}
              triggerClassName="flex items-center justify-center rounded-full p-0 text-white transition-transform hover:scale-105 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            />
          </div>
        </div>
      </div>
    </motion.nav>
  );
};

export default DesktopNav;
