import React, { createContext, useState, useEffect } from 'react';

export const ThemeContext = createContext();

const normalizeMode = (raw) => {
  if (raw === 'system') return 'system';
  if (raw === 'light' || raw === 'day') return 'day';
  return 'night';
};
const systemTheme = () =>
  (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches)
    ? 'night'
    : 'day';
const resolveTheme = (mode) => (mode === 'system' ? systemTheme() : mode);

export const ThemeProvider = ({ children }) => {
  const [themeMode, setThemeModeState] = useState('night'); // 'day' | 'night' | 'system'
  const [theme, setTheme] = useState('night');              // resolved: 'day' | 'night'
  const [font, setFont] = useState('inter');

  useEffect(() => {
    const savedMode = normalizeMode(localStorage.getItem('themeMode') || localStorage.getItem('theme'));
    const savedFont = localStorage.getItem('font') || 'inter';
    const resolved = resolveTheme(savedMode);
    setThemeModeState(savedMode);
    setTheme(resolved);
    setFont(savedFont);
    applyTheme(resolved, savedFont);
  }, []);

  // Watch OS preference when mode is 'system'
  useEffect(() => {
    if (themeMode !== 'system' || typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => {
      const resolved = mql.matches ? 'night' : 'day';
      setTheme(resolved);
      applyTheme(resolved, font);
    };
    if (mql.addEventListener) mql.addEventListener('change', onChange);
    else if (mql.addListener) mql.addListener(onChange);
    return () => {
      if (mql.removeEventListener) mql.removeEventListener('change', onChange);
      else if (mql.removeListener) mql.removeListener(onChange);
    };
  }, [themeMode, font]);

  const applyTheme = (themeMode, fontFamily) => {
    const root = document.documentElement;
    const mode = themeMode === 'day' ? 'day' : 'night';
    root.setAttribute('data-theme', mode);

    if (mode === 'day') {
      // Day - v1.9 FLAT MATTE: white base, solid light-gray cards, hairline
      // borders, real gray text hierarchy. No glass, no gradients, no grid.
      root.style.setProperty('--bg-primary', '#ffffff');
      root.style.setProperty('--bg-secondary', '#fafafa');
      root.style.setProperty('--bg-tertiary', '#f0f0f2');
      root.style.setProperty('--bg-elevated', '#f5f5f7');
      root.style.setProperty('--text-primary', '#0e0e10');
      root.style.setProperty('--text-secondary', '#5f646c');
      root.style.setProperty('--text-tertiary', '#878d95');
      root.style.setProperty('--text-muted', '#a6abb2');
      root.style.setProperty('--border-color', 'rgba(0, 0, 0, 0.08)');
      root.style.setProperty('--border-secondary', 'rgba(0, 0, 0, 0.15)');
      root.style.setProperty('--border-dark', 'rgba(0, 0, 0, 0.06)');
      root.style.setProperty('--accent-primary', '#3b66f5');
      root.style.setProperty('--accent-hover', '#2f54d4');
      root.style.setProperty('--accent-glow', 'rgba(59, 102, 245, 0.2)');
      root.style.setProperty('--accent-secondary', '#f0f0f2');
      root.style.setProperty('--accent-blue', '#2563eb');
      root.style.setProperty('--accent-success', '#0c8f5f');
      root.style.setProperty('--accent-warning', '#d97706');
      root.style.setProperty('--accent-danger', '#e11d48');
      root.style.setProperty('--surface-card', '#f7f7f8');
      root.style.setProperty('--surface-card-2', '#ededf0');
      root.style.setProperty('--surface-border', 'rgba(0, 0, 0, 0.08)');
      root.style.setProperty('--glow-1', 'transparent');
      root.style.setProperty('--glow-2', 'transparent');
      root.style.setProperty('--on-accent', '#ffffff');
      root.style.setProperty('--radius-card', '12px');
      root.style.setProperty('--card-shadow', 'none');
      root.style.setProperty('--glass-sheen', 'transparent');
      root.style.setProperty('--app-bg', '#ffffff');
      root.style.setProperty('--grid-color', 'transparent');
      root.style.setProperty('--surface-elevated', '#ffffff');
      root.style.setProperty('--surface-elevated-2', '#f4f4f6');
      root.style.setProperty('--aurora-op', '0');
      root.style.setProperty('--chart-op', '0');
    } else {
      // Night - v1.9 FLAT MATTE: pure black canvas, solid near-black cards,
      // hairline borders, white→gray text tiers. No glass, no gradients, no grid.
      root.style.setProperty('--bg-primary', '#000000');
      root.style.setProperty('--bg-secondary', '#0c0c0e');
      root.style.setProperty('--bg-tertiary', '#16161a');
      root.style.setProperty('--bg-elevated', '#121216');
      root.style.setProperty('--text-primary', '#f7f8f8');
      root.style.setProperty('--text-secondary', '#9a9fa8');
      root.style.setProperty('--text-tertiary', '#6f7480');
      root.style.setProperty('--text-muted', '#565b66');
      root.style.setProperty('--border-color', 'rgba(255, 255, 255, 0.08)');
      root.style.setProperty('--border-secondary', 'rgba(255, 255, 255, 0.15)');
      root.style.setProperty('--border-dark', 'rgba(255, 255, 255, 0.06)');
      root.style.setProperty('--accent-primary', '#6088fb');
      root.style.setProperty('--accent-hover', '#7b9cfc');
      root.style.setProperty('--accent-glow', 'rgba(96, 136, 251, 0.3)');
      root.style.setProperty('--accent-secondary', '#16161a');
      root.style.setProperty('--accent-blue', '#60a5fa');
      root.style.setProperty('--accent-success', '#34d399');
      root.style.setProperty('--accent-warning', '#fbbf24');
      root.style.setProperty('--accent-danger', '#f87171');
      root.style.setProperty('--surface-card', '#0e0e10');
      root.style.setProperty('--surface-card-2', '#17171a');
      root.style.setProperty('--surface-border', 'rgba(255, 255, 255, 0.08)');
      root.style.setProperty('--glow-1', 'transparent');
      root.style.setProperty('--glow-2', 'transparent');
      root.style.setProperty('--on-accent', '#0b1027');
      root.style.setProperty('--radius-card', '12px');
      root.style.setProperty('--card-shadow', 'none');
      root.style.setProperty('--glass-sheen', 'transparent');
      root.style.setProperty('--app-bg', '#000000');
      root.style.setProperty('--grid-color', 'transparent');
      root.style.setProperty('--surface-elevated', '#121216');
      root.style.setProperty('--surface-elevated-2', '#1c1c21');
      root.style.setProperty('--aurora-op', '0');
      root.style.setProperty('--chart-op', '0');
    }

    const fontMap = {
      jetbrains: "'JetBrains Mono', monospace",
      ibmplex: "'IBM Plex Mono', monospace",
      inter: "'Inter', sans-serif",
      josefin: "'Josefin Sans', sans-serif",
      ranade: "'Poppins', sans-serif",
      manrope: "'Manrope', sans-serif",
      sreda: "'Playfair Display', serif",
      comicsans: "'Comic Sans MS', cursive"
    };
    root.style.setProperty('--font-family', fontMap[fontFamily] || fontMap.jetbrains);
  };

  const toggleTheme = () => {
    const newMode = theme === 'day' ? 'night' : 'day';
    setThemeModeState(newMode);
    setTheme(newMode);
    localStorage.setItem('themeMode', newMode);
    localStorage.setItem('theme', newMode);
    applyTheme(newMode, font);
  };

  const setThemeMode = (mode) => {
    const m = normalizeMode(mode);
    const resolved = resolveTheme(m);
    setThemeModeState(m);
    setTheme(resolved);
    localStorage.setItem('themeMode', m);
    localStorage.setItem('theme', resolved);
    applyTheme(resolved, font);
  };

  const changeFont = (fontName) => {
    setFont(fontName);
    localStorage.setItem('font', fontName);
    applyTheme(theme, fontName);
  };

  return (
    <ThemeContext.Provider value={{ theme, themeMode, font, toggleTheme, setThemeMode, changeFont }}>
      {children}
    </ThemeContext.Provider>
  );
};
