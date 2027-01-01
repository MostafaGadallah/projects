import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Modal } from '../Modal';

describe('Modal', () => {
  it('renders nothing while it is closed', () => {
    render(
      <Modal isOpen={false} onClose={() => {}} title="Delete product">
        <p>body</p>
      </Modal>
    );
    expect(screen.queryByText('Delete product')).toBeNull();
  });

  it('shows its title and its content when open', () => {
    render(
      <Modal isOpen onClose={() => {}} title="Delete product">
        <p>This cannot be undone.</p>
      </Modal>
    );
    expect(screen.getByText('Delete product')).toBeTruthy();
    expect(screen.getByText('This cannot be undone.')).toBeTruthy();
  });

  it('closes on Escape, on the backdrop and on the close button', () => {
    const onClose = vi.fn();
    const { container } = render(
      <Modal isOpen onClose={onClose} title="Delete product">
        <p>body</p>
      </Modal>
    );

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(2);

    fireEvent.click(container.querySelector('.modal-backdrop') as HTMLElement);
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('does not close when the click lands inside the dialog', () => {
    const onClose = vi.fn();
    render(
      <Modal isOpen onClose={onClose} title="Delete product">
        <p>body</p>
      </Modal>
    );
    fireEvent.click(screen.getByText('body'));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('stops the page scrolling behind it and gives the scroll back', () => {
    const { unmount } = render(
      <Modal isOpen onClose={() => {}} title="Delete product">
        <p>body</p>
      </Modal>
    );
    expect(document.body.style.overflow).toBe('hidden');
    unmount();
    expect(document.body.style.overflow).toBe('auto');
  });
});
