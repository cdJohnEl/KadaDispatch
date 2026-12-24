'use client';

import { useState } from 'react';
import { AuthGuard } from '@/components/auth/AuthGuard';
import { CreateDeliveryForm } from '@/components/seller/CreateDeliveryForm';
import { DeliveryList } from '@/components/seller/DeliveryList';
import { BulkUpload } from '@/components/seller/BulkUpload';
import { AnalyticsDashboard } from '@/components/seller/AnalyticsDashboard';
import { AppShell, type ShellTab } from '@/components/delivery/AppShell';
import { ChartNoAxesColumn, Package, Plus, Upload } from 'lucide-react';
import { signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useRouter } from 'next/navigation';

type Tab = 'deliveries' | 'create' | 'bulk' | 'analytics';

const TABS: ShellTab<Tab>[] = [
  { id: 'deliveries', label: 'Deliveries', icon: Package },
  { id: 'create', label: 'New', icon: Plus },
  { id: 'bulk', label: 'Upload CSV', icon: Upload },
  { id: 'analytics', label: 'Results', icon: ChartNoAxesColumn },
];

export default function SellerDashboard() {
  const [activeTab, setActiveTab] = useState<Tab>('deliveries');
  const router = useRouter();

  const handleSignOut = async () => {
    await signOut(auth);
    router.push('/');
  };

  return (
    <AuthGuard requiredRole="seller">
      <AppShell role="Seller" tabs={TABS} active={activeTab} onSelect={setActiveTab} onSignOut={handleSignOut}>
        {activeTab === 'deliveries' && <DeliveryList />}
        {activeTab === 'create' && <CreateDeliveryForm />}
        {activeTab === 'bulk' && <BulkUpload />}
        {activeTab === 'analytics' && <AnalyticsDashboard />}
      </AppShell>
    </AuthGuard>
  );
}
