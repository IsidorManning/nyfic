"use client";

import { type ReactNode } from 'react';
import Link from 'next/link';
import { IconLock } from '@tabler/icons-react';

import CtaButton from '@/components/CtaButton';

export interface UpgradeNoticeProps {
  mode?: 'inline' | 'block';
  plan?: string;
  title?: string | null;
  message?: string | null;
  buttonText?: string | null;
  className?: string;
  children?: ReactNode;
}

const UpgradeNotice = ({
  mode = 'inline',
  plan = 'free',
  title,
  message,
  buttonText,
  className = '',
  children,
}: UpgradeNoticeProps) => {
  if (mode === 'block') {
    if (plan === 'pro') {
      return <>{children}</>;
    }

    const blockMessage = message ?? 'This feature is available for Pro users.';

    return (
      <div
        className={`bg-black-2 flex flex-col justify-center items-center border border-pink/50 rounded-lg p-4 text-center space-y-4 ${className}`}
      >
        <div className="flex flex-row items-center justify-center text-white">
          <IconLock className="mr-2" />
          <p className="text-white">
            {title ? `${title} - ` : ''}
            {blockMessage}
          </p>
        </div>
        <CtaButton text={buttonText ?? 'Upgrade to Pro'} />
        <p className="text-xs text-white/60 mt-4">
          See{' '}
          <Link href="/pricing" className="text-pink underline">
            pricing
          </Link>{' '}
          for details.
        </p>
      </div>
    );
  }

  const inlineMessage = message ?? 'Upgrade to unlock this feature.';

  return (
    <span className={`inline-flex items-center gap-2 flex-wrap ${className}`}>
      <span>{inlineMessage}</span>
      <CtaButton
        text={buttonText ?? 'Upgrade'}
        withBorder={false}
      />
    </span>
  );
};

export default UpgradeNotice;
