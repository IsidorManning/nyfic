'use client'
import Link from 'next/link'
import { useAuth } from '@/lib/AuthContext'
import UnderlineLink from '@/components/UnderlineLink';
import { IconArrowDown } from '@tabler/icons-react';

export default function PrivacyBackLink() {
  const { user } = useAuth()
  return (
    <div className="text-sm">
      {user ? (
        <UnderlineLink
          href="/"
          icon={IconArrowDown}
          text="Go back to homepage"
          tooltipText='Go back'
        />
      ) : (
        <UnderlineLink
          href="/signup"
          icon={IconArrowDown}
          text="Go back to signing up"
          tooltipText='Go back'
        />
      )}
    </div>
  )
}
