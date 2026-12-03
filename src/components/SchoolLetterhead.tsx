import React from 'react';
import { ItalianRepublicEmblem, LeopoldoIICrest } from './SchoolEmblems';
import { SchoolLetterheadConfig } from '../types';

interface SchoolLetterheadProps {
  config?: SchoolLetterheadConfig | null;
  documentTypeBadge?: string;
  subRightText?: React.ReactNode;
  compact?: boolean;
}

/**
 * Intestazione Istituzionale Ufficiale Esclusiva
 * I.S.I.S. "Leopoldo II di Lorena" - Grosseto
 * Conforme al modello ministeriale e determine ufficiali dell'Istituto
 */
export const SchoolLetterhead: React.FC<SchoolLetterheadProps> = ({
  documentTypeBadge,
  subRightText,
  compact = false,
}) => {
  return (
    <header className={`w-full border-b border-slate-300 pb-3 select-none text-slate-900 ${compact ? 'py-1' : ''}`}>
      <div className="flex items-center justify-between gap-2 sm:gap-4">
        {/* Sinistra: Emblema della Repubblica Italiana */}
        <div className="flex-shrink-0 flex items-center justify-center">
          <ItalianRepublicEmblem size={compact ? 52 : 68} className="drop-shadow-2xs" />
        </div>

        {/* Centro: Testo Istituzionale Ministero e Istituto */}
        <div className="flex-1 text-center px-1 sm:px-2">
          <div className="text-[11px] sm:text-[12px] font-semibold text-slate-700 tracking-wider uppercase leading-tight">
            MINISTERO DELL'ISTRUZIONE E DEL MERITO
          </div>
          <div className="text-[11px] sm:text-[12px] text-slate-800 leading-tight">
            Istituto Statale di Istruzione Superiore
          </div>
          <div className="text-[16px] sm:text-[19px] font-black tracking-tight text-blue-950 font-serif my-0.5 leading-tight">
            "Leopoldo II di Lorena"
          </div>

          {/* Linea sottile di separazione azzurro/blu istituzionale */}
          <div className="w-48 sm:w-64 h-[1.5px] bg-blue-800 mx-auto my-1 rounded-full opacity-80" />

          {/* Dati Ufficiali: Cod. Meccanografico, Partita IVA, Codice Univoco Ufficio e Sedi */}
          <div className="text-[10px] sm:text-[10.5px] text-slate-700 leading-snug font-medium">
            <span className="font-semibold text-slate-900">Cod. Mecc. GRIS00600C</span> • <span className="font-semibold text-slate-900">P.IVA: 00224160531</span> • <span className="font-semibold text-slate-900">Codice Univoco Ufficio: UFT7MY</span> — Grosseto (GR)
          </div>
          <div className="text-[9.5px] sm:text-[10px] text-slate-600 leading-snug mt-0.5">
            Via de' Barberi — 58100 Grosseto • Tel. 0564/484821
            <span className="hidden sm:inline"> | </span>
            <span className="sm:hidden block"></span>
            Via Meda–Giolitti — 58100 Grosseto • Tel. 0564/484881
          </div>
          <div className="text-[9.5px] sm:text-[10px] text-slate-600 leading-snug">
            PEO: <a href="mailto:gris00600c@istruzione.it" className="text-blue-800 hover:underline">gris00600c@istruzione.it</a> — PEC: <a href="mailto:gris00600c@pec.istruzione.it" className="text-blue-800 hover:underline">gris00600c@pec.istruzione.it</a>
          </div>
          <div className="text-[9.5px] sm:text-[10px] text-slate-600 leading-snug">
            Sito web: <a href="https://isisleopoldo2dilorena.edu.it/" target="_blank" rel="noreferrer" className="text-blue-800 hover:underline font-medium">https://isisleopoldo2dilorena.edu.it/</a>
          </div>
        </div>

        {/* Destra: Stemma Ufficiale ISIS Leopoldo II di Lorena Grosseto */}
        <div className="flex-shrink-0 flex items-center justify-center">
          <LeopoldoIICrest size={compact ? 52 : 68} className="drop-shadow-2xs" />
        </div>
      </div>

      {/* Rigo opzionale contestuale / badge documento */}
      {(documentTypeBadge || subRightText) && (
        <div className="mt-2 pt-1 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-600">
          <div>
            {documentTypeBadge && (
              <span className="inline-block px-2.5 py-0.5 bg-blue-50 border border-blue-200 text-blue-900 rounded font-mono font-bold text-[10px] uppercase tracking-wide">
                {documentTypeBadge}
              </span>
            )}
          </div>
          <div className="text-right">
            {subRightText}
          </div>
        </div>
      )}
    </header>
  );
};
