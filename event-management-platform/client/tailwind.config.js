/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  // The pages that already carry hand-written CSS in index.css must keep it,
  // so preflight is off and only the utility classes are generated.
  corePlugins: { preflight: false },
  theme: { extend: {} },
  plugins: [],
};
