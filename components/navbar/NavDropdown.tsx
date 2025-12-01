"use client";

import type { ComponentType, ReactElement } from "react";
import { useMemo } from "react";
import { getDropdownContainerStyle, type DropdownAlign } from "./dropdownStyles";
import type { NavItem } from "./navbarItems";

type NavDropdownProps = {
  id: string;
  label?: string;
  icon?: ComponentType<any>;
  items: NavItem[];
  align?: DropdownAlign;
  className?: string;
  active?: boolean;
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  onAction: (item: NavItem) => void;
  triggerContent?: ReactElement;
  triggerClassName?: string;
  offset?: number;
};

const NavDropdown = ({
  id,
  icon: TriggerIcon,
  label,
  items,
  align = "right",
  className = "",
  active = false,
  open,
  onOpen,
  onClose,
  onAction,
  triggerContent,
  triggerClassName,
}: NavDropdownProps) => {
  const containerStyle = useMemo(
    () => getDropdownContainerStyle(align, open),
    [align, open],
  );

  const defaultTriggerContent = (
    <>
      {TriggerIcon && <TriggerIcon className="h-5 w-5 shrink-0" stroke={1.5} />}
      {label ? (
        <span className="ml-2 hidden text-xs lg:hidden xl:block" style={{ maxWidth: "12ch" }}>
          {label}
        </span>
      ) : null}
    </>
  );

  const triggerClasses =
    triggerClassName ??
    `flex items-center rounded-xl px-2 py-1.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${active
      ? "bg-neutral-900 text-white"
      : "text-neutral-200 hover:text-white hover:bg-white/10 active:bg-white/15"
    }`;

  const handleToggle = () => {
    if (open) {
      onClose();
    } else {
      onOpen();
    }
  };

  const handleAction = (item: NavItem) => () => onAction(item);

  return (
    <div className={`relative ${className}`} onMouseEnter={onOpen} onMouseLeave={onClose}>
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={`${id}-dropdown`}
        onClick={handleToggle}
        className={triggerClasses}
      >
        {triggerContent ?? defaultTriggerContent}
      </button>

      <div id={`${id}-dropdown`} style={containerStyle}>
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button
              type="button"
              key={item.name}
              onClick={handleAction(item)}
              className="hover:cursor-pointer flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-xs text-neutral-200 transition-colors hover:text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
            >
              <Icon className="h-[14px] w-[14px]" stroke={1.35} />
              <span className="truncate">{item.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default NavDropdown;
