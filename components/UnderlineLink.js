import React from 'react';
import Link from 'next/link';
import CustomTooltip from './CustomTooltip';
import { IconChartBar } from '@tabler/icons-react';
import ResponsiveText from './ResponsiveText';

const UnderlineLink = ({
  href,
  className = '',
  iconSize = 24,
  tooltipText = '',
  icon: Icon = IconChartBar,
  text,
  noText = false,
  noIcon = false,
}) => {
  return (
    <CustomTooltip content={tooltipText}>
      <Link
        href={href}
        passHref
        className={`flex items-center justify-center gap-2 text-white hover:text-[#CEABB1] transition-all duration-200 ease-in-out group ${className}`}
      >
        {!noIcon && (
          <Icon
            size={iconSize}
            className="text-white group-hover:text-[#CEABB1] transition-all duration-200 ease-in-out"
          />
        )}

        {!noText && (
          text
        )}
      </Link>
    </CustomTooltip>
  );
};

export default UnderlineLink; 
