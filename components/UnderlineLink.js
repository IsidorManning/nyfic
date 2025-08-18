import React from 'react';
import Link from 'next/link';
import CustomTooltip from './CustomTooltip';
import { IconChartBar } from '@tabler/icons-react';
import ResponsiveText from './ResponsiveText';

const UnderlineLink = ({
  analysisType,
  href,
  className = '',
  iconSize = 24,
  tooltipText = 'View detailed analysis',
  icon: Icon = IconChartBar,
  text,
  noText = false,
  noIcon = false,
}) => {
  return (
    <CustomTooltip title={tooltipText}>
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
          <ResponsiveText variant="p" className="text-lg font-semibold">
            {text || `View Your ${analysisType} Analysis`}
          </ResponsiveText>
        )}
      </Link>
    </CustomTooltip>
  );
};

export default UnderlineLink; 
