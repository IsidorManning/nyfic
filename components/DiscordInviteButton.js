"use client";
import Link from 'next/link';
import clsx from 'clsx';
import { IconBrandDiscord, IconArrowUpRight } from '@tabler/icons-react';

const href = process.env.NEXT_PUBLIC_DISCORD_INVITE_URL;

const SIZE_STYLES = {
  sm: {
    container: 'px-3 py-2 text-xs md:text-sm gap-2',
    badge: 'text-[9px] md:text-[10px]',
    heading: 'text-sm md:text-base',
    icon: 'h-4 w-4 md:h-5 md:w-5',
    iconWrapper: 'p-1.5',
    arrow: 'h-4 w-4',
  },
  md: {
    container: 'px-4 py-2.5 text-sm gap-3',
    badge: 'text-[10px]',
    heading: 'text-base',
    icon: 'h-5 w-5',
    iconWrapper: 'p-2',
    arrow: 'h-5 w-5',
  },
  lg: {
    container: 'px-6 py-3 text-base gap-3',
    badge: 'text-[11px]',
    heading: 'text-lg',
    icon: 'h-6 w-6',
    iconWrapper: 'p-2.5',
    arrow: 'h-6 w-6',
  },
};

const DiscordInviteButton = ({
  label = 'Join the NuFeek Pro Discord',
  badgeText = 'Pro Exclusive',
  size = 'md',
  className,
}) => {
  if (!href) {
    return null;
  }

  const { container, badge, heading, icon, iconWrapper, arrow } = SIZE_STYLES[size] || SIZE_STYLES.md;

  return (
    <Link
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={clsx(
        'group relative inline-flex items-center overflow-hidden rounded-2xl border border-white/10 bg-[#1e2337]/80 text-white shadow-[0_10px_30px_rgba(88,101,242,0.35)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#a5b4fc] hover:shadow-[0_16px_40px_rgba(88,101,242,0.45)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8b5cf6]',
        container,
        className,
      )}
      aria-label={label}
    >
      <span
        className="absolute inset-0 bg-gradient-to-r from-[#5865F2] via-[#6c7dff] to-[#9a6aff] opacity-80 transition-opacity duration-200 group-hover:opacity-100"
        aria-hidden="true"
      />
      <span className="relative flex items-center gap-3">
        <span
          className={clsx(
            'flex items-center justify-center rounded-full bg-black/40 transition-transform duration-200 group-hover:rotate-6',
            iconWrapper,
          )}
        >
          <IconBrandDiscord className={clsx('text-white', icon)} aria-hidden="true" />
        </span>
        <span className="flex flex-col">
          <span className={clsx('font-semibold uppercase tracking-[0.28em] text-white/80', badge)}>
            {badgeText}
          </span>
          <span className={clsx('font-semibold leading-tight', heading)}>{label}</span>
        </span>
      </span>
      <IconArrowUpRight
        className={clsx(
          'relative ml-auto mr-1 hidden shrink-0 text-white/90 transition-transform duration-200 group-hover:translate-x-1 group-hover:-translate-y-1 sm:block',
          arrow,
        )}
        aria-hidden="true"
      />
    </Link>
  );
};

export default DiscordInviteButton;