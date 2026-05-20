import React, { useState, useEffect } from 'react';
import { Moon, Sun } from 'lucide-react';
import { AccessibleIconButton } from './AccessibleButton';
import { toggleDarkMode, getDarkMode } from '@/lib/darkMode';

export function ThemeToggle() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    setIsDark(getDarkMode());
  }, []);

  const handleToggle = () => {
    const newState = toggleDarkMode();
    setIsDark(newState);
  };

  return (
    <AccessibleIconButton
      icon={isDark ? Sun : Moon}
      label={isDark ? 'Ativar modo claro' : 'Ativar modo escuro'}
      onClick={handleToggle}
      aria-pressed={isDark}
    />
  );
}