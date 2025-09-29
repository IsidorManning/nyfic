"use client";
import React, { useState } from "react";
import Link from "next/link";

type Item = {
  name: string;
  icon: any;
  href?: string;          // link item
  onClick?: () => void;   // action item (e.g., sign out)
};

export default function NavbarDropdown({
  icon: TriggerIcon,
  trigger,                 // optional custom trigger (e.g., avatar)
  label = "",
  items,
  align = "right",         // 'right' | 'center' | 'left'
  className = "",
  active = false,
}: {
  icon?: React.ElementType;
  trigger?: React.ReactNode;
  label?: string;
  items: Item[];
  align?: "right" | "center" | "left";
  className?: string;
  active?: boolean;
}) {
  const [open, setOpen] = useState(false);

  const alignCls =
    align === "left"
      ? "left-0"
      : align === "center"
        ? "left-1/2 -translate-x-1/2"
        : "right-0";

  return (
    <div
      className={`relative ${className}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-label={label || "Menu"}
        onClick={() => setOpen((v) => !v)}
        className={`group flex items-center rounded-xl px-2 py-1.5 transition-colors hover:text-white ${
          active ? "bg-neutral-900 text-white" : "text-neutral-200"
        }`}
      >
        {trigger
          ? trigger
          : TriggerIcon && <TriggerIcon className="h-[18px] w-[18px]" stroke={1.5} />}
        {label ? (
          <span className="ml-2 hidden xl:block lg:hidden text-sm leading-[18px] tracking-tight">
            {label}
          </span>
        ) : null}
      </button>

      <div
        className={`absolute ${alignCls} z-[60] mt-2 w-52 overflow-hidden rounded-xl border border-theme bg-black shadow-lg transition-all duration-150 ${open ? "visible translate-y-0 opacity-100" : "invisible -translate-y-2 opacity-0"
          }`}
      >
        <div className="p-1">
          {items.map((item) => {
            const Icon = item.icon;
            const base =
              "flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] text-neutral-200 hover:bg-neutral-900";
            if (item.onClick) {
              return (
                <button
                  key={item.name}
                  type="button"
                  className={base + " w-full text-left"}
                  onClick={item.onClick}
                >
                  <Icon className="h-[15px] w-[15px]" stroke={1.5} />
                  <span className="truncate">{item.name}</span>
                </button>
              );
            }
            return (
              <Link key={item.name} href={item.href || "#"} className={base}>
                <Icon className="h-[15px] w-[15px]" stroke={1.5} />
                <span className="truncate">{item.name}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
