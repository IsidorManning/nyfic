"use client";
import Link from 'next/link';

export default function OnboardingEmptyState() {
  return (
    <div className="bg-black border border-theme rounded-lg p-8 text-center text-white">
      <h2 className="text-2xl font-bold mb-4">Welcome to your dashboard</h2>
      <p className="text-gray-400 mb-6">
        Get started by tracking your study sessions or creating topics to explore.
      </p>
      <div className="flex flex-col sm:flex-row gap-4 justify-center">
        <Link
          href="/sessions"
          className="px-4 py-2 rounded-md bg-pink text-white hover:bg-pink/80"
        >
          Start your first session
        </Link>
        <Link
          href="/topics"
          className="px-4 py-2 rounded-md border border-pink text-pink hover:bg-pink hover:text-white"
        >
          Create a topic
        </Link>
      </div>
    </div>
  );
}