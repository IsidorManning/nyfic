"use client";

import React from 'react';
import { Tooltip as MuiTooltip } from '@mui/material';
import { styled } from '@mui/material/styles';
import { IconInfoCircle } from '@tabler/icons-react';
import clsx from 'clsx';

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

const CustomTooltip = ({
  children = null,
  content = undefined,
  title = undefined,
  icon = false,
  iconSize = 16,
  iconClassName = '',
  triggerClassName = '',
  triggerProps = {},
  placement = 'top',
  enterTouchDelay = 0,
  leaveTouchDelay = 150,
  ...props
}) => {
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
      title={tooltipContent}
      placement={placement}
      enterTouchDelay={enterTouchDelay}
      leaveTouchDelay={leaveTouchDelay}
      {...props}
    >
      {React.isValidElement(trigger) ? trigger : <span>{trigger}</span>}
    </StyledTooltip>
  );
};

export default CustomTooltip;