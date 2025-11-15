"use client";

import React from "react";
import clsx from "clsx";
import { IconBolt, IconExternalLink } from "@tabler/icons-react";
import { CustomTypography } from "@/components/ui";
import InfoDropdown from "@/components/ui/InfoDropdown";

export type WhatsNewItem = {
  title: string;
  description?: string;
  href?: string;
  date?: string;
};

interface WhatsNewPillProps {
  items?: WhatsNewItem[];
  className?: string;
}

const WhatsNewPill: React.FC<WhatsNewPillProps> = ({ items = [], className }) => {
  if (!items.length) return null;
  const [latest] = items;
  const subtitleParts = [
    latest?.title,
    latest?.date ? `(${latest.date})` : null,
  ].filter(Boolean);
  const subtitleText = subtitleParts.join(" ");
  const subtitle =
    subtitleText && !subtitleText.endsWith(".") ? `${subtitleText}.` : subtitleText || undefined;

  return (
    <InfoDropdown
      title="What's new"
      subtitle={subtitle}
      defaultOpen={false}
      icon={<IconBolt size={16} />}
      className={clsx(
        "rounded-3xl border border-white/10 bg-white/[0.04] backdrop-blur",
        className,
      )}
      headerClassName="px-4 py-2.5"
      contentClassName="pt-4"
      tone="raised"
      chevronPosition="end"
    >
      <ul className="space-y-3 text-sm">
        {items.map((item, index) => (
          <li key={`${item.title}-${index}`} className="space-y-1 rounded-2xl border border-white/5 bg-white/[0.02] p-3">
            <div className="flex items-center gap-2 text-white">
              {item.href ? (
                <a
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-pink transition-colors hover:text-white"
                >
                  <span>{item.title}</span>
                  <IconExternalLink size={14} />
                </a>
              ) : (
                <span className="font-semibold text-white">{item.title}</span>
              )}
              {item.date && (
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] uppercase tracking-wide text-white/60">
                  {item.date}
                </span>
              )}
            </div>
            {item.description && (
              <CustomTypography variant="caption" color="text.secondary">
                {item.description}
              </CustomTypography>
            )}
          </li>
        ))}
      </ul>
    </InfoDropdown>
  );
};

export default WhatsNewPill;
