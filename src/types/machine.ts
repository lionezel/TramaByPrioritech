export type MachineStatus = 'OPERATIVA' | 'CON_FALLA' | 'EN_MANTENIMIENTO' | 'FUERA_DE_SERVICIO';

export type OilLevelStatus = 'OPTIMO' | 'MEDIO' | 'BAJO' | 'CRITICO';

export type UrgencyLevel = 'CRITICA' | 'ALTA' | 'MEDIA' | 'BAJA';

export type ReportStatus = 'PENDIENTE' | 'EN_PROCESO' | 'RESUELTO';

export type MaintenanceType =
  | 'CAMBIO_ACEITE'
  | 'PREVENTIVO_GENERAL'
  | 'CORRECTIVO_REPARACION'
  | 'RECARGA_LUBRICACION';

export interface MaintenanceLog {
  id: string;
  machineId: string;
  machineName: string;
  tipo: MaintenanceType;
  fecha: string; // ISO string
  mecanico: string;
  tipoAceiteUsado?: string;
  cantidadAceiteMl?: number;
  repuestosCambiados: string[];
  observaciones: string;
  horasMaquinaAlMomento: number;
  costoEstimado?: number;
}

export interface DamageReport {
  id: string;
  machineId: string;
  machineCodigo: string;
  machineName: string;
  planta: string;
  linea: string;
  ubicacionPosicion: string;
  operarioNombre: string;
  operarioCodigo?: string;
  turno: string;
  tipoFalla: string;
  urgencia: UrgencyLevel;
  maquinaDetenida: boolean;
  sintomasSeleccionados: string[];
  descripcion: string;
  fotoDanoUrl?: string;
  estado: ReportStatus;
  mecanicoAsignado: string;
  telefonoMecanico: string;
  createdAt: string; // ISO string
  attendedAt?: string;
  resolvedAt?: string;
  diagnosticoMecanico?: string;
  solucionAplicada?: string;
  repuestosUsados?: string[];
  cambioAceiteRealizado?: boolean;
}

export interface TextileMachine {
  id: string; // e.g., MAQ-001
  numeroMaquina: number; // 1 to N
  codigoInterno: string; // e.g., TXT-P1-M01-001
  nombre: string;
  categoria: string;
  marca: string;
  modelo: string;
  numeroSerie: string;
  anioFabricacion: number;
  fotoUrl?: string; // Base64 compressed image or external URL
  // Ubicación
  planta: string;
  linea: string;
  ubicacionPosicion: string;
  estado: MachineStatus;
  // Especificaciones Técnicas Completas
  voltaje: string;
  potenciaMotor: string;
  tipoMotor: string;
  rpmMax: number;
  tipoAguja: string;
  sistemaAguja: string;
  numeroHilos: number;
  numeroAgujas: number;
  presionNeumatica: string;
  tipoPuntada: string;
  largoPuntadaMaxMm: number;
  // Control de Aceite y Lubricación
  tipoAceite: string;
  viscosidadAceite: string;
  capacidadCarterMl: number;
  sistemaLubricacion: string;
  referenciaFiltroAceite: string;
  frecuenciaCambioAceiteDias: number;
  frecuenciaCambioAceiteHoras: number;
  ultimoCambioAceite: string; // ISO date
  proximoCambioAceite: string; // ISO date
  nivelAceiteActual: OilLevelStatus;
  responsableUltimoAceite: string;
  // Mantenimiento Preventivo y Operación
  frecuenciaPreventivoDias: number;
  ultimoMantenimientoPreventivo: string; // ISO date
  proximoMantenimientoPreventivo: string; // ISO date
  horasTrabajoAcumuladas: number;
  horasDesdeUltimoAceite: number;
  repuestosCriticos: string[];
  checklistPreventivo: string[];
  // Personal y Contacto
  operarioAsignado: string;
  turnoActual: string;
  mecanicoAsignado: string;
  telefonoMecanico: string;
  notasTecnicas: string;
}

export interface AppSettings {
  whatsappMecanicoJefe: string;
  nombreMecanicoJefe: string;
  autoOpenWhatsappOnReport: boolean;
  webhookWhatsappUrl?: string;
  callmebotApiKey?: string;
  empresaNombre: string;
  mecanicoPassword?: string;
  recordatorioDiaAntesActivo?: boolean;
  horaRecordatorio?: string;
  ultimoRecordatorioEnviadoFecha?: string;
}
