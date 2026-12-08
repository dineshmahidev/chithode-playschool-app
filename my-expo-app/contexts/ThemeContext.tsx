import React, { createContext, useContext, ReactNode, useMemo, useCallback } from 'react';
import { ViewStyle, TextStyle } from 'react-native';

export type ThemeType = 'light' | 'dark';

export interface ThemeColors {
  // Background colors
  background: string;
  backgroundHex: string;
  surface: string;
  surfaceSecondary: string;
  headerBackground: string;

  // Tab Bar
  tabBarActive: string;
  tabBarInactive: string;
  tabBarActiveBg: string;
  tabBarInactiveBg: string;

  // Text colors
  text: string;
  textSecondary: string;
  textTertiary: string;

  // Profile container
  profileGradientStart: string;
  profileGradientEnd: string;

  // Menu items
  menuItemBackground: string;
  menuItemBorder: string;
  menuItemText: string;
  menuItemTextSecondary: string;

  // Borders and accents
  border: string;
  accent: string;
}

// Light theme: Play School palette (navy primary / amber accent / off-white)
export const lightTheme: ThemeColors = {
  background: 'bg-[#FAFAF8]',
  backgroundHex: '#FAFAF8',
  surface: 'bg-white',
  surfaceSecondary: 'bg-[#FEF3C7]',
  headerBackground: 'bg-[#FAFAF8]',

  tabBarActive: '#1E3A8A',
  tabBarInactive: '#9CA3AF',
  tabBarActiveBg: '#FEF3C7',
  tabBarInactiveBg: '#FFFFFF',

  text: '#1E3A8A',
  textSecondary: '#475569',
  textTertiary: '#9CA3AF',

  profileGradientStart: 'from-[#1E3A8A]',
  profileGradientEnd: 'to-[#152C68]',

  menuItemBackground: '#FFFFFF',
  menuItemBorder: '#E5E7EB',
  menuItemText: '#1E3A8A',
  menuItemTextSecondary: '#475569',

  border: '#E5E7EB',
  accent: '#FBBF24',
};

// Dark theme: deep educational palette
export const darkTheme: ThemeColors = {
  background: 'bg-[#152C68]',
  backgroundHex: '#152C68',
  surface: 'bg-[#1E3A8A]',
  surfaceSecondary: 'bg-[#2B4A9E]',
  headerBackground: 'bg-[#1E3A8A]',

  tabBarActive: '#FBBF24',
  tabBarInactive: '#94A3B8',
  tabBarActiveBg: '#2B4A9E',
  tabBarInactiveBg: '#152C68',

  text: '#FFFFFF',
  textSecondary: '#CBD5E0',
  textTertiary: '#94A3B8',

  profileGradientStart: 'from-[#FBBF24]',
  profileGradientEnd: 'to-[#D97706]',

  menuItemBackground: '#1E3A8A',
  menuItemBorder: '#2B4A9E',
  menuItemText: '#FFFFFF',
  menuItemTextSecondary: '#CBD5E0',

  border: '#2B4A9E',
  accent: '#FBBF24',
};

interface ThemeContextType {
  theme: ThemeType;
  colors: ThemeColors;
  toggleTheme: () => void;
  setTheme: (theme: ThemeType) => void;
  setForcedTheme: (forcedTheme: ThemeType | null) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

interface ThemeProviderProps {
  children: ReactNode;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  // The app is light-only. Dark mode has been removed, so the theme is
  // always 'light' no matter the time of day or any navigation state.
  const theme: ThemeType = 'light';
  const colors = lightTheme;

  // Kept for API compatibility; these are intentionally no-ops now.
  const toggleTheme = useCallback(() => {}, []);
  const setTheme = useCallback((_newTheme: ThemeType) => {}, []);
  const setForcedTheme = useCallback((_forcedTheme: ThemeType | null) => {}, []);

  const value = useMemo(() => ({
    theme,
    colors,
    toggleTheme,
    setTheme,
    setForcedTheme,
  }), [theme, colors, toggleTheme, setTheme, setForcedTheme]);

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};