"use client";

import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  IconArrowUp,
  IconArrowDown,
  IconSparkles,
  IconAlertSquareRounded,
} from '@tabler/icons-react';
import UpgradeButton from './UpgradeButton';

const inlinePositions = {
  top: 'bottom-full left-1/2 -translate-x-1/2',
  bottom: 'top-full left-1/2 -translate-x-1/2',
  left: 'right-full top-1/2 -translate-y-1/2',
  right: 'left-full top-1/2 -translate-y-1/2',
};

const iconMap = {
  sparkles: IconSparkles,
  alert: IconAlertSquareRounded,
};

const InlineNotification = ({
  isVisible,
  onClose,
  duration = 0,
  position = 'top',
  offset = 8,
  className = '',
  arrow = 'none',
  children,
}) => {
  useEffect(() => {
    if (!isVisible || !duration) return undefined;

    const timer = setTimeout(() => {
      onClose?.();
    }, duration);

    return () => clearTimeout(timer);
  }, [isVisible, duration, onClose]);

  const style = {};
  if (position === 'top') style.marginBottom = offset;
  if (position === 'bottom') style.marginTop = offset;
  if (position === 'left') style.marginRight = offset;
  if (position === 'right') style.marginLeft = offset;

  const positionClass = inlinePositions[position] ?? inlinePositions.top;

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 10 }}
          transition={{ duration: 0.2 }}
          className={`absolute z-50 ${positionClass} ${className}`}
          style={style}
        >
          <div className="relative bg-black text-white px-2 py-[2px] rounded-lg border border-theme text-sm text-center">
            {arrow === 'up' && <IconArrowUp className="w-full text-center mb-2" />}
            {children}
            {arrow === 'down' && <IconArrowDown className="w-full text-center mt-2" />}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

const BannerNotification = ({
  text,
  children,
  onClick,
  icon = 'sparkles',
  iconComponent,
  openText = true,
  upgradeButton = false,
  className = '',
  actionLabel,
}) => {
  const Icon = iconComponent || iconMap[icon] || IconAlertSquareRounded;
  const isInteractive = typeof onClick === 'function';

  const resolvedActionLabel =
    typeof actionLabel === 'string'
      ? actionLabel
      : typeof openText === 'string'
        ? openText
        : openText
          ? 'Open'
          : null;

  const handleKeyDown = (event) => {
    if (!isInteractive) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onClick(event);
    }
  };

  return (
    <div
      onClick={onClick}
      onKeyDown={handleKeyDown}
      role={isInteractive ? 'button' : undefined}
      tabIndex={isInteractive ? 0 : undefined}
      className={`flex items-center justify-between w-full rounded-md border border-pink bg-black-2 p-4 text-white transition-colors ${isInteractive ? 'cursor-pointer hover:bg-black-3 focus:outline-none focus:ring-2 focus:ring-pink/40' : 'cursor-default'
        } ${className}`}
    >
      <div className="flex items-center">
        {Icon && <Icon fontSize="small" className="mr-2 text-pink" />}
        <span>{text ?? children}</span>
        {upgradeButton && <UpgradeButton text="Upgrade" className="!border-none ml-3" />}
      </div>
      {resolvedActionLabel && (
        <span className="text-pink text-sm">{resolvedActionLabel}</span>
      )}
    </div>
  );
};

const Notification = ({ variant = 'banner', ...props }) => {
  if (variant === 'inline') {
    return <InlineNotification {...props} />;
  }

  return <BannerNotification {...props} />;
};

export default Notification;
