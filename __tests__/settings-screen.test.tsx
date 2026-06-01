import { fireEvent, render } from '@testing-library/react-native';

const mockPush = jest.fn();
const mockReplace = jest.fn();
jest.mock('expo-router', () => {
  const React = require('react');
  return {
    useRouter: () => ({ push: mockPush, replace: mockReplace, back: jest.fn() }),
    Stack: { Screen: (_: { options?: unknown }) => React.createElement(React.Fragment) },
  };
});

import SettingsScreen, { __test__ } from '@/app/settings';
import type { SettingsData } from '@/features/settings/types';
import mockJson from '@/features/settings/mock-settings.json';

const baseData = mockJson as SettingsData;

describe('SettingsScreen', () => {
  beforeEach(() => {
    mockPush.mockClear();
    mockReplace.mockClear();
  });

  it('renderiza header, account card y todas las secciones del mock', () => {
    const { getByTestId, getByText } = render(<SettingsScreen modeOverride="light" />);
    expect(getByTestId('settings-screen')).toBeTruthy();
    expect(getByText('Ajustes')).toBeTruthy();
    expect(getByTestId('settings-account-card')).toBeTruthy();
    expect(getByText(baseData.account.fullName)).toBeTruthy();
    expect(getByText(baseData.account.email)).toBeTruthy();

    baseData.sections.forEach((s) => {
      expect(getByTestId(`settings-section-${s.title}`)).toBeTruthy();
    });
  });

  it('renderiza una row por cada item de cada sección', () => {
    const { getByTestId } = render(<SettingsScreen modeOverride="light" />);
    baseData.sections.forEach((section) => {
      section.items.forEach((item) => {
        expect(getByTestId(`settings-row-${item.id}`)).toBeTruthy();
      });
    });
  });

  it('muestra el value a la derecha en items type="value"', () => {
    const { getByTestId } = render(<SettingsScreen modeOverride="light" />);
    expect(getByTestId('settings-row-appearance-value').props.children).toBe('Auto');
    expect(getByTestId('settings-row-units-value').props.children).toBe('Métrico');
    expect(getByTestId('settings-row-about-value').props.children).toBe('v1.0.0');
  });

  it('renderiza el ThemeSelector con tres opciones', () => {
    const { getByTestId } = render(<SettingsScreen modeOverride="light" />);
    expect(getByTestId('theme-selector')).toBeTruthy();
    expect(getByTestId('theme-selector-light')).toBeTruthy();
    expect(getByTestId('theme-selector-dark')).toBeTruthy();
    expect(getByTestId('theme-selector-system')).toBeTruthy();
  });

  it('renderiza el footer de versión con el value del mock', () => {
    const { getByTestId } = render(<SettingsScreen modeOverride="light" />);
    expect(getByTestId('settings-app-version').props.children.join('')).toContain(
      baseData.appVersion,
    );
  });

  it('navega vía router.push al pulsar un row con href interno', () => {
    const { getByTestId } = render(<SettingsScreen modeOverride="light" />);
    fireEvent.press(getByTestId('settings-row-notifications'));
    expect(mockPush).toHaveBeenCalledWith('/settings/notifications');
  });

  it('NO navega cuando el row es sign-out (lo maneja la zona de peligro)', () => {
    const { getByTestId } = render(<SettingsScreen modeOverride="light" />);
    fireEvent.press(getByTestId('settings-row-sign-out'));
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('NO navega cuando el row es delete-account (requiere confirmación)', () => {
    const { getByTestId } = render(<SettingsScreen modeOverride="light" />);
    fireEvent.press(getByTestId('settings-row-delete-account'));
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('renderiza dark mode sin crashear', () => {
    const { getByTestId } = render(<SettingsScreen modeOverride="dark" />);
    expect(getByTestId('settings-screen')).toBeTruthy();
  });

  it('soporta data inyectada vacía sin renderizar secciones', () => {
    const empty: SettingsData = { ...baseData, sections: [] };
    const { queryByTestId } = render(
      <SettingsScreen modeOverride="light" data={empty} />,
    );
    expect(queryByTestId('settings-section-PREFERENCIAS')).toBeNull();
    expect(queryByTestId('settings-section-CUENTA')).toBeNull();
  });

  describe('getInitials helper', () => {
    it('devuelve iniciales de nombre y apellido', () => {
      expect(__test__.getInitials('Emanuel Barrantes')).toBe('EB');
    });
    it('devuelve la primera inicial cuando solo hay un nombre', () => {
      expect(__test__.getInitials('Emanuel')).toBe('E');
    });
    it('tolera espacios extra', () => {
      expect(__test__.getInitials('  Emanuel   Barrantes  ')).toBe('EB');
    });
    it('devuelve "?" cuando el nombre está vacío', () => {
      expect(__test__.getInitials('')).toBe('?');
    });
  });
});