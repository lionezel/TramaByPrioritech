'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  MessageCircle,
  ExternalLink,
  Lock,
} from 'lucide-react';
import { useMaintenance } from '@/context/MaintenanceContext';
import { ReportStatus } from '@/types/machine';
import { buildWhatsappMessageForReport, buildWhatsappUrl } from '@/lib/whatsapp';

export default function MechanicCenterPage() {
  const {
    reports,
    machines,
    isMechanicLoggedIn,
    openLoginModal,
    markReportInProgress,
    resolveDamageReport,
  } = useMaintenance();

  const [filterStatus, setFilterStatus] = useState<'ACTIVOS' | ReportStatus | 'TODOS'>('ACTIVOS');
  const [resolvingReportId, setResolvingReportId] = useState<string | null>(null);
  const [diagMecanico, setDiagMecanico] = useState('');
  const [solAplicada, setSolAplicada] = useState('');
  const [repUsados, setRepUsados] = useState('');
  const [incluyoAceiteResolve, setIncluyoAceiteResolve] = useState(false);
  const [mecanicoResolve, setMecanicoResolve] = useState('Carlos Mendoza');

  if (!isMechanicLoggedIn) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-3">
          <Lock className="w-8 h-8 text-slate-400 mx-auto" />
          <h1 className="text-base font-bold text-slate-900">Acceso exclusivo para Mecánico</h1>
          <p className="text-xs text-slate-500">
            Inicia sesión para gestionar y resolver los reportes de daño de la planta.
          </p>
          <button
            onClick={openLoginModal}
            className="mt-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs cursor-pointer"
          >
            Iniciar sesión Mecánico
          </button>
        </div>
      </div>
    );
  }

  const pendingCount = reports.filter((r) => r.estado === 'PENDIENTE').length;
  const inProgressCount = reports.filter((r) => r.estado === 'EN_PROCESO').length;
  const resolvedCount = reports.filter((r) => r.estado === 'RESUELTO').length;

  const filteredReports = reports.filter((r) => {
    if (filterStatus === 'ACTIVOS') return r.estado !== 'RESUELTO';
    if (filterStatus === 'TODOS') return true;
    return r.estado === filterStatus;
  });

  const handleResolveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvingReportId) return;
    await resolveDamageReport({
      reportId: resolvingReportId,
      diagnosticoMecanico: diagMecanico || 'Reparación en planta',
      solucionAplicada: solAplicada || 'Máquina operativa y entregada.',
      repuestosUsados: repUsados
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      cambioAceiteRealizado: incluyoAceiteResolve,
      mecanicoNombre: mecanicoResolve,
    });
    setResolvingReportId(null);
    setDiagMecanico('');
    setSolAplicada('');
    setRepUsados('');
    setIncluyoAceiteResolve(false);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Reportes de Daño</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Órdenes reportadas por los operarios desde los códigos QR de las máquinas.
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 pb-2 border-b border-slate-200">
        {(
          [
            { id: 'ACTIVOS', label: `Activos (${pendingCount + inProgressCount})` },
            { id: 'PENDIENTE', label: `Pendientes (${pendingCount})` },
            { id: 'EN_PROCESO', label: `En reparación (${inProgressCount})` },
            { id: 'RESUELTO', label: `Resueltos (${resolvedCount})` },
            { id: 'TODOS', label: `Todos (${reports.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilterStatus(tab.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
              filterStatus === tab.id
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Clean Reports List */}
      <div className="space-y-3">
        {filteredReports.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
            <h3 className="text-sm font-semibold text-slate-900">No hay reportes en esta vista</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Todas las máquinas operan con normalidad.
            </p>
          </div>
        ) : (
          filteredReports.map((rep) => {
            const machine = machines.find((m) => m.id === rep.machineId);
            return (
              <div
                key={rep.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-900">
                      #{rep.id}
                    </span>
                    <Link
                      href={`/maquina/${rep.machineId}`}
                      className="text-sm font-bold text-slate-900 hover:underline flex items-center gap-1"
                    >
                      {rep.machineId} • {rep.machineName}
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                    </Link>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                        rep.estado === 'PENDIENTE'
                          ? 'bg-red-50 text-red-700 border border-red-200'
                          : rep.estado === 'EN_PROCESO'
                          ? 'bg-amber-50 text-amber-800 border border-amber-200'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}
                    >
                      {rep.estado}
                    </span>
                  </div>

                  <p className="text-xs text-slate-500">
                    {rep.planta} • {rep.linea} ({rep.ubicacionPosicion}) • Operario:{' '}
                    <strong className="text-slate-700">{rep.operarioNombre}</strong>
                  </p>

                  <div className="text-xs text-slate-800 pt-1">
                    <strong>{rep.tipoFalla}:</strong> {rep.descripcion}
                  </div>

                  {rep.solucionAplicada && (
                    <p className="text-xs text-emerald-700 pt-1">
                      <strong>Solución:</strong> {rep.solucionAplicada}
                    </p>
                  )}
                </div>

                {/* Clean Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {rep.estado === 'PENDIENTE' && (
                    <button
                      onClick={() => markReportInProgress(rep.id)}
                      className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-medium cursor-pointer"
                    >
                      Atender
                    </button>
                  )}

                  {rep.estado !== 'RESUELTO' && (
                    <button
                      onClick={() => {
                        setResolvingReportId(rep.id);
                        setMecanicoResolve(rep.mecanicoAsignado.split(' (')[0]);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                    >
                      Marcar resuelto
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modal to Resolve Order */}
      {resolvingReportId && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-bold text-base text-slate-900">
              Resolver orden #{resolvingReportId}
            </h3>
            <form onSubmit={handleResolveSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-500 mb-1">Mecánico</label>
                <input
                  type="text"
                  required
                  value={mecanicoResolve}
                  onChange={(e) => setMecanicoResolve(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Diagnóstico</label>
                <input
                  type="text"
                  required
                  value={diagMecanico}
                  onChange={(e) => setDiagMecanico(e.target.value)}
                  placeholder="Ej: Ajuste de looper / filtro"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Solución aplicada</label>
                <textarea
                  rows={2}
                  required
                  value={solAplicada}
                  onChange={(e) => setSolAplicada(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                />
              </div>
              <label className="flex items-center gap-2 text-slate-700 pt-1">
                <input
                  type="checkbox"
                  checked={incluyoAceiteResolve}
                  onChange={(e) => setIncluyoAceiteResolve(e.target.checked)}
                />
                Se realizó cambio de aceite completo
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setResolvingReportId(null)}
                  className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold"
                >
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
