import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Button } from '../src/components/common/Button';
import { Badge, EventStatusBadge, TicketStatusBadge } from '../src/components/common/Badge';
import { Input } from '../src/components/common/Input';
import { ErrorAlert } from '../src/components/common/ErrorAlert';
import { Modal } from '../src/components/common/Modal';

describe('Button', () => {
  it('runs the handler and carries its variant', () => {
    const onClick = vi.fn();
    render(<Button variant="danger" onClick={onClick}>Cancel event</Button>);
    const button = screen.getByRole('button', { name: 'Cancel event' });
    expect(button.className).toContain('btn-danger');
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('cannot be pressed twice while it is loading', () => {
    const onClick = vi.fn();
    render(<Button isLoading onClick={onClick}>Publish</Button>);
    const button = screen.getByRole('button') as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('badges', () => {
  it('gives an event status a word and a colour', () => {
    render(<EventStatusBadge status="PUBLISHED" />);
    const badge = screen.getByText('Published');
    expect(badge.className).toContain('text-emerald-700');
  });

  it('says a used ticket is used', () => {
    render(<TicketStatusBadge status="USED" />);
    expect(screen.getByText('Checked-In / Used')).toBeTruthy();
  });

  it('falls back to the raw status it was given', () => {
    render(<EventStatusBadge status="ARCHIVED" />);
    expect(screen.getByText('ARCHIVED')).toBeTruthy();
  });

  it('keeps the size it was asked for', () => {
    render(<Badge size="md">Two</Badge>);
    expect(screen.getByText('Two').className).toContain('px-2.5');
  });
});

describe('Input', () => {
  it('names its field, so the label can be clicked', () => {
    render(<Input label="Event title" />);
    const input = screen.getByLabelText('Event title') as HTMLInputElement;
    expect(input.id).toBe('event-title');
    expect(document.querySelector('label[for="event-title"]')).toBeTruthy();
  });

  it('shows the error instead of the hint', () => {
    const { rerender } = render(<Input label="Capacity" helperText="Up to the hall size" />);
    expect(screen.getByText('Up to the hall size')).toBeTruthy();
    rerender(<Input label="Capacity" helperText="Up to the hall size" error="Capacity must be a number" />);
    expect(screen.getByText('Capacity must be a number')).toBeTruthy();
    expect(screen.queryByText('Up to the hall size')).toBeNull();
  });
});

describe('ErrorAlert', () => {
  it('reads out the problem', () => {
    render(<ErrorAlert message="This event is already full" />);
    expect(screen.getByText('Error')).toBeTruthy();
    expect(screen.getByText('This event is already full')).toBeTruthy();
  });
});

describe('Modal', () => {
  it('renders nothing while it is closed', () => {
    render(<Modal isOpen={false} onClose={() => {}} title="Delete event"><p>body</p></Modal>);
    expect(screen.queryByText('Delete event')).toBeNull();
  });

  it('closes on Escape, on the backdrop and on its named close button', () => {
    const onClose = vi.fn();
    const { container } = render(<Modal isOpen onClose={onClose} title="Delete event"><p>body</p></Modal>);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /close/i }));
    expect(onClose).toHaveBeenCalledTimes(2);

    fireEvent.click(container.firstElementChild as HTMLElement);
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('does not close on a click inside it', () => {
    const onClose = vi.fn();
    render(<Modal isOpen onClose={onClose} title="Delete event"><p>body</p></Modal>);
    fireEvent.click(screen.getByText('body'));
    expect(onClose).not.toHaveBeenCalled();
  });
});
