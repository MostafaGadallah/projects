import React from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { AppText } from './AppText';
import { DEFAULT_CATEGORIES } from '../../constants/categories';
import { Category } from '../../types/category';
import { Ionicons } from '@expo/vector-icons';

interface CategorySelectorProps {
  selectedCategoryId: string;
  onSelectCategory: (categoryId: string) => void;
  error?: string;
  horizontal?: boolean;
}

export const CategorySelector: React.FC<CategorySelectorProps> = ({
  selectedCategoryId,
  onSelectCategory,
  error,
  horizontal = false,
}) => {
  const { theme } = useTheme();

  const renderCategoryItem = (cat: Category) => {
    const isSelected = selectedCategoryId === cat.id;

    return (
      <TouchableOpacity
        key={cat.id}
        style={[
          styles.item,
          {
            backgroundColor: isSelected
              ? theme.colors.primaryLight
              : theme.colors.surfaceVariant,
            borderColor: isSelected ? theme.colors.primary : 'transparent',
            borderRadius: theme.borderRadius.md,
          },
          horizontal && styles.horizontalItem,
        ]}
        activeOpacity={0.7}
        onPress={() => onSelectCategory(cat.id)}
        accessibilityRole="button"
        accessibilityLabel={`Select category ${cat.name}`}
        accessibilityState={{ selected: isSelected }}
      >
        <View style={[styles.iconCircle, { backgroundColor: cat.color }]}>
          <Ionicons name={cat.icon} size={20} color="#FFFFFF" />
        </View>
        <AppText
          variant="bodySecondary"
          numberOfLines={1}
          style={[
            styles.itemText,
            isSelected && { color: theme.colors.primaryText, fontWeight: '600' },
          ]}
        >
          {cat.name}
        </AppText>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.wrapper}>
      <AppText variant="label" style={styles.label}>
        Category
      </AppText>
      {horizontal ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.horizontalContainer}
        >
          {DEFAULT_CATEGORIES.map(renderCategoryItem)}
        </ScrollView>
      ) : (
        <View style={styles.gridContainer}>
          {DEFAULT_CATEGORIES.map(renderCategoryItem)}
        </View>
      )}
      {error && (
        <AppText variant="error" style={styles.errorText}>
          {error}
        </AppText>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 16,
    width: '100%',
  },
  label: {
    marginBottom: 8,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -4,
  },
  horizontalContainer: {
    paddingVertical: 4,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    margin: 4,
    borderWidth: 1.5,
    minWidth: '47%',
    flexGrow: 1,
  },
  horizontalItem: {
    minWidth: 140,
    marginRight: 8,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  itemText: {
    fontSize: 14,
    flex: 1,
  },
  errorText: {
    marginTop: 4,
  },
});
