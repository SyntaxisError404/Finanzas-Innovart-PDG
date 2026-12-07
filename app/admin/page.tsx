import React from 'react';
import { redirect } from 'next/navigation';
import FinanzasDashboard from '@/components/FinanzasDashboard';
import { getAuthenticatedUser } from '@/lib/auth';
import { readFinanzasStore } from '@/lib/finanzas-store';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect('/');
  }

  const store = await readFinanzasStore();
  const tasaUsdInicial = Number(process.env.NEXT_PUBLIC_TASA_USD) || 50;

  return (
    <FinanzasDashboard
      initialStore={store}
      tasaUsdInicial={tasaUsdInicial}
      currentUsername={user.username}
    />
  );
}
