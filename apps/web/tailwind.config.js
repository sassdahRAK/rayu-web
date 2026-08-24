/*
 * studio/styles/index.scss (vendored from bolt.diy) is statically imported by
 * app/studio/layout.tsx, so it is always compiled at build time even when the
 * studio feature is disabled (see app/studio/layout.tsx's notFound() gate,
 * which is a runtime check and cannot skip the static import). That SCSS calls
 * Tailwind's theme('colors.alpha....') function directly.
 *
 * Normally @unocss/postcss (registered in postcss.config.js only when
 * NEXT_PUBLIC_STUDIO_ENABLED=true) supplies bolt.diy's custom `alpha` color
 * palette from uno.config.ts. With the flag unset — the documented default,
 * see .env.example — that plugin is skipped, so Tailwind's own theme() lookup
 * has to resolve `colors.alpha.*` itself or the build fails outright. This
 * mirrors uno.config.ts's generateAlphaPalette() + BASE_COLORS exactly so the
 * values are identical either way.
 */
function generateAlphaPalette(hex) {
  return [1, 2, 3, 4, 5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].reduce((acc, opacity) => {
    const alpha = Math.round((opacity / 100) * 255).toString(16).padStart(2, '0');
    acc[opacity] = `${hex}${alpha}`;
    return acc;
  }, {});
}

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    '!./app/studio/**',
  ],
  theme: {
    extend: {
      colors: {
        // Same accent scale as uno.config.ts's BASE_COLORS.accent — index.scss
        // reads theme('colors.accent.600') directly, and 'accent' isn't a
        // Tailwind default color.
        accent: {
          50: '#F8F5FF',
          100: '#F0EBFF',
          200: '#E1D6FF',
          300: '#CEBEFF',
          400: '#B69EFF',
          500: '#9C7DFF',
          600: '#8A5FFF',
          700: '#7645E8',
          800: '#6234BB',
          900: '#502D93',
          950: '#2D1959',
        },
        alpha: {
          white: generateAlphaPalette('#FFFFFF'),
          gray: generateAlphaPalette('#171717'),
          red: generateAlphaPalette('#EF4444'),
          accent: generateAlphaPalette('#9C7DFF'),
        },
      },
    },
  },
  plugins: [],
};
