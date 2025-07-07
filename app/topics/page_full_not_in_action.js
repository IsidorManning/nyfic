
"use client"
import Link from 'next/link';
import { IconBrain, IconGitBranch, IconChartBar } from '@tabler/icons-react';
import AnalysisLink from '@/components/UnderlineLink';

export default function TopicsPage() {
  const features = [
    {
      title: 'Knowledge Tracking',
      description: 'Track your knowledge level across different topics using a 1-5 star rating system. Monitor your progress and identify areas that need more focus.',
      icon: IconBrain,
      href: '/topics/knowledge',
      color: 'bg-pink'
    },
    {
      title: 'Topic Trees',
      description: 'Explore the relationships between different fields of study. Understand how topics are connected and build a comprehensive knowledge map.',
      icon: IconGitBranch,
      href: '/topics/trees',
      color: 'bg-blue-500'
    }
  ];

  return (
    <main className="bg-black min-h-screen p-4 sm:p-6 md:p-8 lg:p-10 xl:p-20">
      <div className="mb-6 sm:mb-8">
        <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2">Topics</h1>
        <p className="text-white/60 text-sm sm:text-base">
          Manage and visualize your knowledge across different fields of study
        </p>
      </div>

      <div className="mt-6 sm:mt-8 flex justify-center">
        <AnalysisLink
          icon={IconChartBar}
          analysisType="Advanced Topic"
          href="/analytics/#topic-analysis"
          tooltipText="View detailed topic analytics, knowledge graphs, and learning patterns"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 mt-6 sm:mt-8">
        {features.map((feature) => (
          <Link
            key={feature.href}
            href={feature.href}
            className="group"
          >
            <div className="bg-black-2 rounded-lg p-4 sm:p-6 border border-theme h-full transition-all duration-200 hover:border-pink">
              <div className={`${feature.color} w-10 h-10 sm:w-12 sm:h-12 rounded-lg flex items-center justify-center mb-3 sm:mb-4`}>
                <feature.icon className="text-white" size={20} />
              </div>
              <h2 className="text-xl sm:text-2xl font-semibold text-white mb-2 group-hover:text-pink transition-colors">
                {feature.title}
              </h2>
              <p className="text-white/60 text-sm sm:text-base">
                {feature.description}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
} 