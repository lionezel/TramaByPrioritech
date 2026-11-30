'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Droplets,
  Wrench,
  AlertTriangle,
  Clock,
  Lock,
  Plus,
  ExternalLink,
  Check,
  Trash2,
  MessageCircle,
  BellRing,
} from 'lucide-react';
import { useMaintenance } from '@/context/MaintenanceContext';
import { TextileMachine } from '@/types/machine';
import {
  buildWhatsappTomorrowReminderMessage,
  buildWhatsappUrl,
  TomorrowTaskSummary,
} from '@/lib/whatsapp';

type PeriodFilter = 'DIA' | 'SEMANA' | 'MES' | 'TODAS';

interface CustomMechanicTask {
  id: string;
  machineId: string;
  titulo: string;
  fecha: string; // YYYY-MM-DD
  completada: boolean;
}

interface ScheduledTaskItem {
  id: string;
  machine: TextileMachine;
  fecha: string; // YYYY-MM-DD
  daysFromToday: number;
  tipo: 'ACEITE' | 'PREVENTIVO' | 'DANO' | 'PERSONALIZADA';
  titulo: string;
  detalle: string;
  isProjection?: boolean; // True if it's a future recurring cycle beyond the first next date
  customTaskId?: string;
  completada?: boolean;
}

const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const DAY_NAMES_SHORT = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

function addDaysIso(baseIso: string, days: number): string {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function diffDaysIso(targetIso: string, todayIso: string): number {
  const [ty, tm, td] = targetIso.split('-').map(Number);
  const [oy, om, od] = todayIso.split('-').map(Number);
  const tDate = new Date(ty, tm - 1, td);
  const oDate = new Date(oy, om - 1, od);
  return Math.round((tDate.getTime() - oDate.getTime()) / (1000 * 3600 * 24));
}

function formatHumanDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('es-CO', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  });
}

export default function MechanicCalendarPage() {
  const {
    machines,
    reports,
    maintenanceLogs,
    settings,
    simulatedDateIso,
    isMechanicLoggedIn,
    mechanicName,
    openLoginModal,
    registerOilChange,
    registerPreventiveMaintenance,
  } = useMaintenance();

  const todayIso = simulatedDateIso;
  const [todayY, todayM] = todayIso.split('-').map(Number);

  const [currentYear, setCurrentYear] = useState(todayY);
  const [currentMonth, setCurrentMonth] = useState(todayM - 1); // 0-indexed
  const [selectedDateIso, setSelectedDateIso] = useState<string>(todayIso);
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>('SEMANA');
  const [selectedMachineFilter, setSelectedMachineFilter] = useState<string>('TODAS');

  // Custom tasks stored in localStorage so mechanic can add extra tasks to any day
  const [customTasks, setCustomTasks] = useState<CustomMechanicTask[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('textil_custom_mechanic_tasks_v1');
        if (saved) return JSON.parse(saved);
      } catch {
        // ignore
      }
    }
    return [];
  });

  const [showAddTaskModal, setShowAddTaskModal] = useState(false);
  const [newTaskMachineId, setNewTaskMachineId] = useState('');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDate, setNewTaskDate] = useState(todayIso);

  const [completedToast, setCompletedToast] = useState<string | null>(null);

  const saveCustomTasks = (next: CustomMechanicTask[]) => {
    setCustomTasks(next);
    if (typeof window !== 'undefined') {
      localStorage.setItem('textil_custom_mechanic_tasks_v1', JSON.stringify(next));
    }
  };

  // Build all scheduled maintenance items (Oil changes, Preventives, Active Damages, Custom tasks)
  // including recurring projections for the next 90 days so the monthly calendar shows every day a maintenance falls!
  const allScheduledTasks = useMemo(() => {
    const items: ScheduledTaskItem[] = [];

    for (const m of machines) {
      if (selectedMachineFilter !== 'TODAS' && m.id !== selectedMachineFilter) continue;

      // 1. Primary Next Oil Change + next 2 recurring cycles
      const oilFreq = Math.max(7, m.frecuenciaCambioAceiteDias || 30);
      for (let cycle = 0; cycle < 3; cycle++) {
        const cycleDate =
          cycle === 0 ? m.proximoCambioAceite : addDaysIso(m.proximoCambioAceite, oilFreq * cycle);
        const days = diffDaysIso(cycleDate, todayIso);
        items.push({
          id: `OIL-${m.id}-${cycleDate}`,
          machine: m,
          fecha: cycleDate,
          daysFromToday: days,
          tipo: 'ACEITE',
          titulo: `Cambio de Aceite (${m.viscosidadAceite})`,
          detalle: `${m.tipoAceite} • ${m.capacidadCarterMl} ml • Filtro: ${m.referenciaFiltroAceite}`,
          isProjection: cycle > 0,
        });
      }

      // 2. Primary Next Preventive Maintenance + next 3 recurring cycles
      const prevFreq = Math.max(5, m.frecuenciaPreventivoDias || 15);
      for (let cycle = 0; cycle < 4; cycle++) {
        const cycleDate =
          cycle === 0
            ? m.proximoMantenimientoPreventivo
            : addDaysIso(m.proximoMantenimientoPreventivo, prevFreq * cycle);
        const days = diffDaysIso(cycleDate, todayIso);
        items.push({
          id: `PREV-${m.id}-${cycleDate}`,
          machine: m,
          fecha: cycleDate,
          daysFromToday: days,
          tipo: 'PREVENTIVO',
          titulo: `Mantenimiento Preventivo General`,
          detalle:
            m.checklistPreventivo.slice(0, 2).join(' • ') ||
            `Revisión cada ${m.frecuenciaPreventivoDias} días`,
          isProjection: cycle > 0,
        });
      }
    }

    // 3. Active Damage Reports
    for (const rep of reports) {
      if (rep.estado === 'RESUELTO') continue;
      if (selectedMachineFilter !== 'TODAS' && rep.machineId !== selectedMachineFilter) continue;
      const m = machines.find((x) => x.id === rep.machineId);
      if (!m) continue;
      const repDate = rep.createdAt.split('T')[0];
      items.push({
        id: `REP-${rep.id}`,
        machine: m,
        fecha: repDate,
        daysFromToday: diffDaysIso(repDate, todayIso),
        tipo: 'DANO',
        titulo: `Reparar Daño: ${rep.tipoFalla}`,
        detalle: `${rep.descripcion} (Reportado por ${rep.operarioNombre})`,
      });
    }

    // 4. Custom Mechanic Tasks
    for (const ct of customTasks) {
      if (selectedMachineFilter !== 'TODAS' && ct.machineId !== selectedMachineFilter) continue;
      const m = machines.find((x) => x.id === ct.machineId) || machines[0];
      if (!m) continue;
      items.push({
        id: `CUSTOM-${ct.id}`,
        machine: m,
        fecha: ct.fecha,
        daysFromToday: diffDaysIso(ct.fecha, todayIso),
        tipo: 'PERSONALIZADA',
        titulo: ct.titulo,
        detalle: `Tarea programada manualmente para ${m.id}`,
        customTaskId: ct.id,
        completada: ct.completada,
      });
    }

    return items.sort((a, b) => a.fecha.localeCompare(b.fecha));
  }, [machines, reports, customTasks, selectedMachineFilter, todayIso]);

  if (!isMechanicLoggedIn) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-3 shadow-2xs">
          <Lock className="w-8 h-8 text-slate-400 mx-auto" />
          <h1 className="text-base font-bold text-slate-900">
            Calendario y Tareas del Mecánico
          </h1>
          <p className="text-xs text-slate-500">
            Inicia sesión como Mecánico para ver el calendario de mantenimientos y tus tareas por
            día, semana o mes.
          </p>
          <button
            onClick={openLoginModal}
            className="mt-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs cursor-pointer"
          >
            Iniciar sesión Mecánico
          </button>
        </div>
      </div>
    );
  }

  // Filter tasks for the Task List panel based on PeriodFilter ('DIA' | 'SEMANA' | 'MES' | 'TODAS')
  const filteredTaskList = allScheduledTasks.filter((t) => {
    if (periodFilter === 'DIA') {
      // Show tasks for selectedDateIso (or overdue tasks if selectedDateIso is today)
      if (selectedDateIso === todayIso) {
        return t.fecha === selectedDateIso || (!t.isProjection && t.daysFromToday <= 0);
      }
      return t.fecha === selectedDateIso;
    }
    if (periodFilter === 'SEMANA') {
      // Overdue + next 7 days from selectedDateIso
      const diff = diffDaysIso(t.fecha, selectedDateIso);
      return (!t.isProjection && t.daysFromToday <= 0) || (diff >= 0 && diff <= 7);
    }
    if (periodFilter === 'MES') {
      // Tasks falling in the currently viewed calendar month (or overdue)
      const [y, m] = t.fecha.split('-').map(Number);
      return (
        (y === currentYear && m - 1 === currentMonth) ||
        (!t.isProjection && t.daysFromToday < 0)
      );
    }
    return !t.isProjection;
  });

  // Build Calendar Month Grid (Monday-first)
  const firstDayOfMonth = new Date(currentYear, currentMonth, 1);
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  // Convert Sunday=0..Saturday=6 to Monday=0..Sunday=6
  const startOffset = (firstDayOfMonth.getDay() + 6) % 7;

  const calendarCells: Array<{ dayNum: number | null; iso: string | null }> = [];
  for (let i = 0; i < startOffset; i++) {
    calendarCells.push({ dayNum: null, iso: null });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const mm = String(currentMonth + 1).padStart(2, '0');
    const dd = String(d).padStart(2, '0');
    calendarCells.push({ dayNum: d, iso: `${currentYear}-${mm}-${dd}` });
  }

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  const handleQuickCompleteTask = async (task: ScheduledTaskItem) => {
    if (task.tipo === 'ACEITE') {
      await registerOilChange({
        machineId: task.machine.id,
        mecanico: mechanicName,
        tipoAceiteUsado: task.machine.tipoAceite,
        cantidadAceiteMl: task.machine.capacidadCarterMl,
        cambioFiltro: true,
        observaciones: `Cambio de aceite completado desde el Calendario de Tareas (${todayIso}).`,
      });
      setCompletedToast(
        `✓ Cambio de aceite de ${task.machine.id} completado. Próximo cambio reprogramado en ${task.machine.frecuenciaCambioAceiteDias} días.`
      );
      setTimeout(() => setCompletedToast(null), 4000);
    } else if (task.tipo === 'PREVENTIVO') {
      await registerPreventiveMaintenance({
        machineId: task.machine.id,
        mecanico: mechanicName,
        repuestosCambiados: [],
        observaciones: `Mantenimiento preventivo completado desde el Calendario de Tareas (${todayIso}).`,
        incluyoCambioAceite: false,
      });
      setCompletedToast(
        `✓ Preventivo de ${task.machine.id} completado. Próximo preventivo reprogramado en ${task.machine.frecuenciaPreventivoDias} días.`
      );
      setTimeout(() => setCompletedToast(null), 4000);
    } else if (task.tipo === 'PERSONALIZADA' && task.customTaskId) {
      const updated = customTasks.map((ct) =>
        ct.id === task.customTaskId ? { ...ct, completada: !ct.completada } : ct
      );
      saveCustomTasks(updated);
    }
  };

  const handleAddCustomTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    const targetMachineId = newTaskMachineId || machines[0]?.id || 'MAQ-001';
    const created: CustomMechanicTask = {
      id: `T-${Date.now()}`,
      machineId: targetMachineId,
      titulo: newTaskTitle.trim(),
      fecha: newTaskDate || todayIso,
      completada: false,
    };
    saveCustomTasks([...customTasks, created]);
    setNewTaskTitle('');
    setShowAddTaskModal(false);
  };

  const handleDeleteCustomTask = (customId: string) => {
    saveCustomTasks(customTasks.filter((c) => c.id !== customId));
  };

  // Count tasks for today, tomorrow, this week, and this month
  const tomorrowIso = addDaysIso(todayIso, 1);
  const tomorrowTasks = allScheduledTasks.filter((t) => t.fecha === tomorrowIso);

  const handleSendTomorrowReminderToWhatsapp = async () => {
    const summaryList: TomorrowTaskSummary[] = tomorrowTasks.map((t) => ({
      machineId: t.machine.id,
      machineName: `${t.machine.nombre} (${t.machine.marca} ${t.machine.modelo})`,
      ubicacion: `${t.machine.planta.split(' - ')[0]} • ${t.machine.linea}`,
      tipo: t.tipo === 'ACEITE' ? 'ACEITE' : t.tipo === 'PREVENTIVO' ? 'PREVENTIVO' : 'PERSONALIZADA',
      detalle: t.detalle,
      fecha: t.fecha,
    }));

    const msg = buildWhatsappTomorrowReminderMessage(
      summaryList,
      settings.nombreMecanicoJefe || mechanicName,
      tomorrowIso
    );

    try {
      const res = await fetch('/api/notify-whatsapp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: settings.whatsappMecanicoJefe,
          message: msg,
          callmebotApiKey: settings.callmebotApiKey,
          webhookWhatsappUrl: settings.webhookWhatsappUrl,
        }),
      });
      const data = await res.json();
      if (data.sentAutomatically) {
        setCompletedToast(
          `✓ Recordatorio de mañana enviado automáticamente a tu WhatsApp (+${settings.whatsappMecanicoJefe}).`
        );
        setTimeout(() => setCompletedToast(null), 5000);
      } else {
        window.open(data.waMeUrl || buildWhatsappUrl(settings.whatsappMecanicoJefe, msg), '_blank');
      }
    } catch {
      window.open(buildWhatsappUrl(settings.whatsappMecanicoJefe, msg), '_blank');
    }
  };

  const todayTasksCount = allScheduledTasks.filter(
    (t) => t.fecha === todayIso || (!t.isProjection && t.daysFromToday <= 0)
  ).length;
  const weekTasksCount = allScheduledTasks.filter(
    (t) =>
      (!t.isProjection && t.daysFromToday <= 0) ||
      (t.daysFromToday >= 0 && t.daysFromToday <= 7)
  ).length;
  const monthTasksCount = allScheduledTasks.filter((t) => {
    const [y, m] = t.fecha.split('-').map(Number);
    return y === currentYear && m - 1 === currentMonth;
  }).length;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Top Header */}
      <div className="bg-gradient-to-r from-indigo-50/70 via-white to-emerald-50/50 border border-slate-200/80 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 bg-indigo-50 border border-indigo-100 px-2.5 py-0.5 rounded-full">
            Agenda del Mecánico • {mechanicName}
          </span>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-1.5">
            Calendario y Tareas de Mantenimiento
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Visualiza qué días caen los cambios de aceite y preventivos de cada máquina y gestiona
            tus tareas por día, semana o mes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {machines.length > 0 && (
            <button
              onClick={() => {
                setNewTaskMachineId(machines[0]?.id || '');
                setNewTaskDate(selectedDateIso);
                setShowAddTaskModal(true);
              }}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow-xs transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Nueva tarea manual
            </button>
          )}
        </div>
      </div>

      {/* Toast confirmation when mechanic completes a task */}
      {completedToast && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl px-4 py-3 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{completedToast}</span>
        </div>
      )}

      {/* Filter Bar: Period (Día / Semana / Mes) & Machine Filter */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => {
              setSelectedDateIso(todayIso);
              setPeriodFilter('DIA');
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
              periodFilter === 'DIA'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            Tareas del Día ({todayTasksCount})
          </button>

          <button
            onClick={() => setPeriodFilter('SEMANA')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
              periodFilter === 'SEMANA'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            Esta Semana ({weekTasksCount})
          </button>

          <button
            onClick={() => setPeriodFilter('MES')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
              periodFilter === 'MES'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            Este Mes ({monthTasksCount})
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">Máquina:</span>
          <select
            value={selectedMachineFilter}
            onChange={(e) => setSelectedMachineFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl px-3 py-2 font-medium"
          >
            <option value="TODAS">Todas las máquinas ({machines.length})</option>
            {machines.map((m) => (
              <option key={m.id} value={m.id}>
                {m.id} — {m.nombre}
              </option>
            ))}
          </select>
        </div>
      </div>

      {machines.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-3">
          <CalendarIcon className="w-8 h-8 text-slate-400 mx-auto" />
          <h2 className="text-base font-semibold text-slate-900">
            Aún no hay máquinas para programar en el calendario
          </h2>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            En cuanto crees tus máquinas en la sección &ldquo;Máquinas&rdquo;, el calendario
            calculará automáticamente todos los días en que caen sus cambios de aceite y
            mantenimientos preventivos.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white font-semibold text-xs mt-2"
          >
            Ir a crear máquinas
          </Link>
        </div>
      ) : (
        /* Main Split Layout: Monthly Calendar (Left 7 cols) + Task List (Right 5 cols) */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: Interactive Monthly Calendar Grid */}
          <div className="lg:col-span-7 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-4">
            {/* Calendar Month Header */}
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {MONTH_NAMES[currentMonth]} {currentYear}
                </h2>
                <p className="text-xs text-slate-500">
                  Toca cualquier día para ver los mantenimientos que caen en esa fecha
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => {
                    setCurrentYear(todayY);
                    setCurrentMonth(todayM - 1);
                    setSelectedDateIso(todayIso);
                    setPeriodFilter('DIA');
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium cursor-pointer"
                >
                  Hoy
                </button>
                <button
                  onClick={handlePrevMonth}
                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={handleNextMonth}
                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Subtle Legend */}
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 pb-2 border-b border-slate-100">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-100 border border-amber-300 inline-block" />
                Cambio de Aceite
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-indigo-100 border border-indigo-300 inline-block" />
                Mantenimiento Preventivo
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-rose-100 border border-rose-300 inline-block" />
                Daño / Vencido
              </span>
            </div>

            {/* Weekday Headers */}
            <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-slate-400 uppercase">
              {DAY_NAMES_SHORT.map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>

            {/* Calendar Days Grid */}
            <div className="grid grid-cols-7 gap-1.5">
              {calendarCells.map((cell, idx) => {
                if (!cell.dayNum || !cell.iso) {
                  return (
                    <div
                      key={`empty-${idx}`}
                      className="h-24 rounded-xl bg-slate-50/40 border border-transparent"
                    />
                  );
                }

                const isToday = cell.iso === todayIso;
                const isSelected = cell.iso === selectedDateIso;
                const dayTasks = allScheduledTasks.filter((t) => t.fecha === cell.iso);
                const dayLogs = maintenanceLogs.filter(
                  (l) => l.fecha.split('T')[0] === cell.iso
                );

                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => {
                      setSelectedDateIso(cell.iso!);
                      setPeriodFilter('DIA');
                    }}
                    className={`h-24 rounded-xl p-1.5 border text-left flex flex-col justify-between transition cursor-pointer overflow-hidden ${
                      isSelected
                        ? 'bg-indigo-50/60 border-indigo-500 ring-1 ring-indigo-500'
                        : isToday
                        ? 'bg-emerald-50/40 border-emerald-300'
                        : dayTasks.length > 0
                        ? 'bg-white border-slate-200 hover:border-indigo-300'
                        : 'bg-slate-50/50 border-slate-100 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span
                        className={`text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center ${
                          isToday
                            ? 'bg-emerald-600 text-white'
                            : isSelected
                            ? 'bg-indigo-600 text-white'
                            : 'text-slate-700'
                        }`}
                      >
                        {cell.dayNum}
                      </span>
                      {dayTasks.length > 0 && (
                        <span className="text-[10px] font-semibold text-slate-400">
                          {dayTasks.length}
                        </span>
                      )}
                    </div>

                    {/* Event Pills inside Day Cell */}
                    <div className="space-y-1 w-full overflow-hidden">
                      {dayTasks.slice(0, 2).map((ev) => (
                        <div
                          key={ev.id}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold truncate border ${
                            ev.tipo === 'DANO' || ev.daysFromToday < 0
                              ? 'bg-rose-50 text-rose-800 border-rose-200'
                              : ev.tipo === 'ACEITE'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : ev.tipo === 'PREVENTIVO'
                              ? 'bg-indigo-50 text-indigo-800 border-indigo-200'
                              : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          }`}
                          title={`${ev.machine.id}: ${ev.titulo}`}
                        >
                          {ev.tipo === 'ACEITE' ? '🛢️' : ev.tipo === 'PREVENTIVO' ? '🔧' : '🚨'}{' '}
                          {ev.machine.id}
                        </div>
                      ))}
                      {dayTasks.length > 2 && (
                        <div className="text-[9px] text-slate-500 font-medium pl-1">
                          +{dayTasks.length - 2} más
                        </div>
                      )}
                      {dayTasks.length === 0 && dayLogs.length > 0 && (
                        <div className="px-1.5 py-0.5 rounded text-[9px] font-medium bg-emerald-50 text-emerald-700 truncate">
                          ✓ {dayLogs.length} hecho(s)
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* RIGHT: Mechanic Task List for Day / Week / Month */}
          <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
                  {periodFilter === 'DIA'
                    ? `Agenda del Día • ${formatHumanDate(selectedDateIso)}`
                    : periodFilter === 'SEMANA'
                    ? 'Agenda de los Próximos 7 Días'
                    : `Agenda de ${MONTH_NAMES[currentMonth]} ${currentYear}`}
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-0.5">
                  Lista de Tareas ({filteredTaskList.length})
                </h3>
              </div>
            </div>

            {filteredTaskList.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                <div className="text-sm font-semibold text-slate-800">
                  No hay mantenimientos programados en este periodo
                </div>
                <p className="text-xs text-slate-500 max-w-xs mx-auto">
                  Selecciona otro día en el calendario o cambia a la vista de{' '}
                  <button
                    onClick={() => setPeriodFilter('MES')}
                    className="text-indigo-600 font-semibold underline cursor-pointer"
                  >
                    Este Mes
                  </button>{' '}
                  para ver todas las fechas de tus máquinas.
                </p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
                {filteredTaskList.map((task) => {
                  const isOverdue = task.daysFromToday < 0;
                  const isTodayTask = task.daysFromToday === 0;

                  const cardTone =
                    task.completada
                      ? 'bg-slate-50 border-slate-200 opacity-60'
                      : task.tipo === 'DANO' || isOverdue
                      ? 'bg-rose-50/55 border-rose-200'
                      : task.tipo === 'ACEITE'
                      ? 'bg-amber-50/55 border-amber-200'
                      : 'bg-indigo-50/45 border-indigo-200';

                  return (
                    <div
                      key={task.id}
                      className={`rounded-xl border p-3.5 space-y-2 transition ${cardTone}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2 py-0.5 rounded bg-white border border-slate-200 font-mono font-bold text-xs text-slate-900">
                            {task.machine.id}
                          </span>
                          <Link
                            href={`/maquina/${task.machine.id}`}
                            className="font-bold text-xs text-slate-900 hover:underline flex items-center gap-1"
                          >
                            {task.machine.nombre}
                            <ExternalLink className="w-3 h-3 text-slate-400" />
                          </Link>
                        </div>

                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${
                            isOverdue
                              ? 'bg-rose-100 text-rose-800'
                              : isTodayTask
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-white text-slate-600 border border-slate-200'
                          }`}
                        >
                          {isOverdue
                            ? `Vencido hace ${Math.abs(task.daysFromToday)}d`
                            : isTodayTask
                            ? 'Toca HOY'
                            : `En ${task.daysFromToday} días`}
                        </span>
                      </div>

                      <div className="text-xs">
                        <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                          {task.tipo === 'ACEITE' && (
                            <Droplets className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          )}
                          {task.tipo === 'PREVENTIVO' && (
                            <Wrench className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                          )}
                          {task.tipo === 'DANO' && (
                            <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                          )}
                          <span className={task.completada ? 'line-through' : ''}>
                            {task.titulo}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 mt-0.5">{task.detalle}</p>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 text-[11px]">
                        <span className="text-slate-500 flex items-center gap-1 capitalize">
                          <Clock className="w-3 h-3" />
                          {formatHumanDate(task.fecha)} ({task.fecha})
                        </span>

                        <div className="flex items-center gap-1.5">
                          {task.tipo === 'PERSONALIZADA' && task.customTaskId && (
                            <button
                              onClick={() => handleDeleteCustomTask(task.customTaskId!)}
                              className="p-1 rounded hover:bg-rose-100 text-slate-400 hover:text-rose-600 cursor-pointer"
                              title="Eliminar tarea"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {task.tipo === 'DANO' ? (
                            <Link
                              href={`/maquina/${task.machine.id}`}
                              className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold text-[11px]"
                            >
                              Ir a reparar
                            </Link>
                          ) : (
                            !task.isProjection && (
                              <button
                                onClick={() => handleQuickCompleteTask(task)}
                                className="px-2.5 py-1 rounded-lg bg-white hover:bg-emerald-600 hover:text-white text-slate-800 border border-slate-200 font-semibold text-[11px] flex items-center gap-1 transition cursor-pointer shadow-2xs"
                              >
                                <Check className="w-3 h-3" />
                                <span>
                                  {task.completada ? 'Completada' : 'Marcar hecho'}
                                </span>
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Summary Table: Qué días caen los mantenimientos de cada máquina */}
      {machines.length > 0 && (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Resumen por Máquina: ¿Qué días caen sus próximos mantenimientos?
            </h3>
            <p className="text-xs text-slate-500">
              Fechas exactas del próximo cambio de aceite y próximo mantenimiento preventivo de cada
              máquina registrada.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 px-3 font-semibold">Máquina</th>
                  <th className="py-2.5 px-3 font-semibold">Ubicación</th>
                  <th className="py-2.5 px-3 font-semibold">Próximo Cambio de Aceite</th>
                  <th className="py-2.5 px-3 font-semibold">Próximo Preventivo General</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {machines.map((m) => {
                  const oilDays = diffDaysIso(m.proximoCambioAceite, todayIso);
                  const prevDays = diffDaysIso(m.proximoMantenimientoPreventivo, todayIso);

                  return (
                    <tr key={m.id} className="hover:bg-slate-50/80">
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-slate-900">
                          {m.id} — {m.nombre}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {m.marca} {m.modelo}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">
                        {m.planta.split(' - ')[0]} • {m.linea}
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-semibold ${
                            oilDays <= 0
                              ? 'bg-rose-50 text-rose-800 border border-rose-200'
                              : oilDays <= 7
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          }`}
                        >
                          <Droplets className="w-3.5 h-3.5" />
                          <span className="capitalize">
                            {formatHumanDate(m.proximoCambioAceite)}
                          </span>
                          <span className="text-[11px] opacity-80">
                            ({oilDays <= 0 ? 'Vencido' : `en ${oilDays}d`})
                          </span>
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-semibold ${
                            prevDays <= 0
                              ? 'bg-rose-50 text-rose-800 border border-rose-200'
                              : prevDays <= 5
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-indigo-50 text-indigo-800 border border-indigo-200'
                          }`}
                        >
                          <Wrench className="w-3.5 h-3.5" />
                          <span className="capitalize">
                            {formatHumanDate(m.proximoMantenimientoPreventivo)}
                          </span>
                          <span className="text-[11px] opacity-80">
                            ({prevDays <= 0 ? 'Vencido' : `en ${prevDays}d`})
                          </span>
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <Link
                          href={`/maquina/${m.id}`}
                          className="text-indigo-600 hover:underline font-semibold"
                        >
                          Abrir ficha →
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Agregar Tarea Manual del Mecánico */}
      {showAddTaskModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="font-bold text-base text-slate-900">
              Programar tarea manual en el calendario
            </h3>
            <form onSubmit={handleAddCustomTask} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-600 font-medium mb-1">Máquina</label>
                <select
                  value={newTaskMachineId}
                  onChange={(e) => setNewTaskMachineId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                >
                  {machines.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.id} — {m.nombre}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-slate-600 font-medium mb-1">
                  Fecha de la tarea
                </label>
                <input
                  type="date"
                  required
                  value={newTaskDate}
                  onChange={(e) => setNewTaskDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                />
              </div>
              <div>
                <label className="block text-slate-600 font-medium mb-1">
                  Descripción de la tarea *
                </label>
                <input
                  type="text"
                  required
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="Ej: Cambiar correa dentada y calibrar garfio"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddTaskModal(false)}
                  className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold cursor-pointer"
                >
                  Guardar tarea
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
