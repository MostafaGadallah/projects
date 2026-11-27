import { Category } from '../types/category';

export const DEFAULT_CATEGORIES: Category[] = [
  {
    id: 'food',
    name: 'Food & Dining',
    icon: 'restaurant-outline',
    color: '#FF6B6B',
    description: 'Groceries, restaurants, fast food, coffee',
  },
  {
    id: 'transport',
    name: 'Transport',
    icon: 'car-outline',
    color: '#4D96FF',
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
    color: '#FF9F43',
    description: 'Electricity, water, internet, phone subscriptions',
  },
  {
    id: 'education',
    name: 'Education',
    icon: 'book-outline',
    color: '#2EC4B6',
    description: 'Courses, books, tuition, certifications',
  },
  {
    id: 'health',
    name: 'Health & Fitness',
    icon: 'fitness-outline',
    color: '#EE5253',
    description: 'Medical, pharmacy, gym, wellness',
  },
  {
    id: 'entertainment',
    name: 'Entertainment',
    icon: 'film-outline',
    color: '#10AC84',
    description: 'Movies, games, streaming, events',
  },
  {
    id: 'other',
    name: 'Other',
    icon: 'ellipsis-horizontal-circle-outline',
    color: '#8395A7',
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
      color: '#8395A7',
    }
  );
};
