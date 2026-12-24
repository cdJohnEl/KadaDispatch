import { AuthLayout } from '@/components/auth/AuthLayout';
import { SignupForm } from '@/components/auth/SignupForm';

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string | string[] }>;
}) {
  const { role } = await searchParams;
  return (
    <AuthLayout
      title="Create your account"
      switchText="Already have one?"
      switchLabel="Sign in"
      switchHref="/auth/login"
    >
      <SignupForm initialRole={role === 'driver' ? 'driver' : 'seller'} />
    </AuthLayout>
  );
}
