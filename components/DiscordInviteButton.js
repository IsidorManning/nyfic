"use client";
import Link from 'next/link';
import Image from 'next/image';
import clsx from 'clsx';

const href = process.env.NEXT_PUBLIC_DISCORD_INVITE_URL;

const SIZE_STYLES = {
  sm: {
    container: 'px-3 py-2 text-xs md:text-sm gap-2',
    iconWrapper: 'h-8 w-8',
    text: 'text-sm md:text-base',
  },
  md: {
    container: 'px-4 py-2.5 text-sm gap-3',
    iconWrapper: 'h-10 w-10',
    text: 'text-base',
  },
  lg: {
    container: 'px-6 py-3 text-base gap-4',
    iconWrapper: 'h-12 w-12',
    text: 'text-lg',
  },
};

const DiscordInviteButton = ({
  label = 'Join Our Discord!',
  size = 'md',
  className,
}) => {
  if (!href) {
    return null;
  }

  const { container, iconWrapper, text } = SIZE_STYLES[size] || SIZE_STYLES.md;

  return (
    <Link
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={clsx(
        'group inline-flex items-center rounded-2xl border border-white/12 bg-black/80 text-white transition-all duration-200 hover:-translate-y-0.5 hover:border-white/50 hover:bg-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/40',
        container,
        className,
      )}
      aria-label={label}
    >
      <span
        className={clsx(
          'relative flex items-center justify-center rounded-full border border-white/10 bg-white/5 transition-transform duration-200 group-hover:rotate-3',
          iconWrapper,
        )}
      >
        <Image
          src="/logos/discord/Discord-Symbol-Blurple.png"
          alt="Discord"
          width={32}
          height={32}
          className="h-6 w-6 object-contain"
          priority={false}
        />
      </span>
      <span className={clsx('font-semibold tracking-wide', text)}>{label}</span>
    </Link>
  );
};

export default DiscordInviteButton;
