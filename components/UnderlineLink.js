import React from 'react';
import Link from 'next/link';
import CustomTooltip from './CustomTooltip';
import { IconChartBar } from '@tabler/icons-react';

const UnderlineLink = ({
  href,
  className = '',
  iconSize = 24,
  tooltipText = '',
  icon: Icon = IconChartBar,
  text,
  noText = false,
  noIcon = false,
  ariaLabel = undefined,
  children = null,
  ...rest
}) => {

  const content = children ?? text;
  const showIcon = !noIcon && Icon;
  const showText = !noText && content !== undefined && content !== null;

  const derivedAriaLabel =
    ariaLabel ||
    (typeof content === 'string' ? content : undefined) ||
    (typeof tooltipText === 'string' && tooltipText.trim() ? tooltipText : undefined) ||
    undefined;

  const linkAriaProps =
    showIcon && !showText
      ? {
        'aria-label': derivedAriaLabel || 'Open link',
      }
      : {};

  return (
    <CustomTooltip content={tooltipText}>
      <Link
        href={href}
        passHref
        className={`flex items-center justify-center gap-2 text-white hover:text-[#CEABB1] transition-all duration-200 ease-in-out group ${className}`}
        {...linkAriaProps}
        {...analysisAttributes}
        {...rest}
      >
        {showIcon && (
          <Icon
            size={iconSize}
            className="text-white group-hover:text-[#CEABB1] transition-all duration-200 ease-in-out"
            aria-hidden="true"
          />
        )}

        {showText && content}
      </Link>
    </CustomTooltip>
  );
};

export default UnderlineLink; 
