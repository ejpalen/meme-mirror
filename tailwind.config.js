/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#0f0718',
        surface: 'rgba(26, 26, 36, 0.65)',
        primary: '#8b5cf6',
        secondary: '#d946ef',
        accent: {
          cyan: '#22d3ee',
          pink: '#fb7185',
          orange: '#fb923c',
        },
      },
      backgroundImage: {
        'radial-gradient-app': 'radial-gradient(ellipse 80% 50% at 20% 20%, rgba(139, 92, 246, 0.2), transparent 50%), radial-gradient(ellipse 60% 40% at 80% 80%, rgba(34, 211, 238, 0.12), transparent 45%), radial-gradient(ellipse 50% 30% at 50% 100%, rgba(244, 114, 182, 0.1), transparent 40%)',
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'border-gradient': 'linear-gradient(45deg, #6366f1, #a855f7, #ec4899, #6366f1)',
      },
      boxShadow: {
        'glass': '0 4px 30px rgba(0, 0, 0, 0.1), inset 0 0 0 1px rgba(255, 255, 255, 0.02)',
        'glow-primary': '0 0 20px rgba(99, 102, 241, 0.5)',
        'glow-secondary': '0 0 40px rgba(168, 85, 247, 0.5)',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float': 'float 6s ease-in-out infinite',
        'border-glow': 'borderGlow 4s ease infinite',
        'pulse-glow': 'pulseGlow 4s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        borderGlow: {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 20px rgba(99, 102, 241, 0.5)' },
          '50%': { boxShadow: '0 0 40px rgba(168, 85, 247, 0.5)' },
        }
      }
    },
  },
  plugins: [],
}
