// Arabic counts a noun in four shapes, and the wrong one reads as broken
// Arabic ("2 صلاحية"). Every place that prints a number next to a noun asks
// this helper: 1 takes the singular, 2 the dual, 3-10 the plural, and 0 or 11
// and above go back to the singular.
export type PluralForms = {
  one: string; // 1
  two: string; // 2
  few: string; // 3 to 10
  many: string; // 0, and 11 upwards
};

export function plural(count: number, forms: PluralForms): string {
  const value = Math.abs(Math.trunc(count));
  const lastTwo = value % 100;
  if (value === 1) return forms.one;
  if (value === 2) return forms.two;
  if (lastTwo >= 3 && lastTwo <= 10) return forms.few;
  return forms.many;
}

export function withCount(count: number, forms: PluralForms): string {
  return `${count} ${plural(count, forms)}`;
}

export const PERMISSIONS: PluralForms = {
  one: 'صلاحية',
  two: 'صلاحيتان',
  few: 'صلاحيات',
  many: 'صلاحية'
};

export const REGISTRATIONS: PluralForms = {
  one: 'متسجل',
  two: 'متسجلان',
  few: 'متسجلين',
  many: 'متسجل'
};

export const ACCOUNTS: PluralForms = {
  one: 'حساب',
  two: 'حسابان',
  few: 'حسابات',
  many: 'حساب'
};
