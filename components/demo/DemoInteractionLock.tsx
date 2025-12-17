'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import CustomTooltip from '@/components/CustomTooltip';

type DemoInteractionLockProps = {
  children: ReactNode;
  message?: string;
  placement?: 'top' | 'bottom' | 'left' | 'right';
  className?: string;
};

const DemoInteractionLock: React.FC<DemoInteractionLockProps> = ({
  children,
  message = 'Create an account to start.',
  placement = 'top',
  className,
}) => {
  const [open, setOpen] = useState(false);
  const timeoutRef = useRef<number | null>(null);

  const showTooltip = useCallback(() => {
    setOpen(true);
    if (timeoutRef.current) {
      window.clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = window.setTimeout(() => {
      setOpen(false);
      timeoutRef.current = null;
    }, 2500);
  }, []);

  useEffect(
    () => () => {
      if (timeoutRef.current) {
        window.clearTimeout(timeoutRef.current);
      }
    },
    [],
  );

  const handleTrigger = useCallback(
    (event: React.MouseEvent | React.KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();
      showTooltip();
    },
    [showTooltip],
  );

  const tooltipContent = (
    <div className="text-sm text-white/90">
      {message}
      {' '}
      <Link href="/signup" className="text-pink underline underline-offset-2">
        Sign up
      </Link>
    </div>
  );

  return (
    <CustomTooltip
      title={tooltipContent}
      placement={placement}
      disableHoverListener
      disableFocusListener
      open={open}
      onClose={() => setOpen(false)}
      enterTouchDelay={0}
      leaveTouchDelay={0}
    >
      <span className={className ? `relative block ${className}` : 'relative block'}>
        <span className="pointer-events-none block w-full">{children}</span>
        <button
          type="button"
          className="absolute inset-0 z-10 block w-full cursor-pointer rounded-2xl border border-transparent bg-transparent focus:outline-none focus-visible:border-pink/50"
          onClick={handleTrigger}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              handleTrigger(event);
            }
          }}
          aria-label="Demo interaction locked"
        />
      </span>
    </CustomTooltip>
  );
};

export default DemoInteractionLock;
