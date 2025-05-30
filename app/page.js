"use client"
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/AuthContext';
import Link from 'next/link';
import { IconBrandGoogle, IconBrandGithub, IconClock, IconChartBar, IconTarget, IconBook, IconCalendar, IconArrowDown } from '@tabler/icons-react';
import { Button } from '@mui/material';
import { motion, useScroll, useTransform, useInView } from 'framer-motion';
import Image from 'next/image';

export default function Home() {
  const { session, loading } = useAuth();
  const router = useRouter();
  const [activeFeature, setActiveFeature] = useState(0);
  const featuresRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: featuresRef,
    offset: ["start end", "end start"]
  });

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
        
        {/* Scroll Indicator */}
        <motion.div 
          className="absolute bottom-24 left-1/2 transform -translate-x-1/2 z-20"
          animate={{ y: [0, 10, 0] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        >
          <IconArrowDown className="w-8 h-8 text-pink" />
        </motion.div>
      </div>

      {/* Features Section */}
      <div ref={featuresRef} className="py-20 px-4 md:px-8 relative">
        <h2 className="text-3xl md:text-4xl font-bold text-center mb-16">
          Everything you need to excel in your studies
        </h2>
        

        {/* Features Container */}
        <div className="max-w-4xl mx-auto space-y-8">
          {features.map((feature, index) => (
            <FeatureCard key={index} feature={feature} index={index} />
          ))}
        </div>
      </div>
    </div>
  );
}

const FeatureCard = ({ feature, index }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { margin: "-100px 0px" });
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"]
  });

  const y = useTransform(scrollYProgress, [0, 1], [100, -100]);
  const opacity = useTransform(scrollYProgress, [0, 0.5, 1], [0, 1, 0]);

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 100 }}
      animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 100 }}
      transition={{ duration: 0.8, delay: index * 0.2 }}
      className="relative"
    >
      <motion.div
        style={{ y, opacity }}
        className="p-8 rounded-lg border border-pink/20 hover:border-pink/40 transition-all duration-300 bg-black/50 backdrop-blur-sm"
      >
        <div className="flex flex-col md:flex-row gap-8 items-start">
          <div className="flex-1">
            <div className="mb-4">{feature.icon}</div>
            <h3 className="text-2xl font-semibold mb-4">{feature.title}</h3>
            <p className="text-gray-400 mb-4">{feature.shortDescription}</p>
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={isInView ? { height: "auto", opacity: 1 } : { height: 0, opacity: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="overflow-hidden"
            >
              <ul className="list-none space-y-2 mb-6">
                {feature.bulletPoints.map((point, idx) => (
                  <li key={idx} className="flex items-start">
                    <span className="text-pink mr-2">•</span>
                    <span className="text-gray-300">{point}</span>
                  </li>
                ))}
              </ul>
              <div className="relative w-full h-64 rounded-lg overflow-hidden bg-pink/10">
                <Image
                  src=""
                  alt={feature.imageAlt}
                  fill
                  className="object-cover"
                />
              </div>
            </motion.div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};