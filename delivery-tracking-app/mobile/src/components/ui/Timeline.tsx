import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { StatusBadge } from './StatusBadge';

export interface TimelineItem {
  status: string;
  note?: string | null;
  timestamp: string;
}

interface TimelineProps {
  items: TimelineItem[];
  currentStatus: string;
}

export const Timeline: React.FC<TimelineProps> = ({ items }) => {
  if (!items || items.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>No status history recorded yet.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {items.map((item, index) => {
        const isLatest = index === 0;
        const isLast = index === items.length - 1;
        const formattedDate = new Date(item.timestamp).toLocaleString(undefined, {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        });

        return (
          <View key={index} style={styles.itemRow}>
            <View style={styles.leftColumn}>
              <View
                style={[
                  styles.nodeDot,
                  isLatest ? styles.activeDot : styles.inactiveDot,
                ]}
              />
              {!isLast && <View style={styles.connectingLine} />}
            </View>

            <View style={styles.rightColumn}>
              <View style={styles.itemHeader}>
                <StatusBadge status={item.status} size="small" />
                <Text style={styles.timeText}>{formattedDate}</Text>
              </View>

              {item.note ? <Text style={styles.noteText}>{item.note}</Text> : null}
            </View>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 8,
  },
  emptyContainer: {
    padding: 16,
    alignItems: 'center',
  },
  emptyText: {
    color: '#9CA3AF',
    fontSize: 14,
  },
  itemRow: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  leftColumn: {
    alignItems: 'center',
    marginRight: 12,
    width: 20,
  },
  nodeDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginTop: 2,
  },
  activeDot: {
    backgroundColor: '#2563EB',
    borderWidth: 3,
    borderColor: '#BFDBFE',
  },
  inactiveDot: {
    backgroundColor: '#9CA3AF',
  },
  connectingLine: {
    width: 2,
    flex: 1,
    backgroundColor: '#E5E7EB',
    marginTop: 4,
  },
  rightColumn: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timeText: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '500',
  },
  noteText: {
    fontSize: 13,
    color: '#374151',
    marginTop: 6,
    lineHeight: 18,
  },
});
