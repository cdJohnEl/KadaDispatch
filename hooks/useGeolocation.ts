'use client';

import { useEffect, useRef, useState } from 'react';
import type { Location } from '@/lib/types';

interface UseGeolocationOptions {
  enabled: boolean;
  onUpdate: (position: Location) => void;
  /** Least time between two onUpdate calls, in milliseconds. */
  interval?: number;
}

/** Follows the user's position while enabled, reporting it at most once per interval. */
export function useGeolocation({ enabled, onUpdate, interval = 30000 }: UseGeolocationOptions) {
  const [error, setError] = useState<string | null>(null);
  const lastSent = useRef(0);
  const callback = useRef(onUpdate);

  useEffect(() => {
    callback.current = onUpdate;
  }, [onUpdate]);

  useEffect(() => {
    if (!enabled || !navigator.geolocation) return;

    // watchPosition can fire every second, and its maximumAge option only
    // controls caching, so the rate has to be limited here.
    const watchId = navigator.geolocation.watchPosition(
      ({ coords }) => {
        setError(null);
        if (Date.now() - lastSent.current < interval) return;
        lastSent.current = Date.now();
        callback.current({ lat: coords.latitude, lng: coords.longitude });
      },
      (err) => setError(err.message),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: interval }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [enabled, interval]);

  return { error: enabled ? error : null };
}
