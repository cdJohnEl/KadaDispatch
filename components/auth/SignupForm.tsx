'use client';

import { useState } from 'react';
import { FirebaseError } from 'firebase/app';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { createProfile } from '@/lib/api';
import { auth } from '@/lib/firebase';
import { errorMessage } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

const signupErrors: Record<string, string> = {
  'auth/email-already-in-use': 'That email already has an account. Please sign in.',
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/weak-password': 'Please use a password of at least 6 characters.'
};

const ROLES = [
  { value: 'seller', label: 'Sending', detail: 'I sell and need deliveries' },
  { value: 'driver', label: 'Delivering', detail: 'I ride or drive' }
] as const;

/** Reuses the login if an earlier attempt created it but stopped before the profile was saved. */
async function createAccount(email: string, password: string) {
  try {
    await createUserWithEmailAndPassword(auth, email, password);
  } catch (error) {
    if (!(error instanceof FirebaseError) || error.code !== 'auth/email-already-in-use') throw error;
    await signInWithEmailAndPassword(auth, email, password).catch(() => {
      throw error;
    });
  }
}

export function SignupForm({ initialRole }: { initialRole: 'seller' | 'driver' }) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    role: initialRole,
    vehicleInfo: ''
  });
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await createAccount(formData.email, formData.password);
      const { role } = await createProfile({
        role: formData.role,
        name: formData.name,
        phone: formData.phone,
        ...(formData.role === 'driver' && { vehicleInfo: formData.vehicleInfo })
      });

      toast.success('Account created');
      router.push(`/${role}`);
    } catch (error) {
      toast.error(
        error instanceof FirebaseError ? signupErrors[error.code] ?? 'Could not create your account.' : errorMessage(error)
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <fieldset>
        <legend className="text-sm font-semibold">What will you use it for?</legend>
        <RadioGroup
          className="mt-2 grid-cols-2"
          value={formData.role}
          onValueChange={(value: 'seller' | 'driver') => setFormData(prev => ({ ...prev, role: value }))}
        >
          {ROLES.map(({ value, label, detail }) => (
            <label
              key={value}
              htmlFor={value}
              className="flex cursor-pointer items-start gap-3 rounded-md border border-input p-3 [&:has([data-state=checked])]:border-primary [&:has([data-state=checked])]:bg-accent"
            >
              <RadioGroupItem value={value} id={value} className="mt-0.5" />
              <span>
                <span className="block font-semibold">{label}</span>
                <span className="block text-sm text-muted-foreground">{detail}</span>
              </span>
            </label>
          ))}
        </RadioGroup>
      </fieldset>

      <div className="space-y-2">
        <Label htmlFor="name">Full name</Label>
        <Input
          id="name"
          autoComplete="name"
          value={formData.name}
          onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          value={formData.email}
          onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          type="password"
          autoComplete="new-password"
          value={formData.password}
          onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="phone">Phone number</Label>
        <Input
          id="phone"
          type="tel"
          autoComplete="tel"
          value={formData.phone}
          onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
          required
        />
      </div>

      {formData.role === 'driver' && (
        <div className="space-y-2">
          <Label htmlFor="vehicle">Vehicle</Label>
          <Input
            id="vehicle"
            placeholder="Motorcycle, car or van"
            value={formData.vehicleInfo}
            onChange={(e) => setFormData(prev => ({ ...prev, vehicleInfo: e.target.value }))}
            required
          />
        </div>
      )}

      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? 'Creating account...' : 'Create account'}
      </Button>
    </form>
  );
}
