/**
 * Extracts initials from a user's full name.
 * Example: "Alex Johnson" -> "AJ"
 */
export function getInitials(name: string): string {
  const trimmed = (name ?? '').trim();
  if (!trimmed) return '?';
  const parts = trimmed.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Formats a ISO date string to a human-readable string.
 * Example: "2026-09-20T10:00:00Z" -> "Sep 20, 2026"
 */
export function formatDate(dateString: string): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return dateString;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

/**
 * Calculates days remaining from today until a target date string.
 */
export function getDaysRemaining(dateString: string): { text: string; isOverdue: boolean } {
  // An empty or unparseable date used to fall through every branch and render
  // "NaN days left", and the dashboard counted it as a task that is due soon.
  const targetDate = new Date(dateString);
  if (!dateString || Number.isNaN(targetDate.getTime())) {
    return { text: '', isOverdue: false };
  }

  const now = new Date();
  
  // Clear time portion for date-only comparison
  targetDate.setHours(0, 0, 0, 0);
  now.setHours(0, 0, 0, 0);

  const diffTime = targetDate.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return { text: `${Math.abs(diffDays)}d overdue`, isOverdue: true };
  } else if (diffDays === 0) {
    return { text: 'Due today', isOverdue: false };
  } else if (diffDays === 1) {
    return { text: 'Due tomorrow', isOverdue: false };
  } else {
    return { text: `${diffDays} days left`, isOverdue: false };
  }
}
