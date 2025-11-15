"use client";

import React, { useId, useMemo, useState, type CSSProperties } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { IconChevronDown } from "@tabler/icons-react";
import clsx from "clsx";

type InfoDropdownProps = {
  title: React.ReactNode;
  tooltip?: React.ReactNode;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  icon?: React.ReactNode;
  defaultOpen?: boolean;
  className?: string;
  headerClassName?: string;
  contentClassName?: string;
  tone?: "panel" | "raised" | "muted";
  onToggle?: (open: boolean) => void;
  chevronPosition?: "end" | "start";
  style?: CSSProperties;
};

const InfoDropdown: React.FC<InfoDropdownProps> = ({
  title,
  tooltip,
  subtitle,
  children,
  icon,
  defaultOpen = false,
  className,
  headerClassName,
  contentClassName,
  tone = "panel",
  onToggle,
  chevronPosition = "end",
  style,
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const contentId = useId();

  const toneStyles = useMemo(() => {
    const map: Record<NonNullable<InfoDropdownProps["tone"]>, CSSProperties> = {
      panel: {
        background: "var(--surface-panel)",
        borderColor: "var(--color-border-subtle)",
        boxShadow: "none",
      },
      raised: {
        background: "linear-gradient(150deg, var(--surface-raised), var(--surface-panel))",
        borderColor: "var(--color-border-strong)",
        boxShadow: "var(--shadow-soft)",
      },
      muted: {
        background: "var(--surface-muted)",
        borderColor: "var(--color-border-subtle)",
        boxShadow: "none",
      },
    };
    return map[tone] ?? map.panel;
  }, [tone]);

  const containerStyle: CSSProperties = {
    ...toneStyles,
    ...style,
  };

  const handleToggle = () => {
    setIsOpen((prev) => {
      const next = !prev;
      onToggle?.(next);
      return next;
    });
  };

  const Chevron = (
    <IconChevronDown
      size={18}
      className={clsx(
        "text-[var(--color-text-tertiary)] transition-transform duration-200",
        isOpen && "rotate-180",
      )}
    />
  );

  return (
    <div className={clsx("rounded-2xl border", className)} style={containerStyle}>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={contentId}
        onClick={handleToggle}
        className={clsx(
          "flex w-full items-center gap-3 px-4 py-3 text-left text-[var(--color-text-primary)] transition-colors hover:bg-[var(--surface-hover)] hover:cursor-pointer rounded-2xl",
          headerClassName,
        )}
        style={{ color: "var(--color-text-primary)" }}
      >
        {chevronPosition === "start" && Chevron}

        {icon && <span className="text-[var(--color-pink)]">{icon}</span>}
        <div className="flex-1">
          <div className="flex gap-2">
            <p className="text-sm font-semibold">{title}</p>
            {tooltip}
          </div>
          {subtitle && <p className="text-xs text-[var(--color-text-secondary)]">{subtitle}</p>}
        </div>

        {chevronPosition === "end" && Chevron}
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            id={contentId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div
              className={clsx(
                "px-4 pb-4 pt-0 text-sm text-[var(--color-text-secondary)]",
                contentClassName,
              )}
            >
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default InfoDropdown;
