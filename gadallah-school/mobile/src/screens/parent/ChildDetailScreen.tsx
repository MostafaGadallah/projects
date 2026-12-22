import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';

import { api } from '../../api/endpoints';
import { AppBar } from '../../components/AppBar';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card, KeyValue, SectionHeader } from '../../components/Card';
import { ListRow } from '../../components/ListRow';
import { Screen } from '../../components/Screen';
import { ErrorNotice, Loading } from '../../components/States';
import { useApi } from '../../lib/useApi';
import { spacing } from '../../theme';

export function ChildDetailScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const studentId: number = route.params.studentId;
  // Staff open this screen from the people list; the fees tab belongs to parents.
  const showFees = route.params?.showFees !== false;

  const child = useApi(() => api.students.get(studentId), [studentId]);
  const data = child.data;
  const current = data?.classes?.find((entry) => entry.status === 'active') ?? data?.classes?.[0];

  return (
    <Screen>
      <AppBar title={data?.full_name ?? route.params?.name ?? 'الطالب'} onBack={() => navigation.goBack()} />
      {child.error ? <ErrorNotice message={child.error} onRetry={child.reload} /> : null}
      {child.loading && !data ? <Loading /> : null}

      {data ? (
        <>
          <Card>
            <KeyValue label="كود الطالب" value={data.student_code} />
            <KeyValue label="الصف" value={data.grade_level ? `الصف ${data.grade_level}` : '-'} />
            <KeyValue label="الفصل" value={current?.name ?? 'مش متسجل'} strong />
            {current?.subjects ? <KeyValue label="المواد" value={current.subjects} /> : null}
          </Card>

          <View style={styles.actions}>
            <View style={styles.action}>
              <Button
                title="المواد"
                variant="secondary"
                onPress={() => navigation.navigate('ClassMaterials', { classId: current?.id })}
              />
            </View>
            {showFees ? (
              <View style={styles.action}>
                <Button
                  title="المصروفات"
                  variant="secondary"
                  onPress={() => navigation.navigate('ChildFees', { studentId: data.student_id, name: data.full_name })}
                />
              </View>
            ) : null}
          </View>

          <SectionHeader title="الحضور" />
          <Card>
            <ListRow
              title="غياب وتأخير"
              subtitle="بالمواد، والغياب اللي محسوب بس"
              onPress={() =>
                navigation.navigate('AttendanceHistory', { studentId: data.student_id, name: data.full_name })
              }
              last
            />
          </Card>

          {data.guardians?.length ? (
            <>
              <SectionHeader title="أولياء الأمر" />
              <Card>
                {data.guardians.map((guardian, index, all) => (
                  <ListRow
                    key={guardian.parent_id}
                    title={guardian.full_name}
                    subtitle={`${guardian.relationship}${guardian.is_primary_contact ? ' · ولي الأمر الأساسي' : ''}`}
                    meta={guardian.phone ?? guardian.email}
                    right={<Badge label={guardian.relationship} tone="neutral" />}
                    last={index === all.length - 1}
                  />
                ))}
              </Card>
            </>
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.lg },
  action: { flex: 1 }
});
