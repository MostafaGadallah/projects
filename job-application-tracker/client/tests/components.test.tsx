import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Badge } from '../src/components/common/Badge';
import { Pagination } from '../src/components/common/Pagination';
import { Modal } from '../src/components/common/Modal';
import { EmptyState } from '../src/components/common/EmptyState';
import { LoadingSpinner } from '../src/components/common/LoadingSpinner';

const meta = (over: Partial<{ page: number; totalPages: number; total: number; hasPrevPage: boolean; hasNextPage: boolean }> = {}) => ({
  page: 2,
  limit: 10,
  total: 25,
  totalPages: 3,
  hasPrevPage: true,
  hasNextPage: true,
  ...over,
});

describe('Badge', () => {
  it('writes a two-word status as two words', () => {
    render(<Badge status="IN_PROGRESS" />);
    expect(screen.getByText('IN PROGRESS')).toBeTruthy();
  });

  it('keeps the status in the class for the stylesheet', () => {
    render(<Badge status="OFFER" />);
    expect(screen.getByText('OFFER').className).toBe('badge badge-OFFER');
  });
});

describe('Pagination', () => {
  it('stays out of the way when everything fits on one page', () => {
    const { container } = render(<Pagination meta={meta({ page: 1, totalPages: 1, hasPrevPage: false, hasNextPage: false })} onPageChange={() => {}} />);
    expect(container.firstChild).toBeNull();
  });

  it('says where the reader is', () => {
    render(<Pagination meta={meta()} onPageChange={() => {}} />);
    expect(screen.getByText(/Page/).textContent).toContain('2');
    expect(screen.getByText(/Page/).textContent).toContain('3');
    expect(screen.getByText(/Page/).textContent).toContain('25 total items');
  });

  it('asks for the neighbouring page', () => {
    const onPageChange = vi.fn();
    render(<Pagination meta={meta()} onPageChange={onPageChange} />);

    fireEvent.click(screen.getByRole('button', { name: /previous/i }));
    expect(onPageChange).toHaveBeenLastCalledWith(1);

    fireEvent.click(screen.getByRole('button', { name: /next/i }));
    expect(onPageChange).toHaveBeenLastCalledWith(3);
  });

  it('cannot be walked past either end', () => {
    const onPageChange = vi.fn();
    const { rerender } = render(<Pagination meta={meta({ page: 1, hasPrevPage: false })} onPageChange={onPageChange} />);
    expect((screen.getByRole('button', { name: /previous/i }) as HTMLButtonElement).disabled).toBe(true);

    rerender(<Pagination meta={meta({ page: 3, hasNextPage: false })} onPageChange={onPageChange} />);
    expect((screen.getByRole('button', { name: /next/i }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: /next/i }));
    expect(onPageChange).not.toHaveBeenCalled();
  });
});

describe('Modal', () => {
  it('renders nothing while it is closed', () => {
    render(<Modal isOpen={false} onClose={() => {}} title="New application"><p>body</p></Modal>);
    expect(screen.queryByText('New application')).toBeNull();
  });

  it('closes on Escape and on a click outside, but not on a click inside', () => {
    const onClose = vi.fn();
    render(<Modal isOpen onClose={onClose} title="New application"><p>body</p></Modal>);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText('body'));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText('New application').parentElement!.parentElement!.parentElement!);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('gives its close button a name a screen reader can read', () => {
    render(<Modal isOpen onClose={() => {}} title="New application"><p>body</p></Modal>);
    expect(screen.getByRole('button', { name: /close/i })).toBeTruthy();
  });

  it('stops the page scrolling behind it and gives the scroll back', () => {
    const { unmount } = render(<Modal isOpen onClose={() => {}} title="New application"><p>body</p></Modal>);
    expect(document.body.style.overflow).toBe('hidden');
    unmount();
    expect(document.body.style.overflow).toBe('unset');
  });
});

describe('EmptyState and LoadingSpinner', () => {
  it('says what is missing and offers the way out', () => {
    const onClick = vi.fn();
    render(<EmptyState title="No applications yet" description="Add the first one" action={{ label: 'Add application', onClick }} />);
    expect(screen.getByText('No applications yet')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Add application' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('says Loading by default', () => {
    render(<LoadingSpinner />);
    expect(screen.getByText('Loading...')).toBeTruthy();
  });
});
