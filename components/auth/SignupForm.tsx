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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

const signupErrors: Record<string, string> = {
  'auth/email-already-in-use': 'That email already has an account. Please sign in.',
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/weak-password': 'Please use a password of at least 6 characters.'
};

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

export function SignupForm() {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    role: 'seller' as 'seller' | 'driver',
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

      toast.success('Account created successfully!');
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
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle>Create Account</CardTitle>
        <CardDescription>Join our delivery network</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Full Name</Label>
            <Input
              id="name"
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
              value={formData.password}
              onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">Phone Number</Label>
            <Input
              id="phone"
              value={formData.phone}
              onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
              required
            />
          </div>

          <div className="space-y-3">
            <Label>I am a:</Label>
            <RadioGroup 
              value={formData.role} 
              onValueChange={(value: 'seller' | 'driver') => setFormData(prev => ({ ...prev, role: value }))}
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="seller" id="seller" />
                <Label htmlFor="seller">Seller (I need deliveries)</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="driver" id="driver" />
                <Label htmlFor="driver">Driver (I make deliveries)</Label>
              </div>
            </RadioGroup>
          </div>

          {formData.role === 'driver' && (
            <div className="space-y-2">
              <Label htmlFor="vehicle">Vehicle Information</Label>
              <Input
                id="vehicle"
                placeholder="e.g., Motorcycle, Car, Van"
                value={formData.vehicleInfo}
                onChange={(e) => setFormData(prev => ({ ...prev, vehicleInfo: e.target.value }))}
                required
              />
            </div>
          )}

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Creating Account...' : 'Sign Up'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}