import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Badge } from '../Badge';
import { EmptyState } from '../EmptyState';
import { ErrorMessage } from '../ErrorMessage';
import { LoadingSpinner } from '../LoadingSpinner';

describe('Badge', () => {
  it('writes the status as a lower-case class and as the label', () => {
    render(<Badge status="DELIVERED" />);
    const badge = screen.getByText('DELIVERED');
    expect(badge.className).toBe('badge badge-delivered');
  });

  it('lets the caller replace the label', () => {
    render(<Badge status="ADMIN">Staff</Badge>);
    expect(screen.getByText('Staff').className).toBe('badge badge-admin');
  });
});

describe('EmptyState', () => {
  it('shows the title and the description', () => {
    render(<EmptyState title="No orders yet" description="Your orders will appear here." />);
    expect(screen.getByText('No orders yet')).toBeTruthy();
    expect(screen.getByText('Your orders will appear here.')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('only shows an action when it has both a label and a handler', () => {
    const { rerender } = render(<EmptyState title="Empty" description="Nothing here" actionLabel="Shop" />);
    expect(screen.queryByRole('button')).toBeNull();

    const onAction = vi.fn();
    rerender(<EmptyState title="Empty" description="Nothing here" actionLabel="Shop" onAction={onAction} />);
    fireEvent.click(screen.getByRole('button', { name: 'Shop' }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('draws a border the browser can actually render', () => {
    // "1px border var(--color-border)" is not a border: the keyword in the
    // width slot makes the whole declaration invalid, so the panel had none.
    const { container } = render(<EmptyState title="Empty" description="Nothing here" />);
    const panel = container.firstElementChild as HTMLElement;
    expect(panel.style.border).toContain('solid');
    expect(panel.style.border).not.toContain('border var');
  });
});

describe('ErrorMessage', () => {
  it('falls back to a generic title and shows the message', () => {
    render(<ErrorMessage message="Could not load products" />);
    expect(screen.getByText('An error occurred')).toBeTruthy();
    expect(screen.getByText('Could not load products')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('offers a retry only when there is something to retry', () => {
    const onRetry = vi.fn();
    render(<ErrorMessage title="Checkout failed" message="Card declined" onRetry={onRetry} />);
    fireEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe('LoadingSpinner', () => {
  it('says Loading by default', () => {
    render(<LoadingSpinner />);
    expect(screen.getByText('Loading...')).toBeTruthy();
  });

  it('takes the message it is given', () => {
    render(<LoadingSpinner message="Saving your order" />);
    expect(screen.getByText('Saving your order')).toBeTruthy();
  });
});
