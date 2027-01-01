import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Activity } from 'lucide-react';
import { StatCard } from '../StatCard';
import { Modal } from '../Modal';

describe('StatCard', () => {
  it('shows the figure, its name and the note under it', () => {
    render(<StatCard title="Requests today" value={1234} subtitle="since midnight" icon={Activity} />);
    expect(screen.getByText('Requests today')).toBeTruthy();
    expect(screen.getByText('1234')).toBeTruthy();
    expect(screen.getByText('since midnight')).toBeTruthy();
  });

  it('leaves the note out when there is none', () => {
    const { container } = render(<StatCard title="Keys" value="3" icon={Activity} />);
    expect(screen.getByText('3')).toBeTruthy();
    expect(container.textContent).not.toContain('undefined');
  });

  it('takes the colour it was asked for', () => {
    const { container } = render(<StatCard title="Errors" value={5} icon={Activity} variant="rose" />);
    const swatch = container.querySelector('.card > div:last-child') as HTMLElement;
    expect(swatch.style.color).toBe('rgb(239, 68, 68)');
  });
});

describe('Modal', () => {
  it('renders nothing while it is closed', () => {
    render(<Modal isOpen={false} onClose={() => {}} title="New key"><p>body</p></Modal>);
    expect(screen.queryByText('New key')).toBeNull();
  });

  it('closes on Escape, on the overlay and on its named close button', () => {
    const onClose = vi.fn();
    const { container } = render(<Modal isOpen onClose={onClose} title="New key"><p>body</p></Modal>);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /close/i }));
    expect(onClose).toHaveBeenCalledTimes(2);

    fireEvent.click(container.querySelector('.modal-overlay') as HTMLElement);
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('does not close when the click lands inside it', () => {
    const onClose = vi.fn();
    render(<Modal isOpen onClose={onClose} title="New key"><p>body</p></Modal>);
    fireEvent.click(screen.getByText('body'));
    expect(onClose).not.toHaveBeenCalled();
  });
});
