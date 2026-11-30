'use client';

import React, { useState, useRef } from 'react';
import {
  X,
  Upload,
  Trash2,
} from 'lucide-react';
import { TextileMachine, MachineStatus, OilLevelStatus } from '@/types/machine';
import { compressImageFile, getDefaultMachineImage } from '@/lib/image-utils';

interface MachineFormModalProps {
  initialMachine?: TextileMachine | null;
  nextMachineNumber: number;
  onClose: () => void;
  onSave: (machine: TextileMachine) => Promise<void>;
}

const QUICK_PRESETS = [
  {
    label: 'Fileteadora 5 Hilos',
    categoria: 'Fileteadora / Overlock 5 Hilos',
    marca: 'Juki',
    modelo: 'MO-6816S-DE6-30H',
    voltaje: '220V Monofásico',
    potenciaMotor: '550W',
    tipoMotor: 'Servo Direct Drive Integrado',
    rpmMax: 7000,
    tipoAguja: 'DCx27 #11 / #14',
    sistemaAguja: 'B-27 (DCx27)',
    numeroHilos: 5,
    numeroAgujas: 2,
    presionNeumatica: 'N/A (Eléctrica)',
    tipoPuntada: 'Puntada Seguridad 516 (Overlock + Cadeneta)',
    largoPuntadaMaxMm: 3.8,
    tipoAceite: 'Juki Defrix Oil No. 2',
    viscosidadAceite: 'ISO VG 15',
    capacidadCarterMl: 800,
    sistemaLubricacion: 'Bomba automática con cárter cerrado',
    referenciaFiltroAceite: 'JUKI-400-24852',
    frecuenciaCambioAceiteDias: 30,
    frecuenciaCambioAceiteHoras: 250,
    frecuenciaPreventivoDias: 15,
    repuestosCriticos: 'Cuchilla móvil #118-46003, Cuchilla fija #118-45609, Filtro #400-24852',
    checklistPreventivo: 'Limpieza de pelusa, Verificación de visor de aceite, Revisión de cuchillas',
  },
  {
    label: 'Plana 1 Aguja',
    categoria: 'Plana Electrónica 1 Aguja',
    marca: 'Juki',
    modelo: 'DDL-9000C-SMS',
    voltaje: '220V Monofásico',
    potenciaMotor: '550W',
    tipoMotor: 'Servo Direct Drive AC',
    rpmMax: 5000,
    tipoAguja: 'DBx1 #11 / #14',
    sistemaAguja: 'DBx1 (16x231)',
    numeroHilos: 2,
    numeroAgujas: 1,
    presionNeumatica: 'N/A',
    tipoPuntada: 'Doble Pespunte Recto (301)',
    largoPuntadaMaxMm: 5.0,
    tipoAceite: 'Juki Defrix Oil No. 1',
    viscosidadAceite: 'ISO VG 10',
    capacidadCarterMl: 650,
    sistemaLubricacion: 'Cárter semi-seco sellado',
    referenciaFiltroAceite: 'JUKI-M9000-FLT',
    frecuenciaCambioAceiteDias: 45,
    frecuenciaCambioAceiteHoras: 350,
    frecuenciaPreventivoDias: 20,
    repuestosCriticos: 'Garfio rotativo #228-90206, Caja de bobina, Cuchilla cortahilos',
    checklistPreventivo: 'Lubricación en garfio rotativo, Limpieza cortahilos, Drenaje de tanque',
  },
  {
    label: 'Recubridora 3 Agujas',
    categoria: 'Recubridora / Collarín 3 Agujas',
    marca: 'Pegasus',
    modelo: 'W1562N-05G',
    voltaje: '220V Monofásico',
    potenciaMotor: '600W',
    tipoMotor: 'Servo Direct Drive Pegasus',
    rpmMax: 6000,
    tipoAguja: 'UY128GAS #11 / #12',
    sistemaAguja: 'UY128GAS (TVx3)',
    numeroHilos: 5,
    numeroAgujas: 3,
    presionNeumatica: '4.5 Bar',
    tipoPuntada: 'Recubierto Inferior y Superior (605)',
    largoPuntadaMaxMm: 4.4,
    tipoAceite: 'Aceite Textil Sintético ISO VG 15',
    viscosidadAceite: 'ISO VG 15',
    capacidadCarterMl: 900,
    sistemaLubricacion: 'Bomba de engranajes Oil Barrier',
    referenciaFiltroAceite: 'PEG-204663',
    frecuenciaCambioAceiteDias: 30,
    frecuenciaCambioAceiteHoras: 250,
    frecuenciaPreventivoDias: 15,
    repuestosCriticos: 'Filtro Pegasus #204663, Looper principal #277012, Sello Oil-Barrier',
    checklistPreventivo: 'Inspección sello Oil-Barrier, Purga unidad neumática, Cambio de filtro',
  },
];

function addDays(baseIso: string, days: number): string {
  const d = new Date(baseIso);
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

export function MachineFormModal({
  initialMachine,
  nextMachineNumber,
  onClose,
  onSave,
}: MachineFormModalProps) {
  const isEditing = Boolean(initialMachine);
  const todayIso = new Date().toISOString().split('T')[0];
  const paddedNum = String(initialMachine?.numeroMaquina || nextMachineNumber).padStart(3, '0');

  const [activeTab, setActiveTab] = useState<'GENERAL' | 'ACEITE' | 'TECNICA' | 'PERSONAL'>('GENERAL');
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [id, setId] = useState(initialMachine?.id || `MAQ-${paddedNum}`);
  const [numeroMaquina, setNumeroMaquina] = useState(
    initialMachine?.numeroMaquina || nextMachineNumber
  );
  const [codigoInterno, setCodigoInterno] = useState(
    initialMachine?.codigoInterno || `TXT-P1-M01-${paddedNum}`
  );
  const [nombre, setNombre] = useState(
    initialMachine?.nombre || `Fileteadora Industrial #${paddedNum}`
  );
  const [categoria, setCategoria] = useState(
    initialMachine?.categoria || 'Fileteadora / Overlock 5 Hilos'
  );
  const [marca, setMarca] = useState(initialMachine?.marca || 'Juki');
  const [modelo, setModelo] = useState(initialMachine?.modelo || 'MO-6816S-DE6-30H');
  const [numeroSerie, setNumeroSerie] = useState(
    initialMachine?.numeroSerie || `SN-JUK-2025-${88400 + nextMachineNumber}`
  );
  const [anioFabricacion, setAnioFabricacion] = useState(
    initialMachine?.anioFabricacion || 2025
  );
  const [fotoUrl, setFotoUrl] = useState(initialMachine?.fotoUrl || '');

  const [planta, setPlanta] = useState(
    initialMachine?.planta || 'Planta 1 - Confección Principal'
  );
  const [linea, setLinea] = useState(initialMachine?.linea || 'Módulo 1');
  const [ubicacionPosicion, setUbicacionPosicion] = useState(
    initialMachine?.ubicacionPosicion || 'Puesto 1 (Fila A)'
  );
  const [estado, setEstado] = useState<MachineStatus>(
    initialMachine?.estado || 'OPERATIVA'
  );

  const [tipoAceite, setTipoAceite] = useState(
    initialMachine?.tipoAceite || 'Juki Defrix Oil No. 2'
  );
  const [viscosidadAceite, setViscosidadAceite] = useState(
    initialMachine?.viscosidadAceite || 'ISO VG 15'
  );
  const [capacidadCarterMl, setCapacidadCarterMl] = useState(
    initialMachine?.capacidadCarterMl || 800
  );
  const [sistemaLubricacion, setSistemaLubricacion] = useState(
    initialMachine?.sistemaLubricacion || 'Bomba automática con cárter cerrado'
  );
  const [referenciaFiltroAceite, setReferenciaFiltroAceite] = useState(
    initialMachine?.referenciaFiltroAceite || 'JUKI-400-24852'
  );
  const [frecuenciaCambioAceiteDias, setFrecuenciaCambioAceiteDias] = useState(
    initialMachine?.frecuenciaCambioAceiteDias || 30
  );
  const [frecuenciaCambioAceiteHoras, setFrecuenciaCambioAceiteHoras] = useState(
    initialMachine?.frecuenciaCambioAceiteHoras || 250
  );
  const [ultimoCambioAceite, setUltimoCambioAceite] = useState(
    initialMachine?.ultimoCambioAceite || todayIso
  );
  const [nivelAceiteActual, setNivelAceiteActual] = useState<OilLevelStatus>(
    initialMachine?.nivelAceiteActual || 'OPTIMO'
  );
  const [responsableUltimoAceite, setResponsableUltimoAceite] = useState(
    initialMachine?.responsableUltimoAceite || 'Carlos Mendoza'
  );

  const [voltaje, setVoltaje] = useState(initialMachine?.voltaje || '220V Monofásico');
  const [potenciaMotor, setPotenciaMotor] = useState(
    initialMachine?.potenciaMotor || '550W'
  );
  const [tipoMotor, setTipoMotor] = useState(
    initialMachine?.tipoMotor || 'Servo Direct Drive Integrado'
  );
  const [rpmMax, setRpmMax] = useState(initialMachine?.rpmMax || 7000);
  const [tipoAguja, setTipoAguja] = useState(
    initialMachine?.tipoAguja || 'DCx27 #11 / #14'
  );
  const [sistemaAguja, setSistemaAguja] = useState(
    initialMachine?.sistemaAguja || 'B-27 (DCx27)'
  );
  const [numeroHilos, setNumeroHilos] = useState(initialMachine?.numeroHilos || 5);
  const [numeroAgujas, setNumeroAgujas] = useState(initialMachine?.numeroAgujas || 2);
  const [presionNeumatica, setPresionNeumatica] = useState(
    initialMachine?.presionNeumatica || 'N/A (Eléctrica)'
  );
  const [tipoPuntada, setTipoPuntada] = useState(
    initialMachine?.tipoPuntada || 'Puntada Seguridad 516'
  );
  const [largoPuntadaMaxMm, setLargoPuntadaMaxMm] = useState(
    initialMachine?.largoPuntadaMaxMm || 3.8
  );

  const [operarioAsignado, setOperarioAsignado] = useState(
    initialMachine?.operarioAsignado || 'María Fernanda López'
  );
  const [turnoActual, setTurnoActual] = useState(
    initialMachine?.turnoActual || 'Turno Mañana (06:00 - 14:00)'
  );
  const [mecanicoAsignado, setMecanicoAsignado] = useState(
    initialMachine?.mecanicoAsignado || 'Carlos Mendoza'
  );
  const [telefonoMecanico, setTelefonoMecanico] = useState(
    initialMachine?.telefonoMecanico || '573001234567'
  );
  const [frecuenciaPreventivoDias, setFrecuenciaPreventivoDias] = useState(
    initialMachine?.frecuenciaPreventivoDias || 15
  );
  const [ultimoMantenimientoPreventivo, setUltimoMantenimientoPreventivo] = useState(
    initialMachine?.ultimoMantenimientoPreventivo || todayIso
  );
  const [horasTrabajoAcumuladas, setHorasTrabajoAcumuladas] = useState(
    initialMachine?.horasTrabajoAcumuladas || 1200
  );
  const [horasDesdeUltimoAceite, setHorasDesdeUltimoAceite] = useState(
    initialMachine?.horasDesdeUltimoAceite || 0
  );
  const [repuestosCriticosText, setRepuestosCriticosText] = useState(
    initialMachine?.repuestosCriticos.join(', ') ||
      'Cuchilla móvil #118-46003, Cuchilla fija #118-45609, Filtro #400-24852'
  );
  const [checklistPreventivoText, setChecklistPreventivoText] = useState(
    initialMachine?.checklistPreventivo.join(', ') ||
      'Limpieza de pelusa, Verificación de visor de aceite, Inspección de filtro'
  );
  const [notasTecnicas, setNotasTecnicas] = useState(
    initialMachine?.notasTecnicas ||
      'Usar aceite textil especificado y revisar filtro en cada drenaje.'
  );

  // Quick helper to set how far/close the machine is to oil change & preventive
  const setProximityPreset = (mode: 'LEJOS' | 'PROXIMO' | 'VENCIDO') => {
    const oilFreq = Number(frecuenciaCambioAceiteDias) || 30;
    const prevFreq = Number(frecuenciaPreventivoDias) || 15;
    if (mode === 'LEJOS') {
      // Done today -> 30 days left (Green)
      setUltimoCambioAceite(todayIso);
      setUltimoMantenimientoPreventivo(todayIso);
      setNivelAceiteActual('OPTIMO');
      setEstado('OPERATIVA');
    } else if (mode === 'PROXIMO') {
      // 3 days left before oil change -> Amber
      setUltimoCambioAceite(addDays(todayIso, -(oilFreq - 3)));
      setUltimoMantenimientoPreventivo(addDays(todayIso, -(prevFreq - 3)));
      setNivelAceiteActual('MEDIO');
      setEstado('OPERATIVA');
    } else if (mode === 'VENCIDO') {
      // Overdue by 2 days -> Rose/Red
      setUltimoCambioAceite(addDays(todayIso, -(oilFreq + 2)));
      setUltimoMantenimientoPreventivo(addDays(todayIso, -(prevFreq + 2)));
      setNivelAceiteActual('BAJO');
    }
  };

  const handleApplyPreset = (presetIndex: number) => {
    const p = QUICK_PRESETS[presetIndex];
    if (!p) return;
    setCategoria(p.categoria);
    setMarca(p.marca);
    setModelo(p.modelo);
    setNombre(`${p.categoria.split('/')[0].trim()} #${paddedNum}`);
    setVoltaje(p.voltaje);
    setPotenciaMotor(p.potenciaMotor);
    setTipoMotor(p.tipoMotor);
    setRpmMax(p.rpmMax);
    setTipoAguja(p.tipoAguja);
    setSistemaAguja(p.sistemaAguja);
    setNumeroHilos(p.numeroHilos);
    setNumeroAgujas(p.numeroAgujas);
    setPresionNeumatica(p.presionNeumatica);
    setTipoPuntada(p.tipoPuntada);
    setLargoPuntadaMaxMm(p.largoPuntadaMaxMm);
    setTipoAceite(p.tipoAceite);
    setViscosidadAceite(p.viscosidadAceite);
    setCapacidadCarterMl(p.capacidadCarterMl);
    setSistemaLubricacion(p.sistemaLubricacion);
    setReferenciaFiltroAceite(p.referenciaFiltroAceite);
    setFrecuenciaCambioAceiteDias(p.frecuenciaCambioAceiteDias);
    setFrecuenciaCambioAceiteHoras(p.frecuenciaCambioAceiteHoras);
    setFrecuenciaPreventivoDias(p.frecuenciaPreventivoDias);
    setRepuestosCriticosText(p.repuestosCriticos);
    setChecklistPreventivoText(p.checklistPreventivo);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setFotoUrl(compressed);
    } catch (err) {
      console.error('Error comprimiendo imagen:', err);
    }
  };

  const calculatedNextOil = addDays(
    ultimoCambioAceite,
    Number(frecuenciaCambioAceiteDias) || 30
  );
  const calculatedOilDaysLeft = Math.ceil(
    (new Date(calculatedNextOil).getTime() - new Date(todayIso).getTime()) /
      (1000 * 3600 * 24)
  );

  const previewTone: 'ok' | 'soon' | 'urgent' =
    calculatedOilDaysLeft <= 0 || nivelAceiteActual === 'BAJO' || nivelAceiteActual === 'CRITICO'
      ? 'urgent'
      : calculatedOilDaysLeft <= 7 || nivelAceiteActual === 'MEDIO'
      ? 'soon'
      : 'ok';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const cleanId = id.trim().toUpperCase().replace(/\s+/g, '-');
      const proximoCambioAceite = addDays(
        ultimoCambioAceite,
        Number(frecuenciaCambioAceiteDias) || 30
      );
      const proximoMantenimientoPreventivo = addDays(
        ultimoMantenimientoPreventivo,
        Number(frecuenciaPreventivoDias) || 15
      );

      const machineObj: TextileMachine = {
        id: cleanId,
        numeroMaquina: Number(numeroMaquina) || nextMachineNumber,
        codigoInterno: codigoInterno.trim(),
        nombre: nombre.trim(),
        categoria: categoria.trim(),
        marca: marca.trim(),
        modelo: modelo.trim(),
        numeroSerie: numeroSerie.trim(),
        anioFabricacion: Number(anioFabricacion) || 2025,
        fotoUrl: fotoUrl.trim() || undefined,
        planta: planta.trim(),
        linea: linea.trim(),
        ubicacionPosicion: ubicacionPosicion.trim(),
        estado,
        voltaje: voltaje.trim(),
        potenciaMotor: potenciaMotor.trim(),
        tipoMotor: tipoMotor.trim(),
        rpmMax: Number(rpmMax) || 5000,
        tipoAguja: tipoAguja.trim(),
        sistemaAguja: sistemaAguja.trim(),
        numeroHilos: Number(numeroHilos) || 2,
        numeroAgujas: Number(numeroAgujas) || 1,
        presionNeumatica: presionNeumatica.trim(),
        tipoPuntada: tipoPuntada.trim(),
        largoPuntadaMaxMm: Number(largoPuntadaMaxMm) || 4,
        tipoAceite: tipoAceite.trim(),
        viscosidadAceite: viscosidadAceite.trim(),
        capacidadCarterMl: Number(capacidadCarterMl) || 700,
        sistemaLubricacion: sistemaLubricacion.trim(),
        referenciaFiltroAceite: referenciaFiltroAceite.trim(),
        frecuenciaCambioAceiteDias: Number(frecuenciaCambioAceiteDias) || 30,
        frecuenciaCambioAceiteHoras: Number(frecuenciaCambioAceiteHoras) || 250,
        ultimoCambioAceite,
        proximoCambioAceite,
        nivelAceiteActual,
        responsableUltimoAceite: responsableUltimoAceite.trim(),
        frecuenciaPreventivoDias: Number(frecuenciaPreventivoDias) || 15,
        ultimoMantenimientoPreventivo,
        proximoMantenimientoPreventivo,
        horasTrabajoAcumuladas: Number(horasTrabajoAcumuladas) || 0,
        horasDesdeUltimoAceite: Number(horasDesdeUltimoAceite) || 0,
        repuestosCriticos: repuestosCriticosText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        checklistPreventivo: checklistPreventivoText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        operarioAsignado: operarioAsignado.trim(),
        turnoActual: turnoActual.trim(),
        mecanicoAsignado: mecanicoAsignado.trim(),
        telefonoMecanico: telefonoMecanico.trim(),
        notasTecnicas: notasTecnicas.trim(),
      };

      await onSave(machineObj);
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  const previewPhoto =
    fotoUrl ||
    getDefaultMachineImage(categoria, marca, modelo, id || 'MAQ-NUEVA', previewTone);

  const inputCls =
    'w-full bg-slate-50 border border-slate-200 focus:border-indigo-400 outline-none rounded-xl px-3 py-2 text-xs text-slate-900';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 text-slate-900 rounded-2xl max-w-3xl w-full p-5 sm:p-6 shadow-xl my-6 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h2 className="text-lg font-bold text-slate-900">
            {isEditing ? `Editar ${initialMachine?.id}` : 'Agregar nueva máquina'}
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Presets */}
        {!isEditing && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-slate-500 mr-1">Plantilla rápida:</span>
            {QUICK_PRESETS.map((preset, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleApplyPreset(idx)}
                className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-medium transition cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
        )}

        {/* Simple Tabs */}
        <div className="flex border-b border-slate-200 gap-2 mt-4">
          {(
            [
              { id: 'GENERAL', label: '1. Foto, Datos y Fechas' },
              { id: 'ACEITE', label: '2. Detalle Aceite' },
              { id: 'TECNICA', label: '3. Ficha Técnica' },
              { id: 'PERSONAL', label: '4. Mecánico y Checklist' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-2 text-xs font-semibold border-b-2 transition cursor-pointer ${
                activeTab === tab.id
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          {activeTab === 'GENERAL' && (
            <div className="space-y-4">
              {/* Photo Upload + Live Color Preview */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-center gap-4">
                <div className="w-full sm:w-44 h-28 rounded-xl overflow-hidden border border-slate-200 bg-white shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewPhoto}
                    alt="Vista previa"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="space-y-2 flex-1 w-full">
                  <div className="font-semibold text-slate-900">Foto de la máquina</div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium flex items-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Subir foto
                    </button>
                    {fotoUrl && (
                      <button
                        type="button"
                        onClick={() => setFotoUrl('')}
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-rose-600 font-medium flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Quitar
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Quick Maintenance Proximity / Color Selector */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-slate-800">
                    Estado de cambio de aceite y preventivo (Define el color de la tarjeta):
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setProximityPreset('LEJOS')}
                      className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-semibold text-[11px] cursor-pointer"
                    >
                      🟢 Lejos / Al día (Recién hecho)
                    </button>
                    <button
                      type="button"
                      onClick={() => setProximityPreset('PROXIMO')}
                      className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-semibold text-[11px] cursor-pointer"
                    >
                      🟡 Próximo cambio (Faltan 3 días)
                    </button>
                    <button
                      type="button"
                      onClick={() => setProximityPreset('VENCIDO')}
                      className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 font-semibold text-[11px] cursor-pointer"
                    >
                      🔴 Cambio vencido (Urgente)
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 pt-1">
                  <div>
                    <label className="block text-slate-500 mb-1">Último cambio aceite</label>
                    <input
                      type="date"
                      value={ultimoCambioAceite}
                      onChange={(e) => setUltimoCambioAceite(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 mb-1">Cada cuántos días (Aceite)</label>
                    <input
                      type="number"
                      value={frecuenciaCambioAceiteDias}
                      onChange={(e) => setFrecuenciaCambioAceiteDias(Number(e.target.value))}
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 mb-1">Último preventivo</label>
                    <input
                      type="date"
                      value={ultimoMantenimientoPreventivo}
                      onChange={(e) => setUltimoMantenimientoPreventivo(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 mb-1">Cada cuántos días (Prev.)</label>
                    <input
                      type="number"
                      value={frecuenciaPreventivoDias}
                      onChange={(e) => setFrecuenciaPreventivoDias(Number(e.target.value))}
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-900"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-600 font-medium mb-1">ID / Código QR *</label>
                  <input
                    type="text"
                    required
                    value={id}
                    onChange={(e) => setId(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-medium mb-1">Número (#)</label>
                  <input
                    type="number"
                    required
                    value={numeroMaquina}
                    onChange={(e) => setNumeroMaquina(Number(e.target.value))}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-medium mb-1">Código Interno</label>
                  <input
                    type="text"
                    required
                    value={codigoInterno}
                    onChange={(e) => setCodigoInterno(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 font-medium mb-1">Nombre *</label>
                  <input
                    type="text"
                    required
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-medium mb-1">Categoría *</label>
                  <input
                    type="text"
                    required
                    value={categoria}
                    onChange={(e) => setCategoria(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-slate-600 font-medium mb-1">Marca *</label>
                  <input
                    type="text"
                    required
                    value={marca}
                    onChange={(e) => setMarca(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-medium mb-1">Modelo *</label>
                  <input
                    type="text"
                    required
                    value={modelo}
                    onChange={(e) => setModelo(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-medium mb-1">Serie</label>
                  <input
                    type="text"
                    required
                    value={numeroSerie}
                    onChange={(e) => setNumeroSerie(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-medium mb-1">Año</label>
                  <input
                    type="number"
                    required
                    value={anioFabricacion}
                    onChange={(e) => setAnioFabricacion(Number(e.target.value))}
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-slate-600 font-medium mb-1">Planta</label>
                  <input
                    type="text"
                    required
                    value={planta}
                    onChange={(e) => setPlanta(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-medium mb-1">Módulo / Línea</label>
                  <input
                    type="text"
                    required
                    value={linea}
                    onChange={(e) => setLinea(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-medium mb-1">Puesto</label>
                  <input
                    type="text"
                    required
                    value={ubicacionPosicion}
                    onChange={(e) => setUbicacionPosicion(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-medium mb-1">Estado</label>
                  <select
                    value={estado}
                    onChange={(e) => setEstado(e.target.value as MachineStatus)}
                    className={inputCls}
                  >
                    <option value="OPERATIVA">Operativa</option>
                    <option value="CON_FALLA">Con falla</option>
                    <option value="EN_MANTENIMIENTO">En reparación</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'ACEITE' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-slate-600 font-medium mb-1">Aceite requerido</label>
                <input
                  type="text"
                  required
                  value={tipoAceite}
                  onChange={(e) => setTipoAceite(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-slate-600 font-medium mb-1">Viscosidad ISO</label>
                <input
                  type="text"
                  required
                  value={viscosidadAceite}
                  onChange={(e) => setViscosidadAceite(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-slate-600 font-medium mb-1">Capacidad cárter (ml)</label>
                <input
                  type="number"
                  required
                  value={capacidadCarterMl}
                  onChange={(e) => setCapacidadCarterMl(Number(e.target.value))}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-slate-600 font-medium mb-1">Filtro de aceite</label>
                <input
                  type="text"
                  required
                  value={referenciaFiltroAceite}
                  onChange={(e) => setReferenciaFiltroAceite(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-slate-600 font-medium mb-1">Nivel actual</label>
                <select
                  value={nivelAceiteActual}
                  onChange={(e) => setNivelAceiteActual(e.target.value as OilLevelStatus)}
                  className={inputCls}
                >
                  <option value="OPTIMO">Óptimo</option>
                  <option value="MEDIO">Medio</option>
                  <option value="BAJO">Bajo</option>
                  <option value="CRITICO">Crítico</option>
                </select>
              </div>
            </div>
          )}

          {activeTab === 'TECNICA' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-slate-600 font-medium mb-1">Voltaje</label>
                <input
                  type="text"
                  value={voltaje}
                  onChange={(e) => setVoltaje(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-slate-600 font-medium mb-1">Potencia motor</label>
                <input
                  type="text"
                  value={potenciaMotor}
                  onChange={(e) => setPotenciaMotor(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-slate-600 font-medium mb-1">Tipo de motor</label>
                <input
                  type="text"
                  value={tipoMotor}
                  onChange={(e) => setTipoMotor(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-slate-600 font-medium mb-1">RPM Máximas</label>
                <input
                  type="number"
                  value={rpmMax}
                  onChange={(e) => setRpmMax(Number(e.target.value))}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-slate-600 font-medium mb-1">Referencia aguja</label>
                <input
                  type="text"
                  value={tipoAguja}
                  onChange={(e) => setTipoAguja(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-slate-600 font-medium mb-1">Sistema aguja</label>
                <input
                  type="text"
                  value={sistemaAguja}
                  onChange={(e) => setSistemaAguja(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-slate-600 font-medium mb-1">Agujas</label>
                <input
                  type="number"
                  value={numeroAgujas}
                  onChange={(e) => setNumeroAgujas(Number(e.target.value))}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-slate-600 font-medium mb-1">Hilos</label>
                <input
                  type="number"
                  value={numeroHilos}
                  onChange={(e) => setNumeroHilos(Number(e.target.value))}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-slate-600 font-medium mb-1">Presión neumática</label>
                <input
                  type="text"
                  value={presionNeumatica}
                  onChange={(e) => setPresionNeumatica(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
          )}

          {activeTab === 'PERSONAL' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 font-medium mb-1">Mecánico asignado</label>
                  <input
                    type="text"
                    required
                    value={mecanicoAsignado}
                    onChange={(e) => setMecanicoAsignado(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-medium mb-1">Operario asignado</label>
                  <input
                    type="text"
                    value={operarioAsignado}
                    onChange={(e) => setOperarioAsignado(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-600 font-medium mb-1">
                  Repuestos críticos (separados por coma)
                </label>
                <input
                  type="text"
                  value={repuestosCriticosText}
                  onChange={(e) => setRepuestosCriticosText(e.target.value)}
                  className={inputCls}
                />
              </div>

              <div>
                <label className="block text-slate-600 font-medium mb-1">
                  Checklist preventivo (separado por coma)
                </label>
                <textarea
                  rows={2}
                  value={checklistPreventivoText}
                  onChange={(e) => setChecklistPreventivoText(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 font-medium"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold cursor-pointer"
            >
              {isSaving ? 'Guardando...' : 'Guardar máquina'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
