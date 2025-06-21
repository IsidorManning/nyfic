"use client"
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/AuthContext';
import Link from 'next/link';
import { IconBrandGoogle, IconBrandGithub, IconClock, IconChartBar, IconTarget, IconBook, IconCalendar, IconArrowDown } from '@tabler/icons-react';
import { Button } from '@mui/material';
import Image from 'next/image';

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
    },
    /*{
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
      src: "/study_sessions.png",
      imageAlt: "Creating schedules"
    },*/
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
    }
  ];
  
  return (
    <div className="min-h-screen bg-black text-white">
      {/* Hero Section */}
      <div className="relative h-screen flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-black to-black/80 z-10"></div>
        <div className="relative z-20 text-center px-4">
          <h1 className="text-6xl md:text-8xl font-black text-pink mb-6 tracking-wider">
            Nyfic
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
          <div className="mt-8 flex justify-center">
            <button onClick={() => featuresRef.current?.scrollIntoView({behavior: 'smooth'})} aria-label="scroll">
              <IconArrowDown className="w-8 h-8 text-pink animate-bounce" />
            </button>
          </div>
        </div>
      </div>

      {/* Feature Icons */}
      <section ref={featuresRef} className="py-16 px-4 text-center">
        <h2 className="text-3xl md:text-4xl font-bold mb-12">What you can do</h2>
        <div className="grid gap-8 md:grid-cols-4">
          {features.map((feature) => (
            <div key={feature.title} className="flex flex-col items-center">
              {feature.icon}
              <h3 className="mt-4 text-xl font-semibold">{feature.title}</h3>
              <p className="mt-2 text-sm text-grey-2 text-center">
                {feature.shortDescription}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Feature Screens */}
      <FeatureScreens />

      {/* Quote section */}
      <section className="py-16 text-center">
        <p className="text-2xl md:text-3xl italic max-w-2xl mx-auto mb-8">
          &quot;You learn so you can help us.&quot;
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link href="/signup">
            <Button
              variant="contained"
              sx={{
                bgcolor: 'text.pink',
                '&:hover': { bgcolor: 'text.pink', opacity: 0.9 },
                px: 4,
                py: 1.5,
                textTransform: 'none',
                fontSize: '1.1rem'
              }}
            >
              Sign Up
            </Button>
          </Link>
          <Link href="/login">
            <Button
              variant="outlined"
              sx={{
                borderColor: 'text.pink',
                color: 'text.pink',
                '&:hover': { borderColor: 'text.pink', bgcolor: 'rgba(206, 171, 177, 0.1)' },
                px: 4,
                py: 1.5,
                textTransform: 'none',
                fontSize: '1.1rem'
              }}
            >
              Log In
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}

function FeatureScreens() {
  const screens = [
    {
      title: 'Dashboard',
      description: 'Overview of your study progress and recent activity.',
      placeholder: 'Dashboard screenshot',
      src: "/dashboard.png",
      imageAlt: "Dashboard tracking interface"
    },
    {
      title: 'Sessions',
      description: 'Start and track focused study sessions.',
      placeholder: 'Sessions screenshot',
      src: "/study_sessions.png",
      imageAlt: "Study session tracking interface"
    },
    {
      title: 'Topics',
      description: 'Organize subjects and monitor mastery.',
      placeholder: 'Topics screenshot',
      src: "/topics.png",
      imageAlt: "Topic mastery tracking interface"
    },
    {
      title: 'Goals',
      description: 'Set personal learning goals and streaks.',
      placeholder: 'Goals screenshot',
      src: "/goals.png",
      imageAlt: "Goal setting and tracking interface"
    },
    {
      title: 'Time Analysis',
      description: 'Track all of your study time.',
      placeholder: 'Analytics screenshot',
      src: "/analytics_1.png",
      imageAlt: "Analytics dashboard showing time distributions"
    },
    {
      title: 'Pattern Analysis',
      description: 'Recognize patterns & Streamline',
      placeholder: 'Analytics screenshot',
      src: "/analytics_2.png",
      imageAlt: "Analytics dashboard showing study patterns"
    },
    {
      title: 'Topic Analysis',
      description: 'Track your knowledge growth.',
      placeholder: 'Analytics screenshot',
      src: "/analytics_3.png",
      imageAlt: "Analytics dashboard showing topic patterns"
    }
  ];

  const [index, setIndex] = useState(0);

  const prev = () => setIndex((index - 1 + screens.length) % screens.length);
  const next = () => setIndex((index + 1) % screens.length);

  const current = screens[index];

  return (
    <section className="py-16 text-center flex flex-col justify-center items-center">
      <h2 className="text-3xl md:text-4xl font-bold mb-4">{current.title}</h2>
      <p className="mb-8 text-grey-2 max-w-xl mx-auto">{current.description}</p>
      <div className="f w-screen border-2 border-pink relative max-w-[1200px] max-h-[800px] bg-grey-2 rounded-lg overflow-hidden mb-6">
        <Image 
          src={current.src}
          alt={current.imageAlt}
          width={1920}
          height={1080}
        />
      </div>
      <div className="flex justify-center gap-4">
        <Button variant="outlined" onClick={prev} sx={{borderColor: 'text.pink', color:'text.pink'}}>
          Previous
        </Button>
        <Button variant="contained" onClick={next} sx={{bgcolor: 'text.pink', '&:hover':{bgcolor:'text.pink', opacity:0.9}}}>
          Next
        </Button>
      </div>
    </section>
  );
}
