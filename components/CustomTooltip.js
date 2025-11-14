"use client";

import React from 'react';
import { Tooltip as MuiTooltip } from '@mui/material';
import { styled } from '@mui/material/styles';
import { IconInfoCircle } from '@tabler/icons-react';
import clsx from 'clsx';

/** @typedef {import('react').ReactNode} ReactNode */
/** @typedef {import('@mui/material').TooltipProps} MuiTooltipProps */
/** @typedef {import('@mui/material').TooltipProps['placement']} TooltipPlacement */

/**
 * @typedef {object} CustomTooltipProps
 * @property {ReactNode} [children]
 * @property {ReactNode} [content]
 * @property {ReactNode} [title]
 * @property {boolean | ReactNode | React.ComponentType<{ size?: number; className?: string }>} [icon]
 * @property {number} [iconSize]
 * @property {string} [iconClassName]
 * @property {string} [triggerClassName]
 * @property {Record<string, unknown>} [triggerProps]
 * @property {TooltipPlacement} [placement]
 * @property {number} [enterTouchDelay]
 * @property {number} [leaveTouchDelay]
 */

const StyledTooltip = styled(({ className, ...props }) => (
  <MuiTooltip
    {...props}
    arrow
    classes={{ popper: className }}
  />
))(() => ({
  '& .MuiTooltip-tooltip': {
    backgroundColor: '#0a0a0a',
    color: '#ffffff',
    fontSize: '0.875rem',
    padding: '8px 12px',
    borderRadius: '8px',
    border: '1px solid rgba(255, 255, 255, 0.25)',
    boxShadow: '0 20px 45px rgba(0, 0, 0, 0.35)',
    backdropFilter: 'blur(8px)',
    maxWidth: '300px',
    transition: 'all 0.2s ease-in-out',
  },
  '& .MuiTooltip-arrow': {
    color: 'rgba(0, 0, 0, 0.9)',
    '&::before': {
      border: '1px solid rgba(255, 255, 255, 0.25)',
    },
  },
}));

/**
 * @param {(CustomTooltipProps & Omit<MuiTooltipProps, 'title'>)} props
 */
const CustomTooltip = React.forwardRef(function CustomTooltip({
  children = null,
  content,
  title,
  icon = false,
  iconSize = 16,
  iconClassName = '',
  triggerClassName = '',
  triggerProps = {},
  placement = 'top',
  enterTouchDelay = 0,
  leaveTouchDelay = 150,
  ...props
}, ref) {
  const tooltipContent = content ?? title ?? '';

  let trigger = children;

  if (icon) {
    let iconElement = null;

    if (icon === true) {
      iconElement = (
        <IconInfoCircle
          size={iconSize}
          className={clsx('text-white', iconClassName)}
          aria-hidden="true"
        />
      );
    } else if (React.isValidElement(icon)) {
      iconElement = React.cloneElement(icon, {
        size: icon.props.size ?? iconSize,
        className: clsx('text-white', iconClassName, icon.props.className),
        'aria-hidden': icon.props['aria-hidden'] ?? true,
      });
    } else if (typeof icon === 'function') {
      const IconComponent = icon;
      iconElement = (
        <IconComponent
          size={iconSize}
          className={clsx('text-white', iconClassName)}
          aria-hidden="true"
        />
      );
    } else {
      iconElement = icon;
    }

    trigger = (
      <span
        className={clsx('inline-flex cursor-pointer text-left', triggerClassName)}
        {...triggerProps}
      >
        {iconElement}
      </span>
    );
  }

  return (
    <StyledTooltip
      ref={ref}
      title={tooltipContent}
      placement={placement}
      enterTouchDelay={enterTouchDelay}
      leaveTouchDelay={leaveTouchDelay}
      {...props}
    >
      {React.isValidElement(trigger) ? trigger : <span>{trigger}</span>}
    </StyledTooltip>
  );
});

export default CustomTooltip;
