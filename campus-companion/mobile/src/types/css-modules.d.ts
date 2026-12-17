// A `.module.css` import in a web-only component (animated-icon.web.tsx) had no
// type declaration, so a fresh clone failed `npx tsc --noEmit` with TS2307 until
// Expo generated its own declarations on first start. This is that declaration,
// checked in.
declare module '*.module.css' {
  const classes: { readonly [key: string]: string };
  export default classes;
}
