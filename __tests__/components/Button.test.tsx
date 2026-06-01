import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { Button } from '@/components/ui/Button';

describe('Button', () => {
  it('renderiza el label', () => {
    const { getByText } = render(<Button label="Guardar" onPress={() => {}} />);
    expect(getByText('Guardar')).toBeTruthy();
  });

  it('invoca onPress al tocarse', () => {
    const onPress = jest.fn();
    const { getByText } = render(<Button label="Guardar" onPress={onPress} />);
    fireEvent.press(getByText('Guardar'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
