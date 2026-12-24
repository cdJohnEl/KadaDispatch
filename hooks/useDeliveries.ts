'use client';

import { useEffect, useState } from 'react';
import { listenToDeliveries } from '@/lib/firestore';
import type { Delivery } from '@/lib/types';

/** Live list of a seller's or driver's deliveries, newest first. */
export function useDeliveries(userId: string | undefined, role: 'seller' | 'driver') {
  const [state, setState] = useState<{ deliveries: Delivery[]; loading: boolean; failed: boolean }>({
    deliveries: [],
    loading: true,
    failed: false,
  });

  useEffect(() => {
    if (!userId) return;
    return listenToDeliveries(
      userId,
      role,
      (deliveries) => setState({ deliveries, loading: false, failed: false }),
      () => setState({ deliveries: [], loading: false, failed: true })
    );
  }, [userId, role]);

  return state;
}
