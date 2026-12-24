import { AuthLayout } from '@/components/auth/AuthLayout';
import { DemoLogin } from '@/components/auth/DemoLogin';
import { LoginForm } from '@/components/auth/LoginForm';

export default function LoginPage() {
  return (
    <AuthLayout
      title="Sign in"
      switchText="New to KadaDispatch?"
      switchLabel="Create an account"
      switchHref="/auth/signup"
    >
      <DemoLogin />
      <LoginForm />
    </AuthLayout>
  );
}
