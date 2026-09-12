import { Text, type TextProps, type TextStyle } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import type { FontWeight, ThemeColor, TypographyVariant } from '../theme';

interface Props extends TextProps {
  variant?: TypographyVariant;
  color?: ThemeColor | (string & {});
  weight?: FontWeight;
  align?: TextStyle['textAlign'];
}

export default function AppText({
  variant = 'body', color = 'text', weight, align, style, ...rest
}: Props) {
  const theme = useTheme();
  const resolved = color in theme.colors ? theme.colors[color as ThemeColor] : color;

  return (
    <Text
      {...rest}
      style={[
        theme.typography[variant],
        { color: resolved },
        weight && { fontFamily: theme.fonts[weight] },
        align && { textAlign: align },
        style,
      ]}
    />
  );
}
