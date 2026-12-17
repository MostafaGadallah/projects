export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-EG', {
    style: 'currency',
    currency: 'EGP',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

/** Human order reference. The UUID stays the key; this is what a person reads out. */
export const formatOrderNumber = (id: string): string => {
  const compact = id.replace(/-/g, '').slice(0, 6).toUpperCase();
  return `APX-${compact}`;
};

export const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};
