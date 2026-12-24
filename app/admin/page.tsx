'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { signOut } from 'firebase/auth';
import { AuthGuard } from '@/components/auth/AuthGuard';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { AppShell, EmptyState, PageTitle, type ShellTab } from '@/components/delivery/AppShell';
import { Stats } from '@/components/delivery/Stats';
import { ActionButton } from '@/components/delivery/ActionButton';
import { DisputeNotice } from '@/components/delivery/DisputeNotice';
import { setDriverVerified } from '@/lib/api';
import { auth, db } from '@/lib/firebase';
import { errorMessage, naira, STATUS_COLORS, STATUS_LABELS } from '@/lib/format';
import { User, Delivery } from '@/lib/types';
import { Package, Scale, Users } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { toast } from 'sonner';

type Tab = 'users' | 'deliveries' | 'disputes';

export default function AdminPage() {
  return (
    <AuthGuard requiredRole="admin">
      <AdminDashboard />
    </AuthGuard>
  );
}

function AdminDashboard() {
  const [users, setUsers] = useState<User[]>([]);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>('users');
  const [failed, setFailed] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const newestFirst = (name: string) => query(collection(db, name), orderBy('createdAt', 'desc'));
    const onError = (error: Error) => {
      console.error('Error fetching admin data:', error);
      setFailed(true);
      setLoading(false);
    };
    const stopUsers = onSnapshot(
      newestFirst('users'),
      (snapshot) => setUsers(snapshot.docs.map((d) => d.data() as User)),
      onError
    );
    const stopDeliveries = onSnapshot(
      newestFirst('deliveries'),
      (snapshot) => {
        setDeliveries(snapshot.docs.map((d) => ({ ...d.data(), id: d.id }) as Delivery));
        setLoading(false);
      },
      onError
    );
    return () => {
      stopUsers();
      stopDeliveries();
    };
  }, []);

  const handleVerify = async (uid: string, verified: boolean) => {
    try {
      await setDriverVerified(uid, verified);
      toast.success(verified ? 'Driver approved' : 'Driver can no longer accept deliveries');
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    router.push('/');
  };

  const disputes = deliveries.filter((d) => d.dispute?.open);

  const stats = {
    totalUsers: users.length,
    totalDrivers: users.filter(u => u.role === 'driver').length,
    verifiedDrivers: users.filter(u => u.role === 'driver' && u.verified).length,
    totalSellers: users.filter(u => u.role === 'seller').length,
    totalDeliveries: deliveries.length,
    activeDeliveries: deliveries.filter(d => ['pending', 'assigned', 'picked_up', 'in_transit', 'failed'].includes(d.status)).length,
    completedDeliveries: deliveries.filter(d => d.status === 'delivered').length
  };

  if (loading) return <LoadingSpinner />;

  const tabs: ShellTab<Tab>[] = [
    { id: 'users', label: 'People', icon: Users },
    { id: 'deliveries', label: 'Deliveries', icon: Package },
    { id: 'disputes', label: `Disputes (${disputes.length})`, icon: Scale },
  ];

  return (
    <AppShell role="Admin" tabs={tabs} active={activeTab} onSelect={setActiveTab} onSignOut={handleSignOut}>
      {failed && (
        <p className="mb-4 rounded-lg bg-problem p-4 text-destructive">
          Some data could not be loaded. Please refresh the page.
        </p>
      )}

      {activeTab === 'users' && (
        <>
          <PageTitle>People</PageTitle>
          <Stats
            items={[
              {
                label: 'Drivers waiting for approval',
                value: stats.totalDrivers - stats.verifiedDrivers,
                note: `${stats.verifiedDrivers} of ${stats.totalDrivers} drivers are approved`,
              },
              { label: 'Everyone', value: stats.totalUsers },
              { label: 'Sellers', value: stats.totalSellers },
              { label: 'Drivers', value: stats.totalDrivers },
            ]}
          />
          <ul className="mt-6 divide-y rounded-lg border bg-background">
            {users.map((user) => (
              <li key={user.uid} className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-6">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold">{user.name}</span>
                    <Badge variant="outline" className="capitalize">
                      {user.role}
                    </Badge>
                    {user.verified && (
                      <Badge className="border-transparent bg-success-soft text-success">Approved</Badge>
                    )}
                  </div>
                  <p className="mt-1 break-words text-sm text-muted-foreground">
                    {[user.email, user.phone, user.vehicleInfo].filter(Boolean).join(', ')}
                  </p>
                </div>
                {user.role === 'driver' && (
                  <Button
                    size="sm"
                    variant={user.verified ? 'outline' : 'default'}
                    onClick={() => handleVerify(user.uid, !user.verified)}
                  >
                    {user.verified ? 'Remove approval' : 'Approve'}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}

      {activeTab === 'deliveries' && (
        <>
          <PageTitle>Deliveries</PageTitle>
          <Stats
            items={[
              { label: 'Active now', value: stats.activeDeliveries },
              { label: 'All deliveries', value: stats.totalDeliveries },
              { label: 'Delivered', value: stats.completedDeliveries },
              { label: 'Open disputes', value: disputes.length },
            ]}
          />
          {deliveries.length > 0 && (
            <ul className="mt-6 divide-y rounded-lg border bg-background">
              {deliveries.slice(0, 20).map((delivery) => (
                <li key={delivery.id} className="flex items-start justify-between gap-4 p-4 sm:px-6">
                  <div className="min-w-0">
                    <p className="font-bold">{delivery.itemDetails.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {delivery.pickup.area} to {delivery.dropoff.area}, from {delivery.sellerName}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {formatDistanceToNow(delivery.createdAt.toDate())} ago
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <Badge className={STATUS_COLORS[delivery.status]}>{STATUS_LABELS[delivery.status]}</Badge>
                    <p className="mt-1 font-semibold">{naira(delivery.fee)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {deliveries.length > 20 && (
            <p className="mt-3 text-sm text-muted-foreground">Showing the 20 newest.</p>
          )}
        </>
      )}

      {activeTab === 'disputes' && (
        <>
          <PageTitle>Open disputes</PageTitle>
          {disputes.length === 0 && (
            <EmptyState title="Nothing to settle">
              When a seller or driver reports a problem, it appears here for you to decide.
            </EmptyState>
          )}
          <div className="space-y-4">
            {disputes.map((delivery) => (
              <Card key={delivery.id}>
                <CardContent className="space-y-4 !pt-4 sm:!pt-6">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h2 className="text-lg font-bold">{delivery.itemDetails.name}</h2>
                    <Badge className={STATUS_COLORS[delivery.status]}>{STATUS_LABELS[delivery.status]}</Badge>
                  </div>
                  <DisputeNotice dispute={delivery.dispute} />
                  <p className="text-sm text-muted-foreground">
                    Seller: {delivery.sellerName}, {delivery.sellerPhone}. Driver: {delivery.driverName ?? 'none'}
                    {delivery.driverPhone && `, ${delivery.driverPhone}`}.
                  </p>
                  <ActionButton
                    deliveryId={delivery.id}
                    action={(resolution) => ({ action: 'resolve_dispute', resolution })}
                    success="Dispute resolved"
                    ask="What did you decide? Both sides will see this."
                  >
                    Resolve
                  </ActionButton>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}
    </AppShell>
  );
}
