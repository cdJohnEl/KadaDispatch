'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { signInWithCustomToken } from 'firebase/auth';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { getDemoToken } from '@/lib/api';
import { auth } from '@/lib/firebase';
import { errorMessage } from '@/lib/format';

export function DemoLogin() {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'true') return null;

  const enter = async (role: 'seller' | 'driver') => {
    setLoading(true);
    try {
      const { token } = await getDemoToken(role);
      await signInWithCustomToken(auth, token);
      router.push(`/${role}`);
    } catch (error) {
      toast.error(errorMessage(error));
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4 rounded-lg bg-secondary p-5">
      <p>
        <strong>Just looking?</strong> Use a shared demo account. Open the seller and the driver in two different
        browsers to see both sides of a delivery.
      </p>
      <div className="grid grid-cols-2 gap-3">
        <Button disabled={loading} onClick={() => enter('seller')}>
          Demo seller
        </Button>
        <Button disabled={loading} onClick={() => enter('driver')}>
          Demo driver
        </Button>
      </div>
    </div>
  );
}
