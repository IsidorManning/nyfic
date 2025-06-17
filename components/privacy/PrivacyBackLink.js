'use client'
import Link from 'next/link'
import { useAuth } from '@/lib/AuthContext'
import AnalysisLink from '@/components/AnalysisLink';
import { IconArrowDown } from '@tabler/icons-react';

export default function PrivacyBackLink() {
  const { user } = useAuth()
  return (
    <div className="text-sm">
      {user ? (
        <AnalysisLink 
          href="/"
          icon={IconArrowDown}
          text="Go back to homepage"
          tooltipText='Go back'
        />
      ) : (
        <AnalysisLink 
          href="/signup"
          icon={IconArrowDown}
          text="Go back to signing up"
          tooltipText='Go back'
        />
      )}
    </div>
  )
}
