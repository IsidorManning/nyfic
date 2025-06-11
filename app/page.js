"use client"
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/AuthContext';
import Link from 'next/link';
import {
  IconClock,
  IconChartBar,
  IconTarget,
  IconBook,
  IconCalendar,
  IconArrowDown,
  IconArrowLeft,
  IconArrowRight,
  IconBrain,
} from '@tabler/icons-react';
import { Button } from '@mui/material';;

export default function Home() {
  const { session, loading } = useAuth();
  const router = useRouter();
  const featuresRef = useRef(null);

  useEffect(() => {
    if (!loading && session) {
      router.push('/dashboard');
    }
  }, [session, loading, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-pink"></div>
      </div>
    );
  }

  const features = [
    {
      icon: <IconClock className="w-8 h-8 text-pink" />,
      title: "Track study sessions",
      shortDescription: "Monitor your study time and maintain consistency in your learning journey.",
      bulletPoints: [
        "Set timers and track time spent in each topic",
        "Take breaks and use the Pomodoro technique",
        "Maintain focus with session tracking",
        "View detailed session history",
        "Build consistent study habits"
      ],
      imageAlt: "Study session tracking interface"
    },
    {
      icon: <IconCalendar className="w-8 h-8 text-pink" />,
      title: "Create your own schedules",
      shortDescription: "Plan your study time effectively with customizable schedules.",
      bulletPoints: [
        "Create and customize study schedules",
        "Plan what to study and when",
        "Set recurring study sessions",
        "Balance multiple subjects",
        "Adapt to your learning style"
      ],
      imageAlt: "Creating schedules"
    },
    {
      icon: <IconBook className="w-8 h-8 text-pink" />,
      title: "Topic mastery",
      shortDescription: "Track your knowledge mastery across different subjects.",
      bulletPoints: [
        "Add and track topics you study",
        "Rate your understanding of topics",
        "Identify knowledge gaps",
        "Focus on weak areas",
        "Build a comprehensive knowledge map"
      ],
      imageAlt: "Topic mastery tracking interface"
    },
    {
      icon: <IconTarget className="w-8 h-8 text-pink" />,
      title: "Set goals",
      shortDescription: "Define and track your learning objectives.",
      bulletPoints: [
        "Set clear, achievable goals",
        "Create streak goals",
        "Set weekly study hour targets",
        "Complete learning challenges",
        "Track progress and celebrate wins"
      ],
      imageAlt: "Goal setting and tracking interface"
    },
    {
      icon: <IconChartBar className="w-8 h-8 text-pink" />,
      title: "Analytics & Insights",
      shortDescription: "Get detailed insights about your study patterns and progress over time.",
      bulletPoints: [
        "Visualize your study progress",
        "Track streak and time data",
        "Identify patterns and trends",
        "Understand your productive times",
        "Make data-driven study decisions"
      ],
      imageAlt: "Analytics dashboard showing study patterns"
    }
  ];
  
  return (
    <div className="min-h-screen bg-black text-white">
      {/* Hero Section */}
      <div className="relative h-screen flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-black to-black/80 z-10"></div>
        <div className="relative z-20 text-center px-4">
          <h1 className="text-6xl md:text-8xl font-black text-pink mb-6 tracking-wider">
            STYDIS
          </h1>
          <p className="text-xl md:text-2xl mb-8 max-w-2xl mx-auto">
            Your personal study companion. Track, analyze, and achieve your learning goals.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/signup">
              <Button
                variant="contained"
                sx={{
                  bgcolor: 'text.pink',
                  '&:hover': {
                    bgcolor: 'text.pink',
                    opacity: 0.9
                  },
                  px: 4,
                  py: 1.5,
                  textTransform: 'none',
                  fontSize: '1.1rem'
                }}
              >
                Get Started
              </Button>
            </Link>
            <Link href="/login">
              <Button
                variant="outlined"
                sx={{
                  borderColor: 'text.pink',
                  color: 'text.pink',
                  '&:hover': {
                    borderColor: 'text.pink',
                    bgcolor: 'rgba(206, 171, 177, 0.1)'
                  },
                  px: 4,
                  py: 1.5,
                  textTransform: 'none',
                  fontSize: '1.1rem'
                }}
              >
                Sign In
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
