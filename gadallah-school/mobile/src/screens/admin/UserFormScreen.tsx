import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { api } from '../../api/endpoints';
import type { Scope } from '../../api/types';
import { AppBar } from '../../components/AppBar';
import { Button } from '../../components/Button';
import { Card, SectionHeader } from '../../components/Card';
import { Field } from '../../components/Field';
import { Screen } from '../../components/Screen';
import { ErrorNotice } from '../../components/States';
import { Select } from '../../components/Select';
import { notify } from '../../lib/dialogs';
import { messageOf, useApi } from '../../lib/useApi';
import { colors, font, spacing } from '../../theme';

export function UserFormScreen() {
  const navigation = useNavigation<any>();
  const roles = useApi(() => api.roles.list(), []);
  const classes = useApi(() => api.classes.list(), []);
  const students = useApi(() => api.students.list({ limit: 100 }), []);

  const [roleKey, setRoleKey] = useState<string | null>(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  const [studentCode, setStudentCode] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gradeLevel, setGradeLevel] = useState('');
  const [classId, setClassId] = useState<number | null>(null);

  const [employeeCode, setEmployeeCode] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [hiredOn, setHiredOn] = useState('');

  const [occupation, setOccupation] = useState('');
  const [relationship, setRelationship] = useState('father');
  const [childIds, setChildIds] = useState<number[]>([]);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();

  const role = useMemo(() => (roles.data ?? []).find((entry) => entry.key === roleKey), [roles.data, roleKey]);
  const scope: Scope | undefined = role?.scope;

  function toggleChild(id: number) {
    setChildIds((current) => (current.includes(id) ? current.filter((value) => value !== id) : [...current, id]));
  }

  async function submit() {
    setError(undefined);
    if (!roleKey) return setError('Choose the account type first.');
    if (!fullName.trim()) return setError('The full name is required.');
    if (!email.trim()) return setError('The email is required, it is how they sign in.');
    if (password.length < 8) return setError('The password needs at least 8 characters.');

    const payload: Record<string, unknown> = {
      role: roleKey,
      full_name: fullName.trim(),
      email: email.trim(),
      phone: phone.trim() || undefined,
      password
    };

    if (scope === 'self') {
      if (!studentCode.trim()) return setError('The student code is required for a student.');
      if (!dateOfBirth.trim()) return setError('The date of birth is required, for example 2010-05-14.');
      if (!gradeLevel.trim()) return setError('The grade is required, 1 to 12.');
      payload.student = {
        student_code: studentCode.trim(),
        date_of_birth: dateOfBirth.trim(),
        grade_level: Number(gradeLevel),
        class_id: classId ?? undefined
      };
    }

    if (scope === 'classes') {
      if (!employeeCode.trim()) return setError('The employee code is required for a teacher.');
      payload.teacher = {
        employee_code: employeeCode.trim(),
        specialization: specialization.trim() || undefined,
        hired_on: hiredOn.trim() || undefined
      };
    }

    if (scope === 'children') {
      if (childIds.length === 0) return setError('Link at least one child to the parent account.');
      payload.parent = {
        occupation: occupation.trim() || undefined,
        children: childIds.map((id) => ({ student_id: id, relationship: relationship.trim() || 'guardian' }))
      };
    }

    setBusy(true);
    try {
      const created = await api.users.create(payload);
      notify(`${created.user.full_name} added`, `Sign-in email: ${created.user.email}`);
      navigation.goBack();
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <AppBar title="Add an account" onBack={() => navigation.goBack()} />
      {error ? <ErrorNotice message={error} /> : null}

      <Card>
        <Select
          label="Account type"
          placeholder="Student, parent, teacher or admin"
          options={(roles.data ?? []).map((entry) => ({
            label: entry.name,
            value: entry.key,
            hint: entry.description ?? undefined
          }))}
          value={roleKey}
          onChange={setRoleKey}
        />
        <Field label="Full name" value={fullName} onChangeText={setFullName} placeholder="Adam Hany" />
        <Field
          label="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          placeholder="adam.hany@student.gadallah.school"
        />
        <Field label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="Optional" />
        <Field
          label="First password"
          value={password}
          onChangeText={setPassword}
          autoCapitalize="none"
          placeholder="At least 8 characters"
          helper="You hand this to them yourself. Nothing is emailed."
        />
      </Card>

      {scope === 'self' ? (
        <Card>
          <SectionHeader title="Student details" />
          <Field label="Student code" value={studentCode} onChangeText={setStudentCode} placeholder="G10A-014" />
          <Field label="Date of birth" value={dateOfBirth} onChangeText={setDateOfBirth} placeholder="2010-05-14" />
          <Field
            label="Grade"
            value={gradeLevel}
            onChangeText={setGradeLevel}
            keyboardType="number-pad"
            placeholder="10"
          />
          <Select
            label="Class"
            placeholder="Put them in a class"
            options={(classes.data ?? []).map((klass) => ({
              label: klass.name,
              value: klass.id,
              hint: `${klass.student_count} of ${klass.capacity} seats used`
            }))}
            value={classId}
            onChange={setClassId}
          />
        </Card>
      ) : null}

      {scope === 'classes' ? (
        <Card>
          <SectionHeader title="Teacher details" />
          <Field label="Employee code" value={employeeCode} onChangeText={setEmployeeCode} placeholder="T-021" />
          <Field label="Subject taught" value={specialization} onChangeText={setSpecialization} placeholder="Physics" />
          <Field label="Hired on" value={hiredOn} onChangeText={setHiredOn} placeholder="2024-09-01" />
        </Card>
      ) : null}

      {scope === 'children' ? (
        <Card>
          <SectionHeader title="Parent details" />
          <Field label="Occupation" value={occupation} onChangeText={setOccupation} placeholder="Optional" />
          <Field
            label="Relationship to the child"
            value={relationship}
            onChangeText={setRelationship}
            placeholder="father"
          />
          <Text style={styles.pickLabel}>Children</Text>
          {students.loading && !students.data ? <Text style={styles.hint}>Loading students...</Text> : null}
          {(students.data?.students ?? []).map((student) => {
            const picked = childIds.includes(student.student_id);
            return (
              <Pressable
                key={student.student_id}
                onPress={() => toggleChild(student.student_id)}
                style={({ pressed }) => [styles.pick, picked && styles.pickActive, pressed && styles.pressed]}
              >
                <View style={styles.pickBody}>
                  <Text style={styles.pickTitle}>{student.full_name}</Text>
                  <Text style={styles.pickHint}>
                    {student.student_code} - {student.class_name ?? 'no class'}
                  </Text>
                </View>
                <Text style={[styles.check, picked && styles.checkOn]}>{picked ? 'Selected' : 'Add'}</Text>
              </Pressable>
            );
          })}
        </Card>
      ) : null}

      <Button title="Create the account" onPress={submit} loading={busy} fullWidth />
    </Screen>
  );
}

const styles = StyleSheet.create({
  pickLabel: { fontSize: font.small, fontWeight: '600', color: colors.text, marginBottom: spacing.sm },
  hint: { fontSize: font.small, color: colors.textMuted, marginBottom: spacing.sm },
  pick: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm
  },
  pickActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  pressed: { opacity: 0.7 },
  pickBody: { flex: 1 },
  pickTitle: { fontSize: font.body, fontWeight: '600', color: colors.text },
  pickHint: { fontSize: font.small, color: colors.textMuted, marginTop: 2 },
  check: { fontSize: font.small, color: colors.textMuted, fontWeight: '700' },
  checkOn: { color: colors.primaryDark }
});
