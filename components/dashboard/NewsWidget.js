"use client";

import { IconExternalLink } from "@tabler/icons-react";
import { CustomBox, CustomTypography } from "@/components/ui";

const NewsWidget = ({
  title = "Community highlights",
  items = [],
  className = "",
}) => {
  const hasItems = items.length > 0;

  return (
    <CustomBox bordered className={className} sx={{ p: { xs: 3, md: 4 } }}>
      <CustomTypography variant="h6" sx={{ fontWeight: 600 }}>
        {title}
      </CustomTypography>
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
                  <CustomTypography variant="body2" color="text.secondary">
                    {description}
                  </CustomTypography>
                )}
              </li>
            );
          })
        ) : (
          <li className="text-sm text-gray-400">No updates yet. Check back soon!</li>
        )}
      </ul>
    </CustomBox>
  );
};

export default NewsWidget;
