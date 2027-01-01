import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Alert } from '../Alert';
import { ConfirmModal } from '../ConfirmModal';
import { Spinner } from '../Spinner';

describe('Alert', () => {
  it('reads out the message', () => {
    render(<Alert type="error" message="Those credentials do not match" />);
    expect(screen.getByText('Those credentials do not match')).toBeTruthy();
  });

  it('offers a dismiss button only when there is something to dismiss to', () => {
    const { rerender } = render(<Alert message="Saved" type="success" />);
    expect(screen.queryByRole('button')).toBeNull();

    const onClose = vi.fn();
    rerender(<Alert message="Saved" type="success" onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: /dismiss/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('ConfirmModal', () => {
  it('renders nothing while it is closed', () => {
    render(<ConfirmModal isOpen={false} title="Delete course" message="This cannot be undone" onConfirm={() => {}} onCancel={() => {}} />);
    expect(screen.queryByText('Delete course')).toBeNull();
  });

  it('asks the question and runs the answer', () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(<ConfirmModal isOpen title="Delete course" message="This cannot be undone" confirmText="Delete" onConfirm={onConfirm} onCancel={onCancel} />);

    expect(screen.getByText('This cannot be undone')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('closes on Escape like every other dialog in the app', () => {
    const onCancel = vi.fn();
    render(<ConfirmModal isOpen title="Delete course" message="This cannot be undone" onConfirm={() => {}} onCancel={onCancel} />);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('does not let the question be answered twice while it is working', () => {
    const onConfirm = vi.fn();
    render(<ConfirmModal isOpen title="Delete course" message="This cannot be undone" isLoading onConfirm={onConfirm} onCancel={() => {}} />);
    const confirm = screen.getByRole('button', { name: /processing/i }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    fireEvent.click(confirm);
    expect(onConfirm).not.toHaveBeenCalled();
  });
});

describe('Spinner', () => {
  it('shows the label it was given', () => {
    render(<Spinner label="Loading your courses" />);
    expect(screen.getByText('Loading your courses')).toBeTruthy();
  });
});
