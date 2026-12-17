import { useState } from 'react';
import { Search, X } from 'lucide-react';
import { useDebounced } from '../lib/useDebounced';
import { useMemberSearch } from '../lib/directories';
import type { Member } from '../lib/types';
import { Input, cx } from './ui';

interface Props {
  value: Member | null;
  onChange: (member: Member | null) => void;
  placeholder?: string;
  id?: string;
}

/**
 * Type a name, email or phone and pick from the matches. The search runs
 * against the members endpoint, so it reaches past the first page of records.
 */
export function MemberPicker({ value, onChange, placeholder = 'Search members', id }: Props) {
  const [term, setTerm] = useState('');
  const search = useDebounced(term.trim());
  const { members, loading } = useMemberSearch(search);

  if (value) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-lg border border-surface-300 bg-surface-0 px-3 py-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-ink-900">{value.fullName}</p>
          <p className="truncate text-xs text-ink-500">{value.email}</p>
        </div>
        <button
          type="button"
          onClick={() => onChange(null)}
          className="flex size-11 shrink-0 items-center justify-center rounded-lg text-ink-500 hover:bg-surface-100"
          aria-label="Choose a different member"
        >
          <X aria-hidden className="size-4" />
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="relative">
        <Search
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400"
        />
        <Input
          id={id}
          type="search"
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          placeholder={placeholder}
          className="pl-9"
          autoComplete="off"
        />
      </div>

      {search.length > 0 ? (
        <div className="mt-2 max-h-56 overflow-y-auto rounded-lg border border-surface-200">
          {loading && members.length === 0 ? (
            <p className="px-3 py-3 text-sm text-ink-500">Searching</p>
          ) : members.length === 0 ? (
            <p className="px-3 py-3 text-sm text-ink-500">
              No member matches “{search}”. Check the spelling or search the email instead.
            </p>
          ) : (
            <ul className="divide-y divide-surface-200">
              {members.map((member) => (
                <li key={member.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(member);
                      setTerm('');
                    }}
                    className={cx(
                      'flex w-full min-h-11 flex-col items-start px-3 py-2 text-left hover:bg-surface-50'
                    )}
                  >
                    <span className="text-sm font-medium text-ink-900">{member.fullName}</span>
                    <span className="text-xs text-ink-500">
                      {member.email}
                      {member.plan ? ` · ${member.plan.name}` : ''}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
