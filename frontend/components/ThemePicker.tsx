"use client";
import { useEffect, useState } from 'react';
import { Palette } from 'lucide-react';

export default function ThemePicker() {
  const [theme, setTheme] = useState('architectural');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('wandiamo.theme');
      if (saved === 'night') {
        setTheme('night');
        document.documentElement.dataset.theme = 'night';
      } else {
        setTheme('architectural');
        delete document.documentElement.dataset.theme;
        if (saved && saved !== 'architectural') {
          localStorage.setItem('wandiamo.theme', 'architectural');
        }
      }
    } catch {}
  }, []);

  function change(value: string) {
    setTheme(value);
    if (value === 'night') {
      document.documentElement.dataset.theme = 'night';
    } else {
      delete document.documentElement.dataset.theme;
    }
    try {
      localStorage.setItem('wandiamo.theme', value);
    } catch {}
  }

  return (
    <label className="theme-picker">
      <Palette size={14} />
      <span className="sr-only">Color theme</span>
      <select aria-label="Color theme" value={theme} onChange={(event) => change(event.target.value)}>
        <option value="architectural">Twilight &amp; Alabaster</option>
        <option value="night">After Dark</option>
      </select>
    </label>
  );
}
