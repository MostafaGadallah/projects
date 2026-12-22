import type { Session } from '../api/types';

export type SessionState = {
  label: string;
  tone: 'primary' | 'success' | 'warning' | 'danger' | 'neutral';
  open: boolean;
};

// One place that answers "where does this session stand" for the teacher's list
// and the home card, so the two never disagree.
export function sessionState(session: Session, now = new Date()): SessionState {
  if (session.check_out_at) return { label: 'سجل انصرافه', tone: 'success', open: false };
  if (session.check_in_at) {
    return {
      label: session.minutes_late ? `حضر متأخر ${session.minutes_late} دقيقة` : 'حضر',
      tone: session.minutes_late ? 'warning' : 'primary',
      open: false
    };
  }
  const opensAt = new Date(session.opens_at);
  const closesAt = new Date(session.closes_at);
  if (now > closesAt) return { label: 'فات', tone: 'danger', open: false };
  if (now < opensAt) return { label: 'لسه جاي', tone: 'neutral', open: false };
  return { label: 'مفتوح دلوقتي', tone: 'warning', open: true };
}
