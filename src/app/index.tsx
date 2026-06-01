import { Redirect } from 'expo-router';
import { useAuth } from '@/features/auth/useAuth';

export default function Index() {
  const { isAuthenticated } = useAuth();
  return <Redirect href={isAuthenticated ? '/(tabs)/dashboard' : '/(auth)/login'} />;
}
