/** OUR PEOPLE design tokens (shared with admin-frontend). */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#0B3D91', 50: '#F2F7FF', 100: '#E3EDFC', 200: '#C3D6F5', 700: '#0A3580', 800: '#082B69', 900: '#061F4D' },
        royal: '#1E5AA8',
        sky: '#F2F7FF',
        ink: '#0A2540',
        muted: '#5A6C7D',
        care: { red: '#E53935', orange: '#FF8F00', green: '#43A047', lime: '#8BC34A', gold: '#FFC72C' },
      },
      fontSize: {
        // Senior-friendly scale (root is 112.5%, so 1rem = 18px)
        xs: ['0.875rem', { lineHeight: '1.4' }],   // ~15.75px — badges, meta only
        sm: ['1rem', { lineHeight: '1.5' }],       // 18px — nav, buttons, secondary text
        '5xl': ['48px', { lineHeight: '1.1' }],    // cap hero headings at 48px
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Arial', 'sans-serif'],
      },
      borderRadius: { card: '20px' },
      boxShadow: {
        soft: '0 10px 30px -12px rgba(11, 61, 145, 0.18)',
        card: '0 24px 60px -24px rgba(11, 61, 145, 0.28)',
        glow: '0 0 0 4px rgba(30, 90, 168, 0.15)',
      },
      maxWidth: { content: '76rem' },
      keyframes: {
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-10px)' } },
      },
      animation: { float: 'float 6s ease-in-out infinite' },
    },
  },
  plugins: [],
};
