'use client';

import { useEffect, useState } from 'react';
import { ActionButton } from '@/components/delivery/ActionButton';
import { EmptyState } from '@/components/delivery/AppShell';
import { StatsLoading } from '@/components/delivery/Stats';
import { Addresses } from '@/components/delivery/Addresses';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { listenToJobs } from '@/lib/firestore';
import { naira } from '@/lib/format';
import type { Job } from '@/lib/types';

export function AvailableDeliveries() {
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => listenToJobs(setJobs, () => setFailed(true)), []);

  if (failed) {
    return <EmptyState title="Open jobs could not be loaded">Refresh the page to try again.</EmptyState>;
  }
  if (!jobs) return <StatsLoading />;
  if (!jobs.length) {
    return <EmptyState title="No open jobs right now">Stay on this page. New ones appear by themselves.</EmptyState>;
  }

  return (
    <div className="space-y-4">
      {jobs.map((job) => (
        <Card key={job.id}>
          <CardContent className="space-y-5 !pt-4 sm:!pt-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold">{job.itemDetails.name}</h2>
                <p className="text-sm text-muted-foreground">
                  From {job.sellerName}. <span className="capitalize">{job.itemDetails.size}</span>,{' '}
                  {job.itemDetails.weight} kg
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="display text-2xl">{naira(job.fee)}</p>
                <p className="text-sm text-muted-foreground">your fee</p>
              </div>
            </div>

            <Addresses
              pickup={`${job.pickup.area}, ${job.pickup.state}`}
              dropoff={`${job.dropoff.area}, ${job.dropoff.state}`}
            />

            <div className="flex flex-wrap gap-2">
              {job.itemDetails.fragile && <Badge variant="destructive">Fragile</Badge>}
              <Badge variant="secondary">
                {job.feePaidBy === 'seller' ? 'Seller pays you at pickup' : 'Recipient pays you at the door'}
              </Badge>
              {job.goodsAmount > 0 && (
                <Badge className="border-transparent bg-cash-soft text-foreground">
                  Collect {naira(job.goodsAmount)} for the seller
                </Badge>
              )}
            </div>

            <ActionButton
              className="w-full"
              deliveryId={job.id}
              action={() => ({ action: 'accept' })}
              success="Job accepted. Find it under My deliveries."
            >
              Accept job
            </ActionButton>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
