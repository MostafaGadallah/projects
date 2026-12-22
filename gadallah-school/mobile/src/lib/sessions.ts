import type { Session } from '../api/types';
import type { Tone } from '../components/Badge';

export type SessionState = { label: string; tone: Tone; open: boolean };

// What the teacher sees on a session card. The server decides whether a
// check-in is allowed; this only describes the record that came back.
export function sessionState(session: Session, now = new Date()): SessionState {
  const opensAt = new Date(session.opens_at);
  const closesAt = new Date(session.closes_at);

  if (session.check_out_at) return { label: 'checked out', tone: 'success', open: false };
  if (session.check_in_at) {
    return { label: session.minutes_late ? `late ${session.minutes_late} min` : 'checked in', tone: session.minutes_late ? 'warning' : 'primary', open: false };
  }
  if (now > closesAt) return { label: 'missed', tone: 'danger', open: false };
  if (now < opensAt) return { label: 'upcoming', tone: 'neutral', open: false };
  return { label: 'open now', tone: 'warning', open: true };
}

export function isToday(session: Session) {
  const today = new Date();
  const date = new Date(session.opens_at);
  return (
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate()
  );
}
