"use client";

import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  IconArrowUp,
  IconArrowDown,
  IconSparkles,
  IconAlertSquareRounded,
} from '@tabler/icons-react';
import CtaButton from '@/components/CtaButton';
import { CustomBox, CustomTypography } from '@/components/ui';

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
          <CustomBox bordered sx={{ px: 2, py: 2, textAlign: 'center', bgcolor: 'background.paper' }}>
            {arrow === 'up' && <IconArrowUp className="w-full text-center mb-2" />}
            {typeof children === 'string' ? (
              <CustomTypography variant="body2" color="text.primary" component="span">
                {children}
              </CustomTypography>
            ) : (
              children
            )}
            {arrow === 'down' && <IconArrowDown className="w-full text-center mt-2" />}
          </CustomBox>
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
    <CustomBox
      bordered
      onClick={onClick}
      onKeyDown={handleKeyDown}
      role={isInteractive ? 'button' : undefined}
      tabIndex={isInteractive ? 0 : undefined}
      className={className}
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 2,
        padding: 2,
        cursor: isInteractive ? 'pointer' : 'default',
        bgcolor: 'background.paper',
        transition: 'background-color 150ms ease',
        '&:hover': isInteractive ? { bgcolor: 'background.default' } : undefined,
      }}
    >
      <div className="flex items-center gap-2">
        {Icon && <Icon fontSize="small" className="text-pink" />}
        <CustomTypography variant="body2" color="text.primary">
          {text ?? children}
        </CustomTypography>
        {upgradeButton && <CtaButton text="Upgrade" className="!border-none ml-3" />}
      </div>
      {resolvedActionLabel && (
        <CustomTypography variant="caption" color="primary.main">
          {resolvedActionLabel}
        </CustomTypography>
      )}
    </CustomBox>
  );
};

const Notification = ({ variant = 'banner', ...props }) => {
  if (variant === 'inline') {
    return <InlineNotification {...props} />;
  }

  return <BannerNotification {...props} />;
};

export default Notification;
