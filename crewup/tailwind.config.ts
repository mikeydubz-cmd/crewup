import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        syne: ['Syne', 'sans-serif'],
        inter: ['Inter', 'sans-serif'],
      },
      colors: {
        ink: '#0a0a0f',
        surface: '#111118',
        card: '#16161f',
        'card-hover': '#1c1c28',
        border: '#2a2a38',
        'border-light': '#323248',
        accent: '#e8a020',
        'accent-hover': '#f0b840',
        green: '#22c97a',
        red: '#e85555',
        blue: '#4a9eff',
        amber: '#f0a030',
        'text-base': '#e8e8f0',
        'text-muted': '#7878a0',
        'text-dim': '#4a4a68',
      },
    },
  },
  plugins: [],
}
export default config
