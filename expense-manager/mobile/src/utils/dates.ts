/**
 * Utility functions for date manipulation and formatting in ISO-compliant format.
 */

/**
 * The calendar date of a Date in the device's own timezone, as YYYY-MM-DD.
 *
 * toISOString() reports the UTC date, which is the day before for anyone east
 * of Greenwich between midnight and their UTC offset: an expense added at 00:30
 * in Cairo was filed under yesterday, and on the first of a month under the
 * previous month.
 */
export const toISODate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const getTodayISOString = (): string => toISODate(new Date());

export const formatDateDisplay = (dateString: string): string => {
  if (!dateString) return '';
  try {
    const todayStr = getTodayISOString();
    const yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterday = toISODate(yesterdayDate);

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
