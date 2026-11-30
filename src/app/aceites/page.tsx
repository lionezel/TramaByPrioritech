'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Search,
  ExternalLink,
  Lock,
} from 'lucide-react';
import { useMaintenance } from '@/context/MaintenanceContext';
import { TextileMachine } from '@/types/machine';

export default function OilAndPreventivePage() {
  const { machines, registerOilChange, isMechanicLoggedIn, openLoginModal } = useMaintenance();
  const [filterMode, setFilterMode] = useState<'ALERTAS' | 'PROXIMOS' | 'TODAS'>('ALERTAS');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedMachineForOil, setSelectedMachineForOil] = useState<TextileMachine | null>(null);
  const [oilMecanico, setOilMecanico] = useState('Carlos Mendoza');
  const [oilCantidad, setOilCantidad] = useState(800);
  const [oilCambioFiltro, setOilCambioFiltro] = useState(true);
  const [oilNotas, setOilNotas] = useState('Cambio de aceite y limpieza de filtro.');

  if (!isMechanicLoggedIn) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-3">
          <Lock className="w-8 h-8 text-slate-400 mx-auto" />
          <h1 className="text-base font-bold text-slate-900">Acceso exclusivo para Mecánico</h1>
          <p className="text-xs text-slate-500">
            Inicia sesión para gestionar el cronograma y registro de cambios de aceite.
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

  const todayIso = new Date().toISOString().split('T')[0];

  const getDaysToOil = (m: TextileMachine) =>
    Math.ceil(
      (new Date(m.proximoCambioAceite).getTime() - new Date(todayIso).getTime()) /
        (1000 * 3600 * 24)
    );

  const overdueOrCritical = machines.filter(
    (m) =>
      getDaysToOil(m) <= 0 ||
      m.nivelAceiteActual === 'CRITICO' ||
      m.nivelAceiteActual === 'BAJO'
  );

  const filteredMachines = machines
    .filter((m) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          m.id.toLowerCase().includes(q) ||
          m.nombre.toLowerCase().includes(q) ||
          m.marca.toLowerCase().includes(q) ||
          m.tipoAceite.toLowerCase().includes(q);
        if (!match) return false;
      }

      const days = getDaysToOil(m);
      if (filterMode === 'ALERTAS') {
        return days <= 3 || m.nivelAceiteActual === 'CRITICO' || m.nivelAceiteActual === 'BAJO';
      }
      if (filterMode === 'PROXIMOS') {
        return days <= 10;
      }
      return true;
    })
    .sort((a, b) => getDaysToOil(a) - getDaysToOil(b));

  const handleQuickOilSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMachineForOil) return;
    await registerOilChange({
      machineId: selectedMachineForOil.id,
      mecanico: oilMecanico,
      tipoAceiteUsado: selectedMachineForOil.tipoAceite,
      cantidadAceiteMl: oilCantidad,
      cambioFiltro: oilCambioFiltro,
      observaciones: oilNotas,
    });
    setSelectedMachineForOil(null);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Control de Aceites</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Cronograma de cambio de aceite y estado de lubricación por máquina.
        </p>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-200">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setFilterMode('ALERTAS')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
              filterMode === 'ALERTAS'
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600 border border-slate-200'
            }`}
          >
            Requieren cambio ({overdueOrCritical.length})
          </button>
          <button
            onClick={() => setFilterMode('PROXIMOS')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
              filterMode === 'PROXIMOS'
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600 border border-slate-200'
            }`}
          >
            Próximos 10 días
          </button>
          <button
            onClick={() => setFilterMode('TODAS')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
              filterMode === 'TODAS'
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600 border border-slate-200'
            }`}
          >
            Todas ({machines.length})
          </button>
        </div>

        <div className="relative sm:w-60">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar máquina o aceite..."
            className="bg-white border border-slate-200 text-slate-900 text-xs rounded-lg pl-8 pr-3 py-2 w-full"
          />
        </div>
      </div>

      {/* Simple List */}
      <div className="space-y-3">
        {filteredMachines.map((m) => {
          const days = getDaysToOil(m);
          return (
            <div
              key={m.id}
              className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-900 font-mono font-bold text-xs">
                    {m.id}
                  </span>
                  <Link
                    href={`/maquina/${m.id}`}
                    className="font-semibold text-sm text-slate-900 hover:underline flex items-center gap-1"
                  >
                    {m.nombre} ({m.marca} {m.modelo})
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                  </Link>
                </div>
                <p className="text-xs text-slate-500">
                  Aceite: <strong className="text-slate-700">{m.tipoAceite}</strong> ({m.capacidadCarterMl} ml) • Filtro: {m.referenciaFiltroAceite}
                </p>
                <p className="text-xs text-slate-500">
                  Último cambio: {m.ultimoCambioAceite} • Próximo:{' '}
                  <strong className={days <= 0 ? 'text-amber-700' : 'text-slate-800'}>
                    {m.proximoCambioAceite} ({days <= 0 ? 'Vencido' : `en ${days} días`})
                  </strong>
                </p>
              </div>

              <button
                onClick={() => {
                  setSelectedMachineForOil(m);
                  setOilCantidad(m.capacidadCarterMl);
                  setOilMecanico(m.mecanicoAsignado.split(' (')[0]);
                }}
                className="self-start sm:self-center px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs shrink-0 cursor-pointer"
              >
                Registrar cambio
              </button>
            </div>
          );
        })}
      </div>

      {/* Modal: Registrar Cambio de Aceite */}
      {selectedMachineForOil && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-bold text-base text-slate-900">
              Registrar cambio de aceite — {selectedMachineForOil.id}
            </h3>
            <form onSubmit={handleQuickOilSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-slate-500 mb-1">Cantidad (ml)</label>
                  <input
                    type="number"
                    required
                    value={oilCantidad}
                    onChange={(e) => setOilCantidad(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Mecánico</label>
                  <input
                    type="text"
                    required
                    value={oilMecanico}
                    onChange={(e) => setOilMecanico(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-slate-700 pt-1">
                <input
                  type="checkbox"
                  checked={oilCambioFiltro}
                  onChange={(e) => setOilCambioFiltro(e.target.checked)}
                />
                Se reemplazó filtro ({selectedMachineForOil.referenciaFiltroAceite})
              </label>
              <div>
                <label className="block text-slate-500 mb-1">Observaciones</label>
                <textarea
                  rows={2}
                  value={oilNotas}
                  onChange={(e) => setOilNotas(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedMachineForOil(null)}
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
