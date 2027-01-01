import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Button } from '../Button';

describe('Button', () => {
  it('runs the handler when it is pressed', () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Publish</Button>);
    fireEvent.click(screen.getByRole('button', { name: 'Publish' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('is disabled while it is loading, so a post cannot be sent twice', () => {
    const onClick = vi.fn();
    render(
      <Button isLoading onClick={onClick}>
        Publish
      </Button>
    );
    const button = screen.getByRole('button') as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('stays disabled when the caller disables it', () => {
    render(<Button disabled>Save</Button>);
    expect((screen.getByRole('button') as HTMLButtonElement).disabled).toBe(true);
  });

  it('carries the variant the caller asked for', () => {
    render(<Button variant="danger">Delete</Button>);
    expect(screen.getByRole('button').className).toContain('bg-red-600');
  });

  it('keeps a className the caller passes', () => {
    render(<Button className="w-full">Follow</Button>);
    expect(screen.getByRole('button').className).toContain('w-full');
  });
});
