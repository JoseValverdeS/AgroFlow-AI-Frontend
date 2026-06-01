import { fireEvent, render } from '@testing-library/react-native';
import { AuthForm } from '@/features/auth/components/AuthForm';
import type {
  AuthFieldConfig,
  LoginFormValues,
} from '@/features/auth/types';
import { validateLogin } from '@/features/auth/validators';

const FIELDS: AuthFieldConfig<LoginFormValues>[] = [
  { name: 'email', label: 'Email', keyboardType: 'email-address' },
  { name: 'password', label: 'Contraseña', secureTextEntry: true },
];

const INITIAL: LoginFormValues = { email: '', password: '' };

describe('AuthForm', () => {
  it('renderiza un input por cada field configurado', () => {
    const { getByTestId } = render(
      <AuthForm<LoginFormValues>
        initialValues={INITIAL}
        fields={FIELDS}
        submitLabel="Continuar"
        onSubmit={jest.fn()}
      />,
    );
    expect(getByTestId('auth-form-input-email')).toBeTruthy();
    expect(getByTestId('auth-form-input-password')).toBeTruthy();
  });

  it('llama a onSubmit con los valores cuando no hay errores de validación', () => {
    const onSubmit = jest.fn();
    const { getByTestId, getByText } = render(
      <AuthForm<LoginFormValues>
        initialValues={INITIAL}
        fields={FIELDS}
        submitLabel="Continuar"
        validate={validateLogin}
        onSubmit={onSubmit}
      />,
    );
    fireEvent.changeText(getByTestId('auth-form-input-email'), 'a@b.co');
    fireEvent.changeText(getByTestId('auth-form-input-password'), 'secret123');
    fireEvent.press(getByText('Continuar'));
    expect(onSubmit).toHaveBeenCalledWith({ email: 'a@b.co', password: 'secret123' });
  });

  it('NO llama a onSubmit si la validación falla y muestra errores por campo', () => {
    const onSubmit = jest.fn();
    const { getByText, getByTestId } = render(
      <AuthForm<LoginFormValues>
        initialValues={INITIAL}
        fields={FIELDS}
        submitLabel="Continuar"
        validate={validateLogin}
        onSubmit={onSubmit}
      />,
    );
    fireEvent.press(getByText('Continuar'));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(getByTestId('auth-form-error-email')).toBeTruthy();
    expect(getByTestId('auth-form-error-password')).toBeTruthy();
  });

  it('valida formato de email en blur', () => {
    const { getByTestId } = render(
      <AuthForm<LoginFormValues>
        initialValues={INITIAL}
        fields={FIELDS}
        submitLabel="Continuar"
        validate={validateLogin}
        onSubmit={jest.fn()}
      />,
    );
    const email = getByTestId('auth-form-input-email');
    fireEvent.changeText(email, 'no-email');
    fireEvent(email, 'blur');
    expect(getByTestId('auth-form-error-email').props.children).toMatch(/formato/i);
  });

  it('muestra errorMessage global cuando se pasa la prop', () => {
    const { getByTestId } = render(
      <AuthForm<LoginFormValues>
        initialValues={INITIAL}
        fields={FIELDS}
        submitLabel="Continuar"
        onSubmit={jest.fn()}
        errorMessage="Email o contraseña no coinciden."
      />,
    );
    expect(getByTestId('auth-form-form-error').props.children).toBe(
      'Email o contraseña no coinciden.',
    );
  });

  it('en estado loading deshabilita submit y muestra spinner', () => {
    const onSubmit = jest.fn();
    const { getByTestId, getByText } = render(
      <AuthForm<LoginFormValues>
        initialValues={{ email: 'a@b.co', password: 'secret123' }}
        fields={FIELDS}
        submitLabel="Continuar"
        onSubmit={onSubmit}
        loading
      />,
    );
    expect(getByTestId('auth-form-spinner')).toBeTruthy();
    fireEvent.press(getByText('Procesando…'));
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
