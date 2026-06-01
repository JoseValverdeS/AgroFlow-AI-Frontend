import { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import type {
  AuthFieldName,
  AuthFormProps,
  FieldErrors,
} from '../types';

export function AuthForm<T extends Record<string, string | undefined>>({
  initialValues,
  onSubmit,
  loading = false,
  errorMessage = null,
  fields,
  submitLabel,
  validate,
  testID = 'auth-form',
}: AuthFormProps<T>) {
  const [values, setValues] = useState<T>(initialValues);
  const [errors, setErrors] = useState<FieldErrors<T>>({});
  const [touched, setTouched] = useState<Partial<Record<AuthFieldName<T>, boolean>>>({});

  const handleChange = useCallback(
    (name: AuthFieldName<T>, value: string) => {
      setValues((prev) => ({ ...prev, [name]: value }) as T);
      if (errors[name]) {
        setErrors((prev) => {
          const next = { ...prev };
          delete next[name];
          return next;
        });
      }
    },
    [errors],
  );

  const handleBlur = useCallback(
    (name: AuthFieldName<T>) => {
      setTouched((prev) => ({ ...prev, [name]: true }));
      if (validate) {
        const next = validate(values);
        if (next[name]) setErrors((prev) => ({ ...prev, [name]: next[name] }));
      }
    },
    [validate, values],
  );

  const handleSubmit = useCallback(() => {
    if (loading) return;
    const next = validate ? validate(values) : {};
    setErrors(next);
    setTouched(
      fields.reduce(
        (acc, f) => ({ ...acc, [f.name]: true }),
        {} as Partial<Record<AuthFieldName<T>, boolean>>,
      ),
    );
    if (Object.keys(next).length === 0) onSubmit(values);
  }, [fields, loading, onSubmit, validate, values]);

  return (
    <View testID={testID} style={styles.container}>
      {fields.map((f) => {
        const fieldError = touched[f.name] ? errors[f.name] : undefined;
        return (
          <View key={f.name} style={styles.field}>
            <Text style={styles.label}>{f.label}</Text>
            <Input
              testID={`${testID}-input-${f.name}`}
              value={values[f.name] ?? ''}
              onChangeText={(t) => handleChange(f.name, t)}
              onBlur={() => handleBlur(f.name)}
              placeholder={f.placeholder}
              secureTextEntry={f.secureTextEntry}
              keyboardType={f.keyboardType}
              autoCapitalize={f.autoCapitalize ?? 'none'}
              autoComplete={f.autoComplete}
              textContentType={f.textContentType}
              editable={!loading}
            />
            {fieldError ? (
              <Text testID={`${testID}-error-${f.name}`} style={styles.fieldError}>
                {fieldError}
              </Text>
            ) : null}
          </View>
        );
      })}

      {errorMessage ? (
        <Text testID={`${testID}-form-error`} style={styles.formError}>
          {errorMessage}
        </Text>
      ) : null}

      <View style={styles.submitRow}>
        <Button
          label={loading ? 'Procesando…' : submitLabel}
          onPress={handleSubmit}
          disabled={loading}
        />
        {loading ? (
          <ActivityIndicator
            testID={`${testID}-spinner`}
            style={styles.spinner}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  field: { gap: 4 },
  label: { fontSize: 13, fontWeight: '500', color: '#4A5450' },
  fieldError: { fontSize: 12, color: '#B5432A' },
  formError: { fontSize: 13, color: '#B5432A', marginTop: 4 },
  submitRow: { marginTop: 8 },
  spinner: { position: 'absolute', right: 12, top: 12 },
});
