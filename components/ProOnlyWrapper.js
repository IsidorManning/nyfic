"use client";
import React from 'react';
import UpgradeButton from './UpgradeButton';
import Link from 'next/link';
import { IconLock } from '@tabler/icons-react';

const ProOnlyWrapper = ({ plan, title, children }) => {
  if (plan === 'pro') return <>{children}</>;
  return (
    <div className="bg-black-2 flex flex-col justify-center items-center border border-pink/50 rounded-lg p-4 text-center space-y-4">
      <div className='flex flex-row'>
        <IconLock className='mr-2' />
        <p className="text-white">
          {title ? `${title} - ` : ''}This feature is available for Pro users.
        </p>
      </div>
      <UpgradeButton text="Upgrade to Pro" />
      <p className="text-xs text-white/60">
        See <Link href="/pricing" className="text-pink underline">pricing</Link> for details.
      </p>
    </div>
  );
};

export default ProOnlyWrapper;