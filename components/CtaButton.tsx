"use client";

import React, {
  type ComponentType,
  type ForwardRefExoticComponent,
  type ReactElement,
  type ReactNode,
  type HTMLAttributeAnchorTarget,
} from 'react';
import clsx from 'clsx';
import { IconStarFilled } from '@tabler/icons-react';
import type { ButtonProps } from '@mui/material/Button';
import type { Theme } from '@mui/material/styles';
import CustomButton from './ui/CustomButton';
import { mergeSx } from './ui/utils';

type IconProp =
  | ComponentType<any>
  | ForwardRefExoticComponent<any>
  | ReactElement
  | string
  | number
  | null
  | false;

export interface CtaButtonProps extends Omit<ButtonProps, 'color'> {
  href?: string;
  target?: HTMLAttributeAnchorTarget;
  rel?: string;
  icon?: IconProp;
  iconProps?: Record<string, any>;
  iconPosition?: 'left' | 'right';
  text?: ReactNode;
  textClassName?: string;
  iconClassName?: string;
  withBorder?: boolean;
  gapClassName?: string;
}

const isForwardRefComponent = (value: unknown): value is ForwardRefExoticComponent<any> =>
  typeof value === 'object' && value !== null && '$$typeof' in (value as Record<string, unknown>) && typeof (value as { render?: unknown }).render === 'function';

const isComponentType = (value: IconProp): value is ComponentType<any> | ForwardRefExoticComponent<any> =>
  typeof value === 'function' || isForwardRefComponent(value);

const CtaButton = ({
  icon = IconStarFilled,
  iconProps = { size: 18, stroke: 1.6 },
  iconPosition = 'left',
  text = 'Upgrade',
  href = '/pricing',
  target,
  rel,
  className = '',
  textClassName = 'font-semibold text-white',
  iconClassName = '',
  withBorder = true,
  gapClassName = 'gap-2',
  sx,
  children,
  ...props
}: CtaButtonProps) => {
  const renderIcon = () => {
    if (!icon && icon !== 0) {
      return null;
    }

    if (isComponentType(icon)) {
      const IconComponent = icon;
      return <IconComponent {...iconProps} className={clsx('shrink-0 text-white', iconClassName, iconProps?.className)} />;
    }

    if (React.isValidElement(icon)) {
      const element = icon as React.ReactElement<{ className?: string }>;
      return React.cloneElement(element, {
        ...iconProps,
        className: clsx(
          'shrink-0 text-white',
          iconClassName,
          iconProps?.className,
          element.props.className,
        ),
      });
    }

    return <span className={clsx('shrink-0 text-white', iconClassName)}>{icon}</span>;
  };

  const resolvedRel = target === '_blank' && !rel ? 'noopener noreferrer' : rel;

  const baseStyles = (theme: Theme) => ({
    border: withBorder ? '2px solid #ffffff' : '2px solid transparent',
    backgroundColor: '#CEABB1',
    color: `${theme.palette.common.white} !important`,
    borderRadius: 999,
    px: 3,
    py: 1,
    textTransform: 'none',
    boxShadow: '0 12px 30px rgba(128, 104, 108, 0.35)',
    '&:hover': {
      backgroundColor: '#E3C2C9',
      borderColor: '#ffffff',
      transform: 'translateY(-1px)',
    },
    '&:active': {
      transform: 'translateY(0)',
    },
  });

  const renderText = () => {
    if (text === undefined || text === null || text === false) {
      return null;
    }

    if (React.isValidElement(text)) {
      const element = text as React.ReactElement<{ className?: string }>;
      return React.cloneElement(element, {
        className: clsx(textClassName, element.props.className),
      });
    }

    return <span className={textClassName}>{text}</span>;
  };

  return (
    <CustomButton
      href={href}
      target={target}
      rel={resolvedRel}
      className={clsx(
        'flex items-center rounded-full text-white font-semibold transition-all duration-200',
        gapClassName,
        'cursor-pointer',
        className,
      )}
      sx={mergeSx(baseStyles, sx)}
      {...props}
    >
      {iconPosition === 'left' && renderIcon()}
      {renderText()}
      {children}
      {iconPosition === 'right' && renderIcon()}
    </CustomButton>
  );
};

export default CtaButton;
