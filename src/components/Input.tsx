import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import AppText from './AppText';

interface InputProps extends TextInputProps {
  error?: boolean;
}

export function Input({ error, multiline, style, onFocus, onBlur, ...rest }: InputProps) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const c = theme.colors;
  const borderColor = error ? c.error : focused ? c.primary : c.border;

  return (
    <TextInput
      {...rest}
      multiline={multiline}
      textAlignVertical={multiline ? 'top' : 'center'}
      placeholderTextColor={c.textMuted}
      onFocus={(e) => { setFocused(true); onFocus?.(e); }}
      onBlur={(e) => { setFocused(false); onBlur?.(e); }}
      style={[
        s.input,
        theme.typography.body,
        multiline ? s.multiline : s.single,
        { backgroundColor: c.surfaceAlt, borderColor, color: c.text, borderRadius: theme.radii.md },
        style,
      ]}
    />
  );
}

export function Field({ label, error, children }: {
  label: string;
  error?: string | null;
  children: React.ReactNode;
}) {
  return (
    <View style={s.field}>
      <AppText variant="label" color="textSecondary">{label}</AppText>
      {children}
      {!!error && <AppText variant="caption" color="error">{error}</AppText>}
    </View>
  );
}

const s = StyleSheet.create({
  input: { borderWidth: 1, paddingHorizontal: 16 },
  single: { height: 48 },
  multiline: { minHeight: 80, paddingVertical: 12 },
  field: { gap: 6 },
});
