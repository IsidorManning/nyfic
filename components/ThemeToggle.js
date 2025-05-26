"use client"
import { useState, useEffect } from 'react';
import { IconSun, IconMoon } from '@tabler/icons-react';

export default function ThemeToggle() {
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    // Check if user has a saved preference
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme) {
      setIsDark(savedTheme === 'dark');
      document.documentElement.classList.toggle('light', savedTheme === 'light');
    }
  }, []);

  const toggleTheme = () => {
    const newTheme = isDark ? 'light' : 'dark';
    setIsDark(!isDark);
    document.documentElement.classList.toggle('light', !isDark);
    localStorage.setItem('theme', newTheme);
  };

  return (
    <button
      onClick={toggleTheme}
      className="p-2 rounded-lg border-theme hover:bg-secondary transition-colors duration-200"
      aria-label="Toggle theme"
    >
      {isDark ? (
        <IconSun className="w-5 h-5 text-primary" />
      ) : (
        <IconMoon className="w-5 h-5 text-primary" />
      )}
    </button>
  );
} 