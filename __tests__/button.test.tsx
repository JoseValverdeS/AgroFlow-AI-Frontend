import { fireEvent, render } from '@testing-library/react-native';
import { Text } from 'react-native';
import { Button } from '@/components';

describe('<Button />', () => {
  it('renders the label and triggers onPress', () => {
    const onPress = jest.fn();
    const { getByText } = render(<Button label="Guardar" onPress={onPress} />);
    fireEvent.press(getByText('Guardar'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not fire onPress when disabled', () => {
    const onPress = jest.fn();
    const { getByTestId } = render(
      <Button testID="btn" label="x" onPress={onPress} disabled />,
    );
    fireEvent.press(getByTestId('btn'));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('hides the label and shows a spinner when loading', () => {
    const onPress = jest.fn();
    const { getByTestId, queryByText } = render(
      <Button testID="btn" label="Enviar" onPress={onPress} loading />,
    );
    expect(queryByText('Enviar')).toBeNull();
    expect(getByTestId('btn-spinner')).toBeTruthy();
    fireEvent.press(getByTestId('btn'));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('marks accessibilityState.busy and disabled when loading', () => {
    const { getByRole } = render(
      <Button label="x" onPress={() => {}} loading />,
    );
    expect(getByRole('button').props.accessibilityState).toMatchObject({
      busy: true,
      disabled: true,
    });
  });

  it('renders leading and trailing slots', () => {
    const { getByText } = render(
      <Button
        label="Guardar"
        onPress={() => {}}
        leading={<Text>L</Text>}
        trailing={<Text>T</Text>}
      />,
    );
    expect(getByText('L')).toBeTruthy();
    expect(getByText('T')).toBeTruthy();
  });

  it('uses provided accessibilityLabel over label when given', () => {
    const { getByLabelText } = render(
      <Button label="x" accessibilityLabel="Guardar cambios" onPress={() => {}} />,
    );
    expect(getByLabelText('Guardar cambios')).toBeTruthy();
  });
});
