import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Avatar } from '../Avatar';

describe('Avatar', () => {
  it('shows the first letter of a one-word name', () => {
    render(<Avatar name="mostafa" />);
    expect(screen.getByText('M')).toBeTruthy();
  });

  it('shows the initials of the first two words', () => {
    render(<Avatar name="Mostafa Gadallah" />);
    expect(screen.getByText('MG')).toBeTruthy();
  });

  it('asks for a name instead of rendering nothing', () => {
    render(<Avatar name="" />);
    expect(screen.getByText('?')).toBeTruthy();
  });

  it('falls back to the initials when the picture fails to load', () => {
    render(<Avatar name="Mostafa Gadallah" src="https://cdn.example/broken.jpg" />);
    const image = screen.getByRole('img', { name: 'Mostafa Gadallah' });
    fireEvent.error(image);
    expect(screen.getByText('MG')).toBeTruthy();
  });

  it('keeps the picture while it loads', () => {
    render(<Avatar name="Mostafa Gadallah" src="https://cdn.example/ok.jpg" />);
    const image = screen.getByRole('img') as HTMLImageElement;
    expect(image.src).toBe('https://cdn.example/ok.jpg');
  });
});
