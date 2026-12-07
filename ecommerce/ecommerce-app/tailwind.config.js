/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  // The storefront is styled with the hand-written design system in index.css.
  // Preflight would reset it, so only the utility classes are generated.
  corePlugins: { preflight: false },
  theme: { extend: {} },
  plugins: [],
};
