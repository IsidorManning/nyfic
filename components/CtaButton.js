"use client";

import React from 'react';
import clsx from 'clsx';
import CustomButton from './ui/CustomButton';

const CtaButton = ({
  icon = '🚀',
  iconProps = {},
  iconPosition = 'left',
  text = 'Upgrade',
  href = '/pricing',
  target = undefined,
  rel = undefined,
  className = '',
  textClassName = 'font-semibold',
  iconClassName = '',
  withBorder = true,
  gapClassName = 'gap-2',
  sx = undefined,
  children,
  ...props
}) => {
  const renderIcon = () => {
    if (!icon && icon !== 0) {
      return null;
    }

    if (typeof icon === 'function') {
      const IconComponent = icon;
      return (
        <IconComponent
          {...iconProps}
          className={clsx('shrink-0', iconClassName, iconProps.className)}
        />
      );
    }

    if (React.isValidElement(icon)) {
      return React.cloneElement(icon, {
        ...iconProps,
        className: clsx(
          'shrink-0',
          iconClassName,
          iconProps.className,
          icon.props.className,
        ),
      });
    }

    return <span className={clsx('shrink-0', iconClassName)}>{icon}</span>;
  };

  const resolvedRel = target === '_blank' && !rel ? 'noopener noreferrer' : rel;

  const renderText = () => {
    if (text === undefined || text === null || text === false) {
      return null;
    }

    if (React.isValidElement(text)) {
      return React.cloneElement(text, {
        className: clsx(textClassName, text.props.className),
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
        'flex items-center rounded-md px-3 py-2 text-pink transition-colors duration-200',
        gapClassName,
        withBorder ? 'border border-pink' : null,
        'hover:bg-pink hover:text-pink cursor-pointer',
        className,
      )}
      sx={sx}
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
