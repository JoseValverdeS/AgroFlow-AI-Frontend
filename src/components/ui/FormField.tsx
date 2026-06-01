import type { ReactNode } from 'react';
import { Text, TextInput, View, type TextInputProps } from 'react-native';
import { useThemedStyles } from '@/hooks/useThemedStyles';
import { textStyle } from '@/theme';
import type { Theme } from '@/types/theme';

export interface FormFieldProps extends Omit<TextInputProps, 'style'> {
  label: string;
  /** Texto debajo en gris (helper) o rojo (error). */
  helper?: string;
  error?: string;
  /** Texto a la derecha de la etiqueta para mostrar la unidad. Ej: "m", "kg". */
  unit?: string;
  /** Render custom (ej: select). Reemplaza al TextInput. */
  children?: ReactNode;
}

/**
 * Campo de formulario etiquetado que sigue el theme. Soporta:
 *  - input de texto (default)
 *  - render custom (children) para selectores, switches, etc.
 *  - estado de error con borde rojo y texto debajo
 */
export function FormField({
  label,
  helper,
  error,
  unit,
  children,
  ...textInputProps
}: FormFieldProps) {
  const { styles, theme } = useThemedStyles(makeStyles);

  const messageColor = error ? theme.colors.status.danger.base : theme.colors.text.tertiary;
  const message = error ?? helper;
  const borderColor = error ? theme.colors.status.danger.base : theme.colors.border.subtle;

  return (
    <View style={styles.wrap}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>{label}</Text>
        {unit ? <Text style={styles.unit}>{unit}</Text> : null}
      </View>
      {children ? (
        children
      ) : (
        <TextInput
          {...textInputProps}
          placeholderTextColor={theme.colors.text.tertiary}
          style={[styles.input, { borderColor }]}
        />
      )}
      {message ? <Text style={[styles.message, { color: messageColor }]}>{message}</Text> : null}
    </View>
  );
}

const makeStyles = (t: Theme) => ({
  wrap: { gap: t.spacing.space1 },
  labelRow: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'baseline' as const,
  },
  label: {
    ...textStyle(t.typography.footnote),
    color: t.colors.text.secondary,
    fontWeight: '600' as const,
  },
  unit: {
    ...textStyle(t.typography.footnote),
    color: t.colors.text.tertiary,
  },
  input: {
    ...textStyle(t.typography.body),
    color: t.colors.text.primary,
    backgroundColor: t.colors.bg.surface,
    borderWidth: 1,
    borderRadius: t.radius.md,
    paddingHorizontal: t.spacing.space3,
    paddingVertical: t.spacing.space3,
  },
  message: {
    ...textStyle(t.typography.footnote),
  },
});
