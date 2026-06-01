import type {
  FieldErrors,
  ForgotPasswordFormValues,
  LoginFormValues,
  RegisterFormValues,
} from './types';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;

export function validateLogin(values: LoginFormValues): FieldErrors<LoginFormValues> {
  const errors: FieldErrors<LoginFormValues> = {};
  if (!values.email.trim()) errors.email = 'Ingresa tu correo.';
  else if (!EMAIL_RE.test(values.email))
    errors.email = 'Revisa el formato del correo (ej: nombre@dominio.com).';
  if (!values.password) errors.password = 'Ingresa tu contraseña.';
  return errors;
}

export function validateRegister(
  values: RegisterFormValues,
): FieldErrors<RegisterFormValues> {
  const errors: FieldErrors<RegisterFormValues> = {};
  if (!values.email.trim()) errors.email = 'Ingresa tu correo.';
  else if (!EMAIL_RE.test(values.email))
    errors.email = 'Revisa el formato del correo (ej: nombre@dominio.com).';
  if (!values.password) errors.password = 'Crea una contraseña.';
  else if (values.password.length < MIN_PASSWORD)
    errors.password = `Mínimo ${MIN_PASSWORD} caracteres.`;
  if (values.confirmPassword !== values.password)
    errors.confirmPassword = 'Las contraseñas no coinciden.';
  return errors;
}

export function validateForgot(
  values: ForgotPasswordFormValues,
): FieldErrors<ForgotPasswordFormValues> {
  const errors: FieldErrors<ForgotPasswordFormValues> = {};
  if (!values.email.trim()) errors.email = 'Ingresa tu correo.';
  else if (!EMAIL_RE.test(values.email))
    errors.email = 'Revisa el formato del correo (ej: nombre@dominio.com).';
  return errors;
}
