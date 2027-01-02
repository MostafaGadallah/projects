import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { Badge, Button, Dialog, EmptyState, ErrorState, Pagination } from '../src/components/ui';
import { ConfirmDialog } from '../src/components/ConfirmDialog';
import { ToastProvider, useToast } from '../src/components/Toast';

describe('Button', () => {
  it('runs its handler and carries its variant', () => {
    const onClick = vi.fn();
    render(
      <Button variant="danger" onClick={onClick}>
        Cancel membership
      </Button>
    );

    const button = screen.getByRole('button', { name: 'Cancel membership' });
    expect(button.className).toContain('bg-danger-600');
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('cannot be pressed again while it is loading', () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Save member
      </Button>
    );

    const button = screen.getByRole('button', { name: 'Save member' }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('Badge', () => {
  it('keeps the tone it was given', () => {
    render(<Badge tone="danger">Overdue</Badge>);
    expect(screen.getByText('Overdue').className).toContain('text-danger-700');
  });

  it('falls back to the neutral tone', () => {
    render(<Badge>Draft</Badge>);
    expect(screen.getByText('Draft').className).toContain('text-ink-600');
  });
});

describe('Dialog', () => {
  it('closes on Escape and on a click outside the panel', () => {
    const onClose = vi.fn();
    const { container } = render(
      <Dialog open onClose={onClose} title="Add member">
        <p>Body</p>
      </Dialog>
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    const backdrop = container.firstElementChild as HTMLElement;
    fireEvent.mouseDown(backdrop);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('keeps the page still while it is open and gives it back on close', () => {
    const { rerender } = render(
      <Dialog open onClose={() => {}} title="Add member">
        <p>Body</p>
      </Dialog>
    );
    expect(document.body.style.overflow).toBe('hidden');

    rerender(
      <Dialog open={false} onClose={() => {}} title="Add member">
        <p>Body</p>
      </Dialog>
    );
    expect(document.body.style.overflow).toBe('');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('does not close when the panel itself is clicked', () => {
    const onClose = vi.fn();
    render(
      <Dialog open onClose={onClose} title="Add member">
        <p>Body</p>
      </Dialog>
    );

    fireEvent.mouseDown(screen.getByRole('dialog'));
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe('ConfirmDialog', () => {
  it('runs the confirmation and then closes', async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();

    render(
      <ConfirmDialog
        open
        onClose={onClose}
        onConfirm={onConfirm}
        title="Delete the plan?"
        confirmLabel="Delete plan"
        destructive
      />
    );

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Delete plan' }));
    });

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('holds the dialog open while the confirmation is still running', async () => {
    let finish: () => void = () => {};
    const onConfirm = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        })
    );
    const onClose = vi.fn();

    render(
      <ConfirmDialog open onClose={onClose} onConfirm={onConfirm} title="Delete the plan?" confirmLabel="Delete plan" />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Delete plan' }));

    const cancel = screen.getByRole('button', { name: 'Cancel' }) as HTMLButtonElement;
    expect(cancel.disabled).toBe(true);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();

    await act(async () => {
      finish();
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('Pagination', () => {
  it('offers only the direction that leads somewhere', () => {
    const onPage = vi.fn();
    render(<Pagination page={1} totalPages={3} total={45} onPage={onPage} />);

    expect(screen.getByText('Page 1 of 3 · 45 rows')).toBeInTheDocument();
    expect((screen.getByRole('button', { name: 'Previous page' }) as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(onPage).toHaveBeenCalledWith(2);
  });

  it('says one row in the singular and stops at the last page', () => {
    render(<Pagination page={1} totalPages={1} total={1} onPage={() => {}} />);
    expect(screen.getByText('Page 1 of 1 · 1 row')).toBeInTheDocument();
    expect((screen.getByRole('button', { name: 'Next page' }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('empty and error states', () => {
  it('offers the retry it was given', () => {
    const onRetry = vi.fn();
    render(<ErrorState message="The roster did not load" onRetry={onRetry} />);

    expect(screen.getByText('The roster did not load')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('shows the empty title and its description', () => {
    render(<EmptyState title="No members yet" description="Add the first member to start" />);
    expect(screen.getByText('No members yet')).toBeInTheDocument();
    expect(screen.getByText('Add the first member to start')).toBeInTheDocument();
  });
});

describe('toasts', () => {
  const Trigger = () => {
    const toast = useToast();
    return (
      <button type="button" onClick={() => toast.success('Member saved')}>
        Save
      </button>
    );
  };

  it('shows a message and dismisses it', () => {
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByText('Member saved')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByText('Member saved')).toBeNull();
  });

  it('keeps at most three on screen', () => {
    const Many = () => {
      const toast = useToast();
      return (
        <button
          type="button"
          onClick={() => {
            toast.success('one');
            toast.success('two');
            toast.success('three');
            toast.success('four');
          }}
        >
          Fire
        </button>
      );
    };

    render(
      <ToastProvider>
        <Many />
      </ToastProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Fire' }));
    expect(screen.queryByText('one')).toBeNull();
    expect(screen.getByText('four')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Dismiss' })).toHaveLength(3);
  });
});
