import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}', './app/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        primary: '#1e3a5f',
        secondary: '#0d9488',
      },
      borderRadius: {
        custom: '4px',
      },
    },
  },
  
  plugins: [],
}
export default config
