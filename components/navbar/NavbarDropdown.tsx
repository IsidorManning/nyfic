"use client";
import React, { useState } from "react";
import Link from "next/link";

type DropItem = { name: string; href: string; icon: any };

export default function NavbarDropdown({
  icon: TriggerIcon,
  label = "",
  items,
  align = "right", // 'right' | 'center' | 'left'
  className = "",
}: {
  icon: React.ElementType;
  label?: string;
  items: DropItem[];
  align?: "right" | "center" | "left";
  className?: string;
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
        className="group flex items-center rounded-xl px-2 py-1.5 text-neutral-200 transition-colors hover:text-white"
      >
        <TriggerIcon className="h-5 w-5" stroke={1.5} />
        {/* Responsive label rules match main nav: show on xl; hide on lg unless you want always-on */}
        {label ? (
          <span className="ml-2 hidden xl:block lg:hidden">{label}</span>
        ) : null}
      </button>

      <div
        className={`absolute ${alignCls} z-[60] mt-2 w-56 overflow-hidden rounded-xl border border-theme bg-black shadow-lg transition-all duration-150 ${open ? "visible translate-y-0 opacity-100" : "invisible -translate-y-2 opacity-0"
          }`}
      >
        <div className="p-1">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-neutral-200 hover:bg-neutral-900"
              >
                <Icon className="h-4 w-4" stroke={1.5} />
                <span className="truncate">{item.name}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
