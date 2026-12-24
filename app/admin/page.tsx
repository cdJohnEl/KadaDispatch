'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { signOut } from 'firebase/auth';
import { AuthGuard } from '@/components/auth/AuthGuard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { ActionButton } from '@/components/delivery/ActionButton';
import { DisputeNotice } from '@/components/delivery/DisputeNotice';
import { setDriverVerified } from '@/lib/api';
import { auth, db } from '@/lib/firebase';
import { errorMessage, naira, STATUS_COLORS, STATUS_LABELS } from '@/lib/format';
import { User, Delivery } from '@/lib/types';
import { Users, Package, Shield, TrendingUp } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { toast } from 'sonner';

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
      toast.success(verified ? 'Driver verified' : 'Driver can no longer accept deliveries');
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
    totalSellers: users.filter(u => u.role === 'seller').length,
    totalDeliveries: deliveries.length,
    activeDeliveries: deliveries.filter(d => ['pending', 'assigned', 'picked_up', 'in_transit', 'failed'].includes(d.status)).length,
    completedDeliveries: deliveries.filter(d => d.status === 'delivered').length
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white shadow-sm border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <h1 className="text-2xl font-bold text-gray-900">
                Admin Dashboard
              </h1>
              <Button variant="outline" onClick={handleSignOut}>
                Sign Out
              </Button>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
          {failed && (
            <p className="mb-4 text-red-700">Some data could not be loaded. Please refresh the page.</p>
          )}

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalUsers}</div>
                <p className="text-xs text-muted-foreground">
                  {stats.totalSellers} sellers, {stats.totalDrivers} drivers
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Deliveries</CardTitle>
                <Package className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalDeliveries}</div>
                <p className="text-xs text-muted-foreground">
                  {stats.completedDeliveries} completed
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Deliveries</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.activeDeliveries}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Verified Drivers</CardTitle>
                <Shield className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {users.filter(u => u.role === 'driver' && u.verified).length}
                </div>
              </CardContent>
            </Card>
          </div>

          <Tabs defaultValue="users" className="space-y-4">
            <TabsList>
              <TabsTrigger value="users">Users</TabsTrigger>
              <TabsTrigger value="deliveries">Deliveries</TabsTrigger>
              <TabsTrigger value="disputes">Disputes ({disputes.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="users">
              <Card>
                <CardHeader>
                  <CardTitle>User Management</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {users.map((user) => (
                      <div key={user.uid} className="flex items-center justify-between p-4 border rounded-lg">
                        <div>
                          <div className="font-medium">{user.name}</div>
                          <div className="text-sm text-muted-foreground">
                            {[user.email, user.phone, user.vehicleInfo].filter(Boolean).join(' • ')}
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant={user.role === 'driver' ? 'default' : 'secondary'}>
                              {user.role}
                            </Badge>
                            {user.verified && (
                              <Badge variant="outline" className="text-green-600">
                                Verified
                              </Badge>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {user.role === 'driver' && (
                            <Button
                              size="sm"
                              variant={user.verified ? 'outline' : 'default'}
                              onClick={() => handleVerify(user.uid, !user.verified)}
                            >
                              {user.verified ? 'Remove approval' : 'Verify'}
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="deliveries">
              <Card>
                <CardHeader>
                  <CardTitle>Delivery Management</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {deliveries.slice(0, 20).map((delivery) => (
                      <div key={delivery.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div>
                          <div className="font-medium">{delivery.itemDetails.name}</div>
                          <div className="text-sm text-muted-foreground">
                            From: {delivery.sellerName}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {formatDistanceToNow(delivery.createdAt.toDate())} ago
                          </div>
                        </div>
                        <div className="text-right">
                          <Badge className={STATUS_COLORS[delivery.status]}>
                            {STATUS_LABELS[delivery.status]}
                          </Badge>
                          <div className="text-sm font-medium mt-1">{naira(delivery.fee)}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="disputes">
              <Card>
                <CardHeader>
                  <CardTitle>Open Disputes</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {disputes.length === 0 && <p className="text-muted-foreground">No open disputes</p>}
                  {disputes.map((delivery) => (
                    <div key={delivery.id} className="space-y-3 rounded-lg border p-4">
                      <div className="font-medium">
                        {delivery.itemDetails.name} ({STATUS_LABELS[delivery.status]})
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Seller: {delivery.sellerName}, {delivery.sellerPhone}. Driver: {delivery.driverName ?? 'none'}
                        {delivery.driverPhone && `, ${delivery.driverPhone}`}.
                      </p>
                      <DisputeNotice dispute={delivery.dispute} />
                      <ActionButton
                        size="sm"
                        deliveryId={delivery.id}
                        action={(resolution) => ({ action: 'resolve_dispute', resolution })}
                        success="Dispute resolved"
                        ask="What did you decide? Both sides will see this."
                      >
                        Resolve
                      </ActionButton>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </main>
      </div>
  );
}