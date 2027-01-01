import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { CodeBlock } from '../CodeBlock';

const originalClipboard = navigator.clipboard;

afterEach(() => {
  Object.defineProperty(navigator, 'clipboard', { value: originalClipboard, configurable: true });
});

describe('CodeBlock', () => {
  it('shows the code it was given', () => {
    render(<CodeBlock code="curl -H 'x-api-key: k' https://api.example/v1" />);
    expect(screen.getByText(/x-api-key/)).toBeTruthy();
  });

  it('copies the code and says so', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

    render(<CodeBlock code="GET /v1/usage" />);
    fireEvent.click(screen.getByRole('button', { name: /copy/i }));

    expect(writeText).toHaveBeenCalledWith('GET /v1/usage');
    await waitFor(() => expect(screen.getByRole('button', { name: /copied/i })).toBeTruthy());
  });

  it('does not say Copied when the clipboard refuses', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

    render(<CodeBlock code="GET /v1/usage" />);
    fireEvent.click(screen.getByRole('button', { name: /copy/i }));

    await waitFor(() => expect(writeText).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: /copied/i })).toBeNull();
    expect(screen.getByRole('button', { name: /copy/i })).toBeTruthy();
  });

  it('does not claim to have copied when the browser has no clipboard', async () => {
    // Copying from a page served over plain HTTP: navigator.clipboard is not
    // there at all, and the button used to throw and say nothing.
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });

    render(<CodeBlock code="GET /v1/usage" />);
    fireEvent.click(screen.getByRole('button', { name: /copy/i }));

    await waitFor(() => expect(screen.getByRole('button', { name: /copy/i })).toBeTruthy());
    expect(screen.queryByRole('button', { name: /copied/i })).toBeNull();
  });
});
