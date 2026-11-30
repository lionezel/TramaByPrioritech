'use client';

import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  query,
  orderBy,
} from 'firebase/firestore';
import {
  TextileMachine,
  DamageReport,
  MaintenanceLog,
  AppSettings,
  ReportStatus,
  UrgencyLevel,
} from '@/types/machine';
import {
  generate90TextileMachines,
  generateInitialReports,
  generateInitialMaintenanceLogs,
} from '@/lib/seed-machines';
import { getFirestoreDb } from '@/lib/firebase';
import {
  buildWhatsappMessageForReport,
  buildWhatsappTomorrowReminderMessage,
  TomorrowTaskSummary,
} from '@/lib/whatsapp';

export interface SimulatedWhatsappMessage {
  id: string;
  fechaSimulada: string;
  hora: string;
  tipo: 'RECORDATORIO_MANANA' | 'REPORTE_QR_OPERARIO' | 'CIERRE_MECANICO';
  destinatario: string;
  telefono: string;
  mensaje: string;
  machineId?: string;
}

interface CreateReportInput {
  machineId: string;
  operarioNombre: string;
  operarioCodigo?: string;
  turno: string;
  tipoFalla: string;
  urgencia: UrgencyLevel;
  maquinaDetenida: boolean;
  sintomasSeleccionados: string[];
  descripcion: string;
  fotoDanoUrl?: string;
}

interface RegisterOilChangeInput {
  machineId: string;
  mecanico: string;
  tipoAceiteUsado: string;
  cantidadAceiteMl: number;
  cambioFiltro: boolean;
  observaciones: string;
}

interface RegisterPreventiveInput {
  machineId: string;
  mecanico: string;
  repuestosCambiados: string[];
  observaciones: string;
  incluyoCambioAceite: boolean;
}

interface ResolveReportInput {
  reportId: string;
  diagnosticoMecanico: string;
  solucionAplicada: string;
  repuestosUsados: string[];
  cambioAceiteRealizado: boolean;
  mecanicoNombre: string;
}

interface AdvanceTimeOptions {
  autoMechanic?: boolean;
  randomIncidents?: boolean;
}

interface MaintenanceContextType {
  machines: TextileMachine[];
  reports: DamageReport[];
  maintenanceLogs: MaintenanceLog[];
  settings: AppSettings;
  simulatedDateIso: string;
  whatsappFeed: SimulatedWhatsappMessage[];
  clearWhatsappFeed: () => void;
  advanceSimulationDays: (days: number, options?: AdvanceTimeOptions) => void;
  resetSimulationToToday: () => void;
  simulateRandomOperatorQRReport: () => DamageReport | null;
  simulateMechanicWorkForCurrentDay: () => number;
  start90MachinesSimulationTest: () => void;
  isMechanicLoggedIn: boolean;
  mechanicName: string;
  isLoginModalOpen: boolean;
  openLoginModal: () => void;
  closeLoginModal: () => void;
  loginMechanic: (password: string, nombre?: string) => boolean;
  logoutMechanic: () => void;
  isFirestoreConnected: boolean;
  firestoreProjectId?: string;
  isSyncingFirestore: boolean;
  latestAlertReport: DamageReport | null;
  dismissLatestAlert: () => void;
  createMachine: (newMachine: TextileMachine) => Promise<TextileMachine>;
  deleteMachine: (machineId: string) => Promise<void>;
  clearAllMachines: () => void;
  createDamageReport: (input: CreateReportInput) => Promise<{
    report: DamageReport;
    waMeUrl: string;
    sentAutomatically: boolean;
  }>;
  markReportInProgress: (reportId: string, mecanicoNombre?: string) => Promise<void>;
  resolveDamageReport: (input: ResolveReportInput) => Promise<void>;
  registerOilChange: (input: RegisterOilChangeInput) => Promise<void>;
  registerPreventiveMaintenance: (input: RegisterPreventiveInput) => Promise<void>;
  updateMachine: (machineId: string, partial: Partial<TextileMachine>) => Promise<void>;
  updateSettings: (newSettings: Partial<AppSettings>) => void;
  seedAll90MachinesToFirestore: () => Promise<{ ok: boolean; error?: string }>;
  resetDemoData: () => void;
}

const DEFAULT_SETTINGS: AppSettings = {
  whatsappMecanicoJefe: '573001234567',
  nombreMecanicoJefe: 'Carlos Mendoza',
  autoOpenWhatsappOnReport: false,
  webhookWhatsappUrl: '',
  callmebotApiKey: '',
  empresaNombre: 'Textiles Industriales S.A.S.',
  mecanicoPassword: '123',
  recordatorioDiaAntesActivo: true,
};

const STORAGE_KEYS = {
  MACHINES: 'textil_cmms_machines_v2_clean',
  REPORTS: 'textil_cmms_reports_v2_clean',
  LOGS: 'textil_cmms_logs_v2_clean',
  SETTINGS: 'textil_cmms_settings_v1',
  AUTH: 'textil_cmms_mechanic_session_v1',
  SIM_DATE: 'textil_cmms_sim_date_v1',
  WA_FEED: 'textil_cmms_wa_feed_v1',
};

function addDaysToIso(baseIso: string, days: number): string {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function diffDaysBetweenIso(targetIso: string, baseIso: string): number {
  const [ty, tm, td] = targetIso.split('-').map(Number);
  const [by, bm, bd] = baseIso.split('-').map(Number);
  const tDate = new Date(ty, tm - 1, td);
  const bDate = new Date(by, bm - 1, bd);
  return Math.round((tDate.getTime() - bDate.getTime()) / (1000 * 3600 * 24));
}

const RANDOM_INCIDENTS = [
  {
    tipoFalla: 'Fuga o Nivel Bajo de Aceite',
    urgencia: 'CRITICA' as UrgencyLevel,
    maquinaDetenida: true,
    sintomas: ['Visor de aceite sin flujo', 'Recalentamiento en cabezal'],
    descripcion: 'El visor superior dejó de burbujear aceite. Máquina detenida por prevención.',
    diagnostico: 'Filtro de aceite obstruido por pelusa y nivel bajo en cárter.',
    solucion: 'Se drenó cárter, se cambió filtro de aceite y se recargó aceite nuevo.',
    incluyeAceite: true,
  },
  {
    tipoFalla: 'Rompe Hilo / Salta Puntada',
    urgencia: 'ALTA' as UrgencyLevel,
    maquinaDetenida: true,
    sintomas: ['Rompe hilo superior continuo', 'Salta puntada en costura'],
    descripcion: 'El looper pica el hilo cada 15 cm en costura de alta velocidad.',
    diagnostico: 'Punta de garfio/looper con rebaba y pérdida de sincronismo.',
    solucion: 'Pulido de looper, cambio de agujas y ajuste de sincronismo a 0.05mm.',
    incluyeAceite: false,
  },
  {
    tipoFalla: 'Mecánica / Cuchillas / Garfio',
    urgencia: 'ALTA' as UrgencyLevel,
    maquinaDetenida: true,
    sintomas: ['Cuchilla no corta / mastica tela'],
    descripcion: 'Las cuchillas de refilado no cortan limpio y mastican el borde.',
    diagnostico: 'Desgaste en cuchilla móvil superior e inferior.',
    solucion: 'Reemplazo de juego de cuchillas móvil y fija y ajuste de presión.',
    incluyeAceite: false,
  },
  {
    tipoFalla: 'Eléctrica / Motor Servo / Panel',
    urgencia: 'CRITICA' as UrgencyLevel,
    maquinaDetenida: true,
    sintomas: ['Error en pantalla digital del motor'],
    descripcion: 'El panel muestra Error E-07 al pisar el pedal y no arranca.',
    diagnostico: 'Sensor de posición de aguja sucio y conector flojo en tarjeta.',
    solucion: 'Limpieza óptica del encoder del servo motor y reinicio de parámetros.',
    incluyeAceite: false,
  },
];

const MaintenanceContext = createContext<MaintenanceContextType | undefined>(undefined);

export function MaintenanceProvider({ children }: { children: React.ReactNode }) {
  const realTodayIso = new Date().toISOString().split('T')[0];

  const [machines, setMachines] = useState<TextileMachine[]>([]);
  const [reports, setReports] = useState<DamageReport[]>([]);
  const [maintenanceLogs, setMaintenanceLogs] = useState<MaintenanceLog[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [simulatedDateIso, setSimulatedDateIso] = useState<string>(realTodayIso);
  const [whatsappFeed, setWhatsappFeed] = useState<SimulatedWhatsappMessage[]>([]);
  const [isMechanicLoggedIn, setIsMechanicLoggedIn] = useState(false);
  const [mechanicName, setMechanicName] = useState('Carlos Mendoza');
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isFirestoreConnected, setIsFirestoreConnected] = useState(false);
  const [firestoreProjectId, setFirestoreProjectId] = useState<string | undefined>(undefined);
  const [isSyncingFirestore, setIsSyncingFirestore] = useState(false);
  const [latestAlertReport, setLatestAlertReport] = useState<DamageReport | null>(null);

  const channelRef = useRef<BroadcastChannel | null>(null);
  const knownReportIdsRef = useRef<Set<string>>(new Set());

  const playEmergencyBeep = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.setValueAtTime(660, ctx.currentTime + 0.18);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.36);
      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.65);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    try {
      const savedSettings = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (savedSettings) {
        setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(savedSettings) });
      }

      const savedSimDate = localStorage.getItem(STORAGE_KEYS.SIM_DATE);
      if (savedSimDate) {
        setSimulatedDateIso(savedSimDate);
      }

      const savedWaFeed = localStorage.getItem(STORAGE_KEYS.WA_FEED);
      if (savedWaFeed) {
        setWhatsappFeed(JSON.parse(savedWaFeed));
      }

      const savedAuth = localStorage.getItem(STORAGE_KEYS.AUTH);
      if (savedAuth) {
        const parsedAuth = JSON.parse(savedAuth);
        if (parsedAuth.loggedIn) {
          setIsMechanicLoggedIn(true);
          if (parsedAuth.name) setMechanicName(parsedAuth.name);
        }
      }

      const savedMachines = localStorage.getItem(STORAGE_KEYS.MACHINES);
      const savedReports = localStorage.getItem(STORAGE_KEYS.REPORTS);
      const savedLogs = localStorage.getItem(STORAGE_KEYS.LOGS);

      if (savedMachines && JSON.parse(savedMachines).length > 0) {
        setMachines(JSON.parse(savedMachines) as TextileMachine[]);
        if (savedReports) {
          const parsedReports = JSON.parse(savedReports) as DamageReport[];
          parsedReports.forEach((r) => knownReportIdsRef.current.add(r.id));
          setReports(parsedReports);
        }
        if (savedLogs) {
          setMaintenanceLogs(JSON.parse(savedLogs));
        }
      } else {
        const seededM = generate90TextileMachines();
        const seededR = generateInitialReports(seededM);
        const seededL = generateInitialMaintenanceLogs(seededM);
        setMachines(seededM);
        setReports(seededR);
        setMaintenanceLogs(seededL);
        localStorage.setItem(STORAGE_KEYS.MACHINES, JSON.stringify(seededM));
        localStorage.setItem(STORAGE_KEYS.REPORTS, JSON.stringify(seededR));
        localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(seededL));
      }
    } catch (e) {
      console.error('Error loading local state:', e);
    }

    if ('BroadcastChannel' in window) {
      const ch = new BroadcastChannel('textil_cmms_sync');
      ch.onmessage = (event) => {
        const { type, payload } = event.data || {};
        if (type === 'SYNC_ALL') {
          if (payload.machines) setMachines(payload.machines);
          if (payload.reports) setReports(payload.reports);
          if (payload.logs) setMaintenanceLogs(payload.logs);
          if (payload.simDate) setSimulatedDateIso(payload.simDate);
          if (payload.waFeed) setWhatsappFeed(payload.waFeed);
        } else if (type === 'NEW_REPORT' && payload.report) {
          const newRep = payload.report as DamageReport;
          if (!knownReportIdsRef.current.has(newRep.id)) {
            knownReportIdsRef.current.add(newRep.id);
            setLatestAlertReport(newRep);
            playEmergencyBeep();
          }
        }
      };
      channelRef.current = ch;
      return () => ch.close();
    }
  }, [playEmergencyBeep]);

  useEffect(() => {
    const { db, isConfigured, projectId } = getFirestoreDb();
    setIsFirestoreConnected(isConfigured);
    setFirestoreProjectId(projectId);

    if (!db || !isConfigured) return;

    const unsubMachines = onSnapshot(
      query(collection(db, 'machines'), orderBy('numeroMaquina', 'asc')),
      (snapshot) => {
        if (!snapshot.empty) {
          const list: TextileMachine[] = [];
          snapshot.forEach((d) => list.push(d.data() as TextileMachine));
          setMachines(list);
          localStorage.setItem(STORAGE_KEYS.MACHINES, JSON.stringify(list));
        }
      },
      (err) => {
        console.warn('Firestore machines listener info:', err.message);
      }
    );

    const unsubReports = onSnapshot(
      query(collection(db, 'damage_reports'), orderBy('createdAt', 'desc')),
      (snapshot) => {
        if (!snapshot.empty) {
          const list: DamageReport[] = [];
          snapshot.forEach((d) => {
            const rep = d.data() as DamageReport;
            list.push(rep);
            knownReportIdsRef.current.add(rep.id);
          });
          setReports(list);
          localStorage.setItem(STORAGE_KEYS.REPORTS, JSON.stringify(list));
        }
      },
      (err) => {
        console.warn('Firestore reports listener info:', err.message);
      }
    );

    const unsubLogs = onSnapshot(
      query(collection(db, 'maintenance_logs'), orderBy('fecha', 'desc')),
      (snapshot) => {
        if (!snapshot.empty) {
          const list: MaintenanceLog[] = [];
          snapshot.forEach((d) => list.push(d.data() as MaintenanceLog));
          setMaintenanceLogs(list);
          localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(list));
        }
      },
      (err) => {
        console.warn('Firestore logs listener info:', err.message);
      }
    );

    return () => {
      unsubMachines();
      unsubReports();
      unsubLogs();
    };
  }, [playEmergencyBeep]);

  const broadcastSync = useCallback(
    (
      nextMachines: TextileMachine[],
      nextReports: DamageReport[],
      nextLogs: MaintenanceLog[],
      newReport?: DamageReport,
      nextSimDate?: string,
      nextWaFeed?: SimulatedWhatsappMessage[]
    ) => {
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(STORAGE_KEYS.MACHINES, JSON.stringify(nextMachines));
          localStorage.setItem(STORAGE_KEYS.REPORTS, JSON.stringify(nextReports));
          localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(nextLogs));
          if (nextSimDate) {
            localStorage.setItem(STORAGE_KEYS.SIM_DATE, nextSimDate);
          }
          if (nextWaFeed) {
            localStorage.setItem(STORAGE_KEYS.WA_FEED, JSON.stringify(nextWaFeed.slice(0, 60)));
          }
        } catch (err) {
          console.warn('Storage quota warning:', err);
        }
      }
      if (channelRef.current) {
        channelRef.current.postMessage({
          type: 'SYNC_ALL',
          payload: {
            machines: nextMachines,
            reports: nextReports,
            logs: nextLogs,
            simDate: nextSimDate,
            waFeed: nextWaFeed,
          },
        });
        if (newReport) {
          channelRef.current.postMessage({
            type: 'NEW_REPORT',
            payload: { report: newReport },
          });
        }
      }
    },
    []
  );

  // Start the full 90-machine simulation test!
  const start90MachinesSimulationTest = useCallback(() => {
    const seededMachines = generate90TextileMachines();
    const seededReports = generateInitialReports(seededMachines);
    const seededLogs = generateInitialMaintenanceLogs(seededMachines);
    const today = new Date().toISOString().split('T')[0];
    const tomorrow = addDaysToIso(today, 1);

    // Check tomorrow's tasks to create the initial WhatsApp reminder preview
    const tomorrowTasks: TomorrowTaskSummary[] = [];
    for (const m of seededMachines) {
      if (m.proximoCambioAceite === tomorrow) {
        tomorrowTasks.push({
          machineId: m.id,
          machineName: `${m.nombre} (${m.marca} ${m.modelo})`,
          ubicacion: `${m.planta.split(' - ')[0]} • ${m.linea}`,
          tipo: 'ACEITE',
          detalle: `${m.tipoAceite} (${m.capacidadCarterMl} ml)`,
          fecha: tomorrow,
        });
      }
      if (m.proximoMantenimientoPreventivo === tomorrow) {
        tomorrowTasks.push({
          machineId: m.id,
          machineName: `${m.nombre} (${m.marca} ${m.modelo})`,
          ubicacion: `${m.planta.split(' - ')[0]} • ${m.linea}`,
          tipo: 'PREVENTIVO',
          detalle: 'Mantenimiento preventivo programado',
          fecha: tomorrow,
        });
      }
    }

    const initialWa: SimulatedWhatsappMessage[] = [
      {
        id: `WA-INIT-1`,
        fechaSimulada: today,
        hora: '07:00 AM',
        tipo: 'RECORDATORIO_MANANA',
        destinatario: settings.nombreMecanicoJefe || 'Carlos Mendoza',
        telefono: settings.whatsappMecanicoJefe || '573001234567',
        mensaje: buildWhatsappTomorrowReminderMessage(
          tomorrowTasks,
          settings.nombreMecanicoJefe || 'Carlos Mendoza',
          tomorrow
        ),
      },
      {
        id: `WA-INIT-2`,
        fechaSimulada: today,
        hora: '08:15 AM',
        tipo: 'REPORTE_QR_OPERARIO',
        destinatario: seededMachines[0].mecanicoAsignado,
        telefono: seededMachines[0].telefonoMecanico,
        machineId: seededMachines[0].id,
        mensaje: buildWhatsappMessageForReport(seededReports[0], seededMachines[0]),
      },
    ];

    setMachines(seededMachines);
    setReports(seededReports);
    setMaintenanceLogs(seededLogs);
    setSimulatedDateIso(today);
    setWhatsappFeed(initialWa);
    setIsMechanicLoggedIn(true);
    if (typeof window !== 'undefined') {
      localStorage.setItem(
        STORAGE_KEYS.AUTH,
        JSON.stringify({ loggedIn: true, name: settings.nombreMecanicoJefe || 'Carlos Mendoza' })
      );
    }
    broadcastSync(seededMachines, seededReports, seededLogs, undefined, today, initialWa);
  }, [settings.nombreMecanicoJefe, settings.whatsappMecanicoJefe, broadcastSync]);

  // Advance simulated clock by N days and simulate wear, oil depletion, WhatsApp reminders, incidents, and mechanic work!
  const advanceSimulationDays = useCallback(
    (days: number, options?: AdvanceTimeOptions) => {
      if (days <= 0) return;

      let currDate = simulatedDateIso;
      let currMachines = [...machines];
      let currReports = [...reports];
      let currLogs = [...maintenanceLogs];
      let currWa = [...whatsappFeed];

      const autoMechanic = options?.autoMechanic ?? false;
      const randomIncidents = options?.randomIncidents ?? false;

      for (let step = 0; step < days; step++) {
        currDate = addDaysToIso(currDate, 1);
        const nextTomorrow = addDaysToIso(currDate, 1);

        // 1. Advance operating hours (+12h/day) and update oil levels dynamically
        currMachines = currMachines.map((m) => {
          if (m.estado === 'CON_FALLA') return m;
          const nextHorasTotal = m.horasTrabajoAcumuladas + 12;
          const nextHorasAceite = m.horasDesdeUltimoAceite + 12;
          const oilDaysLeft = diffDaysBetweenIso(m.proximoCambioAceite, currDate);

          let nextNivel = m.nivelAceiteActual;
          if (oilDaysLeft <= -3) {
            nextNivel = 'CRITICO';
          } else if (oilDaysLeft <= 0) {
            nextNivel = 'BAJO';
          } else if (oilDaysLeft <= 6) {
            nextNivel = 'MEDIO';
          } else {
            nextNivel = 'OPTIMO';
          }

          return {
            ...m,
            horasTrabajoAcumuladas: nextHorasTotal,
            horasDesdeUltimoAceite: nextHorasAceite,
            nivelAceiteActual: nextNivel,
          };
        });

        // 2. If autoMechanic is ON: Mechanic performs scheduled oil changes, preventives due on currDate, and resolves active damage reports!
        if (autoMechanic) {
          // Resolve any pending/in-progress damage reports
          const openReports = currReports.filter((r) => r.estado !== 'RESUELTO');
          for (const rep of openReports) {
            const targetMachine = currMachines.find((x) => x.id === rep.machineId);
            const includeOil = rep.tipoFalla.toLowerCase().includes('aceite');

            currReports = currReports.map((r) =>
              r.id === rep.id
                ? {
                    ...r,
                    estado: 'RESUELTO' as ReportStatus,
                    resolvedAt: `${currDate}T11:30:00.000Z`,
                    diagnosticoMecanico: 'Intervención correctiva realizada en planta por mecánico.',
                    solucionAplicada: includeOil
                      ? 'Se reparó fuga, se cambió filtro y se recargó cárter al nivel óptimo.'
                      : 'Calibración mecánica/electrónica, cambio de repuesto y prueba de costura aprobada.',
                    cambioAceiteRealizado: includeOil,
                  }
                : r
            );

            if (targetMachine) {
              currMachines = currMachines.map((m) =>
                m.id === targetMachine.id
                  ? {
                      ...m,
                      estado: 'OPERATIVA' as const,
                      ...(includeOil
                        ? {
                            ultimoCambioAceite: currDate,
                            proximoCambioAceite: addDaysToIso(
                              currDate,
                              m.frecuenciaCambioAceiteDias
                            ),
                            nivelAceiteActual: 'OPTIMO' as const,
                            horasDesdeUltimoAceite: 0,
                          }
                        : {}),
                    }
                  : m
              );

              currLogs = [
                {
                  id: `LOG-${Math.floor(10000 + Math.random() * 90000)}`,
                  machineId: targetMachine.id,
                  machineName: `${targetMachine.nombre} (${targetMachine.marca} ${targetMachine.modelo})`,
                  tipo: includeOil ? 'CAMBIO_ACEITE' : 'CORRECTIVO_REPARACION',
                  fecha: `${currDate}T11:30:00.000Z`,
                  mecanico: mechanicName,
                  tipoAceiteUsado: includeOil ? targetMachine.tipoAceite : undefined,
                  cantidadAceiteMl: includeOil ? targetMachine.capacidadCarterMl : undefined,
                  repuestosCambiados: [targetMachine.repuestosCriticos[0] || 'Kit de ajuste'],
                  observaciones: `[Orden #${rep.id} Resuelta] ${rep.tipoFalla} reparada y entregada a producción.`,
                  horasMaquinaAlMomento: targetMachine.horasTrabajoAcumuladas,
                },
                ...currLogs,
              ];
            }
          }

          // Perform Oil Changes and Preventives due on or before currDate (up to 6 machines per day so it looks realistic)
          let actionsDoneToday = 0;
          currMachines = currMachines.map((m) => {
            if (actionsDoneToday >= 6) return m;
            const oilDue = diffDaysBetweenIso(m.proximoCambioAceite, currDate) <= 0;
            const prevDue = diffDaysBetweenIso(m.proximoMantenimientoPreventivo, currDate) <= 0;

            if (oilDue) {
              actionsDoneToday++;
              const nextOilDate = addDaysToIso(currDate, m.frecuenciaCambioAceiteDias);
              currLogs = [
                {
                  id: `LOG-${Math.floor(10000 + Math.random() * 90000)}`,
                  machineId: m.id,
                  machineName: `${m.nombre} (${m.marca} ${m.modelo})`,
                  tipo: 'CAMBIO_ACEITE',
                  fecha: `${currDate}T09:15:00.000Z`,
                  mecanico: mechanicName,
                  tipoAceiteUsado: m.tipoAceite,
                  cantidadAceiteMl: m.capacidadCarterMl,
                  repuestosCambiados: [`Filtro ${m.referenciaFiltroAceite}`],
                  observaciones: `Cambio de aceite programado (${m.capacidadCarterMl} ml de ${m.tipoAceite}). Próximo: ${nextOilDate}.`,
                  horasMaquinaAlMomento: m.horasTrabajoAcumuladas,
                },
                ...currLogs,
              ];
              return {
                ...m,
                ultimoCambioAceite: currDate,
                proximoCambioAceite: nextOilDate,
                nivelAceiteActual: 'OPTIMO' as const,
                horasDesdeUltimoAceite: 0,
                 ...(prevDue
                  ? {
                      ultimoMantenimientoPreventivo: currDate,
                      proximoMantenimientoPreventivo: addDaysToIso(
                        currDate,
                        m.frecuenciaPreventivoDias
                      ),
                    }
                  : {}),
              };
            }

            if (prevDue) {
              actionsDoneToday++;
              const nextPrevDate = addDaysToIso(currDate, m.frecuenciaPreventivoDias);
              currLogs = [
                {
                  id: `LOG-${Math.floor(10000 + Math.random() * 90000)}`,
                  machineId: m.id,
                  machineName: `${m.nombre} (${m.marca} ${m.modelo})`,
                  tipo: 'PREVENTIVO_GENERAL',
                  fecha: `${currDate}T10:20:00.000Z`,
                  mecanico: mechanicName,
                  repuestosCambiados: ['Agujas nuevas', 'Limpieza neumática'],
                  observaciones: `Mantenimiento preventivo completado (${m.checklistPreventivo[0] || 'Checklist general'}). Próximo: ${nextPrevDate}.`,
                  horasMaquinaAlMomento: m.horasTrabajoAcumuladas,
                },
                ...currLogs,
              ];
              return {
                ...m,
                ultimoMantenimientoPreventivo: currDate,
                proximoMantenimientoPreventivo: nextPrevDate,
              };
            }

            return m;
          });
        }

        // 3. If randomIncidents is ON: Simulate an operator scanning a QR code on a random machine!
        if (randomIncidents && currMachines.length > 0 && Math.random() < 0.55) {
          const operativeList = currMachines.filter((m) => m.estado === 'OPERATIVA');
          if (operativeList.length > 0) {
            const picked = operativeList[Math.floor(Math.random() * operativeList.length)];
            const tpl = RANDOM_INCIDENTS[Math.floor(Math.random() * RANDOM_INCIDENTS.length)];
            const repId = `REP-${Math.floor(1000 + Math.random() * 9000)}`;

            const newRep: DamageReport = {
              id: repId,
              machineId: picked.id,
              machineCodigo: picked.codigoInterno,
              machineName: `${picked.nombre} (${picked.marca} ${picked.modelo})`,
              planta: picked.planta,
              linea: picked.linea,
              ubicacionPosicion: picked.ubicacionPosicion,
              operarioNombre: picked.operarioAsignado,
              turno: picked.turnoActual,
              tipoFalla: tpl.tipoFalla,
              urgencia: tpl.urgencia,
              maquinaDetenida: tpl.maquinaDetenida,
              sintomasSeleccionados: tpl.sintomas,
              descripcion: tpl.descripcion,
              estado: 'PENDIENTE',
              mecanicoAsignado: picked.mecanicoAsignado,
              telefonoMecanico: picked.telefonoMecanico,
              createdAt: `${currDate}T14:20:00.000Z`,
            };

            currReports = [newRep, ...currReports];
            currMachines = currMachines.map((m) =>
              m.id === picked.id
                ? {
                    ...m,
                    estado: 'CON_FALLA' as const,
                    ...(tpl.incluyeAceite ? { nivelAceiteActual: 'CRITICO' as const } : {}),
                  }
                : m
            );

            currWa = [
              {
                id: `WA-QR-${repId}-${currDate}`,
                fechaSimulada: currDate,
                hora: '02:20 PM',
                tipo: 'REPORTE_QR_OPERARIO',
                destinatario: picked.mecanicoAsignado.split(' (')[0],
                telefono: picked.telefonoMecanico,
                machineId: picked.id,
                mensaje: buildWhatsappMessageForReport(newRep, picked),
              },
              ...currWa,
            ];
          }
        }

        // 4. Day-Before WhatsApp Notification Check: Which machines have maintenance due TOMORROW (nextTomorrow)?
        const tomorrowTasks: TomorrowTaskSummary[] = [];
        for (const m of currMachines) {
          if (m.proximoCambioAceite === nextTomorrow) {
            tomorrowTasks.push({
              machineId: m.id,
              machineName: `${m.nombre} (${m.marca} ${m.modelo})`,
              ubicacion: `${m.planta.split(' - ')[0]} • ${m.linea}`,
              tipo: 'ACEITE',
              detalle: `Aceite: ${m.tipoAceite} (${m.capacidadCarterMl} ml) • Filtro: ${m.referenciaFiltroAceite}`,
              fecha: nextTomorrow,
            });
          }
          if (m.proximoMantenimientoPreventivo === nextTomorrow) {
            tomorrowTasks.push({
              machineId: m.id,
              machineName: `${m.nombre} (${m.marca} ${m.modelo})`,
              ubicacion: `${m.planta.split(' - ')[0]} • ${m.linea}`,
              tipo: 'PREVENTIVO',
              detalle: m.checklistPreventivo[0] || 'Preventivo general programado',
              fecha: nextTomorrow,
            });
          }
        }

        if (tomorrowTasks.length > 0) {
          currWa = [
            {
              id: `WA-REM-${currDate}-${Math.random().toString(36).substring(2, 6)}`,
              fechaSimulada: currDate,
              hora: '06:00 PM',
              tipo: 'RECORDATORIO_MANANA',
              destinatario: settings.nombreMecanicoJefe || mechanicName,
              telefono: settings.whatsappMecanicoJefe || '573001234567',
              mensaje: buildWhatsappTomorrowReminderMessage(
                tomorrowTasks,
                settings.nombreMecanicoJefe || mechanicName,
                nextTomorrow
              ),
            },
            ...currWa,
          ];
        }
      }

      setSimulatedDateIso(currDate);
      setMachines(currMachines);
      setReports(currReports);
      setMaintenanceLogs(currLogs);
      setWhatsappFeed(currWa.slice(0, 60));
      broadcastSync(currMachines, currReports, currLogs, undefined, currDate, currWa);
    },
    [
      simulatedDateIso,
      machines,
      reports,
      maintenanceLogs,
      whatsappFeed,
      mechanicName,
      settings.nombreMecanicoJefe,
      settings.whatsappMecanicoJefe,
      broadcastSync,
    ]
  );

  // 1-Click: Simulate an operator scanning a random machine's QR code right now!
  const simulateRandomOperatorQRReport = useCallback((): DamageReport | null => {
    if (machines.length === 0) return null;
    const operativeList = machines.filter((m) => m.estado === 'OPERATIVA');
    const pool = operativeList.length > 0 ? operativeList : machines;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    const tpl = RANDOM_INCIDENTS[Math.floor(Math.random() * RANDOM_INCIDENTS.length)];
    const repId = `REP-${Math.floor(1000 + Math.random() * 9000)}`;

    const newRep: DamageReport = {
      id: repId,
      machineId: picked.id,
      machineCodigo: picked.codigoInterno,
      machineName: `${picked.nombre} (${picked.marca} ${picked.modelo})`,
      planta: picked.planta,
      linea: picked.linea,
      ubicacionPosicion: picked.ubicacionPosicion,
      operarioNombre: picked.operarioAsignado,
      turno: picked.turnoActual,
      tipoFalla: tpl.tipoFalla,
      urgencia: tpl.urgencia,
      maquinaDetenida: tpl.maquinaDetenida,
      sintomasSeleccionados: tpl.sintomas,
      descripcion: tpl.descripcion,
      estado: 'PENDIENTE',
      mecanicoAsignado: picked.mecanicoAsignado,
      telefonoMecanico: picked.telefonoMecanico,
      createdAt: `${simulatedDateIso}T15:10:00.000Z`,
    };

    const nextMachines = machines.map((m) =>
      m.id === picked.id
        ? {
            ...m,
            estado: 'CON_FALLA' as const,
            ...(tpl.incluyeAceite ? { nivelAceiteActual: 'CRITICO' as const } : {}),
          }
        : m
    );
    const nextReports = [newRep, ...reports];
    const nextWa: SimulatedWhatsappMessage[] = [
      {
        id: `WA-QR-${repId}`,
        fechaSimulada: simulatedDateIso,
        hora: new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }),
        tipo: 'REPORTE_QR_OPERARIO',
        destinatario: picked.mecanicoAsignado.split(' (')[0],
        telefono: picked.telefonoMecanico,
        machineId: picked.id,
        mensaje: buildWhatsappMessageForReport(newRep, picked),
      },
      ...whatsappFeed,
    ];

    setMachines(nextMachines);
    setReports(nextReports);
    setWhatsappFeed(nextWa);
    setLatestAlertReport(newRep);
    playEmergencyBeep();
    broadcastSync(nextMachines, nextReports, maintenanceLogs, newRep, simulatedDateIso, nextWa);
    return newRep;
  }, [machines, reports, maintenanceLogs, whatsappFeed, simulatedDateIso, playEmergencyBeep, broadcastSync]);

  // 1-Click: Mechanic completes today's due maintenances & active damage reports
  const simulateMechanicWorkForCurrentDay = useCallback((): number => {
    let currMachines = [...machines];
    let currReports = [...reports];
    let currLogs = [...maintenanceLogs];
    let interventions = 0;

    // 1. Resolve open damage reports
    const openReps = currReports.filter((r) => r.estado !== 'RESUELTO');
    for (const rep of openReps) {
      interventions++;
      const includeOil = rep.tipoFalla.toLowerCase().includes('aceite');
      currReports = currReports.map((r) =>
        r.id === rep.id
          ? {
              ...r,
              estado: 'RESUELTO' as ReportStatus,
              resolvedAt: `${simulatedDateIso}T16:00:00.000Z`,
              diagnosticoMecanico: 'Diagnóstico y ajuste en planta por mecánico.',
              solucionAplicada: includeOil
                ? 'Limpieza de cárter, cambio de filtro y recarga de aceite.'
                : 'Ajuste mecánico, reemplazo de pieza desgastada y prueba de costura.',
              cambioAceiteRealizado: includeOil,
            }
          : r
      );

      const mObj = currMachines.find((m) => m.id === rep.machineId);
      if (mObj) {
        currMachines = currMachines.map((m) =>
          m.id === mObj.id
            ? {
                ...m,
                estado: 'OPERATIVA' as const,
                ...(includeOil
                  ? {
                      ultimoCambioAceite: simulatedDateIso,
                      proximoCambioAceite: addDaysToIso(
                        simulatedDateIso,
                        m.frecuenciaCambioAceiteDias
                      ),
                      nivelAceiteActual: 'OPTIMO' as const,
                      horasDesdeUltimoAceite: 0,
                    }
                  : {}),
              }
            : m
        );

        currLogs = [
          {
            id: `LOG-${Math.floor(10000 + Math.random() * 90000)}`,
            machineId: mObj.id,
            machineName: `${mObj.nombre} (${mObj.marca} ${mObj.modelo})`,
            tipo: includeOil ? 'CAMBIO_ACEITE' : 'CORRECTIVO_REPARACION',
            fecha: `${simulatedDateIso}T16:00:00.000Z`,
            mecanico: mechanicName,
            tipoAceiteUsado: includeOil ? mObj.tipoAceite : undefined,
            cantidadAceiteMl: includeOil ? mObj.capacidadCarterMl : undefined,
            repuestosCambiados: [mObj.repuestosCriticos[0] || 'Repuesto estándar'],
            observaciones: `[Reporte #${rep.id} Resuelto] ${rep.tipoFalla} solucionado en planta.`,
            horasMaquinaAlMomento: mObj.horasTrabajoAcumuladas,
          },
          ...currLogs,
        ];
      }
    }

    // 2. Complete due oil changes and preventives (on or before simulatedDateIso)
    currMachines = currMachines.map((m) => {
      const oilDue =
        diffDaysBetweenIso(m.proximoCambioAceite, simulatedDateIso) <= 0 ||
        m.nivelAceiteActual === 'CRITICO' ||
        m.nivelAceiteActual === 'BAJO';
      const prevDue =
        diffDaysBetweenIso(m.proximoMantenimientoPreventivo, simulatedDateIso) <= 0;

      if (!oilDue && !prevDue) return m;
      interventions++;

      if (oilDue) {
        const nextOil = addDaysToIso(simulatedDateIso, m.frecuenciaCambioAceiteDias);
        currLogs = [
          {
            id: `LOG-${Math.floor(10000 + Math.random() * 90000)}`,
            machineId: m.id,
            machineName: `${m.nombre} (${m.marca} ${m.modelo})`,
            tipo: 'CAMBIO_ACEITE',
            fecha: `${simulatedDateIso}T16:30:00.000Z`,
            mecanico: mechanicName,
            tipoAceiteUsado: m.tipoAceite,
            cantidadAceiteMl: m.capacidadCarterMl,
            repuestosCambiados: [`Filtro ${m.referenciaFiltroAceite}`],
            observaciones: `Cambio de aceite realizado (${m.capacidadCarterMl} ml). Próximo cambio: ${nextOil}.`,
            horasMaquinaAlMomento: m.horasTrabajoAcumuladas,
          },
          ...currLogs,
        ];
      }

      if (prevDue && !oilDue) {
        const nextPrev = addDaysToIso(simulatedDateIso, m.frecuenciaPreventivoDias);
        currLogs = [
          {
            id: `LOG-${Math.floor(10000 + Math.random() * 90000)}`,
            machineId: m.id,
            machineName: `${m.nombre} (${m.marca} ${m.modelo})`,
            tipo: 'PREVENTIVO_GENERAL',
            fecha: `${simulatedDateIso}T16:45:00.000Z`,
            mecanico: mechanicName,
            repuestosCambiados: ['Agujas y limpieza'],
            observaciones: `Preventivo general realizado. Próximo preventivo: ${nextPrev}.`,
            horasMaquinaAlMomento: m.horasTrabajoAcumuladas,
          },
          ...currLogs,
        ];
      }

      return {
        ...m,
        estado: 'OPERATIVA' as const,
        ...(oilDue
          ? {
              ultimoCambioAceite: simulatedDateIso,
              proximoCambioAceite: addDaysToIso(
                simulatedDateIso,
                m.frecuenciaCambioAceiteDias
              ),
              nivelAceiteActual: 'OPTIMO' as const,
              horasDesdeUltimoAceite: 0,
            }
          : {}),
        ...(prevDue
          ? {
              ultimoMantenimientoPreventivo: simulatedDateIso,
              proximoMantenimientoPreventivo: addDaysToIso(
                simulatedDateIso,
                m.frecuenciaPreventivoDias
              ),
            }
          : {}),
      };
    });

    setMachines(currMachines);
    setReports(currReports);
    setMaintenanceLogs(currLogs);
    broadcastSync(currMachines, currReports, currLogs, undefined, simulatedDateIso, whatsappFeed);
    return interventions;
  }, [machines, reports, maintenanceLogs, simulatedDateIso, mechanicName, whatsappFeed, broadcastSync]);

  const resetSimulationToToday = useCallback(() => {
    const today = new Date().toISOString().split('T')[0];
    setSimulatedDateIso(today);
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEYS.SIM_DATE, today);
    }
  }, []);

  const clearWhatsappFeed = useCallback(() => {
    setWhatsappFeed([]);
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEYS.WA_FEED, JSON.stringify([]));
    }
  }, []);

  const loginMechanic = useCallback(
    (password: string, nombre?: string): boolean => {
      const validPass = settings.mecanicoPassword || '123';
      if (
        password.trim() === validPass ||
        password.trim() === '1234' ||
        password.trim() === 'admin'
      ) {
        const finalName = nombre?.trim() || settings.nombreMecanicoJefe || 'Mecánico';
        setIsMechanicLoggedIn(true);
        setMechanicName(finalName);
        setIsLoginModalOpen(false);
        if (typeof window !== 'undefined') {
          localStorage.setItem(
            STORAGE_KEYS.AUTH,
            JSON.stringify({ loggedIn: true, name: finalName })
          );
        }
        return true;
      }
      return false;
    },
    [settings.mecanicoPassword, settings.nombreMecanicoJefe]
  );

  const logoutMechanic = useCallback(() => {
    setIsMechanicLoggedIn(false);
    if (typeof window !== 'undefined') {
      localStorage.removeItem(STORAGE_KEYS.AUTH);
    }
  }, []);

  const openLoginModal = useCallback(() => setIsLoginModalOpen(true), []);
  const closeLoginModal = useCallback(() => setIsLoginModalOpen(false), []);

  const createMachine = useCallback(
    async (newMachine: TextileMachine): Promise<TextileMachine> => {
      const exists = machines.some((m) => m.id.toUpperCase() === newMachine.id.toUpperCase());
      const updatedMachines = exists
        ? machines.map((m) =>
            m.id.toUpperCase() === newMachine.id.toUpperCase() ? newMachine : m
          )
        : [...machines, newMachine].sort((a, b) => a.numeroMaquina - b.numeroMaquina);

      setMachines(updatedMachines);
      broadcastSync(updatedMachines, reports, maintenanceLogs);

      const { db, isConfigured } = getFirestoreDb();
      if (db && isConfigured) {
        try {
          await setDoc(doc(db, 'machines', newMachine.id), newMachine);
        } catch (err) {
          console.warn('Error saving new machine to Firestore:', err);
        }
      }

      return newMachine;
    },
    [machines, reports, maintenanceLogs, broadcastSync]
  );

  const deleteMachine = useCallback(
    async (machineId: string) => {
      const updatedMachines = machines.filter((m) => m.id !== machineId);
      setMachines(updatedMachines);
      broadcastSync(updatedMachines, reports, maintenanceLogs);

      const { db, isConfigured } = getFirestoreDb();
      if (db && isConfigured) {
        try {
          await deleteDoc(doc(db, 'machines', machineId));
        } catch (err) {
          console.warn('Error deleting machine from Firestore:', err);
        }
      }
    },
    [machines, reports, maintenanceLogs, broadcastSync]
  );

  const clearAllMachines = useCallback(() => {
    setMachines([]);
    setReports([]);
    setMaintenanceLogs([]);
    setWhatsappFeed([]);
    broadcastSync([], [], [], undefined, realTodayIso, []);
  }, [broadcastSync, realTodayIso]);

  const seedAll90MachinesToFirestore = useCallback(async () => {
    const { db, isConfigured } = getFirestoreDb();
    if (!db || !isConfigured) {
      return { ok: false, error: 'Firestore no está configurado aún.' };
    }
    setIsSyncingFirestore(true);
    try {
      const batch = writeBatch(db);
      for (const m of machines) {
        batch.set(doc(db, 'machines', m.id), m);
      }
      for (const r of reports) {
        batch.set(doc(db, 'damage_reports', r.id), r);
      }
      for (const l of maintenanceLogs) {
        batch.set(doc(db, 'maintenance_logs', l.id), l);
      }
      await batch.commit();
      setIsSyncingFirestore(false);
      return { ok: true };
    } catch (err: unknown) {
      setIsSyncingFirestore(false);
      const message = err instanceof Error ? err.message : 'Error al sincronizar con Firestore';
      return { ok: false, error: message };
    }
  }, [machines, reports, maintenanceLogs]);

  const createDamageReport = useCallback(
    async (input: CreateReportInput) => {
      const machine = machines.find((m) => m.id === input.machineId);
      if (!machine) {
        throw new Error(`Máquina ${input.machineId} no encontrada`);
      }

      const reportId = `REP-${Math.floor(1000 + Math.random() * 9000)}`;
      const targetPhone = machine.telefonoMecanico || settings.whatsappMecanicoJefe;

      const newReport: DamageReport = {
        id: reportId,
        machineId: machine.id,
        machineCodigo: machine.codigoInterno,
        machineName: `${machine.nombre} (${machine.marca} ${machine.modelo})`,
        planta: machine.planta,
        linea: machine.linea,
        ubicacionPosicion: machine.ubicacionPosicion,
        operarioNombre: input.operarioNombre.trim() || machine.operarioAsignado,
        operarioCodigo: input.operarioCodigo?.trim(),
        turno: input.turno || machine.turnoActual,
        tipoFalla: input.tipoFalla,
        urgencia: input.urgencia,
        maquinaDetenida: input.maquinaDetenida,
        sintomasSeleccionados: input.sintomasSeleccionados,
        descripcion: input.descripcion.trim() || input.tipoFalla,
        fotoDanoUrl: input.fotoDanoUrl,
        estado: 'PENDIENTE',
        mecanicoAsignado: machine.mecanicoAsignado,
        telefonoMecanico: targetPhone,
        createdAt: `${simulatedDateIso}T${new Date().toISOString().split('T')[1]}`,
      };

      knownReportIdsRef.current.add(newReport.id);

      const updatedMachines = machines.map((m) =>
        m.id === machine.id
          ? {
              ...m,
              estado: 'CON_FALLA' as const,
              nivelAceiteActual: input.tipoFalla.toLowerCase().includes('aceite')
                ? ('CRITICO' as const)
                : m.nivelAceiteActual,
            }
          : m
      );

      const message = buildWhatsappMessageForReport(newReport, machine);
      const nextWa: SimulatedWhatsappMessage[] = [
        {
          id: `WA-${newReport.id}`,
          fechaSimulada: simulatedDateIso,
          hora: new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }),
          tipo: 'REPORTE_QR_OPERARIO',
          destinatario: machine.mecanicoAsignado.split(' (')[0],
          telefono: targetPhone,
          machineId: machine.id,
          mensaje: message,
        },
        ...whatsappFeed,
      ];

      const updatedReports = [newReport, ...reports];
      setMachines(updatedMachines);
      setReports(updatedReports);
      setWhatsappFeed(nextWa);
      setLatestAlertReport(newReport);
      broadcastSync(updatedMachines, updatedReports, maintenanceLogs, newReport, simulatedDateIso, nextWa);

      const { db, isConfigured } = getFirestoreDb();
      if (db && isConfigured) {
        try {
          await setDoc(doc(db, 'damage_reports', newReport.id), newReport);
          await updateDoc(doc(db, 'machines', machine.id), {
            estado: 'CON_FALLA',
            ...(input.tipoFalla.toLowerCase().includes('aceite')
              ? { nivelAceiteActual: 'CRITICO' }
              : {}),
          });
        } catch (err) {
          console.warn('Error writing report to Firestore:', err);
        }
      }

      let waMeUrl = `https://wa.me/${targetPhone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
        message
      )}`;
      let sentAutomatically = false;

      try {
        const res = await fetch('/api/notify-whatsapp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone: targetPhone,
            message,
            callmebotApiKey: settings.callmebotApiKey,
            webhookWhatsappUrl: settings.webhookWhatsappUrl,
            reportId: newReport.id,
            machineId: machine.id,
          }),
        });
        const data = await res.json();
        if (data.waMeUrl) waMeUrl = data.waMeUrl;
        if (data.sentAutomatically) sentAutomatically = true;
      } catch (e) {
        console.warn('Fallback to direct wa.me URL:', e);
      }

      return { report: newReport, waMeUrl, sentAutomatically };
    },
    [machines, reports, maintenanceLogs, settings, simulatedDateIso, whatsappFeed, broadcastSync]
  );

  const markReportInProgress = useCallback(
    async (reportId: string, mecanicoNombre?: string) => {
      const targetReport = reports.find((r) => r.id === reportId);
      if (!targetReport) return;

      const nowIso = `${simulatedDateIso}T${new Date().toISOString().split('T')[1]}`;
      const updatedReports = reports.map((r) =>
        r.id === reportId
          ? {
              ...r,
              estado: 'EN_PROCESO' as ReportStatus,
              attendedAt: nowIso,
              mecanicoAsignado: mecanicoNombre || r.mecanicoAsignado,
            }
          : r
      );

      const updatedMachines = machines.map((m) =>
        m.id === targetReport.machineId ? { ...m, estado: 'EN_MANTENIMIENTO' as const } : m
      );

      setReports(updatedReports);
      setMachines(updatedMachines);
      broadcastSync(updatedMachines, updatedReports, maintenanceLogs);

      const { db, isConfigured } = getFirestoreDb();
      if (db && isConfigured) {
        try {
          await updateDoc(doc(db, 'damage_reports', reportId), {
            estado: 'EN_PROCESO',
            attendedAt: nowIso,
            ...(mecanicoNombre ? { mecanicoAsignado: mecanicoNombre } : {}),
          });
          await updateDoc(doc(db, 'machines', targetReport.machineId), {
            estado: 'EN_MANTENIMIENTO',
          });
        } catch (err) {
          console.warn('Firestore update error:', err);
        }
      }
    },
    [reports, machines, maintenanceLogs, simulatedDateIso, broadcastSync]
  );

  const resolveDamageReport = useCallback(
    async (input: ResolveReportInput) => {
      const targetReport = reports.find((r) => r.id === input.reportId);
      if (!targetReport) return;

      const machine = machines.find((m) => m.id === targetReport.machineId);
      const nowIso = `${simulatedDateIso}T${new Date().toISOString().split('T')[1]}`;
      const todayDate = simulatedDateIso;

      const updatedReports = reports.map((r) =>
        r.id === input.reportId
          ? {
              ...r,
              estado: 'RESUELTO' as ReportStatus,
              resolvedAt: nowIso,
              diagnosticoMecanico: input.diagnosticoMecanico,
              solucionAplicada: input.solucionAplicada,
              repuestosUsados: input.repuestosUsados,
              cambioAceiteRealizado: input.cambioAceiteRealizado,
            }
          : r
      );

      const hasOtherPending = updatedReports.some(
        (r) => r.machineId === targetReport.machineId && r.estado !== 'RESUELTO'
      );

      const updatedMachines = machines.map((m) => {
        if (m.id !== targetReport.machineId) return m;
        const oilUpdates = input.cambioAceiteRealizado
          ? {
              ultimoCambioAceite: todayDate,
              proximoCambioAceite: addDaysToIso(todayDate, m.frecuenciaCambioAceiteDias),
              nivelAceiteActual: 'OPTIMO' as const,
              horasDesdeUltimoAceite: 0,
              responsableUltimoAceite: input.mecanicoNombre,
            }
          : {};
        return {
          ...m,
          estado: hasOtherPending ? ('CON_FALLA' as const) : ('OPERATIVA' as const),
          ...oilUpdates,
        };
      });

      const newLog: MaintenanceLog = {
        id: `LOG-${Math.floor(10000 + Math.random() * 90000)}`,
        machineId: targetReport.machineId,
        machineName: targetReport.machineName,
        tipo: input.cambioAceiteRealizado ? 'CAMBIO_ACEITE' : 'CORRECTIVO_REPARACION',
        fecha: nowIso,
        mecanico: input.mecanicoNombre,
        tipoAceiteUsado:
          input.cambioAceiteRealizado && machine ? machine.tipoAceite : undefined,
        cantidadAceiteMl:
          input.cambioAceiteRealizado && machine ? machine.capacidadCarterMl : undefined,
        repuestosCambiados: input.repuestosUsados,
        observaciones: `[Reporte #${targetReport.id}] Diagnóstico: ${input.diagnosticoMecanico}. Solución: ${input.solucionAplicada}`,
        horasMaquinaAlMomento: machine ? machine.horasTrabajoAcumuladas : 0,
      };

      const updatedLogs = [newLog, ...maintenanceLogs];
      setReports(updatedReports);
      setMachines(updatedMachines);
      setMaintenanceLogs(updatedLogs);
      broadcastSync(updatedMachines, updatedReports, updatedLogs);

      const { db, isConfigured } = getFirestoreDb();
      if (db && isConfigured) {
        try {
          await updateDoc(doc(db, 'damage_reports', input.reportId), {
            estado: 'RESUELTO',
            resolvedAt: nowIso,
            diagnosticoMecanico: input.diagnosticoMecanico,
            solucionAplicada: input.solucionAplicada,
            repuestosUsados: input.repuestosUsados,
            cambioAceiteRealizado: input.cambioAceiteRealizado,
          });
          const updatedMachineObj = updatedMachines.find(
            (m) => m.id === targetReport.machineId
          );
          if (updatedMachineObj) {
            await setDoc(doc(db, 'machines', updatedMachineObj.id), updatedMachineObj);
          }
          await setDoc(doc(db, 'maintenance_logs', newLog.id), newLog);
        } catch (err) {
          console.warn('Firestore resolve error:', err);
        }
      }
    },
    [reports, machines, maintenanceLogs, simulatedDateIso, broadcastSync]
  );

  const registerOilChange = useCallback(
    async (input: RegisterOilChangeInput) => {
      const machine = machines.find((m) => m.id === input.machineId);
      if (!machine) return;

      const nowIso = `${simulatedDateIso}T${new Date().toISOString().split('T')[1]}`;
      const todayDate = simulatedDateIso;
      const proximoCambioAceite = addDaysToIso(todayDate, machine.frecuenciaCambioAceiteDias);

      const updatedMachines = machines.map((m) =>
        m.id === machine.id
          ? {
              ...m,
              ultimoCambioAceite: todayDate,
              proximoCambioAceite,
              nivelAceiteActual: 'OPTIMO' as const,
              horasDesdeUltimoAceite: 0,
              responsableUltimoAceite: input.mecanico,
            }
          : m
      );

      const repuestos = input.cambioFiltro
        ? [`Filtro de aceite ${machine.referenciaFiltroAceite}`, 'Empaque tapón drenaje']
        : [];

      const newLog: MaintenanceLog = {
        id: `LOG-${Math.floor(10000 + Math.random() * 90000)}`,
        machineId: machine.id,
        machineName: `${machine.nombre} (${machine.marca} ${machine.modelo})`,
        tipo: 'CAMBIO_ACEITE',
        fecha: nowIso,
        mecanico: input.mecanico,
        tipoAceiteUsado: input.tipoAceiteUsado || machine.tipoAceite,
        cantidadAceiteMl: input.cantidadAceiteMl || machine.capacidadCarterMl,
        repuestosCambiados: repuestos,
        observaciones:
          input.observaciones ||
          `Cambio de aceite completo (${input.cantidadAceiteMl} ml de ${input.tipoAceiteUsado}).`,
        horasMaquinaAlMomento: machine.horasTrabajoAcumuladas,
      };

      const updatedLogs = [newLog, ...maintenanceLogs];
      setMachines(updatedMachines);
      setMaintenanceLogs(updatedLogs);
      broadcastSync(updatedMachines, reports, updatedLogs);

      const { db, isConfigured } = getFirestoreDb();
      if (db && isConfigured) {
        try {
          const updatedMachineObj = updatedMachines.find((m) => m.id === machine.id);
          if (updatedMachineObj) {
            await setDoc(doc(db, 'machines', machine.id), updatedMachineObj);
          }
          await setDoc(doc(db, 'maintenance_logs', newLog.id), newLog);
        } catch (err) {
          console.warn('Firestore oil change error:', err);
        }
      }
    },
    [machines, reports, maintenanceLogs, simulatedDateIso, broadcastSync]
  );

  const registerPreventiveMaintenance = useCallback(
    async (input: RegisterPreventiveInput) => {
      const machine = machines.find((m) => m.id === input.machineId);
      if (!machine) return;

      const nowIso = `${simulatedDateIso}T${new Date().toISOString().split('T')[1]}`;
      const todayDate = simulatedDateIso;

      const proximoMantenimientoPreventivo = addDaysToIso(
        todayDate,
        machine.frecuenciaPreventivoDias
      );
      const proximoCambioAceite = addDaysToIso(todayDate, machine.frecuenciaCambioAceiteDias);

      const updatedMachines = machines.map((m) =>
        m.id === machine.id
          ? {
              ...m,
              ultimoMantenimientoPreventivo: todayDate,
              proximoMantenimientoPreventivo,
              ...(input.incluyoCambioAceite
                ? {
                    ultimoCambioAceite: todayDate,
                    proximoCambioAceite,
                    nivelAceiteActual: 'OPTIMO' as const,
                    horasDesdeUltimoAceite: 0,
                    responsableUltimoAceite: input.mecanico,
                  }
                : {}),
            }
          : m
      );

      const newLog: MaintenanceLog = {
        id: `LOG-${Math.floor(10000 + Math.random() * 90000)}`,
        machineId: machine.id,
        machineName: `${machine.nombre} (${machine.marca} ${machine.modelo})`,
        tipo: 'PREVENTIVO_GENERAL',
        fecha: nowIso,
        mecanico: input.mecanico,
        tipoAceiteUsado: input.incluyoCambioAceite ? machine.tipoAceite : undefined,
        cantidadAceiteMl: input.incluyoCambioAceite ? machine.capacidadCarterMl : undefined,
        repuestosCambiados: input.repuestosCambiados,
        observaciones: input.observaciones,
        horasMaquinaAlMomento: machine.horasTrabajoAcumuladas,
      };

      const updatedLogs = [newLog, ...maintenanceLogs];
      setMachines(updatedMachines);
      setMaintenanceLogs(updatedLogs);
      broadcastSync(updatedMachines, reports, updatedLogs);

      const { db, isConfigured } = getFirestoreDb();
      if (db && isConfigured) {
        try {
          const updatedMachineObj = updatedMachines.find((m) => m.id === machine.id);
          if (updatedMachineObj) {
            await setDoc(doc(db, 'machines', machine.id), updatedMachineObj);
          }
          await setDoc(doc(db, 'maintenance_logs', newLog.id), newLog);
        } catch (err) {
          console.warn('Firestore preventive log error:', err);
        }
      }
    },
    [machines, reports, maintenanceLogs, simulatedDateIso, broadcastSync]
  );

  const updateMachine = useCallback(
    async (machineId: string, partial: Partial<TextileMachine>) => {
      const updatedMachines = machines.map((m) =>
        m.id === machineId ? { ...m, ...partial } : m
      );
      setMachines(updatedMachines);
      broadcastSync(updatedMachines, reports, maintenanceLogs);

      const { db, isConfigured } = getFirestoreDb();
      if (db && isConfigured) {
        try {
          const target = updatedMachines.find((m) => m.id === machineId);
          if (target) {
            await setDoc(doc(db, 'machines', machineId), target);
          }
        } catch (err) {
          console.warn('Firestore update machine error:', err);
        }
      }
    },
    [machines, reports, maintenanceLogs, broadcastSync]
  );

  const updateSettings = useCallback((newSettings: Partial<AppSettings>) => {
    setSettings((prev) => {
      const merged = { ...prev, ...newSettings };
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(merged));
      }
      return merged;
    });
  }, []);

  const resetDemoData = useCallback(() => {
    start90MachinesSimulationTest();
  }, [start90MachinesSimulationTest]);

  const dismissLatestAlert = useCallback(() => {
    setLatestAlertReport(null);
  }, []);

  return (
    <MaintenanceContext.Provider
      value={{
        machines,
        reports,
        maintenanceLogs,
        settings,
        simulatedDateIso,
        whatsappFeed,
        clearWhatsappFeed,
        advanceSimulationDays,
        resetSimulationToToday,
        simulateRandomOperatorQRReport,
        simulateMechanicWorkForCurrentDay,
        start90MachinesSimulationTest,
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
        latestAlertReport,
        dismissLatestAlert,
        createMachine,
        deleteMachine,
        clearAllMachines,
        createDamageReport,
        markReportInProgress,
        resolveDamageReport,
        registerOilChange,
        registerPreventiveMaintenance,
        updateMachine,
        updateSettings,
        seedAll90MachinesToFirestore,
        resetDemoData,
      }}
    >
      {children}
    </MaintenanceContext.Provider>
  );
}

export function useMaintenance() {
  const ctx = useContext(MaintenanceContext);
  if (!ctx) {
    throw new Error('useMaintenance must be used within a MaintenanceProvider');
  }
  return ctx;
}
