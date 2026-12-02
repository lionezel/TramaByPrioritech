'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Building2, ChevronDown, Check } from 'lucide-react';

interface PlantDropdownProps {
  value: string;
  onChange: (value: string) => void;
  plantas: string[];
  countsByPlanta?: Record<string, number>;
  totalCount?: number;
  fullWidth?: boolean;
  align?: 'left' | 'right';
}

export function PlantDropdown({
  value,
  onChange,
  plantas,
  countsByPlanta,
  totalCount,
  fullWidth = false,
  align = 'left',
}: PlantDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const isFiltered = value !== 'TODAS';
  const selectedLabel = isFiltered ? value.split(' - ')[0] : 'Todas las plantas';

  return (
    <div ref={containerRef} className={`relative ${fullWidth ? 'w-full' : 'shrink-0'}`}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition cursor-pointer outline-none ${
          fullWidth ? 'w-full' : 'min-w-[155px]'
        } ${
          isOpen
            ? 'bg-white border-indigo-400 ring-2 ring-indigo-100 text-slate-900 shadow-2xs'
            : isFiltered
              ? 'bg-indigo-50/70 border-indigo-200 text-indigo-800 hover:bg-indigo-50'
              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100/80 hover:border-slate-300'
        }`}
      >
        <span className="flex items-center gap-1.5 truncate">
          <Building2
            className={`w-3.5 h-3.5 shrink-0 ${
              isFiltered || isOpen ? 'text-indigo-600' : 'text-slate-400'
            }`}
          />
          <span className="truncate">{selectedLabel}</span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-indigo-600' : 'text-slate-400'
          }`}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          className={`absolute z-30 mt-1.5 ${
            fullWidth ? 'w-full' : 'w-64'
          } ${
            align === 'right' ? 'right-0' : 'left-0'
          } bg-white border border-slate-200/90 rounded-2xl shadow-lg shadow-slate-900/10 p-1.5 space-y-0.5`}
        >
          <button
            type="button"
            role="option"
            aria-selected={value === 'TODAS'}
            onClick={() => {
              onChange('TODAS');
              setIsOpen(false);
            }}
            className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between gap-2 transition cursor-pointer ${
              value === 'TODAS'
                ? 'bg-indigo-50 text-indigo-700 font-semibold'
                : 'text-slate-700 hover:bg-slate-50 font-medium'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  value === 'TODAS' ? 'bg-indigo-500' : 'bg-slate-300'
                }`}
              />
              <span className="truncate">Todas las plantas</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {typeof totalCount === 'number' && (
                <span
                  className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                    value === 'TODAS'
                      ? 'bg-indigo-100 text-indigo-700'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {totalCount}
                </span>
              )}
              {value === 'TODAS' && <Check className="w-3.5 h-3.5 text-indigo-600" />}
            </div>
          </button>

          <div className="my-1 border-t border-slate-100" />

          {plantas.map((planta) => {
            const [title, subtitle] = planta.split(' - ');
            const isSelected = value === planta;
            const count = countsByPlanta?.[planta];

            return (
              <button
                key={planta}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(planta);
                  setIsOpen(false);
                }}
                className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between gap-2 transition cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div className="min-w-0">
                  <div className={`truncate ${isSelected ? 'font-semibold' : 'font-medium'}`}>
                    {title}
                  </div>
                  {subtitle && (
                    <div
                      className={`text-[10px] truncate ${
                        isSelected ? 'text-indigo-500' : 'text-slate-400'
                      }`}
                    >
                      {subtitle}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {typeof count === 'number' && (
                    <span
                      className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                        isSelected
                          ? 'bg-indigo-100 text-indigo-700'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                  {isSelected && <Check className="w-3.5 h-3.5 text-indigo-600" />}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
