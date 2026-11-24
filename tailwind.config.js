export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // theme tokens (see src/index.css) — old names kept so existing classes keep working
        ivory: 'var(--bg)', sand: 'var(--card)', ink: 'var(--ink)', gold: 'var(--terra)', wine: 'var(--terra)', line: 'var(--line)',
        terra: 'var(--terra)', indigo: 'var(--indigo)', mus: 'var(--mus)', card: 'var(--card)', muted: 'var(--muted)',
      },
      fontFamily: { serif: ['"Cormorant Garamond"', 'Georgia', 'serif'], sans: ['Jost', 'system-ui', 'sans-serif'] },
    },
  },
}
