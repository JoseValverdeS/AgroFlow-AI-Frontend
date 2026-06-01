import { fireEvent, render } from '@testing-library/react-native';
import { SettingsRow } from '@/features/settings/components/SettingsRow';
import type { SettingsRowItem } from '@/features/settings/types';

const linkItem: SettingsRowItem = {
  id: 'notifications',
  label: 'Notificaciones',
  type: 'link',
  href: '/settings/notifications',
};

const valueItem: SettingsRowItem = {
  id: 'appearance',
  label: 'Apariencia',
  type: 'value',
  value: 'Auto',
};

const toggleItem: SettingsRowItem = {
  id: 'master-notif',
  label: 'Recibir notificaciones',
  type: 'toggle',
  value: true,
  description: 'Activa o desactiva todas las alertas',
};

const dangerItem: SettingsRowItem = {
  id: 'delete-account',
  label: 'Eliminar cuenta',
  type: 'link',
  danger: true,
};

describe('SettingsRow', () => {
  it('type="link" llama onPress al tocar', () => {
    const onPress = jest.fn();
    const { getByTestId } = render(<SettingsRow item={linkItem} onPress={onPress} />);
    fireEvent.press(getByTestId('settings-row-notifications'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('type="value" muestra el valor a la derecha', () => {
    const { getByTestId } = render(<SettingsRow item={valueItem} />);
    expect(getByTestId('settings-row-appearance-value').props.children).toBe('Auto');
  });

  it('type="toggle" llama onToggle con el nuevo valor', () => {
    const onToggle = jest.fn();
    const { getByTestId } = render(<SettingsRow item={toggleItem} onToggle={onToggle} />);
    fireEvent(getByTestId('settings-row-master-notif-switch'), 'valueChange', false);
    expect(onToggle).toHaveBeenCalledWith(false);
  });

  it('type="toggle" muestra description debajo del label', () => {
    const { getByText } = render(<SettingsRow item={toggleItem} />);
    expect(getByText('Activa o desactiva todas las alertas')).toBeTruthy();
  });

  it('type="toggle" con locked=true deshabilita el switch', () => {
    const onToggle = jest.fn();
    const { getByTestId } = render(
      <SettingsRow item={{ ...toggleItem, locked: true }} onToggle={onToggle} />,
    );
    expect(getByTestId('settings-row-master-notif-switch').props.disabled).toBe(true);
  });

  it('danger=true marca accessibilityRole=button y dispara onPress', () => {
    const onPress = jest.fn();
    const { getByTestId } = render(<SettingsRow item={dangerItem} onPress={onPress} />);
    const row = getByTestId('settings-row-delete-account');
    expect(row.props.accessibilityRole).toBe('button');
    fireEvent.press(row);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('aplica testId custom cuando viene definido', () => {
    const onPress = jest.fn();
    const { getByTestId } = render(
      <SettingsRow item={{ ...linkItem, testId: 'custom' }} onPress={onPress} />,
    );
    expect(getByTestId('settings-row-custom')).toBeTruthy();
  });

  it('type="link" expone accessibilityLabel con el label', () => {
    const { getByTestId } = render(<SettingsRow item={linkItem} onPress={jest.fn()} />);
    expect(getByTestId('settings-row-notifications').props.accessibilityLabel).toBe('Notificaciones');
  });
});