"use client";

import React, { useLayoutEffect, useRef, useState } from 'react';
import clsx from 'clsx';

type PinkHoloProps = React.HTMLAttributes<HTMLDivElement> & {
  active?: boolean;
  borderRadius?: number | string;
  pulse?: boolean;
};

const PinkHolo = React.forwardRef<HTMLDivElement, PinkHoloProps>(
  ({ active = false, borderRadius, pulse = true, className, children, style, ...rest }, ref) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const [measuredRadius, setMeasuredRadius] = useState<number | string | undefined>(borderRadius);

    useLayoutEffect(() => {
      if (typeof window === 'undefined') return;
      if (typeof borderRadius !== 'undefined') {
        setMeasuredRadius(borderRadius);
        return;
      }

      const host = containerRef.current;
      const target = host?.firstElementChild as HTMLElement | null;
      if (!target) return;

      const computeRadius = () => {
        const computed = window.getComputedStyle(target);
        const radius = computed.borderTopLeftRadius;
        setMeasuredRadius(radius && radius !== '0px' ? radius : undefined);
      };

      computeRadius();

      if (typeof ResizeObserver !== 'undefined') {
        const observer = new ResizeObserver(() => computeRadius());
        observer.observe(target);
        return () => observer.disconnect();
      }

      window.addEventListener('resize', computeRadius);
      return () => {
        window.removeEventListener('resize', computeRadius);
      };
    }, [borderRadius, children]);

    const resolvedRadius = typeof borderRadius !== 'undefined' ? borderRadius : measuredRadius;
    const haloAnimation = pulse && active ? 'animate-pulse' : '';

    const wrapperStyle = resolvedRadius
      ? { ...(style ?? {}), borderRadius: resolvedRadius }
      : style;


    return (
      <div
        ref={ref}
        className={clsx('pink-holo-wrapper relative block w-full transition-opacity duration-200', className)}
        style={wrapperStyle}
        {...rest}
      >
        <div
          aria-hidden="true"
          className={clsx(
            'pointer-events-none absolute inset-0 rounded-[inherit] border border-[#CEABB1]/90 shadow-[0_0_18px_rgba(206,171,177,0.35)] transition-opacity duration-300',
            haloAnimation,
            active ? 'opacity-100' : 'opacity-0',
          )}
        />

        <div
          aria-hidden="true"
          className={clsx(
            'pointer-events-none absolute inset-[2px] rounded-[inherit]transition-opacity duration-300',
            active ? 'opacity-70' : 'opacity-0',
          )}
        />
        <div ref={containerRef} className="relative rounded-[inherit]">
          {children}
        </div>
      </div>
    );
  },
);

PinkHolo.displayName = 'PinkHolo';

export default PinkHolo;
