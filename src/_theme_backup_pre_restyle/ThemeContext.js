import React, { createContext, useState, useEffect } from 'react';

export const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState('dark'); // 'dark' or 'light'
  const [font, setFont] = useState('jetbrains'); // jetbrains, ibmplex, inter, josefin, ranade, manrope, sreda

  useEffect(() => {
    // Load saved preferences
    const savedTheme = localStorage.getItem('theme') || 'dark';
    const savedFont = localStorage.getItem('font') || 'jetbrains';
    setTheme(savedTheme);
    setFont(savedFont);
    applyTheme(savedTheme, savedFont);
  }, []);

  const applyTheme = (themeMode, fontFamily) => {
    const root = document.documentElement;

    // Pro Dashboard Design System - Black + Green Accent
    if (themeMode === 'dark') {
      // Dark mode: Pure black with green accents
      root.style.setProperty('--bg-primary', '#000000');
      root.style.setProperty('--bg-secondary', '#0a0a0a');
      root.style.setProperty('--bg-tertiary', '#1a1a1a');
      root.style.setProperty('--bg-elevated', '#1a1a1a');
      root.style.setProperty('--text-primary', '#e8e8e8');
      root.style.setProperty('--text-secondary', '#a0a0a0');
      root.style.setProperty('--text-tertiary', '#6b7280');
      root.style.setProperty('--text-muted', '#4b5563');
      root.style.setProperty('--border-color', '#2a2a2a');
      root.style.setProperty('--border-secondary', '#3a3a3a');
      root.style.setProperty('--border-dark', '#1a1a1a');
      root.style.setProperty('--accent-primary', '#10b981');
      root.style.setProperty('--accent-secondary', '#1a1a1a');
      root.style.setProperty('--accent-blue', '#3b82f6');
      root.style.setProperty('--accent-success', '#10b981');
      root.style.setProperty('--accent-warning', '#f59e0b');
      root.style.setProperty('--accent-danger', '#ef4444');
    } else {
      // Light mode: White with green accents
      root.style.setProperty('--bg-primary', '#ffffff');
      root.style.setProperty('--bg-secondary', '#f8f8f8');
      root.style.setProperty('--bg-tertiary', '#f0f0f0');
      root.style.setProperty('--bg-elevated', '#ffffff');
      root.style.setProperty('--text-primary', '#0a0a0a');
      root.style.setProperty('--text-secondary', '#4b5563');
      root.style.setProperty('--text-tertiary', '#8b8b8b');
      root.style.setProperty('--text-muted', '#c0c0c0');
      root.style.setProperty('--border-color', '#e0e0e0');
      root.style.setProperty('--border-secondary', '#d0d0d0');
      root.style.setProperty('--border-dark', '#b0b0b0');
      root.style.setProperty('--accent-primary', '#10b981');
      root.style.setProperty('--accent-secondary', '#f0f0f0');
      root.style.setProperty('--accent-blue', '#3b82f6');
      root.style.setProperty('--accent-success', '#10b981');
      root.style.setProperty('--accent-warning', '#f59e0b');
      root.style.setProperty('--accent-danger', '#ef4444');
    }

    const fontMap = {
      jetbrains: "'JetBrains Mono', monospace",
      ibmplex: "'IBM Plex Mono', monospace",
      inter: "'Inter', sans-serif",
      josefin: "'Josefin Sans', sans-serif",
      ranade: "'Ranade', sans-serif",
      manrope: "'Manrope', sans-serif",
      sreda: "'Sreda', sans-serif",
      comicsans: "'Comic Sans MS', cursive"
    };

    root.style.setProperty('--font-family', fontMap[fontFamily] || fontMap.jetbrains);
  };

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    applyTheme(newTheme, font);
  };

  const changeFont = (fontName) => {
    setFont(fontName);
    localStorage.setItem('font', fontName);
    applyTheme(theme, fontName);
  };

  return (
    <ThemeContext.Provider value={{ theme, font, toggleTheme, changeFont }}>
      {children}
    </ThemeContext.Provider>
  );
};
