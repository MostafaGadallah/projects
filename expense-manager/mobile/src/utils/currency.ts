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
