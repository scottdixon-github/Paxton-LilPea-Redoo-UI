import { createContext, useContext, useEffect, useState } from 'react';
import { Appearance, useColorScheme } from 'react-native';

import { darkTheme } from '../theme/darkTheme';
import { theme } from '../theme';

type Theme = typeof theme;
type ColorScheme = 'light' | 'dark' | 'system';

interface ThemeContextType {
  theme: Theme;
  isDark: boolean;
  colorScheme: ColorScheme;
  setColorScheme: (scheme: ColorScheme) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

interface ThemeProviderProps {
  children: React.ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const systemColorScheme = useColorScheme();
  const [colorScheme, setColorSchemeState] = useState<ColorScheme>('system');

  const isDark = colorScheme === 'dark' || 
    (colorScheme === 'system' && systemColorScheme === 'dark');
  
  const currentTheme = isDark ? darkTheme : theme;

  const setColorScheme = (scheme: ColorScheme) => {
    setColorSchemeState(scheme);
  };

  const toggleTheme = () => {
    setColorScheme(isDark ? 'light' : 'dark');
  };

  useEffect(() => {
    if (colorScheme === 'system') {
      const subscription = Appearance.addChangeListener(({ colorScheme }) => {
        // Force re-render when system theme changes
        setColorSchemeState('system');
      });
      
      return () => subscription.remove();
    }
  }, [colorScheme]);

  const value: ThemeContextType = {
    theme: currentTheme,
    isDark,
    colorScheme,
    setColorScheme,
    toggleTheme,
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}
