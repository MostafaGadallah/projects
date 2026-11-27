/**
 * Utility functions for date manipulation and formatting in ISO-compliant format.
 */

export const getTodayISOString = (): string => {
  const today = new Date();
  return today.toISOString().split('T')[0];
};

export const formatDateDisplay = (dateString: string): string => {
  if (!dateString) return '';
  try {
    const todayStr = getTodayISOString();
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

    if (dateString === todayStr) return 'Today';
    if (dateString === yesterday) return 'Yesterday';

    const date = new Date(dateString.includes('T') ? dateString : `${dateString}T00:00:00`);
    if (isNaN(date.getTime())) return dateString;
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return dateString;
  }
};

export const formatMonthYearDisplay = (monthString: string): string => {
  // Expects YYYY-MM
  if (!monthString) return '';
  try {
    const [year, month] = monthString.split('-');
    const date = new Date(parseInt(year, 10), parseInt(month, 10) - 1, 1);
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  } catch {
    return monthString;
  }
};

export const getCurrentMonthKey = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
};

export const getPreviousMonthKey = (currentMonthKey: string = getCurrentMonthKey()): string => {
  const [yearStr, monthStr] = currentMonthKey.split('-');
  let year = parseInt(yearStr, 10);
  let month = parseInt(monthStr, 10) - 1;

  if (month === 0) {
    month = 12;
    year -= 1;
  }

  return `${year}-${String(month).padStart(2, '0')}`;
};

export const isDateInMonth = (dateString: string, monthKey: string): boolean => {
  if (!dateString || !monthKey) return true;
  return dateString.startsWith(monthKey);
};

export const isDateInPastDays = (dateString: string, days: number = 7): boolean => {
  if (!dateString) return false;
  try {
    const date = new Date(dateString.includes('T') ? dateString : `${dateString}T00:00:00`);
    const now = new Date();
    const diffTime = now.getTime() - date.getTime();
    const diffDays = diffTime / (1000 * 3600 * 24);
    return diffDays >= 0 && diffDays <= days;
  } catch {
    return false;
  }
};
