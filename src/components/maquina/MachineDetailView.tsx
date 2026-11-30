'use client';

import React, { useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  Wrench,
  Droplets,
  CheckCircle2,
  MessageCircle,
  ArrowLeft,
  Printer,
  Edit3,
  Camera,
  Trash2,
  Upload,
  Lock,
} from 'lucide-react';
import { useMaintenance } from '@/context/MaintenanceContext';
import { UrgencyLevel } from '@/types/machine';
import { MachineFormModal } from '@/components/MachineFormModal';
import { compressImageFile, getDefaultMachineImage } from '@/lib/image-utils';
import { getMachineHealthVisuals } from '@/lib/machine-health';

const TIPOS_FALLA = [
  'Fuga o Nivel Bajo de Aceite',
  'Rompe Hilo / Salta Puntada',
  'Mecánica / Cuchillas / Garfio',
  'Eléctrica / Motor Servo / Panel',
  'Ruido Extraño / Vibración',
  'Aguja Partida / Desincronizada',
  'Neumática / Aire / Pedal',
  'Otro Daño',
];

export function MachineDetailView({ initialId }: { initialId?: string }) {
  const params = useParams();
  const router = useRouter();
  const paramId = Array.isArray(params?.id) ? params.id[0] : params?.id;
  const pathId =
    typeof window !== 'undefined' && window.location.pathname.startsWith('/maquina/')
      ? window.location.pathname.replace('/maquina/', '').split('/')[0]
      : undefined;
  const rawId = pathId || paramId || initialId || 'MAQ-001';
  const machineId = decodeURIComponent(rawId).toUpperCase();

  const {
    machines,
    reports,
    maintenanceLogs,
    settings,
    simulatedDateIso,
    isMechanicLoggedIn,
    openLoginModal,
    createMachine,
    deleteMachine,
    createDamageReport,
    markReportInProgress,
    resolveDamageReport,
    registerOilChange,
    registerPreventiveMaintenance,
    updateMachine,
  } = useMaintenance();

  const machine = machines.find((m) => m.id.toUpperCase() === machineId);

  const [activeTab, setActiveTab] = useState<'REPORTE' | 'ACEITE' | 'FICHA' | 'HISTORIAL'>('REPORTE');

  const quickPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const damagePhotoInputRef = useRef<HTMLInputElement | null>(null);

  // Fast No-Login Report State
  const [operarioNombre, setOperarioNombre] = useState('');
  const [turno, setTurno] = useState('Turno Mañana (06:00 - 14:00)');
  const [tipoFalla, setTipoFalla] = useState(TIPOS_FALLA[0]);
  const [urgencia, setUrgencia] = useState<UrgencyLevel>('ALTA');
  const [maquinaDetenida, setMaquinaDetenida] = useState(true);
  const [descripcion, setDescripcion] = useState('');
  const [fotoDanoUrl, setFotoDanoUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [submittedResult, setSubmittedResult] = useState<{
    reportId: string;
    waMeUrl: string;
  } | null>(null);

  // Oil Change Modal State
  const [showOilModal, setShowOilModal] = useState(false);
  const [oilMecanico, setOilMecanico] = useState('');
  const [oilCantidad, setOilCantidad] = useState<number>(0);
  const [oilCambioFiltro, setOilCambioFiltro] = useState(true);
  const [oilNotas, setOilNotas] = useState('Cambio de aceite y limpieza de filtro.');

  // Preventive Modal State
  const [showPrevModal, setShowPrevModal] = useState(false);
  const [prevMecanico, setPrevMecanico] = useState('');
  const [prevRepuestos, setPrevRepuestos] = useState('');
  const [prevIncluyoAceite, setPrevIncluyoAceite] = useState(true);
  const [prevNotas, setPrevNotas] = useState('Mantenimiento preventivo general.');

  // Resolve Report Modal State
  const [resolvingReportId, setResolvingReportId] = useState<string | null>(null);
  const [diagMecanico, setDiagMecanico] = useState('');
  const [solAplicada, setSolAplicada] = useState('');
  const [repUsados, setRepUsados] = useState('');
  const [incluyoAceiteResolve, setIncluyoAceiteResolve] = useState(false);
  const [mecanicoResolve, setMecanicoResolve] = useState('');

  // Full Dynamic Edit Machine Modal State
  const [showFullEditModal, setShowFullEditModal] = useState(false);

  if (!machine) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-slate-200 rounded-2xl p-8">
          <h1 className="text-lg font-bold text-slate-900">Máquina {machineId} no encontrada</h1>
          <Link
            href="/"
            className="inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-lg bg-slate-900 text-white font-medium text-xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Volver al inicio
          </Link>
        </div>
      </div>
    );
  }

  const machineReports = reports.filter((r) => r.machineId === machine.id);
  const activeReports = machineReports.filter((r) => r.estado !== 'RESUELTO');
  const machineLogs = maintenanceLogs.filter((l) => l.machineId === machine.id);

  const todayIso = simulatedDateIso;
  const daysToNextOil = Math.ceil(
    (new Date(machine.proximoCambioAceite).getTime() - new Date(todayIso).getTime()) /
      (1000 * 3600 * 24)
  );
  const health = getMachineHealthVisuals(machine, todayIso);

  const qrUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/maquina/${machine.id}`
      : `http://localhost:3000/maquina/${machine.id}`;

  const machinePhotoSrc =
    machine.fotoUrl ||
    getDefaultMachineImage(
      machine.categoria,
      machine.marca,
      machine.modelo,
      machine.id,
      health.healthTone
    );

  const handleQuickMachinePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isMechanicLoggedIn) return;
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      await updateMachine(machine.id, { fotoUrl: compressed });
    } catch (err) {
      console.error('Error subiendo foto:', err);
    }
  };

  const handleDamagePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setFotoDanoUrl(compressed);
    } catch (err) {
      console.error('Error subiendo foto del daño:', err);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const result = await createDamageReport({
        machineId: machine.id,
        operarioNombre: operarioNombre || machine.operarioAsignado,
        turno,
        tipoFalla,
        urgencia,
        maquinaDetenida,
        sintomasSeleccionados: [],
        descripcion: descripcion || tipoFalla,
        fotoDanoUrl: fotoDanoUrl || undefined,
      });

      setSubmittedResult({
        reportId: result.report.id,
        waMeUrl: result.waMeUrl,
      });

      if (settings.autoOpenWhatsappOnReport && typeof window !== 'undefined') {
        window.open(result.waMeUrl, '_blank');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOilSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isMechanicLoggedIn) return;
    await registerOilChange({
      machineId: machine.id,
      mecanico: oilMecanico || machine.mecanicoAsignado.split(' (')[0],
      tipoAceiteUsado: machine.tipoAceite,
      cantidadAceiteMl: oilCantidad || machine.capacidadCarterMl,
      cambioFiltro: oilCambioFiltro,
      observaciones: oilNotas,
    });
    setShowOilModal(false);
  };

  const handlePrevSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isMechanicLoggedIn) return;
    await registerPreventiveMaintenance({
      machineId: machine.id,
      mecanico: prevMecanico || machine.mecanicoAsignado.split(' (')[0],
      repuestosCambiados: prevRepuestos
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      observaciones: prevNotas,
      incluyoCambioAceite: prevIncluyoAceite,
    });
    setShowPrevModal(false);
  };

  const handleResolveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvingReportId || !isMechanicLoggedIn) return;
    await resolveDamageReport({
      reportId: resolvingReportId,
      diagnosticoMecanico: diagMecanico || 'Reparación en planta',
      solucionAplicada: solAplicada || 'Máquina operativa',
      repuestosUsados: repUsados
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      cambioAceiteRealizado: incluyoAceiteResolve,
      mecanicoNombre: mecanicoResolve || machine.mecanicoAsignado.split(' (')[0],
    });
    setResolvingReportId(null);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver a máquinas
        </Link>

        {/* Edit & Delete buttons ONLY visible to logged-in Mechanic */}
        {isMechanicLoggedIn && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowFullEditModal(true)}
              className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Editar datos de máquina
            </button>

            <button
              onClick={async () => {
                if (window.confirm(`¿Eliminar máquina ${machine.id}?`)) {
                  await deleteMachine(machine.id);
                  router.push('/');
                }
              }}
              className="p-1.5 rounded-lg bg-white hover:bg-red-50 border border-slate-200 text-slate-400 hover:text-red-600 cursor-pointer"
              title="Eliminar máquina"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Clean Machine Summary Card with Dynamic Subtle Color */}
      <div className={`border rounded-2xl overflow-hidden shadow-2xs ${health.cardBg} ${health.cardBorder}`}>
        <div className={`h-1.5 w-full ${health.topAccentBar}`} />
        <div className="p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 flex-1">
            {/* Photo Thumbnail */}
            <div className="relative w-full sm:w-36 h-28 rounded-xl overflow-hidden bg-white border border-slate-200/80 shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={machinePhotoSrc}
                alt={machine.nombre}
                className="w-full h-full object-cover"
              />
              {isMechanicLoggedIn && (
                <>
                  <input
                    ref={quickPhotoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleQuickMachinePhotoUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => quickPhotoInputRef.current?.click()}
                    className="absolute bottom-1.5 right-1.5 px-2 py-1 rounded-md bg-white/95 hover:bg-white text-slate-700 border border-slate-200 text-[10px] font-medium flex items-center gap-1 shadow-2xs cursor-pointer"
                  >
                    <Camera className="w-3 h-3 text-indigo-600" />
                    <span>Foto</span>
                  </button>
                </>
              )}
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-md bg-white border border-slate-200 text-slate-900 font-mono font-bold text-xs">
                  {machine.id}
                </span>
                <span className="text-xs text-slate-500 font-mono">{machine.codigoInterno}</span>
                <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-0.5 rounded-full ${health.badgeCls}`}>
                  <span className={`w-2 h-2 rounded-full ${health.dotCls}`} />
                  {health.statusLabel}
                </span>
              </div>

              <h1 className="text-xl font-bold text-slate-900">{machine.nombre}</h1>
              <p className="text-xs text-slate-600">
                {machine.marca} {machine.modelo} • {machine.planta} ({machine.linea} -{' '}
                {machine.ubicacionPosicion})
              </p>
              <p className="text-xs text-slate-600">
                Próximo aceite: <strong className="text-slate-800">{machine.proximoCambioAceite}</strong> • Próximo preventivo: <strong className="text-slate-800">{machine.proximoMantenimientoPreventivo}</strong>
              </p>
            </div>
          </div>

          {/* Clean Mini QR */}
          <div className="hidden sm:flex flex-col items-center gap-1.5 pl-4 border-l border-slate-200/60 shrink-0 bg-white/80 p-2.5 rounded-xl border">
            <QRCodeSVG value={qrUrl} size={64} />
            {isMechanicLoggedIn && (
              <Link
                href={`/etiquetas-qr?maquina=${machine.id}`}
                className="text-[11px] text-indigo-600 hover:underline flex items-center gap-1 font-medium"
              >
                <Printer className="w-3 h-3" />
                Imprimir QR
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Active Damage Report Banner */}
      {activeReports.length > 0 && (
        <div className="bg-red-50/70 border border-red-200 rounded-2xl p-4 space-y-3">
          <div className="text-xs font-semibold text-red-800 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-red-600" />
            Reporte de daño activo en esta máquina ({activeReports.length})
          </div>
          {activeReports.map((rep) => (
            <div
              key={rep.id}
              className="bg-white border border-red-100 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-0.5 text-xs">
                <div className="font-semibold text-slate-900">
                  #{rep.id} • {rep.tipoFalla} ({rep.estado})
                </div>
                <p className="text-slate-600">{rep.descripcion}</p>
                <p className="text-slate-400 text-[11px]">
                  Reportado por {rep.operarioNombre}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {/* Only Mechanic can mark in progress or resolve */}
                {isMechanicLoggedIn && (
                  <>
                    {rep.estado === 'PENDIENTE' && (
                      <button
                        onClick={() =>
                          markReportInProgress(rep.id, machine.mecanicoAsignado.split(' (')[0])
                        }
                        className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-800 text-xs font-medium cursor-pointer"
                      >
                        Atender
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setResolvingReportId(rep.id);
                        setMecanicoResolve(machine.mecanicoAsignado.split(' (')[0]);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium cursor-pointer"
                    >
                      Resolver
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Navigation Tabs: Operators ONLY see Reportar Daño (unless Mechanic is logged in) */}
      {isMechanicLoggedIn && (
        <div className="flex border-b border-slate-200 gap-2 overflow-x-auto">
          {(
            [
              { id: 'REPORTE', label: '1. Reportar Daño' },
              { id: 'ACEITE', label: '2. Aceite y Preventivo (Mecánico)' },
              { id: 'FICHA', label: '3. Ficha Técnica' },
              {
                id: 'HISTORIAL',
                label: `4. Historial (${machineLogs.length + machineReports.length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition cursor-pointer whitespace-nowrap ${
                activeTab === tab.id
                  ? 'border-slate-900 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* TAB 1: SIMPLE, FAST NO-LOGIN DAMAGE REPORT (Always visible to anyone scanning QR) */}
      {(!isMechanicLoggedIn || activeTab === 'REPORTE') && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6">
          {submittedResult ? (
            <div className="text-center py-6 space-y-4">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Reporte #{submittedResult.reportId} enviado al Mecánico
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  El reporte ya quedó registrado en el sistema y la máquina fue marcada con daño
                  para que el mecánico la atienda.
                </p>
              </div>
              <div className="flex items-center justify-center pt-2">
                <button
                  onClick={() => {
                    setSubmittedResult(null);
                    setDescripcion('');
                    setFotoDanoUrl('');
                  }}
                  className="px-4 py-2.5 rounded-xl bg-slate-900 text-white font-medium text-xs cursor-pointer"
                >
                  Crear otro reporte
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleReportSubmit} className="space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Reportar daño en esta máquina
                </h2>
                <p className="text-xs text-slate-500">
                  Si la máquina presenta una falla, repórtala aquí para notificar al mecánico{' '}
                  {machine.mecanicoAsignado.split(' (')[0]}.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Tu nombre (Operario)
                  </label>
                  <input
                    type="text"
                    value={operarioNombre}
                    onChange={(e) => setOperarioNombre(e.target.value)}
                    placeholder={machine.operarioAsignado}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Tipo de falla</label>
                  <select
                    value={tipoFalla}
                    onChange={(e) => setTipoFalla(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                  >
                    {TIPOS_FALLA.map((tf) => (
                      <option key={tf} value={tf}>
                        {tf}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Nivel de urgencia
                  </label>
                  <select
                    value={urgencia}
                    onChange={(e) => setUrgencia(e.target.value as UrgencyLevel)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                  >
                    <option value="CRITICA">Crítica (Urgente)</option>
                    <option value="ALTA">Alta</option>
                    <option value="MEDIA">Media</option>
                    <option value="BAJA">Baja</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    ¿La máquina está parada?
                  </label>
                  <select
                    value={maquinaDetenida ? 'SI' : 'NO'}
                    onChange={(e) => setMaquinaDetenida(e.target.value === 'SI')}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                  >
                    <option value="SI">Sí, máquina detenida</option>
                    <option value="NO">No, sigue operando</option>
                  </select>
                </div>
              </div>

              <div className="text-xs">
                <label className="block font-medium text-slate-700 mb-1">
                  Descripción breve del problema
                </label>
                <textarea
                  rows={2}
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                  placeholder="Ej: Rompe el hilo constantemente o tiene fuga de aceite..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                <div>
                  <input
                    ref={damagePhotoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleDamagePhotoUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => damagePhotoInputRef.current?.click()}
                    className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {fotoDanoUrl ? 'Foto adjunta ✓' : 'Adjuntar foto del daño (opcional)'}
                    </span>
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs cursor-pointer"
                >
                  {isSubmitting ? 'Enviando...' : 'Reportar daño al mecánico'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Discrete Mechanic Login Prompt at bottom of QR page when not logged in */}
      {!isMechanicLoggedIn && (
        <div className="bg-slate-100/80 border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-600">
            <Lock className="w-4 h-4 text-slate-500 shrink-0" />
            <span>
              ¿Eres el mecánico? Inicia sesión para registrar cambios de aceite, mantenimientos o
              editar esta máquina.
            </span>
          </div>
          <button
            onClick={openLoginModal}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-900 font-semibold shrink-0 cursor-pointer"
          >
            Iniciar sesión Mecánico
          </button>
        </div>
      )}

      {/* TAB 2: ACEITE Y MANTENIMIENTO PREVENTIVO (ONLY FOR LOGGED-IN MECHANIC) */}
      {isMechanicLoggedIn && activeTab === 'ACEITE' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Oil Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Droplets className="w-5 h-5 text-slate-700" />
                <h3 className="font-bold text-sm text-slate-900">Control de Aceite</h3>
              </div>
              <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-800">
                Nivel: {machine.nivelAceiteActual}
              </span>
            </div>

            <div className="space-y-2 text-xs text-slate-600">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span>Aceite requerido:</span>
                <strong className="text-slate-900">{machine.tipoAceite}</strong>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span>Viscosidad y Cárter:</span>
                <strong className="text-slate-900">
                  {machine.viscosidadAceite} • {machine.capacidadCarterMl} ml
                </strong>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span>Filtro de aceite:</span>
                <strong className="text-slate-900 font-mono">
                  {machine.referenciaFiltroAceite}
                </strong>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span>Último cambio:</span>
                <strong className="text-slate-900">{machine.ultimoCambioAceite}</strong>
              </div>
              <div className="flex justify-between py-1.5">
                <span>Próximo cambio:</span>
                <strong className={daysToNextOil <= 0 ? 'text-amber-700' : 'text-slate-900'}>
                  {machine.proximoCambioAceite} (
                  {daysToNextOil <= 0 ? 'Vencido' : `en ${daysToNextOil} días`})
                </strong>
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <button
                onClick={() => {
                  setOilCantidad(machine.capacidadCarterMl);
                  setOilMecanico(machine.mecanicoAsignado.split(' (')[0]);
                  setShowOilModal(true);
                }}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs cursor-pointer"
              >
                Registrar cambio de aceite
              </button>
            </div>
          </div>

          {/* Preventive Maintenance Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Wrench className="w-5 h-5 text-slate-700" />
                  <h3 className="font-bold text-sm text-slate-900">Mantenimiento Preventivo</h3>
                </div>
                <span className="text-xs text-slate-500">
                  Cada {machine.frecuenciaPreventivoDias} días
                </span>
              </div>

              <div className="space-y-2 text-xs text-slate-600">
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span>Último preventivo:</span>
                  <strong className="text-slate-900">
                    {machine.ultimoMantenimientoPreventivo}
                  </strong>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span>Próximo preventivo:</span>
                  <strong className="text-slate-900">
                    {machine.proximoMantenimientoPreventivo}
                  </strong>
                </div>
                <div className="flex justify-between py-1.5">
                  <span>Horas totales:</span>
                  <strong className="text-slate-900">
                    {machine.horasTrabajoAcumuladas.toLocaleString()} hrs
                  </strong>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-slate-700 block">
                  Checklist de revisión:
                </span>
                <ul className="text-xs text-slate-600 space-y-1 list-disc pl-4">
                  {machine.checklistPreventivo.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ul>
              </div>
            </div>

            <button
              onClick={() => {
                setPrevMecanico(machine.mecanicoAsignado.split(' (')[0]);
                setShowPrevModal(true);
              }}
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs cursor-pointer"
            >
              Registrar mantenimiento preventivo
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: FICHA TÉCNICA COMPLETA (ONLY FOR LOGGED-IN MECHANIC) */}
      {isMechanicLoggedIn && activeTab === 'FICHA' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h3 className="font-bold text-sm text-slate-900">Especificaciones Técnicas</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 text-xs text-slate-600">
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span>Categoría:</span>
              <strong className="text-slate-900">{machine.categoria}</strong>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span>Marca y Modelo:</span>
              <strong className="text-slate-900">
                {machine.marca} {machine.modelo}
              </strong>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span>Número de Serie / Año:</span>
              <strong className="text-slate-900 font-mono">
                {machine.numeroSerie} ({machine.anioFabricacion})
              </strong>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span>Motor y Potencia:</span>
              <strong className="text-slate-900">
                {machine.tipoMotor} ({machine.potenciaMotor})
              </strong>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span>Voltaje y RPM:</span>
              <strong className="text-slate-900">
                {machine.voltaje} • {machine.rpmMax} RPM
              </strong>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span>Aguja y Sistema:</span>
              <strong className="text-slate-900">
                {machine.tipoAguja} ({machine.sistemaAguja})
              </strong>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span>Agujas / Hilos:</span>
              <strong className="text-slate-900">
                {machine.numeroAgujas} agujas / {machine.numeroHilos} hilos
              </strong>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span>Presión Neumática:</span>
              <strong className="text-slate-900">{machine.presionNeumatica}</strong>
            </div>
          </div>

          <div className="pt-2">
            <span className="text-xs font-semibold text-slate-700 block mb-1.5">
              Repuestos frecuentes:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {machine.repuestosCriticos.map((r, i) => (
                <span
                  key={i}
                  className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700"
                >
                  {r}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: HISTORIAL (ONLY FOR LOGGED-IN MECHANIC) */}
      {isMechanicLoggedIn && activeTab === 'HISTORIAL' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <h3 className="font-bold text-sm text-slate-900">
              Bitácora de Aceite y Preventivos ({machineLogs.length})
            </h3>
            {machineLogs.length === 0 ? (
              <p className="text-xs text-slate-400">Sin registros aún.</p>
            ) : (
              <div className="space-y-2.5">
                {machineLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1"
                  >
                    <div className="flex justify-between font-semibold text-slate-900">
                      <span>{log.tipo.replace('_', ' ')}</span>
                      <span className="text-slate-400 font-normal">
                        {new Date(log.fecha).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-slate-600">{log.observaciones}</p>
                    <p className="text-slate-400">Mecánico: {log.mecanico}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <h3 className="font-bold text-sm text-slate-900">
              Reportes de Daño ({machineReports.length})
            </h3>
            {machineReports.length === 0 ? (
              <p className="text-xs text-slate-400">Sin reportes de daño.</p>
            ) : (
              <div className="space-y-2.5">
                {machineReports.map((rep) => (
                  <div
                    key={rep.id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1"
                  >
                    <div className="flex justify-between font-semibold text-slate-900">
                      <span>
                        #{rep.id} • {rep.tipoFalla}
                      </span>
                      <span className="text-slate-500">{rep.estado}</span>
                    </div>
                    <p className="text-slate-600">{rep.descripcion}</p>
                    {rep.solucionAplicada && (
                      <p className="text-emerald-700">Solución: {rep.solucionAplicada}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal: Registrar Cambio de Aceite */}
      {showOilModal && isMechanicLoggedIn && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-bold text-base text-slate-900">
              Registrar cambio de aceite ({machine.id})
            </h3>
            <form onSubmit={handleOilSubmit} className="space-y-3 text-xs">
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
              <div>
                <label className="block text-slate-500 mb-1">Cantidad aplicada (ml)</label>
                <input
                  type="number"
                  required
                  value={oilCantidad}
                  onChange={(e) => setOilCantidad(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                />
              </div>
              <label className="flex items-center gap-2 text-slate-700 pt-1">
                <input
                  type="checkbox"
                  checked={oilCambioFiltro}
                  onChange={(e) => setOilCambioFiltro(e.target.checked)}
                />
                Se cambió el filtro ({machine.referenciaFiltroAceite})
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
                  onClick={() => setShowOilModal(false)}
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

      {/* Modal: Registrar Preventivo */}
      {showPrevModal && isMechanicLoggedIn && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-bold text-base text-slate-900">
              Registrar preventivo ({machine.id})
            </h3>
            <form onSubmit={handlePrevSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-500 mb-1">Mecánico</label>
                <input
                  type="text"
                  required
                  value={prevMecanico}
                  onChange={(e) => setPrevMecanico(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Repuestos cambiados</label>
                <input
                  type="text"
                  value={prevRepuestos}
                  onChange={(e) => setPrevRepuestos(e.target.value)}
                  placeholder="Opcional"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                />
              </div>
              <label className="flex items-center gap-2 text-slate-700 pt-1">
                <input
                  type="checkbox"
                  checked={prevIncluyoAceite}
                  onChange={(e) => setPrevIncluyoAceite(e.target.checked)}
                />
                Incluyó cambio de aceite
              </label>
              <div>
                <label className="block text-slate-500 mb-1">Observaciones</label>
                <textarea
                  rows={2}
                  value={prevNotas}
                  onChange={(e) => setPrevNotas(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPrevModal(false)}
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

      {/* Modal: Resolver Reporte */}
      {resolvingReportId && isMechanicLoggedIn && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-bold text-base text-slate-900">
              Resolver reporte #{resolvingReportId}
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
                También se realizó cambio de aceite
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
                  Marcar operativa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Editar Máquina */}
      {showFullEditModal && isMechanicLoggedIn && (
        <MachineFormModal
          initialMachine={machine}
          nextMachineNumber={machine.numeroMaquina}
          onClose={() => setShowFullEditModal(false)}
          onSave={async (updated) => {
            await createMachine(updated);
          }}
        />
      )}
    </div>
  );
}
