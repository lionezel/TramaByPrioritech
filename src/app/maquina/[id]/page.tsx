import React from 'react';
import { MachineDetailView } from '@/components/maquina/MachineDetailView';

export function generateStaticParams() {
  const ids = Array.from({ length: 120 }, (_, i) => ({
    id: `MAQ-${String(i + 1).padStart(3, '0')}`,
  }));
  return ids;
}

export default async function MachinePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <MachineDetailView initialId={id} />;
}
