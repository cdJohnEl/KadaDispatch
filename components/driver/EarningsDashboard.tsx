'use client';

import { useEffect, useState } from 'react';
import { EmptyState, PageTitle } from '@/components/delivery/AppShell';
import { SplitBar, Stats, StatsLoading } from '@/components/delivery/Stats';
import { getDriverEarnings } from '@/lib/firestore';
import { useAuth } from '@/hooks/useAuth';
import { naira } from '@/lib/format';
import { DriverEarnings } from '@/lib/types';

export function EarningsDashboard() {
  const { userData } = useAuth();
  const [earnings, setEarnings] = useState<DriverEarnings | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userData) return;

    const fetchEarnings = async () => {
      try {
        const data = await getDriverEarnings(userData.uid);
        setEarnings(data);
      } catch (error) {
        console.error('Error fetching earnings:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchEarnings();
  }, [userData]);

  if (loading) return <StatsLoading />;

  if (!earnings) {
    return <EmptyState title="Your earnings could not be loaded">Refresh the page to try again.</EmptyState>;
  }

  return (
    <>
      <PageTitle>Earnings</PageTitle>
      <div className="space-y-6">
        <Stats
          items={[
            { label: 'Today', value: naira(earnings.daily) },
            { label: 'This week', value: naira(earnings.weekly) },
            { label: 'This month', value: naira(earnings.monthly) },
            { label: 'All time', value: naira(earnings.total) },
          ]}
        />
        <SplitBar
          title="Who paid your fees"
          empty="Nothing to show yet. Fees appear here after your first delivery."
          money
          parts={[
            { name: 'Recipients at the door', value: earnings.fromRecipients, className: 'bg-chart-1' },
            { name: 'Sellers at pickup', value: earnings.fromSellers, className: 'bg-chart-3' },
          ]}
        />
      </div>
    </>
  );
}
