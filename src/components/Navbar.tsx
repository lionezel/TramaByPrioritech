'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Settings,
  Database,
  AlertTriangle,
  X,
  CheckCircle2,
  CloudUpload,
  Plus,
  Trash2,
  RotateCcw,
  Lock,
  LogOut,
  Wrench,
  Calendar,
  Play,
} from 'lucide-react';
import { useMaintenance } from '@/context/MaintenanceContext';
import { getActiveFirebaseConfig, FirebaseCustomConfig } from '@/lib/firebase';
import { MachineFormModal } from '@/components/MachineFormModal';

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    machines,
    reports,
    settings,
    updateSettings,
    isMechanicLoggedIn,
    mechanicName,
    isLoginModalOpen,
    openLoginModal,
    closeLoginModal,
    loginMechanic,
    logoutMechanic,
    isFirestoreConnected,
    firestoreProjectId,
    isSyncingFirestore,
    seedAll90MachinesToFirestore,
    createMachine,
    clearAllMachines,
    resetDemoData,
    latestAlertReport,
    dismissLatestAlert,
  } = useMaintenance();

  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  // Login form state
  const [loginName, setLoginName] = useState(settings.nombreMecanicoJefe || 'Carlos Mendoza');
  const [loginPass, setLoginPass] = useState('');
  const [loginError, setLoginError] = useState('');

  const existingFb = getActiveFirebaseConfig();
  const [fbConfig, setFbConfig] = useState<FirebaseCustomConfig>({
    apiKey: existingFb?.apiKey || '',
    authDomain: existingFb?.authDomain || '',
    projectId: existingFb?.projectId || '',
    storageBucket: existingFb?.storageBucket || '',
    messagingSenderId: existingFb?.messagingSenderId || '',
    appId: existingFb?.appId || '',
  });

  const [nombreJefe, setNombreJefe] = useState(settings.nombreMecanicoJefe);
  const [mecanicoPassword, setMecanicoPassword] = useState(settings.mecanicoPassword || '123');

  useEffect(() => {
    setNombreJefe(settings.nombreMecanicoJefe);
    setMecanicoPassword(settings.mecanicoPassword || '123');
  }, [settings]);

  const pendingReportsCount = reports.filter((r) => r.estado !== 'RESUELTO').length;

  const todayIso = new Date().toISOString().split('T')[0];

  const oilAlertsCount = machines.filter(
    (m) =>
      m.nivelAceiteActual === 'CRITICO' ||
      m.nivelAceiteActual === 'BAJO' ||
      m.proximoCambioAceite <= todayIso
  ).length;

  const nextMachineNumber =
    machines.length > 0 ? Math.max(...machines.map((m) => m.numeroMaquina)) + 1 : 1;

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = loginMechanic(loginPass, loginName);
    if (!ok) {
      setLoginError('Contraseña incorrecta. (Clave por defecto: 123)');
    } else {
      setLoginPass('');
      setLoginError('');
    }
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      nombreMecanicoJefe: nombreJefe,
      mecanicoPassword: mecanicoPassword.trim() || '123',
    });

    if (fbConfig.apiKey && fbConfig.projectId) {
      localStorage.setItem('textil_firebase_config', JSON.stringify(fbConfig));
      window.location.reload();
    } else {
      setIsConfigOpen(false);
    }
  };

  const handleSeedFirestore = async () => {
    setSyncMessage(`Subiendo ${machines.length} máquinas a Firestore...`);
    const res = await seedAll90MachinesToFirestore();
    if (res.ok) {
      setSyncMessage('¡Listo! Sincronizado con Firestore.');
    } else {
      setSyncMessage(`Error: ${res.error}`);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200 print:hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2.5">
              <Link
                href="/"
                className="flex items-center gap-2.5 group shrink-0"
              >
                <div className="w-9 h-9 rounded-full overflow-hidden border border-purple-200 bg-white shadow-xs shrink-0 flex items-center justify-center">
                  <img
                    src="/priori-logo.jpg"
                    alt="Prioritech Logo"
                    className="w-full h-full object-contain"
                  />
                </div>
                <span className="text-[11px] font-semibold text-slate-500 tracking-wide uppercase whitespace-nowrap">
                  BY: PRIORITECH
                </span>
              </Link>
              {!isMechanicLoggedIn ? (
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  Modo Operario
                </span>
              ) : (
                <button
                  onClick={() => setIsConfigOpen(true)}
                  title="Abrir Perfil del Mecánico"
                  className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 flex items-center gap-1 transition cursor-pointer"
                >
                  <Wrench className="w-3 h-3" />
                  <span>Mecánico: {mechanicName.split(' ')[0]}</span>
                </button>
              )}
            </div>

            {/* Navigation links only visible when Mechanic is logged in */}
            {isMechanicLoggedIn && (
              <nav className="hidden md:flex items-center gap-1">
                <Link
                  href="/"
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                    pathname === '/'
                      ? 'bg-slate-100 text-slate-900 font-semibold'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  Máquinas ({machines.length})
                </Link>

                <Link
                  href="/calendario"
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition ${
                    pathname === '/calendario'
                      ? 'bg-indigo-50 text-indigo-700 font-semibold'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Calendario y Tareas</span>
                </Link>

                <Link
                  href="/mecanico"
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition ${
                    pathname === '/mecanico'
                      ? 'bg-slate-100 text-slate-900 font-semibold'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <span>Reportes</span>
                  {pendingReportsCount > 0 && (
                    <span className="px-1.5 py-0.2 text-[11px] font-semibold rounded-full bg-red-100 text-red-700">
                      {pendingReportsCount}
                    </span>
                  )}
                </Link>

                <Link
                  href="/aceites"
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition ${
                    pathname === '/aceites'
                      ? 'bg-slate-100 text-slate-900 font-semibold'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <span>Aceites</span>
                  {oilAlertsCount > 0 && (
                    <span className="px-1.5 py-0.2 text-[11px] font-semibold rounded-full bg-amber-100 text-amber-800">
                      {oilAlertsCount}
                    </span>
                  )}
                </Link>

                <Link
                  href="/etiquetas-qr"
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                    pathname === '/etiquetas-qr'
                      ? 'bg-slate-100 text-slate-900 font-semibold'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  Imprimir QRs
                </Link>
              </nav>
            )}
          </div>

          <div className="flex items-center gap-2">
            {isMechanicLoggedIn ? (
              <>
                <button
                  onClick={() => setIsCreateModalOpen(true)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white flex items-center gap-1 transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Nueva Máquina</span>
                </button>

                <button
                  onClick={() => setIsConfigOpen(true)}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                  title="Configuración"
                >
                  <Settings className="w-4 h-4" />
                </button>

                <button
                  onClick={logoutMechanic}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-red-600 hover:bg-slate-100 flex items-center gap-1 transition cursor-pointer"
                  title="Cerrar sesión de mecánico"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Salir</span>
                </button>
              </>
            ) : (
              <button
                onClick={openLoginModal}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white flex items-center gap-1.5 transition cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Acceso Mecánico</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile sub-nav only when Mechanic is logged in */}
        {isMechanicLoggedIn && (
          <div className="flex md:hidden items-center justify-around border-t border-slate-100 py-1.5 px-2 text-xs bg-white">
            <Link
              href="/"
              className={pathname === '/' ? 'font-semibold text-slate-900' : 'text-slate-500'}
            >
              Máquinas
            </Link>
            <Link
              href="/calendario"
              className={
                pathname === '/calendario' ? 'font-semibold text-indigo-600' : 'text-slate-500'
              }
            >
              Calendario
            </Link>
            <Link
              href="/mecanico"
              className={
                pathname === '/mecanico' ? 'font-semibold text-slate-900' : 'text-slate-500'
              }
            >
              Reportes ({pendingReportsCount})
            </Link>
            <Link
              href="/aceites"
              className={
                pathname === '/aceites' ? 'font-semibold text-slate-900' : 'text-slate-500'
              }
            >
              Aceites ({oilAlertsCount})
            </Link>
          </div>
        )}
      </header>

      {/* Mechanic Login Modal */}
      {isLoginModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-sm w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-slate-700" />
                <h2 className="text-base font-bold text-slate-900">Iniciar sesión Mecánico</h2>
              </div>
              <button
                onClick={() => {
                  closeLoginModal();
                  setLoginError('');
                }}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Inicia sesión para crear o editar máquinas, registrar cambios de aceite y ver tu
              calendario de tareas.
            </p>

            <form onSubmit={handleLoginSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Nombre del Mecánico
                </label>
                <input
                  type="text"
                  required
                  value={loginName}
                  onChange={(e) => setLoginName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Contraseña / PIN de Mecánico
                </label>
                <input
                  type="password"
                  required
                  autoFocus
                  value={loginPass}
                  onChange={(e) => {
                    setLoginPass(e.target.value);
                    setLoginError('');
                  }}
                  placeholder="Clave por defecto: 123"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                />
              </div>

              {loginError && (
                <p className="text-xs text-red-600 font-medium">{loginError}</p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    closeLoginModal();
                    setLoginError('');
                  }}
                  className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold cursor-pointer"
                >
                  Entrar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal to Create a New Dynamic Machine with Photo (Only for Mechanic) */}
      {isCreateModalOpen && isMechanicLoggedIn && (
        <MachineFormModal
          nextMachineNumber={nextMachineNumber}
          onClose={() => setIsCreateModalOpen(false)}
          onSave={async (newMachine) => {
            const created = await createMachine(newMachine);
            router.push(`/maquina/${created.id}`);
          }}
        />
      )}

      {/* Simple Toast when a new report arrives (Visible to Mechanic) */}
      {latestAlertReport && isMechanicLoggedIn && (
        <div className="fixed bottom-4 right-4 z-50 max-w-sm w-full bg-white border border-slate-200 text-slate-900 rounded-2xl shadow-lg p-4 print:hidden">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
              <div>
                <h4 className="font-semibold text-sm text-slate-900">
                  Nuevo reporte: {latestAlertReport.machineId}
                </h4>
                <p className="text-xs text-slate-500">
                  {latestAlertReport.tipoFalla} • {latestAlertReport.planta.split(' - ')[0]}
                </p>
              </div>
            </div>
            <button
              onClick={dismissLatestAlert}
              className="text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <Link
              href={`/maquina/${latestAlertReport.machineId}`}
              onClick={dismissLatestAlert}
              className="w-full bg-slate-900 text-white font-medium text-xs py-2 px-3 rounded-lg text-center hover:bg-slate-800 transition"
            >
              Ver máquina y atender reporte
            </Link>
          </div>
        </div>
      )}

      {/* Mechanic Profile & System Configuration Modal */}
      {isConfigOpen && isMechanicLoggedIn && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 text-slate-900 rounded-2xl max-w-xl w-full p-6 shadow-xl my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Wrench className="w-4 h-4 text-indigo-600" />
                <h2 className="text-base font-bold text-slate-900">
                  Perfil del Mecánico y Configuración
                </h2>
              </div>
              <button
                onClick={() => setIsConfigOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSettings} className="mt-4 space-y-4 text-xs">
              {/* Section 1: Mechanic Profile */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="font-bold text-slate-900 text-sm">
                  1. Datos del Mecánico
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-slate-600 font-medium mb-1">
                      Nombre del Mecánico
                    </label>
                    <input
                      type="text"
                      value={nombreJefe}
                      onChange={(e) => setNombreJefe(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 font-medium mb-1">
                      Clave / PIN de acceso
                    </label>
                    <input
                      type="text"
                      value={mecanicoPassword}
                      onChange={(e) => setMecanicoPassword(e.target.value)}
                      placeholder="123"
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-slate-900 font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Firebase Firestore & Inventory */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                    <Database className="w-3.5 h-3.5" /> Firebase Firestore
                  </span>
                  <span className="text-[11px] text-slate-500 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    {isFirestoreConnected ? firestoreProjectId : 'Modo local'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={fbConfig.apiKey}
                    onChange={(e) => setFbConfig({ ...fbConfig, apiKey: e.target.value })}
                    placeholder="apiKey"
                    className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-900"
                  />
                  <input
                    type="text"
                    value={fbConfig.projectId}
                    onChange={(e) => setFbConfig({ ...fbConfig, projectId: e.target.value })}
                    placeholder="projectId"
                    className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-900"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          window.confirm(
                            '¿Deseas vaciar todas las máquinas actuales para empezar desde cero?'
                          )
                        ) {
                          clearAllMachines();
                        }
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-red-50 text-red-600 border border-slate-200 font-medium flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" />
                      Vaciar lista
                    </button>

                    <button
                      type="button"
                      onClick={resetDemoData}
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-medium flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Cargar 90 máquinas
                    </button>
                  </div>

                  {isFirestoreConnected && (
                    <button
                      type="button"
                      disabled={isSyncingFirestore}
                      onClick={handleSeedFirestore}
                      className="px-3 py-1 rounded-lg bg-slate-900 text-white text-xs font-medium flex items-center gap-1.5"
                    >
                      <CloudUpload className="w-3.5 h-3.5" />
                      {isSyncingFirestore ? 'Subiendo...' : 'Sincronizar Firestore'}
                    </button>
                  )}
                </div>
                {syncMessage && <p className="text-xs text-slate-600">{syncMessage}</p>}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsConfigOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold cursor-pointer"
                >
                  Guardar cambios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
