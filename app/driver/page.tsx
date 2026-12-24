'use client';

import { useState } from 'react';
import { AuthGuard } from '@/components/auth/AuthGuard';
import { AvailableDeliveries } from '@/components/driver/AvailableDeliveries';
import { ActiveDeliveries } from '@/components/driver/ActiveDeliveries';
import { EarningsDashboard } from '@/components/driver/EarningsDashboard';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Truck, Package, LogOut, DollarSign } from 'lucide-react';
import { signOut } from 'firebase/auth';
import { doc, updateDoc } from 'firebase/firestore';
import { toast } from 'sonner';
import { auth, db } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';

export default function DriverDashboard() {
  const [activeTab, setActiveTab] = useState<'available' | 'active' | 'earnings'>('available');
  const { user, userData } = useAuth();
  const isOnline = userData?.online ?? false;
  const router = useRouter();

  const setOnline = async (online: boolean) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'users', user.uid), { online });
    } catch (error) {
      console.error('Error updating online status:', error);
      toast.error('Failed to update status');
    }
  };

  const handleSignOut = async () => {
    // Set offline status before signing out
    await setOnline(false);
    await signOut(auth);
    router.push('/');
  };

  return (
    <AuthGuard requiredRole="driver">
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white shadow-sm border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <h1 className="text-2xl font-bold text-gray-900">
                Driver Dashboard
              </h1>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">
                    {isOnline ? 'Online' : 'Offline'}
                  </span>
                  <Switch 
                    checked={isOnline}
                    aria-label="Available for deliveries"
                    onCheckedChange={setOnline}
                  />
                </div>
                <Button variant="outline" onClick={handleSignOut}>
                  <LogOut className="h-4 w-4 mr-2" />
                  Sign Out
                </Button>
              </div>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row gap-6">
            <div className="lg:w-1/4">
              <nav className="space-y-2">
                <Button
                  variant={activeTab === 'available' ? 'default' : 'ghost'}
                  className="w-full justify-start"
                  onClick={() => setActiveTab('available')}
                >
                  <Truck className="h-4 w-4 mr-2" />
                  Available
                </Button>
                <Button
                  variant={activeTab === 'active' ? 'default' : 'ghost'}
                  className="w-full justify-start"
                  onClick={() => setActiveTab('active')}
                >
                  <Package className="h-4 w-4 mr-2" />
                  My Deliveries
                </Button>
                <Button
                  variant={activeTab === 'earnings' ? 'default' : 'ghost'}
                  className="w-full justify-start"
                  onClick={() => setActiveTab('earnings')}
                >
                  <DollarSign className="h-4 w-4 mr-2" />
                  Earnings
                </Button>
              </nav>
            </div>

            <div className="lg:w-3/4">
              {activeTab === 'available' && !userData?.verified && (
                <div className="text-center py-8 text-muted-foreground bg-white rounded-lg border">
                  <p className="font-medium">Your account is waiting for approval</p>
                  <p>An admin has to verify you before you can see and accept deliveries.</p>
                </div>
              )}

              {userData?.verified && !isOnline && activeTab === 'available' && (
                <div className="text-center py-8 text-muted-foreground bg-white rounded-lg border">
                  <Truck className="h-16 w-16 mx-auto mb-4 opacity-50" />
                  <p>Go online to see available deliveries</p>
                </div>
              )}
              
              {userData?.verified && isOnline && activeTab === 'available' && <AvailableDeliveries />}
              {activeTab === 'active' && <ActiveDeliveries />}
              {activeTab === 'earnings' && <EarningsDashboard />}
            </div>
          </div>
        </main>
      </div>
    </AuthGuard>
  );
}