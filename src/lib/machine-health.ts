import { TextileMachine } from '@/types/machine';

export interface MachineHealthVisuals {
  level: 'LEJOS' | 'PROXIMO' | 'URGENTE' | 'REPARACION';
  healthTone: 'ok' | 'soon' | 'urgent' | 'repair';
  oilDaysLeft: number;
  prevDaysLeft: number;
  minDaysLeft: number;
  oilPercent: number;
  prevPercent: number;
  statusLabel: string;
  cardBg: string;
  cardBorder: string;
  topAccentBar: string;
  badgeCls: string;
  dotCls: string;
  oilBarCls: string;
  prevBarCls: string;
}

export function getMachineHealthVisuals(
  m: TextileMachine,
  todayIso?: string
): MachineHealthVisuals {
  const today = todayIso || new Date().toISOString().split('T')[0];

  const oilDaysLeft = Math.ceil(
    (new Date(m.proximoCambioAceite).getTime() - new Date(today).getTime()) /
      (1000 * 3600 * 24)
  );
  const prevDaysLeft = Math.ceil(
    (new Date(m.proximoMantenimientoPreventivo).getTime() - new Date(today).getTime()) /
      (1000 * 3600 * 24)
  );

  const minDaysLeft = Math.min(oilDaysLeft, prevDaysLeft);

  const oilFreq = Math.max(1, m.frecuenciaCambioAceiteDias || 30);
  const prevFreq = Math.max(1, m.frecuenciaPreventivoDias || 15);

  const oilPercent = Math.max(6, Math.min(100, Math.round((oilDaysLeft / oilFreq) * 100)));
  const prevPercent = Math.max(6, Math.min(100, Math.round((prevDaysLeft / prevFreq) * 100)));

  const oilBarCls =
    oilDaysLeft <= 0 || m.nivelAceiteActual === 'CRITICO' || m.nivelAceiteActual === 'BAJO'
      ? 'bg-rose-400'
      : oilDaysLeft <= 7 || m.nivelAceiteActual === 'MEDIO'
      ? 'bg-amber-400'
      : 'bg-emerald-400';

  const prevBarCls =
    prevDaysLeft <= 0
      ? 'bg-rose-400'
      : prevDaysLeft <= 5
      ? 'bg-amber-400'
      : 'bg-emerald-400';

  // 1. In active repair with mechanic
  if (m.estado === 'EN_MANTENIMIENTO') {
    return {
      level: 'REPARACION',
      healthTone: 'repair',
      oilDaysLeft,
      prevDaysLeft,
      minDaysLeft,
      oilPercent,
      prevPercent,
      statusLabel: 'En mantenimiento con mecánico',
      cardBg: 'bg-indigo-50/45 hover:bg-indigo-50/70',
      cardBorder: 'border-indigo-200/90 hover:border-indigo-300',
      topAccentBar: 'bg-indigo-400',
      badgeCls: 'bg-indigo-100/80 text-indigo-800 border border-indigo-200',
      dotCls: 'bg-indigo-500',
      oilBarCls,
      prevBarCls,
    };
  }

  // 2. Urgent: Damaged OR Oil/Preventive overdue (<= 0 days) OR Critical/Low oil level
  if (
    m.estado === 'CON_FALLA' ||
    oilDaysLeft <= 0 ||
    prevDaysLeft <= 0 ||
    m.nivelAceiteActual === 'CRITICO' ||
    m.nivelAceiteActual === 'BAJO'
  ) {
    let statusLabel = 'Cambio vencido';
    if (m.estado === 'CON_FALLA') {
      statusLabel = 'Con daño reportado';
    } else if (oilDaysLeft <= 0) {
      statusLabel =
        oilDaysLeft === 0
          ? 'Cambio de aceite toca HOY'
          : `Aceite vencido (${Math.abs(oilDaysLeft)}d)`;
    } else if (prevDaysLeft <= 0) {
      statusLabel =
        prevDaysLeft === 0
          ? 'Preventivo toca HOY'
          : `Preventivo vencido (${Math.abs(prevDaysLeft)}d)`;
    } else {
      statusLabel = `Nivel de aceite ${m.nivelAceiteActual.toLowerCase()}`;
    }

    return {
      level: 'URGENTE',
      healthTone: 'urgent',
      oilDaysLeft,
      prevDaysLeft,
      minDaysLeft,
      oilPercent,
      prevPercent,
      statusLabel,
      cardBg: 'bg-rose-50/50 hover:bg-rose-50/75',
      cardBorder: 'border-rose-200/90 hover:border-rose-300',
      topAccentBar: 'bg-rose-400',
      badgeCls: 'bg-rose-100/80 text-rose-800 border border-rose-200',
      dotCls: 'bg-rose-500',
      oilBarCls,
      prevBarCls,
    };
  }

  // 3. Approaching: Oil change or Preventive due within 1 to 7 days (or Medium oil level)
  if (oilDaysLeft <= 7 || prevDaysLeft <= 5 || m.nivelAceiteActual === 'MEDIO') {
    const statusLabel =
      oilDaysLeft <= 7
        ? `Próximo aceite en ${oilDaysLeft}d`
        : prevDaysLeft <= 5
        ? `Próximo preventivo en ${prevDaysLeft}d`
        : 'Próxima revisión';

    return {
      level: 'PROXIMO',
      healthTone: 'soon',
      oilDaysLeft,
      prevDaysLeft,
      minDaysLeft,
      oilPercent,
      prevPercent,
      statusLabel,
      cardBg: 'bg-amber-50/50 hover:bg-amber-50/75',
      cardBorder: 'border-amber-200/90 hover:border-amber-300',
      topAccentBar: 'bg-amber-400',
      badgeCls: 'bg-amber-100/80 text-amber-800 border border-amber-200',
      dotCls: 'bg-amber-500',
      oilBarCls,
      prevBarCls,
    };
  }

  // 4. Far from maintenance / Healthy (> 7 days)
  return {
    level: 'LEJOS',
    healthTone: 'ok',
    oilDaysLeft,
    prevDaysLeft,
    minDaysLeft,
    oilPercent,
    prevPercent,
    statusLabel: `Al día • Próximo en ${minDaysLeft}d`,
    cardBg: 'bg-emerald-50/35 hover:bg-emerald-50/60',
    cardBorder: 'border-emerald-200/80 hover:border-emerald-300',
    topAccentBar: 'bg-emerald-400',
    badgeCls: 'bg-emerald-100/75 text-emerald-800 border border-emerald-200',
    dotCls: 'bg-emerald-500',
    oilBarCls,
    prevBarCls,
  };
}
