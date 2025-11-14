"use client";

import type { ComponentType, ReactNode } from "react";
import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { IconArticle, IconDots } from "@tabler/icons-react";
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

type AlignOption = "left" | "center" | "right";

type DropdownConfig = {
  id: string;
  icon?: ComponentType<any>;
  label: string;
  items: NavItem[];
  align?: AlignOption;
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

const ACTION_LIST_BASE_STYLES: Record<string, any> = {
  display: "flex",
  flexDirection: "column",
  gap: 0,
  padding: "3px",
  borderRadius: "9px",
  minWidth: "9rem",
  border: "1px solid rgba(255,255,255,0.08)",
  backgroundColor: "rgba(5,5,5,0.96)",
  boxShadow: "0 16px 30px rgba(0,0,0,0.3)",
  backdropFilter: "blur(6px)",
  opacity: 0,
  pointerEvents: "none",
  '--nav-speed-dial-x': "0",
  '--nav-speed-dial-y': "-6px",
  transform: "translate3d(var(--nav-speed-dial-x), var(--nav-speed-dial-y), 0)",
  transition: "opacity 0.18s ease, transform 0.18s ease",
};

const ACTION_BUTTON_STYLES = {
  width: "100%",
  justifyContent: "flex-start",
  textTransform: "none" as const,
  backgroundColor: "transparent",
  borderRadius: "8px",
  color: "#e5e5e5",
  boxShadow: "none",
  paddingInline: "6px",
  paddingBlock: "3px",
  '&:hover': {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    color: "#fff",
  },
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
    const alignStyles: Record<string, any> =
      align === "left"
        ? { left: 0 }
        : align === "center"
          ? { left: "50%", '--nav-speed-dial-x': "-50%" }
          : { right: 0 };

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
              bgcolor: "transparent",
              border: "none",
              boxShadow: "none",
              color: active ? "#fff" : "#e5e5e5",
              p: 0,
              width: "auto",
              height: "auto",
              minHeight: "auto",
              '&:hover': {
                bgcolor: "transparent",
                color: "#fff",
              },
            },
          }}
          sx={{
            position: "relative",
            '& .MuiSpeedDial-fab': {
              width: "auto",
              height: "auto",
              minHeight: "auto",
            },
            '& .MuiSpeedDial-actions': {
              position: "absolute",
              top: "calc(100% + 6px)",
              ...ACTION_LIST_BASE_STYLES,
              ...alignStyles,
            },
            '& .MuiSpeedDial-actions:not(.MuiSpeedDial-actionsClosed)': {
              opacity: 1,
              pointerEvents: "auto",
              '--nav-speed-dial-y': "0",
            },
            '& .MuiSpeedDialAction-root': {
              width: "100%",
              margin: 0,
            },
            '& .MuiSpeedDialAction-fab': ACTION_BUTTON_STYLES,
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
    <nav
      className={`fixed left-0 right-0 top-0 z-[50] hidden border-b border-theme bg-black/70 backdrop-blur md:block transition-transform duration-300 ease-in-out ${isVisible ? "translate-y-0" : "-translate-y-full"
        }`}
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
};

export default DesktopNav;
