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
  IconFolder,
  IconCode,
  IconHeart,
  IconInfoCircle
} from '@tabler/icons-react';

type NavItem = {
  name: string;
  href: string;
  icon: any;
  tooltip: string;
  new?: boolean;
  action?: string;
};

export const mainMenuItems: NavItem[] = [
  {
    name: 'Dashboard',
    href: '/dashboard',
    icon: IconDashboard,
    tooltip: 'Dashboard: View your study overview and recent activity',
  },
  {
    name: 'Sessions',
    href: '/sessions',
    icon: IconClock,
    tooltip: 'Study Timers: Start a new study session or continue your current one',
  },
  {
    name: 'Topics',
    href: '/topics',
    icon: IconBook,
    tooltip: 'Topic Knowledge: Organize and track your study topics',
  },
  {
    name: 'Materials',
    href: '/quizzes',
    icon: IconFolder,
    tooltip:
      'Quizzes: Upload study materials, generate flashcards, take quizzes and practice mock-up exams',
    new: true,
  },
  {
    name: 'Goals',
    href: '/goals',
    icon: IconTarget,
    tooltip: 'Goals: Set and monitor your study goals',
  },
  {
    name: 'Analytics',
    href: '/analytics',
    icon: IconChartBar,
    tooltip: 'Analytics: View detailed insights about your study patterns',
    new: true,
  },
];

export const otherMenuItems: NavItem[] = [
  {
    name: 'AI Assistant',
    href: '#',
    icon: IconSparkles,
    tooltip: 'Your Mentor: Open the AI helper (Ctrl+I)',
    new: true,
    action: 'toggleAI',
  },
  {
    name: 'Feedback',
    href: '/feedback',
    icon: IconMessage,
    tooltip: 'Feedback: Share your thoughts and suggestions',
  },
  {
    name: 'About',
    href: '/about',
    icon: IconInfoCircle,
    tooltip: 'About: Meet the founder and learn about Nyfic\'s mission',
  },
  {
    name: 'Pricing',
    href: '/pricing',
    icon: IconTag,
    tooltip: 'Pricing: View plans and upgrade',
  },
  {
    name: 'History',
    href: '/history',
    icon: IconList,
    tooltip: 'History: View your past study sessions',
    new: true,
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