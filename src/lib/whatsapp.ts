import { DamageReport, TextileMachine } from '@/types/machine';

export function cleanPhoneNumber(phone: string): string {
  return phone.replace(/[^0-9]/g, '');
}

export function buildWhatsappMessageForReport(
  report: DamageReport,
  machine?: TextileMachine,
  appOrigin?: string
): string {
  const origin =
    appOrigin || (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3002');
  const directLink = `${origin}/maquina/${report.machineId}`;

  const urgencyEmoji =
    report.urgencia === 'CRITICA'
      ? '🚨 *URGENCIA CRÍTICA - MÁQUINA PARADA*'
      : report.urgencia === 'ALTA'
      ? '⚠️ *URGENCIA ALTA*'
      : report.urgencia === 'MEDIA'
      ? '🔧 *URGENCIA MEDIA*'
      : 'ℹ️ *PREVENTIVO / BAJA*';

  const lines = [
    urgencyEmoji,
    `--------------------------------`,
    `*REPORTE DE FALLA #${report.id}*`,
    `🏭 *Máquina:* ${report.machineId} - ${report.machineName}`,
    `🏷️ *Código Interno:* ${report.machineCodigo}`,
    `📍 *Ubicación:* ${report.planta} | ${report.linea} | ${report.ubicacionPosicion}`,
    `🛑 *¿Máquina Detenida?:* ${report.maquinaDetenida ? 'SÍ (PRODUCCIÓN DETENIDA)' : 'No (Opera con falla)'}`,
    `--------------------------------`,
    `⚡ *Tipo de Falla:* ${report.tipoFalla}`,
    report.sintomasSeleccionados.length > 0
      ? `🔍 *Síntomas:* ${report.sintomasSeleccionados.join(', ')}`
      : '',
    `📝 *Descripción:* ${report.descripcion}`,
    `--------------------------------`,
    `👤 *Reportado por:* ${report.operarioNombre}${report.operarioCodigo ? ` (${report.operarioCodigo})` : ''}`,
    `🕒 *Turno:* ${report.turno}`,
    machine
      ? `🛢️ *Aceite requer.:* ${machine.tipoAceite} (${machine.viscosidadAceite}) - Nivel: ${machine.nivelAceiteActual}`
      : '',
    machine ? `🪡 *Aguja/Motor:* ${machine.tipoAguja} | ${machine.tipoMotor}` : '',
    `--------------------------------`,
    `📲 *Abrir Ficha y Atender Orden:*`,
    directLink,
  ].filter(Boolean);

  return lines.join('\n');
}

export function buildWhatsappOilAlertMessage(
  machine: TextileMachine,
  appOrigin?: string
): string {
  const origin =
    appOrigin || (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3002');
  const directLink = `${origin}/maquina/${machine.id}`;

  return [
    `🛢️ *ALERTA DE CAMBIO DE ACEITE / LUBRICACIÓN*`,
    `--------------------------------`,
    `🏭 *Máquina:* ${machine.id} - ${machine.nombre}`,
    `🏷️ *Marca/Modelo:* ${machine.marca} ${machine.modelo}`,
    `📍 *Ubicación:* ${machine.planta} | ${machine.linea} (${machine.ubicacionPosicion})`,
    `--------------------------------`,
    `💧 *Aceite Especificado:* ${machine.tipoAceite} (${machine.viscosidadAceite})`,
    `🧪 *Capacidad Cárter:* ${machine.capacidadCarterMl} ml`,
    `🔩 *Filtro de Aceite:* ${machine.referenciaFiltroAceite}`,
    `📅 *Último Cambio:* ${machine.ultimoCambioAceite}`,
    `⏰ *Fecha Programada:* ${machine.proximoCambioAceite}`,
    `📊 *Nivel Actual:* ${machine.nivelAceiteActual} (${machine.horasDesdeUltimoAceite} hrs acumuladas)`,
    `--------------------------------`,
    `📲 *Registrar Cambio de Aceite aquí:*`,
    directLink,
  ].join('\n');
}

export interface TomorrowTaskSummary {
  machineId: string;
  machineName: string;
  ubicacion: string;
  tipo: 'ACEITE' | 'PREVENTIVO' | 'PERSONALIZADA';
  detalle: string;
  fecha: string;
}

export function buildWhatsappTomorrowReminderMessage(
  tasks: TomorrowTaskSummary[],
  mechanicName: string,
  tomorrowIso: string,
  appOrigin?: string
): string {
  const origin =
    appOrigin || (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3002');
  const calendarLink = `${origin}/calendario`;

  if (tasks.length === 0) {
    return [
      `📅 *RECORDATORIO DE MANTENIMIENTO (MAÑANA ${tomorrowIso})*`,
      `Hola *${mechanicName}*, para mañana no tienes máquinas con cambio de aceite o preventivo programado.`,
      `📲 Ver calendario completo: ${calendarLink}`,
    ].join('\n');
  }

  const taskLines = tasks.map((t, idx) => {
    const icon = t.tipo === 'ACEITE' ? '🛢️ *Cambio de Aceite*' : t.tipo === 'PREVENTIVO' ? '🔧 *Mantenimiento Preventivo*' : '📌 *Tarea Programada*';
    return [
      `*${idx + 1}. ${t.machineId} — ${t.machineName}*`,
      `   ${icon}`,
      `   📍 ${t.ubicacion}`,
      `   ℹ️ ${t.detalle}`,
    ].join('\n');
  });

  return [
    `🔔 *RECORDATORIO: MANTENIMIENTOS PARA MAÑANA (${tomorrowIso})*`,
    `Hola *${mechanicName}*, mañana te toca realizar mantenimiento a *${tasks.length} máquina(s)*:`,
    `--------------------------------`,
    ...taskLines,
    `--------------------------------`,
    `📲 *Abrir tu Calendario y Tareas aquí:*`,
    calendarLink,
  ].join('\n');
}

export function buildWhatsappUrl(phone: string, message: string): string {
  const cleaned = cleanPhoneNumber(phone || '573001234567');
  return `https://wa.me/${cleaned}?text=${encodeURIComponent(message)}`;
}
