/** Tailwind CSS v3 preset — in tailwind.config: presets: [require('./tokens/tailwind.preset.cjs')] */
module.exports = {
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#1B2E45', 900: '#111E2E', 700: '#26405F', 100: '#E3E8EF' },
        lobster: { DEFAULT: '#C8452D', 600: '#A83A24', 300: '#F0A08C', 100: '#F8E1DA' },
        coral: '#D9533A',
        cream: '#F6F1E7',
        sand: '#E2D9C6',
        charcoal: '#161616',
        slate: { DEFAULT: '#4A5560' },
        muted: '#5E6670',
        success: '#2F7D4F',
        warning: '#B7791F',
        danger: '#B3261E',
      },
      fontFamily: {
        display: ['var(--font-fraunces)', 'Georgia', 'serif'],
        sans: ['var(--font-archivo)', 'system-ui', 'sans-serif'],
      },
      borderRadius: { tag: '4px', card: '10px', panel: '20px' },
      boxShadow: { card: '0 1px 2px rgb(22 22 22 / 0.06), 0 4px 16px rgb(27 46 69 / 0.08)' },
    },
  },
};
