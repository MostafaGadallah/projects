let activeCurrencySymbol: string = '$';

export const setGlobalCurrencySymbol = (symbol: string) => {
  if (symbol && symbol.trim().length > 0) {
    activeCurrencySymbol = symbol.trim();
  }
};

export const getGlobalCurrencySymbol = (): string => {
  return activeCurrencySymbol;
};

/**
 * Formats a numeric amount to standard currency representation (e.g. $1,234.56 or EGP 1,234.56).
 * Safely handles invalid inputs and prevents floating-point formatting glitches.
 */
export const formatCurrency = (amount: number, currencySymbol: string = activeCurrencySymbol): string => {
  const isCode = currencySymbol.length > 1; // e.g. EGP vs $

  if (isNaN(amount) || amount === null || amount === undefined) {
    // Same spacing as a real amount, so the fallback does not read "EGP0.00".
    return isCode ? `${currencySymbol} 0.00` : `${currencySymbol}0.00`;
  }

  const absAmount = Math.abs(amount);
  const formatted = absAmount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const sign = amount < 0 ? '-' : '';
  const formattedString = isCode ? `${currencySymbol} ${formatted}` : `${currencySymbol}${formatted}`;

  return `${sign}${formattedString}`;
};

/**
 * Parses a typed amount into a number rounded to two decimals, or 0 when it
 * holds no number. Accepts both "1,234.56" and "1.234,56": when both
 * separators appear the right-most one is the decimal point, and a lone comma
 * followed by exactly three digits is read as a thousands separator.
 */
export const parseAmountInput = (input: string): number => {
  if (!input) return 0;

  const cleaned = input.replace(/[^0-9.,-]/g, '');
  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');
  let normalized: string;

  if (lastComma !== -1 && lastDot !== -1) {
    const decimalSeparator = lastComma > lastDot ? ',' : '.';
    const thousandsSeparator = decimalSeparator === ',' ? '.' : ',';
    normalized = cleaned.split(thousandsSeparator).join('');
    if (decimalSeparator === ',') {
      normalized = normalized.replace(',', '.');
    }
  } else if (lastComma !== -1) {
    const decimals = cleaned.length - lastComma - 1;
    const isThousands = decimals === 3 && cleaned.indexOf(',') === lastComma;
    normalized = isThousands ? cleaned.split(',').join('') : cleaned.replace(',', '.');
  } else {
    normalized = cleaned;
  }

  const parsed = parseFloat(normalized);
  return isNaN(parsed) ? 0 : Math.round(parsed * 100) / 100;
};
