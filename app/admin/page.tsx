import React from 'react';
import { redirect } from 'next/navigation';
import FinanzasDashboard from '@/components/FinanzasDashboard';
import { getAuthenticatedUser } from '@/lib/auth';
import { fetchLiveBcvRate } from '@/lib/bcv-rate';
import { readFinanzasStore } from '@/lib/finanzas-store';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect('/');
  }

  const [store, bcvInfo] = await Promise.all([
    readFinanzasStore(),
    fetchLiveBcvRate(),
  ]);

  return (
    <FinanzasDashboard
      initialStore={store}
      tasaUsdInicial={bcvInfo.rate}
      isBcvLive={bcvInfo.isLive}
      currentUsername={user.username}
    />
  );
}
