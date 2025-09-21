"use client";

import { IconExternalLink } from "@tabler/icons-react";

const NewsWidget = ({
  title = "Community highlights",
  items = [],
  className = "",
}) => {
  const hasItems = items.length > 0;

  return (
    <aside
      className={`rounded-xl border border-white/10 bg-black-2 p-5 py-2 text-white shadow-lg shadow-black/10 ${className}`}
    >
      <h3 className="text-lg font-semibold text-white">{title}</h3>
      <ul className="mt-4 space-y-4">
        {hasItems ? (
          items.map((item, index) => {
            const { title: itemTitle, description, href } = item;

            return (
              <li key={`${itemTitle}-${index}`} className="space-y-1">
                {href ? (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-pink transition-colors hover:text-white"
                  >
                    <span className="font-medium">{itemTitle}</span>
                    <IconExternalLink size={16} aria-hidden="true" />
                  </a>
                ) : (
                  <span className="font-medium text-pink">{itemTitle}</span>
                )}
                {description && (
                  <p className="text-sm text-gray-400">{description}</p>
                )}
              </li>
            );
          })
        ) : (
          <li className="text-sm text-gray-400">No updates yet. Check back soon!</li>
        )}
      </ul>
    </aside>
  );
};

export default NewsWidget;