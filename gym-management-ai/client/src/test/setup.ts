import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// Every test starts from an empty document: React Testing Library only cleans
// up on its own when the test globals are on.
afterEach(() => {
  cleanup();
});
