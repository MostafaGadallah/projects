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
  if (isNaN(amount) || amount === null || amount === undefined) {
    return `${currencySymbol}0.00`;
  }
  
  const absAmount = Math.abs(amount);
  const formatted = absAmount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const sign = amount < 0 ? '-' : '';
  const isCode = currencySymbol.length > 1; // e.g. EGP vs $
  const formattedString = isCode ? `${currencySymbol} ${formatted}` : `${currencySymbol}${formatted}`;

  return `${sign}${formattedString}`;
};

/**
 * Parses a string input into a valid clean number or 0.
 */
export const parseAmountInput = (input: string): number => {
  if (!input) return 0;
  // Replace commas or non-numeric except dot
  const cleanInput = input.replace(/,/g, '.').replace(/[^0-9.]/g, '');
  const parsed = parseFloat(cleanInput);
  return isNaN(parsed) ? 0 : Math.round(parsed * 100) / 100;
};
