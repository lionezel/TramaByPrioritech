import { TextileMachine, DamageReport, MaintenanceLog } from '@/types/machine';

interface MachineTemplate {
  categoria: string;
  marca: string;
  modelo: string;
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
  tipoAceite: string;
  viscosidadAceite: string;
  capacidadCarterMl: number;
  sistemaLubricacion: string;
  referenciaFiltroAceite: string;
  frecuenciaCambioAceiteDias: number;
  frecuenciaCambioAceiteHoras: number;
  frecuenciaPreventivoDias: number;
  repuestosCriticos: string[];
  checklistPreventivo: string[];
}

const TEMPLATES: MachineTemplate[] = [
  {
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
    tipoAceite: 'Juki Defrix Oil No. 2 (Blanco Mineral)',
    viscosidadAceite: 'ISO VG 15',
    capacidadCarterMl: 800,
    sistemaLubricacion: 'Bomba automática con cárter cerrado y filtro',
    referenciaFiltroAceite: 'JUKI-400-24852',
    frecuenciaCambioAceiteDias: 30,
    frecuenciaCambioAceiteHoras: 250,
    frecuenciaPreventivoDias: 15,
    repuestosCriticos: [
      'Cuchilla móvil superior #118-46003',
      'Cuchilla fija inferior #118-45609',
      'Filtro de aceite #400-24852',
      'Áncora / Looper superior #118-88401',
      'Empaque de cárter de aceite',
    ],
    checklistPreventivo: [
      'Limpieza de pelusa en transporte diferencial y cuchillas',
      'Verificación de visor de flujo de aceite en cabezal',
      'Revisión de desgaste de cuchilla móvil e inferior',
      'Inspección de filtro de aceite y drenaje de sedimentos',
      'Calibración de altura de barra de aguja y sincronismo de loopers',
    ],
  },
  {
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
    sistemaLubricacion: 'Cárter semi-seco sellado con bomba de precisión',
    referenciaFiltroAceite: 'JUKI-M9000-FLT',
    frecuenciaCambioAceiteDias: 45,
    frecuenciaCambioAceiteHoras: 350,
    frecuenciaPreventivoDias: 20,
    repuestosCriticos: [
      'Garfio rotativo alta velocidad #228-90206',
      'Caja de bobina con muelle anti-giro',
      'Cuchilla cortahilos automática #401-02315',
      'Retén de aceite de barra de aguja',
    ],
    checklistPreventivo: [
      'Verificación de lubricación en la pista del garfio rotativo',
      'Limpieza y ajuste del sistema cortahilos automático',
      'Comprobación de tensión electrónica y sensor de rotura de hilo',
      'Drenaje de aceite usado y limpieza magnética del tanque sellado',
    ],
  },
  {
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
    presionNeumatica: '4.5 Bar (Cortahilos Neumático)',
    tipoPuntada: 'Recubierto Inferior y Superior (605)',
    largoPuntadaMaxMm: 4.4,
    tipoAceite: 'Aceite Textil Sintético Transparente ISO VG 15',
    viscosidadAceite: 'ISO VG 15',
    capacidadCarterMl: 900,
    sistemaLubricacion: 'Bomba de engranajes con tecnología Oil Barrier',
    referenciaFiltroAceite: 'PEG-204663',
    frecuenciaCambioAceiteDias: 30,
    frecuenciaCambioAceiteHoras: 250,
    frecuenciaPreventivoDias: 15,
    repuestosCriticos: [
      'Filtro de aceite Pegasus #204663',
      'Looper principal de recubierto #277012',
      'Guía de hilo recubridor superior',
      'Sello Oil-Barrier de barra de aguja',
      'Filtro regulador de aire FRL',
    ],
    checklistPreventivo: [
      'Inspección del sello Oil-Barrier para evitar manchas en tela',
      'Purga de agua en unidad de mantenimiento neumático (FRL)',
      'Cambio de filtro de aceite y revisión de presión de bomba',
      'Sincronización de garfio con las 3 agujas y protector trasero',
    ],
  },
  {
    categoria: 'Tejedora Circular Jersey',
    marca: 'Mayer & Cie',
    modelo: 'Relanit 3.2 HS',
    voltaje: '380V Trifásico',
    potenciaMotor: '5.5 kW',
    tipoMotor: 'Trifásico con Variador de Frecuencia',
    rpmMax: 45,
    tipoAguja: 'Groz-Beckert Vo 141.41 G01',
    sistemaAguja: 'Lengüeta Alta Velocidad Galga E28',
    numeroHilos: 96,
    numeroAgujas: 2688,
    presionNeumatica: '6.0 Bar (Sopladores y Limpieza)',
    tipoPuntada: 'Tejido de Punto Circular Single Jersey',
    largoPuntadaMaxMm: 3.2,
    tipoAceite: 'Klüber Silvertex W 22 (Lavable en Agua)',
    viscosidadAceite: 'ISO VG 22',
    capacidadCarterMl: 2500,
    sistemaLubricacion: 'Lubricador electrónico por impulsos Uniwave a cilindros y platinas',
    referenciaFiltroAceite: 'MC-UNIWAVE-F04',
    frecuenciaCambioAceiteDias: 20,
    frecuenciaCambioAceiteHoras: 200,
    frecuenciaPreventivoDias: 10,
    repuestosCriticos: [
      'Agujas Groz-Beckert Vo 141.41',
      'Platinas de retención Kern-Liebers',
      'Boquillas de nebulización de aceite Uniwave',
      'Correa dentada de alimentadores positivos MPF',
      'Sensores ópticos de aguja rota',
    ],
    checklistPreventivo: [
      'Revisión de caudal en las 12 boquillas de lubricación del cilindro',
      'Reemplazo de agujas con lengüeta vencida o platinas desgastadas',
      'Limpieza profunda de canales del cilindro con aire seco',
      'Verificación de nivel de depósito de aceite Klüber Silvertex',
    ],
  },
  {
    categoria: 'Presilladora Electrónica Programable',
    marca: 'Brother',
    modelo: 'KE-430HX-03',
    voltaje: '220V Monofásico',
    potenciaMotor: '550W',
    tipoMotor: 'Servo Direct Drive Paso a Paso X-Y',
    rpmMax: 3200,
    tipoAguja: 'DPx5 #14 / #16',
    sistemaAguja: 'DPx5 (135x5)',
    numeroHilos: 2,
    numeroAgujas: 1,
    presionNeumatica: 'N/A',
    tipoPuntada: 'Presilla Reforzada Programable 42 Puntadas',
    largoPuntadaMaxMm: 4.0,
    tipoAceite: 'Brother White Spindle Oil ISO VG 10',
    viscosidadAceite: 'ISO VG 10',
    capacidadCarterMl: 350,
    sistemaLubricacion: 'Cabezal semi-seco con tanque cerrado para lanzadera',
    referenciaFiltroAceite: 'BRO-SA430-FLT',
    frecuenciaCambioAceiteDias: 45,
    frecuenciaCambioAceiteHoras: 350,
    frecuenciaPreventivoDias: 20,
    repuestosCriticos: [
      'Lanzadera oscilante (Shuttle Hook) #S07558',
      'Cuchilla móvil de corte #S37928',
      'Prensatelas de presilla estándar',
      'Mecha de lubricación de lanzadera',
    ],
    checklistPreventivo: [
      'Verificación de caudal de gota de aceite en la lanzadera oscilante',
      'Engrase de motores paso a paso de ejes X e Y',
      'Limpieza de ventilador de tarjeta electrónica principal',
      'Revisión de filo de cuchillas de corte de hilo',
    ],
  },
  {
    categoria: 'Plana 2 Agujas Escamoteables',
    marca: 'Juki',
    modelo: 'LH-3588S-7',
    voltaje: '220V Monofásico',
    potenciaMotor: '650W',
    tipoMotor: 'Servo Direct Drive',
    rpmMax: 3000,
    tipoAguja: 'DPx5 #16 / #18',
    sistemaAguja: 'DPx5 (135x5)',
    numeroHilos: 4,
    numeroAgujas: 2,
    presionNeumatica: 'N/A',
    tipoPuntada: 'Doble Pespunte Paralelo con Desembrague en Esquinas',
    largoPuntadaMaxMm: 5.0,
    tipoAceite: 'Juki Defrix Oil No. 1',
    viscosidadAceite: 'ISO VG 10',
    capacidadCarterMl: 700,
    sistemaLubricacion: 'Tanque cerrado con bomba regulable a ambos garfios verticales',
    referenciaFiltroAceite: 'JUKI-LH35-FLT',
    frecuenciaCambioAceiteDias: 30,
    frecuenciaCambioAceiteHoras: 280,
    frecuenciaPreventivoDias: 15,
    repuestosCriticos: [
      'Garfio vertical grande izquierdo y derecho',
      'Mecanismo embrague de barras de aguja',
      'Juego de cuchillas cortahilos',
      'Engranajes cónicos de eje inferior',
    ],
    checklistPreventivo: [
      'Comprobación de retorno de aceite de las dos cajas de garfio',
      'Ajuste de mecanismo escamoteable de barras izquierda y derecha',
      'Drenaje de tanque de aceite y limpieza de malla filtrante',
      'Engrase de engranajes cónicos inferiores',
    ],
  },
  {
    categoria: 'Ojaladora Electrónica Recta',
    marca: 'Brother',
    modelo: 'HE-800C-2',
    voltaje: '220V Monofásico',
    potenciaMotor: '550W',
    tipoMotor: 'Servo Direct Drive + Motores Paso a Paso',
    rpmMax: 4000,
    tipoAguja: 'DPx5 #12 / #14',
    sistemaAguja: 'DPx5 (134R)',
    numeroHilos: 2,
    numeroAgujas: 1,
    presionNeumatica: 'N/A',
    tipoPuntada: 'Ojal de Camisería Zig-Zag con Presilla',
    largoPuntadaMaxMm: 2.5,
    tipoAceite: 'Aceite Textil Blanco ISO VG 10',
    viscosidadAceite: 'ISO VG 10',
    capacidadCarterMl: 450,
    sistemaLubricacion: 'Lubricación mínima al garfio con depósito sellado',
    referenciaFiltroAceite: 'BRO-HE800-FLT',
    frecuenciaCambioAceiteDias: 45,
    frecuenciaCambioAceiteHoras: 320,
    frecuenciaPreventivoDias: 20,
    repuestosCriticos: [
      'Cuchilla troqueladora de ojal (1/2", 5/8")',
      'Taco de teflón receptor de cuchilla',
      'Garfio rotativo de ojaladora',
      'Sensor de rotura de hilo superior',
    ],
    checklistPreventivo: [
      'Alineación de cuchilla de corte central para no picar el cordón del ojal',
      'Revisión de nivel de aceite en tanque limpio del garfio',
      'Limpieza de sensores ópticos de posición de bastidor',
      'Sustitución o giro del taco de teflón de impacto',
    ],
  },
  {
    categoria: 'Pretinadora / Multiaguja Cadeneta',
    marca: 'Kansai Special',
    modelo: 'DLR-1508P',
    voltaje: '220V Monofásico',
    potenciaMotor: '750W',
    tipoMotor: 'Servo Motor Alto Torque con Polea',
    rpmMax: 4500,
    tipoAguja: 'TVx64 #16 / #18',
    sistemaAguja: 'TVx64 (UY1975)',
    numeroHilos: 16,
    numeroAgujas: 8,
    presionNeumatica: '5.0 Bar (Levantaprensatelas y Puller)',
    tipoPuntada: 'Doble Cadeneta Multiaguja (401)',
    largoPuntadaMaxMm: 4.5,
    tipoAceite: 'Aceite Mineral Textil Alta Viscosidad ISO VG 22',
    viscosidadAceite: 'ISO VG 22',
    capacidadCarterMl: 1100,
    sistemaLubricacion: 'Bomba forzada automática con visor superior y filtro externo',
    referenciaFiltroAceite: 'KANSAI-19-415',
    frecuenciaCambioAceiteDias: 30,
    frecuenciaCambioAceiteHoras: 250,
    frecuenciaPreventivoDias: 15,
    repuestosCriticos: [
      'Loopers de cadeneta (x8 unidades)',
      'Rodillo Puller trasero dentado / goma',
      'Filtro de aceite Kansai #19-415',
      'Correa de transmisión del Puller',
    ],
    checklistPreventivo: [
      'Revisión de nivel de aceite y presión en visor de cúpula',
      'Sincronismo de los 8 loopers respecto a las 8 agujas',
      'Inspección de tensión del rodillo Puller trasero',
      'Cambio de aceite y filtro externo cada 250 horas',
    ],
  },
  {
    categoria: 'Cortadora Vertical de Tela',
    marca: 'Eastman',
    modelo: 'Blue Streak II 629X (8 Pulgadas)',
    voltaje: '110V / 220V Monofásico',
    potenciaMotor: '950W',
    tipoMotor: 'Inducción Alta Potencia Dual-Speed',
    rpmMax: 3600,
    tipoAguja: 'Cuchilla Recta 8" Acero HSS / Teflon',
    sistemaAguja: 'Cuchilla Vertical 8 Pulgadas',
    numeroHilos: 0,
    numeroAgujas: 0,
    presionNeumatica: 'N/A',
    tipoPuntada: 'Corte Industrial Multicapa',
    largoPuntadaMaxMm: 0,
    tipoAceite: 'Aceite Lubricante Siliconado Eastman para Guías',
    viscosidadAceite: 'ISO VG 10 Siliconado',
    capacidadCarterMl: 150,
    sistemaLubricacion: 'Depósito superior por gravedad a guías de barra y biela',
    referenciaFiltroAceite: 'Mecha Fieltro EM-90',
    frecuenciaCambioAceiteDias: 15,
    frecuenciaCambioAceiteHoras: 120,
    frecuenciaPreventivoDias: 10,
    repuestosCriticos: [
      'Cuchilla recta 8" Eastman HSS',
      'Bandas abrasivas de afilador automático (Grano Medio)',
      'Patín y rodamientos de la placa base',
      'Mechas de fieltro de lubricación vertical',
    ],
    checklistPreventivo: [
      'Recarga diaria/semanal del depósito de aceite de la guía vertical',
      'Reemplazo de bandas de lija del afilador automático',
      'Limpieza de pelusa acumulada en el carro del afilador y base',
      'Inspección del cable blindado y clavija de seguridad',
    ],
  },
];

const PLANTAS = [
  'Planta 1 - Confección Principal',
  'Planta 2 - Tejido y Corte',
  'Planta 3 - Ensamble y Acabados',
];

const MECANICOS = [
  { nombre: 'Carlos Mendoza (Mecánico Líder Planta 1)', telefono: '573001234567' },
  { nombre: 'Andrés Saldarriaga (Mecánico Planta 2)', telefono: '573009876543' },
  { nombre: 'Julián Restrepo (Mecánico Planta 3)', telefono: '573105554433' },
  { nombre: 'Héctor Gómez (Especialista Electrónico)', telefono: '573152223344' },
];

const OPERARIOS = [
  'María Fernanda López', 'Juan David Ramírez', 'Luz Marina Ríos', 'Santiago Morales',
  'Diana Carolina Vélez', 'Pedro Nel Castaño', 'Claudia Patricia Franco', 'Jorge Iván Zapata',
  'Yolanda Bedoya', 'Cristian Camilo Osorio', 'Paola Andrea Jiménez', 'Luis Eduardo Quintero',
  'Gloria Elena Toro', 'Andrés Felipe Mejía', 'Natalia Andrea Gil', 'Óscar Darío Montoya',
  'Sandra Milena Pérez', 'Duván Alexis Cardona',
];

const TURNOS = [
  'Turno Mañana (06:00 - 14:00)',
  'Turno Tarde (14:00 - 22:00)',
  'Turno Noche (22:00 - 06:00)',
];

function addDays(baseIso: string, days: number): string {
  const d = new Date(baseIso);
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

export function generate90TextileMachines(): TextileMachine[] {
  const machines: TextileMachine[] = [];
  const today = new Date();
  const todayIso = today.toISOString().split('T')[0];

  for (let i = 1; i <= 90; i++) {
    const padded = String(i).padStart(3, '0');
    const id = `MAQ-${padded}`;
    const tpl = TEMPLATES[(i - 1) % TEMPLATES.length];

    // Distribute across 3 plants (30 machines per plant) and 9 modules (10 machines per module)
    const plantaIdx = i <= 30 ? 0 : i <= 60 ? 1 : 2;
    const moduloNum = Math.ceil(i / 10);
    const posInModulo = ((i - 1) % 10) + 1;
    const codigoInterno = `TXT-P${plantaIdx + 1}-M0${moduloNum}-${padded}`;

    const mecanico = MECANICOS[plantaIdx % MECANICOS.length];
    const operario = OPERARIOS[(i - 1) % OPERARIOS.length];
    const turno = TURNOS[(i - 1) % 2]; // Mostly Morning & Afternoon

    // Create realistic oil schedules so some need urgent oil change, some are due soon, and most are healthy
    let daysSinceLastOil = (i * 7) % tpl.frecuenciaCambioAceiteDias;
    let nivelAceiteActual: TextileMachine['nivelAceiteActual'] = 'OPTIMO';

    if (i === 4 || i === 12 || i === 27 || i === 45 || i === 68 || i === 81) {
      // Overdue for oil change!
      daysSinceLastOil = tpl.frecuenciaCambioAceiteDias + ((i % 7) + 2);
      nivelAceiteActual = i % 2 === 0 ? 'CRITICO' : 'BAJO';
    } else if (i === 7 || i === 19 || i === 33 || i === 52 || i === 74) {
      // Due within 3 days
      daysSinceLastOil = tpl.frecuenciaCambioAceiteDias - 2;
      nivelAceiteActual = 'MEDIO';
    } else if (daysSinceLastOil > tpl.frecuenciaCambioAceiteDias * 0.65) {
      nivelAceiteActual = 'MEDIO';
    }

    const ultimoCambioAceite = addDays(todayIso, -daysSinceLastOil);
    const proximoCambioAceite = addDays(ultimoCambioAceite, tpl.frecuenciaCambioAceiteDias);

    const daysSinceLastPrev = (i * 5) % tpl.frecuenciaPreventivoDias;
    const ultimoMantenimientoPreventivo = addDays(todayIso, -daysSinceLastPrev);
    const proximoMantenimientoPreventivo = addDays(
      ultimoMantenimientoPreventivo,
      tpl.frecuenciaPreventivoDias
    );

    // Status: make 3 machines currently with reported failure and 2 in maintenance so dashboard is rich immediately
    let estado: TextileMachine['estado'] = 'OPERATIVA';
    if (i === 1 || i === 14 || i === 38) {
      estado = 'CON_FALLA';
    } else if (i === 22 || i === 55) {
      estado = 'EN_MANTENIMIENTO';
    }

    const horasDesdeUltimoAceite = Math.round(daysSinceLastOil * 8.5);
    const horasTrabajoAcumuladas = 3200 + i * 115 + horasDesdeUltimoAceite;

    machines.push({
      id,
      numeroMaquina: i,
      codigoInterno,
      nombre: `${tpl.categoria.split('/')[0].trim()} #${padded}`,
      categoria: tpl.categoria,
      marca: tpl.marca,
      modelo: tpl.modelo,
      numeroSerie: `SN-${tpl.marca.substring(0, 3).toUpperCase()}-${2021 + (i % 5)}-${88400 + i}`,
      anioFabricacion: 2021 + (i % 5),
      planta: PLANTAS[plantaIdx],
      linea: `Módulo ${moduloNum}`,
      ubicacionPosicion: `Puesto ${posInModulo} (Fila ${posInModulo <= 5 ? 'A' : 'B'})`,
      estado,
      voltaje: tpl.voltaje,
      potenciaMotor: tpl.potenciaMotor,
      tipoMotor: tpl.tipoMotor,
      rpmMax: tpl.rpmMax,
      tipoAguja: tpl.tipoAguja,
      sistemaAguja: tpl.sistemaAguja,
      numeroHilos: tpl.numeroHilos,
      numeroAgujas: tpl.numeroAgujas,
      presionNeumatica: tpl.presionNeumatica,
      tipoPuntada: tpl.tipoPuntada,
      largoPuntadaMaxMm: tpl.largoPuntadaMaxMm,
      tipoAceite: tpl.tipoAceite,
      viscosidadAceite: tpl.viscosidadAceite,
      capacidadCarterMl: tpl.capacidadCarterMl,
      sistemaLubricacion: tpl.sistemaLubricacion,
      referenciaFiltroAceite: tpl.referenciaFiltroAceite,
      frecuenciaCambioAceiteDias: tpl.frecuenciaCambioAceiteDias,
      frecuenciaCambioAceiteHoras: tpl.frecuenciaCambioAceiteHoras,
      ultimoCambioAceite,
      proximoCambioAceite,
      nivelAceiteActual,
      responsableUltimoAceite: mecanico.nombre.split(' (')[0],
      frecuenciaPreventivoDias: tpl.frecuenciaPreventivoDias,
      ultimoMantenimientoPreventivo,
      proximoMantenimientoPreventivo,
      horasTrabajoAcumuladas,
      horasDesdeUltimoAceite,
      repuestosCriticos: tpl.repuestosCriticos,
      checklistPreventivo: tpl.checklistPreventivo,
      operarioAsignado: operario,
      turnoActual: turno,
      mecanicoAsignado: mecanico.nombre,
      telefonoMecanico: mecanico.telefono,
      notasTecnicas: `Usar exclusivamente aceite ${tpl.tipoAceite} (${tpl.viscosidadAceite}). Revisar filtro ${tpl.referenciaFiltroAceite} en cada drenaje de cárter (${tpl.capacidadCarterMl} ml).`,
    });
  }

  return machines;
}

export function generateInitialReports(machines: TextileMachine[]): DamageReport[] {
  const now = new Date();
  const m1 = machines[0]; // MAQ-001
  const m14 = machines[13]; // MAQ-014
  const m38 = machines[37]; // MAQ-038
  const m22 = machines[21]; // MAQ-022

  return [
    {
      id: 'REP-1001',
      machineId: m1.id,
      machineCodigo: m1.codigoInterno,
      machineName: `${m1.nombre} (${m1.marca} ${m1.modelo})`,
      planta: m1.planta,
      linea: m1.linea,
      ubicacionPosicion: m1.ubicacionPosicion,
      operarioNombre: m1.operarioAsignado,
      operarioCodigo: 'OP-104',
      turno: m1.turnoActual,
      tipoFalla: 'Fuga o Nivel Bajo de Aceite',
      urgencia: 'CRITICA',
      maquinaDetenida: true,
      sintomasSeleccionados: ['Visor de aceite sin flujo', 'Recalentamiento en cabezal', 'Alerta de lubricación'],
      descripcion: 'El visor superior dejó de burbujear aceite y la máquina suena seca a altas RPM. La detuve de inmediato para no fundir la biela.',
      estado: 'PENDIENTE',
      mecanicoAsignado: m1.mecanicoAsignado,
      telefonoMecanico: m1.telefonoMecanico,
      createdAt: new Date(now.getTime() - 18 * 60 * 1000).toISOString(),
    },
    {
      id: 'REP-1002',
      machineId: m14.id,
      machineCodigo: m14.codigoInterno,
      machineName: `${m14.nombre} (${m14.marca} ${m14.modelo})`,
      planta: m14.planta,
      linea: m14.linea,
      ubicacionPosicion: m14.ubicacionPosicion,
      operarioNombre: m14.operarioAsignado,
      operarioCodigo: 'OP-219',
      turno: m14.turnoActual,
      tipoFalla: 'Rompe Hilo / Salta Puntada',
      urgencia: 'ALTA',
      maquinaDetenida: true,
      sintomasSeleccionados: ['Rompe hilo constantemente', 'Salta puntada en costuras gruesas'],
      descripcion: 'El looper inferior está desincronizado y pica el hilo cada 20 cm de costura.',
      estado: 'PENDIENTE',
      mecanicoAsignado: m14.mecanicoAsignado,
      telefonoMecanico: m14.telefonoMecanico,
      createdAt: new Date(now.getTime() - 42 * 60 * 1000).toISOString(),
    },
    {
      id: 'REP-1003',
      machineId: m38.id,
      machineCodigo: m38.codigoInterno,
      machineName: `${m38.nombre} (${m38.marca} ${m38.modelo})`,
      planta: m38.planta,
      linea: m38.linea,
      ubicacionPosicion: m38.ubicacionPosicion,
      operarioNombre: m38.operarioAsignado,
      operarioCodigo: 'OP-305',
      turno: m38.turnoActual,
      tipoFalla: 'Eléctrica / Motor Servo',
      urgencia: 'CRITICA',
      maquinaDetenida: true,
      sintomasSeleccionados: ['Error en panel digital (E-07)', 'Motor no arranca al pisar pedal'],
      descripcion: 'Aparece Error E-07 en la pantalla del servo motor al presionar el pedal.',
      estado: 'PENDIENTE',
      mecanicoAsignado: m38.mecanicoAsignado,
      telefonoMecanico: m38.telefonoMecanico,
      createdAt: new Date(now.getTime() - 65 * 60 * 1000).toISOString(),
    },
    {
      id: 'REP-1004',
      machineId: m22.id,
      machineCodigo: m22.codigoInterno,
      machineName: `${m22.nombre} (${m22.marca} ${m22.modelo})`,
      planta: m22.planta,
      linea: m22.linea,
      ubicacionPosicion: m22.ubicacionPosicion,
      operarioNombre: m22.operarioAsignado,
      operarioCodigo: 'OP-188',
      turno: m22.turnoActual,
      tipoFalla: 'Mecánica / Cuchillas',
      urgencia: 'ALTA',
      maquinaDetenida: true,
      sintomasSeleccionados: ['Cuchilla no corta limpio', 'Mastica el borde de la tela'],
      descripcion: 'Las cuchillas de refilado están melladas y mastican la tela licrada.',
      estado: 'EN_PROCESO',
      mecanicoAsignado: m22.mecanicoAsignado,
      telefonoMecanico: m22.telefonoMecanico,
      createdAt: new Date(now.getTime() - 120 * 60 * 1000).toISOString(),
      attendedAt: new Date(now.getTime() - 35 * 60 * 1000).toISOString(),
      diagnosticoMecanico: 'Desgaste en cuchilla móvil superior #118-46003 y pérdida de presión del muelle.',
    },
  ];
}

export function generateInitialMaintenanceLogs(machines: TextileMachine[]): MaintenanceLog[] {
  const now = new Date();
  const logs: MaintenanceLog[] = [];

  // Generate 1 full year (12 months) of realistic oil changes, preventives, and corrective repairs across the machines
  const observacionesAceite = [
    'Se drenó cárter completo, limpieza de imán colector de partículas y recarga con aceite nuevo al nivel óptimo.',
    'Cambio programado de aceite y reemplazo de filtro principal. Flujo en visor verificado a 6500 RPM.',
    'Lavado interno de cárter, cambio de empaque de drenaje y recarga con aceite textil según especificación.',
  ];
  const observacionesPreventivo = [
    'Limpieza general con aire seco, purga de unidad neumática, cambio de agujas y calibración de garfio.',
    'Mantenimiento preventivo mensual: ajuste de tensión, revisión de correa servo motor y lubricación de bielas.',
    'Inspección de cuchillas, limpieza de sensores ópticos y verificación de sincronismo de loopers.',
  ];
  const observacionesCorrectivo = [
    'Corrección de salto de puntada: se pulió garfio rotativo, se cambiaron agujas y se ajustó altura de barra.',
    'Reparación de fuga de aceite por sello inferior y cambio de filtro obstruido por pelusa.',
    'Solución de error E-07 en servo motor: limpieza de encoder óptico y ajuste de conector.',
  ];

  let logCounter = 5001;
  // Create 12 months of history for MAQ-001 and sample logs across all 90 machines
  for (let monthOffset = 0; monthOffset < 12; monthOffset++) {
    const daysAgo = monthOffset * 30 + 2;
    const fechaIso = new Date(now.getTime() - daysAgo * 24 * 3600 * 1000).toISOString();
    const m1 = machines[0];

    // Monthly oil change for MAQ-001
    logs.push({
      id: `LOG-${logCounter++}`,
      machineId: m1.id,
      machineName: `${m1.nombre} (${m1.marca} ${m1.modelo})`,
      tipo: 'CAMBIO_ACEITE',
      fecha: fechaIso,
      mecanico: 'Carlos Mendoza',
      tipoAceiteUsado: m1.tipoAceite,
      cantidadAceiteMl: m1.capacidadCarterMl,
      repuestosCambiados: [m1.referenciaFiltroAceite, 'Empaque drenaje'],
      observaciones: `[Mes ${12 - monthOffset}/12] ${observacionesAceite[monthOffset % observacionesAceite.length]}`,
      horasMaquinaAlMomento: Math.max(200, m1.horasTrabajoAcumuladas - daysAgo * 8),
    });

    // Bi-weekly / Monthly preventive for MAQ-001
    const fechaPrev = new Date(now.getTime() - (daysAgo + 12) * 24 * 3600 * 1000).toISOString();
    logs.push({
      id: `LOG-${logCounter++}`,
      machineId: m1.id,
      machineName: `${m1.nombre} (${m1.marca} ${m1.modelo})`,
      tipo: monthOffset % 3 === 0 ? 'CORRECTIVO_REPARACION' : 'PREVENTIVO_GENERAL',
      fecha: fechaPrev,
      mecanico: 'Carlos Mendoza',
      repuestosCambiados: [m1.repuestosCriticos[monthOffset % m1.repuestosCriticos.length]],
      observaciones:
        monthOffset % 3 === 0
          ? `[Incidente QR Resuelto] ${observacionesCorrectivo[monthOffset % observacionesCorrectivo.length]}`
          : `[Preventivo Mes ${12 - monthOffset}/12] ${observacionesPreventivo[monthOffset % observacionesPreventivo.length]}`,
      horasMaquinaAlMomento: Math.max(150, m1.horasTrabajoAcumuladas - (daysAgo + 12) * 8),
    });

    // Also add logs for other machines across the 90-machine plant
    const otherM = machines[(monthOffset * 7 + 1) % machines.length];
    logs.push({
      id: `LOG-${logCounter++}`,
      machineId: otherM.id,
      machineName: `${otherM.nombre} (${otherM.marca} ${otherM.modelo})`,
      tipo: 'CAMBIO_ACEITE',
      fecha: new Date(now.getTime() - (daysAgo + 5) * 24 * 3600 * 1000).toISOString(),
      mecanico: otherM.responsableUltimoAceite,
      tipoAceiteUsado: otherM.tipoAceite,
      cantidadAceiteMl: otherM.capacidadCarterMl,
      repuestosCambiados: [otherM.referenciaFiltroAceite],
      observaciones: observacionesAceite[(monthOffset + 1) % observacionesAceite.length],
      horasMaquinaAlMomento: Math.max(300, otherM.horasTrabajoAcumuladas - daysAgo * 8),
    });
  }

  return logs.sort((a, b) => b.fecha.localeCompare(a.fecha));
}
