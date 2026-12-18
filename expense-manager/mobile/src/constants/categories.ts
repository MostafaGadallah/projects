import { Category } from '../types/category';

export const DEFAULT_CATEGORIES: Category[] = [
  {
    id: 'food',
    name: 'Food & Dining',
    icon: 'restaurant-outline',
    color: '#E03131',
    description: 'Groceries, restaurants, fast food, coffee',
  },
  {
    id: 'transport',
    name: 'Transport',
    icon: 'car-outline',
    color: '#2F6FE0',
    description: 'Fuel, public transit, rideshare, parking',
  },
  {
    id: 'shopping',
    name: 'Shopping',
    icon: 'bag-handle-outline',
    color: '#9B51E0',
    description: 'Clothing, electronics, household items',
  },
  {
    id: 'bills',
    name: 'Bills & Utilities',
    icon: 'receipt-outline',
    color: '#B25900',
    description: 'Electricity, water, internet, phone subscriptions',
  },
  {
    id: 'education',
    name: 'Education',
    icon: 'book-outline',
    color: '#0B7A70',
    description: 'Courses, books, tuition, certifications',
  },
  {
    id: 'health',
    name: 'Health & Fitness',
    icon: 'fitness-outline',
    color: '#D93A3B',
    description: 'Medical, pharmacy, gym, wellness',
  },
  {
    id: 'entertainment',
    name: 'Entertainment',
    icon: 'film-outline',
    color: '#087A5E',
    description: 'Movies, games, streaming, events',
  },
  {
    id: 'other',
    name: 'Other',
    icon: 'ellipsis-horizontal-circle-outline',
    color: '#5F6F80',
    description: 'Miscellaneous expenses',
  },
];

export const CATEGORY_MAP: Record<string, Category> = DEFAULT_CATEGORIES.reduce(
  (acc, cat) => {
    acc[cat.id] = cat;
    return acc;
  },
  {} as Record<string, Category>
);

export const getCategoryById = (id: string): Category => {
  return (
    CATEGORY_MAP[id] || {
      id: 'other',
      name: 'Other',
      icon: 'ellipsis-horizontal-circle-outline',
      color: '#5F6F80',
    }
  );
};
