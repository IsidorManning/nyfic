"use client";

import type { ComponentType, ReactNode } from "react";
import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { IconArticle, IconDots, IconBrush } from "@tabler/icons-react";
import { motion } from "framer-motion";
import UnderlineLink from "@/components/UnderlineLink";
import CustomTooltip from "@/components/CustomTooltip";
import UserMenu from "./UserMenu";
import {
  mainMenuItems,
  sessionItems,
  otherMenuItems,
  blogMenuItems,
  type NavItem,
} from "./navbarItems";
import { CustomSpeedDial } from "@/components/ui";
import {
  DropdownAlign,
  dropdownActionButtonSx,
  dropdownActionsOpenSx,
  getDropdownContainerSx,
  getDropdownFabSx,
} from "./dropdownStyles";
import { useCustomizationMode } from "@/lib/CustomizationModeContext";

type DropdownConfig = {
  id: string;
  icon?: ComponentType<any>;
  label: string;
  items: NavItem[];
  align?: DropdownAlign;
  className?: string;
  active?: boolean;
};

type DesktopNavProps = {
  isVisible: boolean;
  pathname: string;
  toggle: () => void;
  feedbackNotification: ReactNode;
  getAvatarUrl: () => string | null;
  handleSignOut: () => void;
};

const DesktopNav = ({
  isVisible,
  pathname,
  toggle,
  feedbackNotification,
  getAvatarUrl,
  handleSignOut,
}: DesktopNavProps) => {
  const router = useRouter();
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const { isEditing, activeSurfaceId, enterEditMode, exitEditMode, surfaces } = useCustomizationMode();

  const currentSurfaceId = useMemo(() => {
    if (pathname.startsWith("/sessions")) return "sessions";
    if (pathname.startsWith("/dashboard")) return "dashboard";
    return null;
  }, [pathname]);

  const canCustomize = Boolean(currentSurfaceId && surfaces[currentSurfaceId]);
  const isCurrentSurfaceActive = Boolean(
    currentSurfaceId && isEditing && activeSurfaceId === currentSurfaceId,
  );

  const handleCustomizeToggle = () => {
    if (!currentSurfaceId) return;
    if (isCurrentSurfaceActive) {
      exitEditMode();
    } else {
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

  const coreOther = otherMenuItems.filter((i) => i.action === "toggleAI");
  const extras = otherMenuItems.filter((i) => i.href !== "#" && i.action !== "toggleAI");

  const renderNavItem = (item: NavItem) => {
    const Icon = item.icon;
    const isActive = pathname === item.href;
    const isFeedback = item.href === "/feedback";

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
        <CustomTooltip content={item.tooltip} placement="bottom">
          {item.href !== "#" ? (
            <Link href={item.href} aria-label={item.name} className={`${base} ${color}`}>
              {Contents}
            </Link>
          ) : (
            <button type="button" aria-label={item.name} onClick={() => handleItemClick(item)} className={`${base} ${color}`}>
              {Contents}
            </button>
          )}
        </CustomTooltip>
        {isFeedback && feedbackNotification}
      </div>
    );
  };

  const renderSpeedDialMenu = ({
    id,
    icon: TriggerIcon,
    label,
    items,
    align = "right",
    className = "",
    active = false,
  }: DropdownConfig) => {
    const containerSx = getDropdownContainerSx(align, 28);
    return (
      <div
        key={id}
        className={`relative ${className}`}
        onMouseEnter={() => handleMenuOpen(id)}
        onMouseLeave={handleMenuClose}
      >
        <CustomSpeedDial
          ariaLabel={`${label} navigation`}
          direction="down"
          open={openMenu === id}
          onOpen={() => handleMenuOpen(id)}
          onClose={handleMenuClose}
          useCustomTooltip
          triggerIcon={
            <div
              className={`group flex items-center rounded-xl px-2 py-1.5 transition-colors ${active ? "bg-neutral-900 text-white" : "text-neutral-200 hover:text-white"}`}
            >
              {TriggerIcon && <TriggerIcon className="h-5 w-5" stroke={1.5} />}
              {label ? (
                <span className="ml-2 hidden text-xs lg:hidden xl:block" style={{ maxWidth: "12ch" }}>
                  {label}
                </span>
              ) : null}
            </div>
          }
          FabProps={{
            disableRipple: true,
            sx: {
              ...getDropdownFabSx(active ? "#fff" : "#e5e5e5"),
              color: active ? "#fff" : "#e5e5e5",
            },
          }}
          sx={{
            position: "relative",
            '& .MuiSpeedDial-fab': {
              width: "auto",
              height: "auto",
              minHeight: "auto",
            },
            '& .MuiSpeedDial-actions': containerSx,
            '& .MuiSpeedDial-actions:not(.MuiSpeedDial-actionsClosed)': {
              ...dropdownActionsOpenSx,
            },
            '& .MuiSpeedDialAction-root': {
              width: "100%",
              margin: 0,
            },
            '& .MuiSpeedDialAction-fab': dropdownActionButtonSx,
          }}
          actions={items.map((item) => {
            const Icon = item.icon;
            return {
              label: item.name,
              tooltipContent: item.tooltip,
              tooltipPlacement: "right" as const,
              icon: (
                <div className="flex w-full items-center gap-1.5 text-xs">
                  <Icon className="h-[14px] w-[14px]" stroke={1.35} />
                  <span className="truncate">{item.name}</span>
                </div>
              ),
              onClick: () => handleDropdownAction(item),
            };
          })}
        />
      </div>
    );
  };

  return (
    <motion.nav
      className="fixed left-0 right-0 top-0 z-[50] hidden border-b border-theme bg-black/70 backdrop-blur md:block"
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
          <UnderlineLink className="mr-4 text-xl font-bold text-white" href="/" noIcon text="Nyfic" />

          <div className="flex min-w-0 items-center gap-1 text-white">
            {mainMenuItems.map((item) => {
              if (item.href === "/sessions") {
                const sessionsActive = sessionItems.some((i) => i.href === pathname);
                return renderSpeedDialMenu({
                  id: "sessions",
                  icon: item.icon,
                  label: item.name,
                  items: sessionItems,
                  align: "center",
                  active: sessionsActive,
                });
              }
              return renderNavItem(item);
            })}
            {coreOther.map((item) => renderNavItem(item))}

            <div className="mx-2 h-6 border-l border-theme" />

            {renderSpeedDialMenu({
              id: "blogs",
              icon: IconArticle,
              label: "Blogs",
              items: blogMenuItems,
              align: "center",
            })}

            {renderSpeedDialMenu({
              id: "more",
              icon: IconDots,
              label: "More",
              items: extras,
              align: "right",
              className: "ml-1",
            })}
          </div>

          <div className="flex items-center gap-3">
            {canCustomize && (
              <CustomTooltip
                content={isCurrentSurfaceActive ? "Exit customization" : "Customize this view"}
                placement="bottom"
              >
                <button
                  type="button"
                  onClick={handleCustomizeToggle}
                  aria-pressed={isCurrentSurfaceActive}
                  className={`flex items-center rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                    isCurrentSurfaceActive
                      ? "border-pink-500 bg-pink-500/20 text-white"
                      : "border-white/20 text-white hover:border-white/50"
                  }`}
                >
                  <IconBrush className="mr-1.5 h-4 w-4" stroke={1.5} />
                  {isCurrentSurfaceActive ? "Editing..." : "Customize"}
                </button>
              </CustomTooltip>
            )}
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
    </motion.nav>
  );
};

export default DesktopNav;
