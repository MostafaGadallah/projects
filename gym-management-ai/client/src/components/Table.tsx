import type { ReactNode } from 'react';
import { cx } from './ui';

/** Desktop table. Below md the same data is rendered as cards instead. */
export function DataTable({ columns, children }: { columns: string[]; children: ReactNode }) {
  return (
    <div className="hidden overflow-x-auto md:block">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={column}
                scope="col"
                className="border-b border-surface-200 bg-surface-50 px-4 py-2.5 text-xs font-semibold tracking-wide text-ink-500 uppercase"
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-surface-200">{children}</tbody>
      </table>
    </div>
  );
}

export function Tr({
  children,
  onClick,
  className,
}: {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <tr
      onClick={onClick}
      className={cx(
        onClick && 'cursor-pointer hover:bg-surface-50',
        'transition-colors',
        className
      )}
    >
      {children}
    </tr>
  );
}

export function Td({
  children,
  className,
  align = 'left',
}: {
  children: ReactNode;
  className?: string;
  align?: 'left' | 'right';
}) {
  return (
    <td
      className={cx(
        'px-4 py-3 align-middle text-ink-700',
        align === 'right' && 'text-right',
        className
      )}
    >
      {children}
    </td>
  );
}

/** The mobile form of the same rows: one card per record. */
export function MobileCards({ children }: { children: ReactNode }) {
  return <ul className="divide-y divide-surface-200 md:hidden">{children}</ul>;
}

export function MobileCard({
  children,
  onClick,
}: {
  children: ReactNode;
  onClick?: () => void;
}) {
  if (!onClick) {
    return <li className="px-4 py-3">{children}</li>;
  }

  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className="flex w-full flex-col items-stretch gap-1 px-4 py-3 text-left hover:bg-surface-50"
      >
        {children}
      </button>
    </li>
  );
}
