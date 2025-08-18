"use client";
import Link from "next/link";
import { GeneralCard } from '@/components/GeneralCard';

export default function BlogLanding() {
  return (
    <div className="min-h-screen text-white flex flex-col items-center justify-center px-4">
      <h1 className="text-6xl font-bold text-pink mb-8">Nyfic Blogs</h1>
      <div className="flex flex-col md:flex-row gap-6">
        <GeneralCard
          key={2}
          title="Development Blog"
          href="/blog/development"
          description="Follow all product updates and changes."
          icon="⚙️"
        />

        <GeneralCard
          key={1}
          title="Nyfic Blog"
          href="/blog/nyfic"
          description="Study journeys, tips, and how to use Nyfic."
          icon="♥️"
        />
      </div>
    </div>
  );
}