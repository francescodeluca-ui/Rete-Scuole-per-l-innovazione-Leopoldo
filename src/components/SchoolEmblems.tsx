import React from 'react';

/**
 * Emblema Ufficiale della Repubblica Italiana
 * Ricostruzione vettoriale fedele per atti e determine istituzionali
 */
export const ItalianRepublicEmblem: React.FC<{ className?: string; size?: number }> = ({ 
  className = "w-16 h-16", 
  size = 64 
}) => {
  return (
    <svg 
      viewBox="0 0 200 200" 
      width={size} 
      height={size} 
      className={`inline-block select-none ${className}`}
      aria-label="Emblema della Repubblica Italiana"
    >
      <defs>
        <radialGradient id="gearGrad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#94a3b8" />
          <stop offset="70%" stopColor="#64748b" />
          <stop offset="100%" stopColor="#475569" />
        </radialGradient>
        <linearGradient id="starGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="50%" stopColor="#f1f5f9" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
        <linearGradient id="ribbonGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#991b1b" />
          <stop offset="50%" stopColor="#dc2626" />
          <stop offset="100%" stopColor="#991b1b" />
        </linearGradient>
      </defs>

      {/* Ramo di Ulivo (sinistra - pace) */}
      <g stroke="#166534" strokeWidth="2.5" fill="#22c55e" fillOpacity="0.85">
        <path d="M 45,150 Q 25,100 45,60" fill="none" stroke="#15803d" strokeWidth="3.5" />
        {/* Foglie ulivo */}
        <ellipse cx="36" cy="65" rx="5" ry="11" transform="rotate(-35 36 65)" />
        <ellipse cx="27" cy="80" rx="5" ry="12" transform="rotate(-50 27 80)" />
        <ellipse cx="24" cy="98" rx="5" ry="12" transform="rotate(-65 24 98)" />
        <ellipse cx="27" cy="118" rx="5" ry="12" transform="rotate(-75 27 118)" />
        <ellipse cx="36" cy="138" rx="5" ry="12" transform="rotate(-80 36 138)" />
        {/* Olive */}
        <ellipse cx="40" cy="82" rx="4" ry="5" fill="#14532d" />
        <ellipse cx="36" cy="110" rx="4" ry="5" fill="#14532d" />
      </g>

      {/* Ramo di Quercia (destra - forza e dignità) */}
      <g stroke="#14532d" strokeWidth="2.5" fill="#15803d" fillOpacity="0.85">
        <path d="M 155,150 Q 175,100 155,60" fill="none" stroke="#14532d" strokeWidth="3.5" />
        {/* Foglie quercia lobate */}
        <path d="M 155,60 Q 170,55 168,70 Q 178,75 170,85 Q 180,95 168,105 Q 178,115 162,125 Q 172,135 152,145" fill="#166534" />
        {/* Ghiande */}
        <circle cx="160" cy="78" r="4.5" fill="#78350f" stroke="#451a03" strokeWidth="1" />
        <circle cx="162" cy="112" r="4.5" fill="#78350f" stroke="#451a03" strokeWidth="1" />
      </g>

      {/* Ruota Dentata (progresso, lavoro - Art. 1 Costituzione) */}
      <g transform="translate(100, 100)">
        <circle r="46" fill="url(#gearGrad)" stroke="#334155" strokeWidth="2.5" />
        {/* Denti della ruota (5 grandi denti visibili) */}
        {[0, 72, 144, 216, 288].map((angle, i) => (
          <g key={i} transform={`rotate(${angle})`}>
            <rect x="-8" y="-55" width="16" height="12" rx="2" fill="#475569" stroke="#334155" strokeWidth="1" />
          </g>
        ))}
        {/* Anello interno forato */}
        <circle r="28" fill="#f8fafc" stroke="#475569" strokeWidth="2.5" />
        {/* Raggi */}
        <circle r="12" fill="#64748b" />
        <circle r="4" fill="#1e293b" />
      </g>

      {/* Stella d'Italia (al centro) */}
      <polygon 
        points="100,32 114,76 160,76 123,103 137,147 100,120 63,147 77,103 40,76 86,76"
        fill="url(#starGrad)"
        stroke="#475569"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {/* Sfaccettature interne stella */}
      <g stroke="#94a3b8" strokeWidth="1" opacity="0.6">
        <line x1="100" y1="32" x2="100" y2="100" />
        <line x1="160" y1="76" x2="100" y2="100" />
        <line x1="137" y1="147" x2="100" y2="100" />
        <line x1="63" y1="147" x2="100" y2="100" />
        <line x1="40" y1="76" x2="100" y2="100" />
      </g>

      {/* Nastro Rosso "REPUBBLICA ITALIANA" */}
      <g transform="translate(100, 172)">
        {/* Nastro ondeggiante */}
        <path 
          d="M -75,-6 C -40,-12 40,-12 75,-6 C 85,2 78,14 68,14 C 40,8 -40,8 -68,14 C -78,14 -85,2 -75,-6 Z" 
          fill="url(#ribbonGrad)"
          stroke="#7f1d1d" 
          strokeWidth="1.5" 
        />
        {/* Code laterali nastro */}
        <polygon points="-75,-6 -88,4 -80,14 -68,14" fill="#991b1b" stroke="#7f1d1d" strokeWidth="1" />
        <polygon points="75,-6 88,4 80,14 68,14" fill="#991b1b" stroke="#7f1d1d" strokeWidth="1" />
        {/* Scritta REPUBBLICA ITALIANA */}
        <text 
          x="0" 
          y="6" 
          textAnchor="middle" 
          fill="#ffffff" 
          fontSize="8.5" 
          fontWeight="900" 
          fontFamily="Arial, sans-serif" 
          letterSpacing="1.2"
        >
          REPUBBLICA ITALIANA
        </text>
      </g>
    </svg>
  );
};

/**
 * Stemma Ufficiale ISIS "Leopoldo II di Lorena" - Grosseto
 * Sigillo circolare con scudo granducale lorenese, corona e iscrizioni
 */
export const LeopoldoIICrest: React.FC<{ className?: string; size?: number }> = ({ 
  className = "w-16 h-16", 
  size = 64 
}) => {
  return (
    <svg 
      viewBox="0 0 200 200" 
      width={size} 
      height={size} 
      className={`inline-block select-none ${className}`}
      aria-label="Stemma ISIS Leopoldo II di Lorena Grosseto"
    >
      <defs>
        <linearGradient id="shieldGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#eab308" />
          <stop offset="100%" stopColor="#ca8a04" />
        </linearGradient>
        <linearGradient id="shieldRed" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ef4444" />
          <stop offset="50%" stopColor="#dc2626" />
          <stop offset="100%" stopColor="#991b1b" />
        </linearGradient>
        <linearGradient id="goldCrown" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#eab308" />
          <stop offset="100%" stopColor="#854d0e" />
        </linearGradient>
      </defs>

      {/* Cerchio Esterno / Ghiera Circolare */}
      <circle cx="100" cy="100" r="92" fill="#ffffff" stroke="#1e293b" strokeWidth="3" />
      <circle cx="100" cy="100" r="86" fill="none" stroke="#ca8a04" strokeWidth="1.5" />
      <circle cx="100" cy="100" r="64" fill="#fafafa" stroke="#1e293b" strokeWidth="2" />

      {/* Testo Circolare Curvato Superiore: ISIS LEOPOLDO II DI LORENA */}
      <path 
        id="textCircleTop" 
        d="M 28,100 A 72,72 0 0,1 172,100" 
        fill="none" 
      />
      <text 
        fontSize="10" 
        fontWeight="900" 
        fontFamily="Arial, sans-serif" 
        fill="#0f172a" 
        letterSpacing="1"
      >
        <textPath href="#textCircleTop" startOffset="50%" textAnchor="middle">
          ISIS LEOPOLDO II DI LORENA
        </textPath>
      </text>

      {/* Testo Circolare Curvato Inferiore: GROSSETO */}
      <path 
        id="textCircleBottom" 
        d="M 166,108 A 70,70 0 0,1 34,108" 
        fill="none" 
      />
      <text 
        fontSize="11" 
        fontWeight="900" 
        fontFamily="Arial, sans-serif" 
        fill="#0f172a" 
        letterSpacing="2.5"
      >
        <textPath href="#textCircleBottom" startOffset="50%" textAnchor="middle">
          GROSSETO
        </textPath>
      </text>

      {/* Corona Granducale Sovrastante lo Scudo */}
      <g transform="translate(100, 52)">
        {/* Base Corona con gemme */}
        <rect x="-24" y="10" width="48" height="6" rx="2" fill="url(#goldCrown)" stroke="#78350f" strokeWidth="1" />
        <circle cx="-16" cy="13" r="1.5" fill="#dc2626" />
        <circle cx="-8" cy="13" r="1.5" fill="#2563eb" />
        <circle cx="0" cy="13" r="1.5" fill="#16a34a" />
        <circle cx="8" cy="13" r="1.5" fill="#2563eb" />
        <circle cx="16" cy="13" r="1.5" fill="#dc2626" />
        {/* Punte corona con perle */}
        <polygon points="-24,10 -20,2 -16,10" fill="url(#goldCrown)" stroke="#78350f" strokeWidth="0.8" />
        <polygon points="-12,10 -8,-2 -4,10" fill="url(#goldCrown)" stroke="#78350f" strokeWidth="0.8" />
        <polygon points="-4,10 0,-6 4,10" fill="url(#goldCrown)" stroke="#78350f" strokeWidth="0.8" />
        <polygon points="4,10 8,-2 12,10" fill="url(#goldCrown)" stroke="#78350f" strokeWidth="0.8" />
        <polygon points="16,10 20,2 24,10" fill="url(#goldCrown)" stroke="#78350f" strokeWidth="0.8" />
        <circle cx="-20" cy="1" r="2" fill="#ffffff" stroke="#78350f" strokeWidth="0.5" />
        <circle cx="-8" cy="-3" r="2" fill="#ffffff" stroke="#78350f" strokeWidth="0.5" />
        <circle cx="0" cy="-7" r="2.5" fill="#ffffff" stroke="#78350f" strokeWidth="0.5" />
        <circle cx="8" cy="-3" r="2" fill="#ffffff" stroke="#78350f" strokeWidth="0.5" />
        <circle cx="20" cy="1" r="2" fill="#ffffff" stroke="#78350f" strokeWidth="0.5" />
      </g>

      {/* Scudo Araldico Granducale Asburgo-Lorena */}
      <g transform="translate(100, 114)">
        {/* Sagoma Scudo */}
        <path 
          d="M -26,-42 L 26,-42 C 26,-42 26,-8 22,8 C 18,22 0,38 0,38 C 0,38 -18,22 -22,8 C -26,-8 -26,-42 -26,-42 Z" 
          fill="#ffffff" 
          stroke="#78350f" 
          strokeWidth="2.5" 
        />
        {/* Clip per l'araldica interna dello scudo */}
        <clipPath id="shieldInnerClip">
          <path d="M -25,-41 L 25,-41 C 25,-41 25,-8 21,8 C 17,21 0,37 0,37 C 0,37 -17,21 -21,8 C -25,-8 -25,-41 -25,-41 Z" />
        </clipPath>

        <g clipPath="url(#shieldInnerClip)">
          {/* Quartiere Sinistro: Fasce Ungheresi e Lorena (Rosso e Argento) */}
          <rect x="-26" y="-42" width="26" height="80" fill="url(#shieldRed)" />
          {/* Fasce d'argento orizzontali */}
          <rect x="-26" y="-34" width="26" height="6" fill="#f8fafc" />
          <rect x="-26" y="-20" width="26" height="6" fill="#f8fafc" />
          <rect x="-26" y="-6" width="26" height="6" fill="#f8fafc" />
          
          {/* Quartiere Destro: Asburgo e Lorena (Oro con leone / banda rossa) */}
          <rect x="0" y="-42" width="26" height="80" fill="url(#shieldGold)" />
          {/* Banda diagonale rossa dei Lorena con tre alerioni */}
          <path d="M 0,-42 L 26,-16 L 26,-6 L 0,-32 Z" fill="url(#shieldRed)" />
          {/* Piccolo scudetto centrale della Toscana */}
          <rect x="-9" y="-22" width="18" height="24" rx="2" fill="url(#shieldGold)" stroke="#991b1b" strokeWidth="1" />
          {/* Palle medicee / fasce Lorena */}
          <circle cx="0" cy="-10" r="3.5" fill="#dc2626" />
          <circle cx="-5" cy="-16" r="2" fill="#2563eb" />
          <circle cx="5" cy="-16" r="2" fill="#dc2626" />
          <circle cx="-5" cy="-4" r="2" fill="#dc2626" />
          <circle cx="5" cy="-4" r="2" fill="#dc2626" />
        </g>
      </g>
    </svg>
  );
};
