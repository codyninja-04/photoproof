import type { Config } from 'tailwindcss';

// PhotoProof lives in two visual worlds. The photographer dashboard is a calm
// dark charcoal workspace, and the client gallery goes near black so the photos
// carry the whole screen. Both share the same amber accent and are kept in sync
// with the CSS variables in app/globals.css so a colour has one source of truth.
const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // Photographer dashboard.
        background: '#111827',
        surface: '#1F2937',
        border: '#374151',
        ink: '#F9FAFB',
        muted: '#9CA3AF',
        accent: '#F59E0B',
        // Client gallery (pure dark so photos pop).
        gallery: '#0A0A0A',
        'gallery-surface': '#111111',
        favorite: '#EF4444',
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        serif: ['var(--font-cormorant)', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
};

export default config;
