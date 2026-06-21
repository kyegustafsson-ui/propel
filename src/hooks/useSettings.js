import { useContext } from 'react';
import { ThemeContext } from '../ThemeContext';

/**
 * Custom hook to access and manage user settings (theme, font)
 * Handles all localStorage interactions and preferences
 * @returns {Object} Settings object with theme, font, and update functions
 */
export const useSettings = () => {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error('useSettings must be used within ThemeProvider');
  }

  return {
    theme: context.theme,
    themeMode: context.themeMode,
    font: context.font,
    toggleTheme: context.toggleTheme,
    setThemeMode: context.setThemeMode,
    changeFont: context.changeFont
  };
};
