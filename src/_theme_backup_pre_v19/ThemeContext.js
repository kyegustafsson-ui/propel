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
      // Day - white base with black-glass surfaces, subtle blue gradient at top
      root.style.setProperty('--bg-primary', '#ffffff');
      root.style.setProperty('--bg-secondary', 'rgba(0, 0, 0, 0.04)');
      root.style.setProperty('--bg-tertiary', 'rgba(0, 0, 0, 0.08)');
      root.style.setProperty('--bg-elevated', 'rgba(0, 0, 0, 0.06)');
      root.style.setProperty('--text-primary', '#000000');
      root.style.setProperty('--text-secondary', '#000000');
      root.style.setProperty('--text-tertiary', '#000000');
      root.style.setProperty('--text-muted', '#000000');
      root.style.setProperty('--border-color', 'rgba(0, 0, 0, 0.12)');
      root.style.setProperty('--border-secondary', 'rgba(0, 0, 0, 0.22)');
      root.style.setProperty('--border-dark', 'rgba(0, 0, 0, 0.3)');
      root.style.setProperty('--accent-primary', '#3b66f5');
      root.style.setProperty('--accent-hover', '#2f54d4');
      root.style.setProperty('--accent-glow', 'rgba(59, 102, 245, 0.28)');
      root.style.setProperty('--accent-secondary', 'rgba(0, 0, 0, 0.06)');
      root.style.setProperty('--accent-blue', '#2563eb');
      root.style.setProperty('--accent-success', '#0c8f5f');
      root.style.setProperty('--accent-warning', '#d97706');
      root.style.setProperty('--accent-danger', '#e11d48');
      // Bumped surface-card opacity from 0.04 → 0.07 so tiles occlude the grid
      // pattern beneath. At 0.04 grid lines (0.072 black) were more opaque than
      // the card and bled through card text — friend feedback.
      root.style.setProperty('--surface-card', 'rgba(0, 0, 0, 0.07)');
      root.style.setProperty('--surface-card-2', 'rgba(0, 0, 0, 0.12)');
      root.style.setProperty('--surface-border', 'rgba(0, 0, 0, 0.14)');
      root.style.setProperty('--glow-1', 'rgba(59, 102, 245, 0)');
      root.style.setProperty('--glow-2', 'rgba(96, 165, 250, 0)');
      root.style.setProperty('--on-accent', '#ffffff');
      root.style.setProperty('--radius-card', '20px');
      root.style.setProperty('--card-shadow', 'none');
      root.style.setProperty('--glass-sheen', 'rgba(0, 0, 0, 0.06)');
      // Barely-there tint at the top, gone by 30%. Mirrors dark mode's proportions
      // instead of the beach-towel pastel gradient it used to be.
      root.style.setProperty('--app-bg', 'linear-gradient(180deg, #f0f3fb 0%, #f8fafd 18%, #ffffff 38%)');
      // Grid dimmed from 0.072 → 0.028: still visible as texture, no longer
      // fights card text where cards are semi-translucent.
      root.style.setProperty('--grid-color', 'rgba(0, 0, 0, 0.028)');
      root.style.setProperty('--surface-elevated', '#ffffff');
      root.style.setProperty('--surface-elevated-2', '#f4f6fb');
      root.style.setProperty('--aurora-op', '0');
      root.style.setProperty('--chart-op', '0.5');
    } else {
      // Night - pure black with light gridlines, subtle blue gradient at top
      root.style.setProperty('--bg-primary', '#000000');
      root.style.setProperty('--bg-secondary', 'rgba(255, 255, 255, 0.05)');
      root.style.setProperty('--bg-tertiary', 'rgba(255, 255, 255, 0.12)');
      root.style.setProperty('--bg-elevated', 'rgba(255, 255, 255, 0.10)');
      root.style.setProperty('--text-primary', '#ffffff');
      root.style.setProperty('--text-secondary', '#ffffff');
      root.style.setProperty('--text-tertiary', '#ffffff');
      root.style.setProperty('--text-muted', '#ffffff');
      root.style.setProperty('--border-color', 'rgba(255, 255, 255, 0.14)');
      root.style.setProperty('--border-secondary', 'rgba(255, 255, 255, 0.24)');
      root.style.setProperty('--border-dark', 'rgba(255, 255, 255, 0.1)');
      root.style.setProperty('--accent-primary', '#6088fb');
      root.style.setProperty('--accent-hover', '#3b66f5');
      root.style.setProperty('--accent-glow', 'rgba(96, 136, 251, 0.45)');
      root.style.setProperty('--accent-secondary', 'rgba(255, 255, 255, 0.1)');
      root.style.setProperty('--accent-blue', '#60a5fa');
      root.style.setProperty('--accent-success', '#6ee7b7');
      root.style.setProperty('--accent-warning', '#fcd34d');
      root.style.setProperty('--accent-danger', '#fb7185');
      // Bumped surface-card opacity from 0.04 → 0.07 so tiles occlude the grid
      // pattern beneath. At 0.04 grid lines (0.072 white) were more opaque than
      // the card and bled through card text — friend feedback.
      root.style.setProperty('--surface-card', 'rgba(255, 255, 255, 0.07)');
      root.style.setProperty('--surface-card-2', 'rgba(255, 255, 255, 0.12)');
      root.style.setProperty('--surface-border', 'rgba(255, 255, 255, 0.14)');
      root.style.setProperty('--glow-1', 'rgba(59, 102, 245, 0)');
      root.style.setProperty('--glow-2', 'rgba(96, 165, 250, 0)');
      root.style.setProperty('--on-accent', '#0b1027');
      root.style.setProperty('--radius-card', '20px');
      root.style.setProperty('--card-shadow', 'none');
      root.style.setProperty('--glass-sheen', 'rgba(255, 255, 255, 0.12)');
      root.style.setProperty('--app-bg', 'linear-gradient(180deg, #0a1736 0%, #050a1c 18%, #000000 38%)');
      // Grid dimmed from 0.072 → 0.028: still visible as texture, no longer
      // fights card text where cards are semi-translucent.
      root.style.setProperty('--grid-color', 'rgba(255, 255, 255, 0.028)');
      root.style.setProperty('--surface-elevated', 'rgba(255, 255, 255, 0.06)');
      root.style.setProperty('--surface-elevated-2', 'rgba(255, 255, 255, 0.12)');
      root.style.setProperty('--aurora-op', '0');
      root.style.setProperty('--chart-op', '0.55');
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
