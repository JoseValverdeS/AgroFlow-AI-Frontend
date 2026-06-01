import { render } from '@testing-library/react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { StatusChip } from '@/components';
import { lightTheme } from '@/theme';

function flattenStyle(style: StyleProp<ViewStyle>): ViewStyle {
  if (!style) return {};
  if (Array.isArray(style)) {
    return style.reduce<ViewStyle>(
      (acc, entry) => ({ ...acc, ...flattenStyle(entry as StyleProp<ViewStyle>) }),
      {},
    );
  }
  return style as ViewStyle;
}

describe('<StatusChip />', () => {
  it('uses the success palette from the theme as its background', () => {
    const { getByTestId } = render(
      <StatusChip testID="chip" label="OK" variant="success" />,
    );
    const flat = flattenStyle(getByTestId('chip').props.style);
    expect(flat.backgroundColor).toBe(lightTheme.colors.status.success.surface);
  });

  it('renders the dot by default and hides it when showDot=false', () => {
    const { queryByTestId, rerender } = render(
      <StatusChip testID="chip" label="x" variant="info" />,
    );
    expect(queryByTestId('chip-dot')).not.toBeNull();

    rerender(<StatusChip testID="chip" label="x" variant="info" showDot={false} />);
    expect(queryByTestId('chip-dot')).toBeNull();
  });

  it('exposes an accessibility label that combines variant and label', () => {
    const { getByLabelText } = render(
      <StatusChip label="Conectado" variant="success" />,
    );
    expect(getByLabelText('success: Conectado')).toBeTruthy();
  });

  it('respects an explicit accessibilityLabel override', () => {
    const { getByLabelText } = render(
      <StatusChip
        label="Conectado"
        variant="success"
        accessibilityLabel="Sensor en línea"
      />,
    );
    expect(getByLabelText('Sensor en línea')).toBeTruthy();
  });

  it('paints the dot with the variant base color', () => {
    const { getByTestId } = render(
      <StatusChip testID="chip" label="x" variant="danger" />,
    );
    const flat = flattenStyle(getByTestId('chip-dot').props.style);
    expect(flat.backgroundColor).toBe(lightTheme.colors.status.danger.base);
  });
});
