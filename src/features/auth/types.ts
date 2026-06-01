import type { KeyboardTypeOptions } from 'react-native';

export type LoginFormValues = {
  email: string;
  password: string;
};

export type RegisterFormValues = {
  email: string;
  password: string;
  confirmPassword: string;
  fullName?: string;
};

export type ForgotPasswordFormValues = {
  email: string;
};

export type AuthFieldName<T> = Extract<keyof T, string>;

export type AuthFieldConfig<T> = {
  name: AuthFieldName<T>;
  label: string;
  placeholder?: string;
  secureTextEntry?: boolean;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  autoComplete?: 'email' | 'password' | 'password-new' | 'name' | 'off';
  textContentType?:
    | 'emailAddress'
    | 'password'
    | 'newPassword'
    | 'name'
    | 'none';
  required?: boolean;
};

export type FieldErrors<T> = Partial<Record<AuthFieldName<T>, string>>;

export type AuthFormProps<T> = {
  initialValues: T;
  onSubmit: (values: T) => void;
  loading?: boolean;
  errorMessage?: string | null;
  fields: AuthFieldConfig<T>[];
  submitLabel: string;
  validate?: (values: T) => FieldErrors<T>;
  testID?: string;
};

export type AuthMockUser = {
  id: string;
  email: string;
  fullName: string;
  passwordHash: string;
  createdAt: string;
};

export type AuthMockResetToken = {
  token: string;
  email: string;
  expiresAt: string;
};

export type AuthCopyBlock = {
  title: string;
  subtitle: string;
  submit: string;
  switchLabel?: string;
  switchHref?: string;
};

export type AuthMockData = {
  users: AuthMockUser[];
  resetTokens: AuthMockResetToken[];
  copy: {
    login: AuthCopyBlock & { forgotLink: string };
    register: AuthCopyBlock & { terms: string };
    forgot: AuthCopyBlock & { confirmation: string };
  };
  passwordRules: {
    minLength: number;
    forbidCommonLeaks: boolean;
  };
};
