'use client';

import { useState } from 'react';
import { AuthGuard } from '@/components/auth/AuthGuard';
import { AvailableDeliveries } from '@/components/driver/AvailableDeliveries';
import { ActiveDeliveries } from '@/components/driver/ActiveDeliveries';
import { EarningsDashboard } from '@/components/driver/EarningsDashboard';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { AppShell, EmptyState, PageTitle, type ShellTab } from '@/components/delivery/AppShell';
import { Banknote, ClipboardList, Package } from 'lucide-react';
import { signOut } from 'firebase/auth';
import { doc, updateDoc } from 'firebase/firestore';
import { toast } from 'sonner';
import { auth, db } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';

type Tab = 'available' | 'active' | 'earnings';

const TABS: ShellTab<Tab>[] = [
  { id: 'available', label: 'Open jobs', icon: ClipboardList },
  { id: 'active', label: 'My deliveries', icon: Package },
  { id: 'earnings', label: 'Earnings', icon: Banknote },
];

export default function DriverDashboard() {
  const [activeTab, setActiveTab] = useState<Tab>('available');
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
      <AppShell
        role="Driver"
        tabs={TABS}
        active={activeTab}
        onSelect={setActiveTab}
        onSignOut={handleSignOut}
        control={
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold">{isOnline ? 'Online' : 'Offline'}</span>
            <Switch checked={isOnline} aria-label="Available for deliveries" onCheckedChange={setOnline} />
          </div>
        }
      >
        {activeTab === 'available' && (
          <>
            <PageTitle>Open jobs</PageTitle>
            {!userData?.verified ? (
              <EmptyState title="Your account is waiting for approval">
                An admin has to approve you before you can see and accept deliveries.
              </EmptyState>
            ) : !isOnline ? (
              <EmptyState title="You are offline">
                <p>Go online to see the jobs waiting for a driver.</p>
                <Button className="mt-5" onClick={() => setOnline(true)}>
                  Go online
                </Button>
              </EmptyState>
            ) : (
              <AvailableDeliveries />
            )}
          </>
        )}
        {activeTab === 'active' && <ActiveDeliveries />}
        {activeTab === 'earnings' && <EarningsDashboard />}
      </AppShell>
    </AuthGuard>
  );
}
