'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Search,
  Plus,
  Camera,
  ChevronRight,
  Lock,
  Droplets,
  Wrench,
  Calendar,
  Play,
} from 'lucide-react';
import { useMaintenance } from '@/context/MaintenanceContext';
import { TextileMachine } from '@/types/machine';
import { MachineFormModal } from '@/components/MachineFormModal';
import { PlantDropdown } from '@/components/PlantDropdown';
import { getDefaultMachineImage } from '@/lib/image-utils';
import { getMachineHealthVisuals } from '@/lib/machine-health';

export default function HomeDashboardPage() {
  const {
    machines,
    createMachine,
    simulatedDateIso,
    isMechanicLoggedIn,
    openLoginModal,
  } = useMaintenance();

  const [selectedPlanta, setSelectedPlanta] = useState('TODAS');
  const [selectedFilter, setSelectedFilter] = useState<'TODAS' | 'LEJOS' | 'PROXIMO' | 'URGENTE'>('TODAS');
  const [searchQuery, setSearchQuery] = useState('');

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingMachine, setEditingMachine] = useState<TextileMachine | null>(null);

  const todayIso = simulatedDateIso;

  const machinesWithHealth = machines.map((m) => ({
    machine: m,
    health: getMachineHealthVisuals(m, todayIso),
  }));

  const lejosCount = machinesWithHealth.filter((x) => x.health.level === 'LEJOS').length;
  const proximoCount = machinesWithHealth.filter((x) => x.health.level === 'PROXIMO').length;
  const urgenteCount = machinesWithHealth.filter((x) => x.health.level === 'URGENTE').length;

  const uniquePlantas = Array.from(new Set(machines.map((m) => m.planta))).filter(Boolean);
  const countsByPlanta = machines.reduce<Record<string, number>>((acc, m) => {
    if (m.planta) {
      acc[m.planta] = (acc[m.planta] || 0) + 1;
    }
    return acc;
  }, {});

  const nextMachineNumber =
    machines.length > 0 ? Math.max(...machines.map((m) => m.numeroMaquina)) + 1 : 1;

  const filteredItems = machinesWithHealth.filter(({ machine: m, health }) => {
    if (selectedPlanta !== 'TODAS' && m.planta !== selectedPlanta) return false;
    if (selectedFilter !== 'TODAS' && health.level !== selectedFilter) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        m.id.toLowerCase().includes(q) ||
        m.codigoInterno.toLowerCase().includes(q) ||
        m.nombre.toLowerCase().includes(q) ||
        m.marca.toLowerCase().includes(q) ||
        m.modelo.toLowerCase().includes(q) ||
        m.operarioAsignado.toLowerCase().includes(q)
      );
    }

    return true;
  });

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Top Header with subtle Indigo accent */}
      <div className="bg-gradient-to-r from-indigo-50/70 via-white to-emerald-50/50 border border-slate-200/80 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 bg-indigo-50 border border-indigo-100 px-2.5 py-0.5 rounded-full">
            Semáforo Preventivo y de Aceites
          </span>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-1.5">
            Máquinas en Planta ({machines.length})
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Cada máquina cambia suavemente de color según qué tan lejos o próxima esté a su cambio
            de aceite o mantenimiento preventivo.
          </p>
        </div>

        {isMechanicLoggedIn && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              href="/calendario"
              className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-indigo-700 border border-indigo-200 font-semibold text-xs flex items-center gap-1.5 shadow-2xs transition"
            >
              <Calendar className="w-4 h-4" />
              Calendario y Tareas
            </Link>

            <button
              onClick={() => setIsCreateOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow-xs transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Agregar máquina
            </button>
          </div>
        )}
      </div>

      {/* Color Legend & Interactive Filter Pills */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white border border-slate-200/80 rounded-2xl p-3.5 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setSelectedFilter('TODAS')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
              selectedFilter === 'TODAS'
                ? 'bg-slate-800 text-white'
                : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            Todas ({machines.length})
          </button>

          <button
            onClick={() => setSelectedFilter('LEJOS')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition cursor-pointer ${
              selectedFilter === 'LEJOS'
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-emerald-50/70 text-emerald-800 border-emerald-200 hover:bg-emerald-100/70'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            Lejos de cambio / Al día ({lejosCount})
          </button>

          <button
            onClick={() => setSelectedFilter('PROXIMO')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition cursor-pointer ${
              selectedFilter === 'PROXIMO'
                ? 'bg-amber-500 text-white border-amber-500'
                : 'bg-amber-50/80 text-amber-800 border-amber-200 hover:bg-amber-100/70'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            Próximo cambio 1–7 días ({proximoCount})
          </button>

          <button
            onClick={() => setSelectedFilter('URGENTE')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition cursor-pointer ${
              selectedFilter === 'URGENTE'
                ? 'bg-rose-600 text-white border-rose-600'
                : 'bg-rose-50/80 text-rose-800 border-rose-200 hover:bg-rose-100/70'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-rose-500" />
            Cambio vencido / Con daño ({urgenteCount})
          </button>
        </div>

        {machines.length > 0 && (
          <div className="flex items-center gap-2">
            {uniquePlantas.length > 1 && (
              <PlantDropdown
                value={selectedPlanta}
                onChange={setSelectedPlanta}
                plantas={uniquePlantas}
                countsByPlanta={countsByPlanta}
                totalCount={machines.length}
                align="left"
              />
            )}

            <div className="relative flex-1 sm:w-52">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar código o marca..."
                className="bg-slate-50 border border-slate-200 focus:border-indigo-400 outline-none text-slate-900 text-xs rounded-xl pl-8 pr-3 py-2 w-full"
              />
            </div>
          </div>
        )}
      </div>

      {/* Empty State */}
      {machines.length === 0 ? (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-12 text-center space-y-3 shadow-2xs">
          <h2 className="text-base font-semibold text-slate-900">
            Aún no hay máquinas registradas
          </h2>
          {isMechanicLoggedIn ? (
            <>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Crea tu primera máquina textil con su foto, fechas de cambio de aceite y preventivo.
                La tarjeta tomará automáticamente un color verde suave, ámbar suave o coral suave
                según la fecha de su próximo mantenimiento.
              </p>
              <div className="flex items-center justify-center pt-2">
                <button
                  onClick={() => setIsCreateOpen(true)}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Crear primera máquina
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Inicia sesión como Mecánico para crear las máquinas de la planta y generar sus
                códigos QR. (Clave por defecto: <strong>123</strong>)
              </p>
              <div className="flex items-center justify-center pt-2">
                <button
                  onClick={openLoginModal}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Lock className="w-4 h-4" />
                  Iniciar sesión Mecánico
                </button>
              </div>
            </>
          )}
        </div>
      ) : (
        /* Dynamic Color-Shifting Machine Cards Grid */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map(({ machine: m, health }) => {
            const photoSrc =
              m.fotoUrl ||
              getDefaultMachineImage(m.categoria, m.marca, m.modelo, m.id, health.healthTone);

            return (
              <div
                key={m.id}
                className={`rounded-2xl border transition overflow-hidden flex flex-col justify-between group shadow-2xs ${health.cardBg} ${health.cardBorder}`}
              >
                <div>
                  {/* Subtle Top Color Accent Bar */}
                  <div className={`h-1.5 w-full ${health.topAccentBar}`} />

                  {/* Clean Photo Header */}
                  <div className="relative h-36 bg-white/60 border-b border-slate-200/60 overflow-hidden">
                    <Link href={`/maquina/${m.id}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photoSrc}
                        alt={m.nombre}
                        className="w-full h-full object-cover"
                      />
                    </Link>

                    <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-lg bg-white/95 border border-slate-200 text-slate-900 font-mono font-bold text-xs shadow-2xs">
                      {m.id}
                    </span>

                    <span
                      className={`absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold flex items-center gap-1.5 shadow-2xs ${health.badgeCls}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${health.dotCls}`} />
                      {health.statusLabel}
                    </span>

                    {isMechanicLoggedIn && (
                      <button
                        onClick={() => setEditingMachine(m)}
                        className="absolute bottom-2 right-2 px-2.5 py-1 rounded-lg bg-white/95 hover:bg-white text-slate-700 border border-slate-200 text-[11px] font-medium flex items-center gap-1 shadow-2xs transition cursor-pointer"
                      >
                        <Camera className="w-3 h-3 text-indigo-600" />
                        <span>Foto / Editar</span>
                      </button>
                    )}
                  </div>

                  {/* Card Body */}
                  <Link href={`/maquina/${m.id}`} className="block p-4 space-y-3">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-bold text-sm text-slate-900 truncate">
                          {m.nombre}
                        </h3>
                        <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {m.marca} {m.modelo} • {m.planta.split(' - ')[0]} ({m.linea})
                      </p>
                    </div>

                    {/* Subtle Dual Countdown Bars (Oil Change + Preventive Maintenance) */}
                    <div className="bg-white/80 rounded-xl p-3 border border-slate-200/70 space-y-2.5 text-xs">
                      {/* Oil Countdown */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-600 flex items-center gap-1 font-medium">
                            <Droplets className="w-3.5 h-3.5 text-slate-400" />
                            Aceite ({m.viscosidadAceite})
                          </span>
                          <span
                            className={`text-[11px] font-semibold ${
                              health.oilDaysLeft <= 0
                                ? 'text-rose-700'
                                : health.oilDaysLeft <= 7
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                            }`}
                          >
                            {health.oilDaysLeft < 0
                              ? `Vencido (${Math.abs(health.oilDaysLeft)}d)`
                              : health.oilDaysLeft === 0
                              ? 'Toca hoy'
                              : `En ${health.oilDaysLeft} días`}
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${health.oilBarCls}`}
                            style={{ width: `${health.oilDaysLeft <= 0 ? 100 : health.oilPercent}%` }}
                          />
                        </div>
                      </div>

                      {/* Preventive Countdown */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-600 flex items-center gap-1 font-medium">
                            <Wrench className="w-3.5 h-3.5 text-slate-400" />
                            Preventivo general
                          </span>
                          <span
                            className={`text-[11px] font-semibold ${
                              health.prevDaysLeft <= 0
                                ? 'text-rose-700'
                                : health.prevDaysLeft <= 5
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                            }`}
                          >
                            {health.prevDaysLeft < 0
                              ? `Vencido (${Math.abs(health.prevDaysLeft)}d)`
                              : health.prevDaysLeft === 0
                              ? 'Toca hoy'
                              : `En ${health.prevDaysLeft} días`}
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${health.prevBarCls}`}
                            style={{ width: `${health.prevDaysLeft <= 0 ? 100 : health.prevPercent}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: Create New Machine (Only Mechanic) */}
      {isCreateOpen && isMechanicLoggedIn && (
        <MachineFormModal
          nextMachineNumber={nextMachineNumber}
          onClose={() => setIsCreateOpen(false)}
          onSave={async (newMachine) => {
            await createMachine(newMachine);
          }}
        />
      )}

      {/* Modal: Edit Existing Machine & Photo (Only Mechanic) */}
      {editingMachine && isMechanicLoggedIn && (
        <MachineFormModal
          initialMachine={editingMachine}
          nextMachineNumber={editingMachine.numeroMaquina}
          onClose={() => setEditingMachine(null)}
          onSave={async (updatedMachine) => {
            await createMachine(updatedMachine);
          }}
        />
      )}
    </div>
  );
}
