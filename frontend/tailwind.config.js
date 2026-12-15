/** TypeSmart design system — palette drawn from the reference scenes:
 *  forest greens, sky blue, sunset orange/peach, cream snow, sakura pink, maple amber. */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: { 900: '#0f1a2e', 800: '#16243d', 700: '#1f3354', 600: '#2b4470' },
        leaf: { 300: '#b9e3a1', 400: '#8fd07a', 500: '#5cb85c', 600: '#3f9b4f', 700: '#2c7a3f' },
        sky: { 200: '#cdeefe', 300: '#9fdcf8', 400: '#6cc5f0', 500: '#3aa8e0' },
        sun: { 300: '#ffd9a0', 400: '#ffbf6b', 500: '#ff9f4a', 600: '#f27d36' },
        sakura: { 200: '#ffe1ec', 300: '#ffc4d9', 400: '#ff9fc0', 500: '#f27aa6' },
        cream: { 50: '#fffaf1', 100: '#fff3de', 200: '#ffe8c4' },
        maple: { 400: '#f4a23c', 500: '#e8782a', 600: '#c9561e' },
        frost: { 100: '#f1f0ff', 200: '#dcd9fb', 300: '#bfbaf0' },
      },
      fontFamily: {
        display: ['"Baloo 2"', 'system-ui', 'sans-serif'],
        body: ['"Nunito"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 24px rgba(108,197,240,.45)',
        soft: '0 10px 30px rgba(15,26,46,.25)',
      },
    },
  },
  plugins: [],
}
