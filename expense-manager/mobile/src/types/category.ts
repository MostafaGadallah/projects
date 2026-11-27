import { ComponentProps } from 'react';
import { Ionicons } from '@expo/vector-icons';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export interface Category {
  id: string;
  name: string;
  icon: IconName;
  color: string;
  description?: string;
}
