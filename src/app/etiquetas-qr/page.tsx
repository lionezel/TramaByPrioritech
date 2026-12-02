'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import { Printer, ExternalLink } from 'lucide-react';
import { useMaintenance } from '@/context/MaintenanceContext';
import { PlantDropdown } from '@/components/PlantDropdown';

function QRLabelsContent() {
  const { machines } = useMaintenance();
  const searchParams = useSearchParams();
  const initialMaquina = searchParams.get('maquina') || '';

  const [baseUrl, setBaseUrl] = useState('http://localhost:3000');
  const [selectedPlanta, setSelectedPlanta] = useState('TODAS');
  const [searchId, setSearchId] = useState(initialMaquina);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setBaseUrl(window.location.origin);
    }
  }, []);

  const uniquePlantas = Array.from(new Set(machines.map((m) => m.planta))).filter(Boolean);
  const countsByPlanta = machines.reduce<Record<string, number>>((acc, m) => {
    if (m.planta) {
      acc[m.planta] = (acc[m.planta] || 0) + 1;
    }
    return acc;
  }, {});

  const filteredMachines = machines.filter((m) => {
    if (selectedPlanta !== 'TODAS' && m.planta !== selectedPlanta) return false;
    if (searchId.trim()) {
      const q = searchId.toLowerCase();
      return (
        m.id.toLowerCase().includes(q) ||
        m.nombre.toLowerCase().includes(q) ||
        m.codigoInterno.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Simple Controls (Hidden when printing) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Etiquetas QR ({filteredMachines.length})
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Imprime y pega el código QR en cada máquina para escanear desde el celular.
          </p>
        </div>

        <button
          onClick={() => window.print()}
          className="self-start sm:self-auto px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          Imprimir QRs
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pb-4 border-b border-slate-200 text-xs print:hidden">
        <div>
          <label className="block text-slate-500 mb-1">URL o IP base del QR</label>
          <input
            type="text"
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-900 font-mono"
          />
        </div>

        <div>
          <label className="block text-slate-500 mb-1">Planta</label>
          <PlantDropdown
            value={selectedPlanta}
            onChange={setSelectedPlanta}
            plantas={uniquePlantas}
            countsByPlanta={countsByPlanta}
            totalCount={machines.length}
            fullWidth
          />
        </div>

        <div>
          <label className="block text-slate-500 mb-1">Buscar máquina</label>
          <input
            type="text"
            value={searchId}
            onChange={(e) => setSearchId(e.target.value)}
            placeholder="Ej: MAQ-001..."
            className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-900"
          />
        </div>
      </div>

      {/* Clean Printable Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 print:grid-cols-2 print:gap-3">
        {filteredMachines.map((m) => {
          const targetUrl = `${baseUrl.replace(/\/$/, '')}/maquina/${m.id}`;
          return (
            <div
              key={m.id}
              className="bg-white text-slate-900 border border-slate-200 print:border-slate-900 rounded-2xl p-4 flex items-center gap-4 break-inside-avoid"
            >
              <div className="p-2 border border-slate-200 rounded-xl bg-white shrink-0">
                <QRCodeSVG value={targetUrl} size={96} level="M" />
              </div>

              <div className="text-xs space-y-1 flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-sm text-slate-900">{m.id}</span>
                  <Link
                    href={`/maquina/${m.id}`}
                    className="print:hidden text-slate-400 hover:text-slate-900"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
                <div className="font-semibold text-slate-800 truncate">{m.nombre}</div>
                <div className="text-slate-500 truncate">
                  {m.marca} {m.modelo}
                </div>
                <div className="text-slate-500 truncate">
                  {m.planta.split(' - ')[0]} • {m.linea}
                </div>
                <div className="text-slate-500">
                  Aceite: {m.viscosidadAceite} ({m.capacidadCarterMl} ml)
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function QRLabelsPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-6xl mx-auto p-8 text-center text-slate-400 text-xs">
          Cargando códigos QR...
        </div>
      }
    >
      <QRLabelsContent />
    </Suspense>
  );
}
