'use client';

import { useEffect, useState } from 'react';
import { EmptyState, PageTitle } from '@/components/delivery/AppShell';
import { SplitBar, Stats, StatsLoading } from '@/components/delivery/Stats';
import { getSellerAnalytics } from '@/lib/firestore';
import { useAuth } from '@/hooks/useAuth';
import { naira } from '@/lib/format';
import { Analytics } from '@/lib/types';

export function AnalyticsDashboard() {
  const { userData } = useAuth();
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userData) return;

    const fetchAnalytics = async () => {
      try {
        const data = await getSellerAnalytics(userData.uid);
        setAnalytics(data);
      } catch (error) {
        console.error('Error fetching analytics:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, [userData]);

  if (loading) return <StatsLoading />;

  if (!analytics) {
    return <EmptyState title="Your results could not be loaded">Refresh the page to try again.</EmptyState>;
  }

  const completionRate = analytics.totalDeliveries
    ? Math.round((analytics.completedDeliveries / analytics.totalDeliveries) * 100)
    : 0;

  return (
    <>
      <PageTitle>Results</PageTitle>
      <div className="space-y-6">
        <Stats
          items={[
            {
              label: 'Cash still owed to you',
              value: naira(analytics.cashOwed),
              note: 'Collected at the door for your goods, and not yet confirmed as received by you.',
            },
            { label: 'Delivery fees', value: naira(analytics.totalFees) },
            { label: 'Completed', value: `${completionRate}%` },
            {
              label: 'Average rating',
              value: analytics.averageRating > 0 ? `${analytics.averageRating.toFixed(1)} of 5` : 'None yet',
            },
          ]}
        />
        <SplitBar
          title="How your deliveries turned out"
          empty="Nothing to show yet. Post a delivery and it will be counted here."
          parts={[
            { name: 'Delivered', value: analytics.completedDeliveries, className: 'bg-chart-1' },
            { name: 'Still active', value: analytics.activeDeliveries, className: 'bg-chart-3' },
            { name: 'Unsuccessful', value: analytics.unsuccessfulDeliveries, className: 'bg-chart-2' },
          ]}
        />
      </div>
    </>
  );
}
