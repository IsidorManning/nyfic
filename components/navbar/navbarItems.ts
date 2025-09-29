import {
  IconDashboard,
  IconClock,
  IconBook,
  IconTarget,
  IconChartBar,
  IconSparkles,
  IconMessage,
  IconTag,
  IconList,
  IconListCheck,   // ✅ for Quizzes
  IconInfoCircle,
  IconCode,
  IconHeart
} from '@tabler/icons-react';

type NavItem = {
  name: string;
  href: string;
  icon: any;
  tooltip: string;
  new?: boolean;
  action?: string;
};

export const sessionItems: NavItem[] = [
  {
    name: 'Start Session', href: '/sessions', icon: IconClock,
    tooltip: 'Start a new study session or continue your current one'
  },
  {
    name: 'Session History', href: '/history', icon: IconList,
    tooltip: 'View your past study sessions'
  },
];

export const mainMenuItems: NavItem[] = [
  {
    name: 'Home', href: '/dashboard', icon: IconDashboard,
    tooltip: 'Home: View your study overview and recent activity'
  },
  {
    name: 'Sessions', href: '/sessions', icon: IconClock,
    tooltip: 'Study Timers: Start a new study session or continue your current one'
  },
  {
    name: 'Topics', href: '/topics', icon: IconBook,
    tooltip: 'Topic Knowledge: Organize and track your study topics'
  },

  // ✅ Materials → Quizzes + better icon
  {
    name: 'Quizzes', href: '/quizzes', icon: IconListCheck,
    tooltip: 'Quizzes: Upload materials, generate flashcards, and practice mock exams', new: true
  },

  {
    name: 'Goals', href: '/goals', icon: IconTarget,
    tooltip: 'Goals: Set and monitor your study goals'
  },
  {
    name: 'Analytics', href: '/analytics', icon: IconChartBar,
    tooltip: 'Analytics: View detailed insights about your study patterns', new: true
  },
];

export const otherMenuItems: NavItem[] = [
  {
    name: 'AI Mentor', href: '#', icon: IconSparkles,
    tooltip: 'Your Mentor: Open the AI helper (Ctrl+I)', new: true, action: 'toggleAI'
  },

  {
    name: 'Feedback', href: '/feedback', icon: IconMessage,
    tooltip: 'Feedback: Share your thoughts and suggestions'
  },

  {
    name: 'Pricing', href: '/pricing', icon: IconTag,
    tooltip: 'Pricing: View plans and upgrade'
  },

  {
    name: 'About', href: '/about', icon: IconInfoCircle,
    tooltip: "About: Meet the founder and learn about Nyfic's mission"
  },
];

export const blogMenuItems: NavItem[] = [
  {
    name: 'Development Blog',
    href: '/blog/development',
    icon: IconCode,
    tooltip: 'Development Blog: Product updates and changes'
  },
  {
    name: 'Nyfic Blog',
    href: '/blog/nyfic',
    icon: IconHeart,
    tooltip: 'Nyfic Blog: Study journeys and tips'
  }
];