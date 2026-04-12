// In Tailwind v4, theme configuration is handled via @theme in index.css.
// This file is kept for any plugin configuration if needed in the future.
import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {},
  },
  plugins: [],
}

export default config
