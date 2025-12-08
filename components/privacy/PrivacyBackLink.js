'use client'
import Link from 'next/link';
import { useAuth } from '@/lib/AuthContext'
import { IconArrowDown } from '@tabler/icons-react';

export default function PrivacyBackLink() {
  const { user } = useAuth()
  return (
    <div className="text-sm">
      {user ? (
        <Link
          href="/"
          title="Go back"
          className="inline-flex items-center gap-2 text-white transition-colors hover:text-[#CEABB1]"
        >
          <IconArrowDown size={16} aria-hidden="true" />
          <span>Go back to homepage</span>
        </Link>
      ) : (
        <Link
          href="/signup"
          title="Go back"
          className="inline-flex items-center gap-2 text-white transition-colors hover:text-[#CEABB1]"
        >
          <IconArrowDown size={16} aria-hidden="true" />
          <span>Go back to signing up</span>
        </Link>
      )}
    </div>
  )
}
