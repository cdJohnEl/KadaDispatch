'use client';

import { useEffect, useState } from 'react';
import { Package } from 'lucide-react';
import { ActionButton } from '@/components/delivery/ActionButton';
import { Addresses } from '@/components/delivery/Addresses';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { listenToJobs } from '@/lib/firestore';
import { naira } from '@/lib/format';
import type { Job } from '@/lib/types';

export function AvailableDeliveries() {
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => listenToJobs(setJobs, () => setFailed(true)), []);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Available Deliveries</CardTitle>
      </CardHeader>
      <CardContent>
        {failed || !jobs?.length ? (
          <div className="text-center py-8 text-muted-foreground">
            {failed
              ? 'Available deliveries could not be loaded. Please refresh the page.'
              : jobs
                ? 'No available deliveries at the moment'
                : 'Loading...'}
          </div>
        ) : (
          <div className="space-y-4">
            {jobs.map((job) => (
              <Card key={job.id} className="border-l-4 border-l-blue-500">
                <CardContent className="p-4 space-y-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-semibold text-lg">{job.itemDetails.name}</h3>
                      <p className="text-sm text-muted-foreground">From: {job.sellerName}</p>
                    </div>
                    <Badge variant="outline">{naira(job.fee)}</Badge>
                  </div>

                  <Addresses
                    pickup={`${job.pickup.area}, ${job.pickup.state}`}
                    dropoff={`${job.dropoff.area}, ${job.dropoff.state}`}
                  />

                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <Package className="h-4 w-4" />
                    <span>
                      {job.itemDetails.size} • {job.itemDetails.weight}kg
                    </span>
                    {job.itemDetails.fragile && <Badge variant="destructive">Fragile</Badge>}
                    <Badge variant="secondary">
                      Fee paid by {job.feePaidBy === 'seller' ? 'seller at pickup' : 'recipient at the door'}
                    </Badge>
                    {job.goodsAmount > 0 && <Badge>Collect {naira(job.goodsAmount)} for the seller</Badge>}
                  </div>

                  <ActionButton
                    className="w-full"
                    deliveryId={job.id}
                    action={() => ({ action: 'accept' })}
                    success="Delivery accepted. Find it under My Deliveries."
                  >
                    Accept Delivery
                  </ActionButton>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
