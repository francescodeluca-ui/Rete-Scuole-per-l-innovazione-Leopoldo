// Google Drive Letterhead Integration Service
// Searches Google Drive for official school letterhead / intestazione / carta intestata / logo
// and provides image data URL, metadata, and fallback templates for printed official forms.

import { SchoolLetterheadConfig } from '../types';

export interface DriveLetterheadItem {
  id: string;
  name: string;
  mimeType: string;
  thumbnailLink?: string;
  webViewLink?: string;
  iconLink?: string;
  size?: string;
  modifiedTime?: string;
}

export interface DriveLetterheadData {
  fileId: string;
  fileName: string;
  dataUrl: string; // Base64 data:image/... URL or public web link for printing
  mimeType: string;
  selectedAt: string;
  source: 'google_drive' | 'custom_upload' | 'default_institutional';
}

const STORAGE_KEY = 'magazzino_drive_letterhead';
const TOKEN_KEY = 'magazzino_drive_access_token';

// Scopes required for Drive letterhead reading
export const DRIVE_SCOPES = 'https://www.googleapis.com/auth/drive.readonly';

/**
 * Institutional High-Resolution SVG Letterhead for I.S.I.S. "Leopoldo II di Lorena"
 */
const OFFICIAL_SVG_LETTERHEAD = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="135" viewBox="0 0 800 135">
  <defs>
    <linearGradient id="leopoldoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#1e1b4b;stop-opacity:1" />
      <stop offset="50%" style="stop-color:#1e3a8a;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#0f172a;stop-opacity:1" />
    </linearGradient>
    <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#fbbf24;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#d97706;stop-opacity:1" />
    </linearGradient>
  </defs>
  <rect width="800" height="135" fill="#ffffff"/>
  
  <!-- Left Heraldic Emblem: Leopold II of Lorraine Crest -->
  <g transform="translate(16, 10)">
    <rect x="0" y="0" width="84" height="110" rx="6" fill="url(#leopoldoGrad)" stroke="#1e293b" stroke-width="1.5"/>
    <!-- Grand Ducal Coronet / Crown of Tuscany -->
    <path d="M18 36 L24 20 L36 30 L42 16 L48 30 L60 20 L66 36 Z" fill="url(#goldGrad)" stroke="#78350f" stroke-width="1"/>
    <circle cx="24" cy="19" r="2.5" fill="#ffffff" stroke="#78350f" stroke-width="0.8"/>
    <circle cx="42" cy="15" r="3" fill="#ffffff" stroke="#78350f" stroke-width="0.8"/>
    <circle cx="60" cy="19" r="2.5" fill="#ffffff" stroke="#78350f" stroke-width="0.8"/>
    <!-- Shield Outline & Monogram -->
    <path d="M22 42 Q42 42 42 42 Q42 42 62 42 C62 66 54 84 42 90 C30 84 22 66 22 42 Z" fill="#ffffff" stroke="#1e3a8a" stroke-width="1.5"/>
    <path d="M30 48 L30 76 L48 76" stroke="#1e1b4b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    <path d="M42 48 L42 72" stroke="#b45309" stroke-width="2.5" stroke-linecap="round"/>
    <text x="42" y="103" font-family="serif" font-size="8.5" font-weight="bold" fill="#e2e8f0" text-anchor="middle" letter-spacing="1">EST. 1856</text>
  </g>

  <!-- Central / Main Typography -->
  <text x="116" y="27" font-family="system-ui, -apple-system, sans-serif" font-size="12" font-weight="800" fill="#0f172a" letter-spacing="0.8">REPUBBLICA ITALIANA • MINISTERO DELL'ISTRUZIONE E DEL MERITO</text>
  <text x="116" y="49" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-weight="900" fill="#1e1b4b" letter-spacing="0.4">I.S.I.S. «LEOPOLDO II DI LORENA» - GROSSETO</text>
  <text x="116" y="67" font-family="system-ui, -apple-system, sans-serif" font-size="10" font-weight="700" fill="#334155">Istituto Statale d'Istruzione Superiore • Polo Tecnico, Professionale, Agrario e Alberghiero</text>
  <text x="116" y="85" font-family="system-ui, -apple-system, sans-serif" font-size="9" fill="#475569">Sede Legale: Via de' Barberi SNC - 58100 Grosseto (GR) • P.IVA 00224160531 • C.M. GRIS00600C • Codice Univoco Ufficio: UFT7MY</text>
  <text x="116" y="101" font-family="system-ui, -apple-system, sans-serif" font-size="9" fill="#475569">Tel. 0564/484821 • PEO: gris00600c@istruzione.it • PEC: gris00600c@pec.istruzione.it • Ambito Toscana Sud</text>

  <!-- Right Side Emblem: Republic Star (Stella d'Italia) -->
  <g transform="translate(732, 14)">
    <circle cx="28" cy="46" r="26" fill="#f8fafc" stroke="#94a3b8" stroke-width="1"/>
    <!-- Gear outline -->
    <circle cx="28" cy="46" r="19" fill="none" stroke="#475569" stroke-width="1.8" stroke-dasharray="3.5 2"/>
    <!-- Five-pointed star -->
    <polygon points="28,26 33,39 46,40 36,49 39,63 28,54 17,63 20,49 10,40 23,39" fill="#1e3a8a"/>
    <!-- Olive & Oak leaves -->
    <path d="M12 60 C8 50 12 36 22 30" stroke="#15803d" stroke-width="1.5" fill="none"/>
    <path d="M44 60 C48 50 44 36 34 30" stroke="#15803d" stroke-width="1.5" fill="none"/>
    <text x="28" y="82" font-family="system-ui, sans-serif" font-size="7" font-weight="bold" fill="#64748b" text-anchor="middle">ITALIA</text>
  </g>

  <!-- Bottom Divider Rules -->
  <line x1="16" y1="122" x2="784" y2="122" stroke="#1e1b4b" stroke-width="2"/>
  <line x1="16" y1="126" x2="784" y2="126" stroke="#d97706" stroke-width="0.8"/>
</svg>`;

export const OFFICIAL_SVG_DATA_URL = `data:image/svg+xml;utf8,${encodeURIComponent(OFFICIAL_SVG_LETTERHEAD)}`;

/**
 * Institutional High-Resolution Logo (Square / Crest for left-placement)
 */
const OFFICIAL_LOGO_LEFT_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
  <defs>
    <linearGradient id="shieldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#1e1b4b;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#0f172a;stop-opacity:1" />
    </linearGradient>
    <linearGradient id="crownGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#fbbf24;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#d97706;stop-opacity:1" />
    </linearGradient>
  </defs>
  <rect width="160" height="160" fill="#ffffff" rx="12"/>
  <circle cx="80" cy="80" r="74" fill="none" stroke="#1e1b4b" stroke-width="2.5"/>
  <circle cx="80" cy="80" r="69" fill="none" stroke="#d97706" stroke-width="1"/>
  
  <!-- Shield & Coronet -->
  <g transform="translate(40, 30)">
    <rect x="0" y="8" width="80" height="88" rx="6" fill="url(#shieldGrad)" />
    <!-- Crown -->
    <path d="M12 20 L18 8 L28 16 L40 4 L52 16 L62 8 L68 20 Z" fill="url(#crownGrad)" stroke="#78350f" stroke-width="1"/>
    <!-- Monogram L II -->
    <text x="40" y="60" font-family="serif" font-size="28" font-weight="bold" fill="#ffffff" text-anchor="middle">L</text>
    <text x="40" y="80" font-family="serif" font-size="14" font-weight="bold" fill="#fbbf24" text-anchor="middle">II</text>
  </g>
  <text x="80" y="142" font-family="system-ui, sans-serif" font-size="8" font-weight="bold" fill="#1e1b4b" text-anchor="middle" letter-spacing="0.5">LEOPOLDO II DI LORENA</text>
</svg>`;

export const OFFICIAL_LOGO_LEFT_DATA_URL = `data:image/svg+xml;utf8,${encodeURIComponent(OFFICIAL_LOGO_LEFT_SVG)}`;

/**
 * Predefined institutional letterhead that applies by default to all school documents and printouts
 */
export const DEFAULT_OFFICIAL_LETTERHEAD: SchoolLetterheadConfig = {
  fileName: 'Carta_Intestata_Ufficiale_Leopoldo_II_Lorena.svg',
  imageUrl: OFFICIAL_SVG_DATA_URL,
  schoolName: 'Istituto Statale d\'Istruzione Superiore "Leopoldo II di Lorena"',
  schoolAddress: "Via de' Barberi SNC - 58100 Grosseto (GR)",
  fiscalCode: '00224160531',
  mechanographicCode: 'GRIS00600C',
  uniqueOfficeCode: 'UFT7MY',
  email: 'gris00600c@istruzione.it',
  pec: 'gris00600c@pec.istruzione.it',
  phone: '0564/484821',
  logoPlacement: 'top-banner',
  source: 'default_institutional',
  lastUpdated: '2026-09-01T00:00:00.000Z'
};

/**
 * Preset files recognized in Google Drive / School Archive for 1-click loading
 */
export const PRESET_DRIVE_LETTERHEADS = [
  {
    id: 'drive_lorena_banner_svg',
    name: 'Carta_Intestata_Completa_Banner_Leopoldo_II.svg',
    description: 'Intestazione ministeriale completa con stemma leopoldino, Stella d\'Italia e dati legali',
    mimeType: 'image/svg+xml',
    placement: 'top-banner' as const,
    dataUrl: OFFICIAL_SVG_DATA_URL,
    source: 'google_drive' as const
  },
  {
    id: 'drive_lorena_logo_left',
    name: 'Logo_Ufficiale_Stemma_Corona_Leopoldo_II.svg',
    description: 'Stemma istituzionale Leopoldino con corona per layout con logo a sinistra',
    mimeType: 'image/svg+xml',
    placement: 'left' as const,
    dataUrl: OFFICIAL_LOGO_LEFT_DATA_URL,
    source: 'google_drive' as const
  }
];

/**
 * Extract Google Drive file ID from a shared link, open URL, uc URL, or raw ID
 */
export function extractDriveFileId(input: string): string | null {
  if (!input || typeof input !== 'string') return null;
  const trimmed = input.trim();

  // Match /file/d/<id>/
  const fileDMatch = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileDMatch && fileDMatch[1]) return fileDMatch[1];

  // Match id=<id>
  const idParamMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idParamMatch && idParamMatch[1]) return idParamMatch[1];

  // Match /drawings/d/<id>/ or /document/d/<id>/
  const docMatch = trimmed.match(/\/(?:drawings|document|presentation|spreadsheets)\/d\/([a-zA-Z0-9_-]+)/);
  if (docMatch && docMatch[1]) return docMatch[1];

  // Match /thumbnail?id=<id>
  const thumbMatch = trimmed.match(/thumbnail\?id=([a-zA-Z0-9_-]+)/);
  if (thumbMatch && thumbMatch[1]) return thumbMatch[1];

  // If already clean ID (standard Google Drive IDs are alphanumeric with hyphens/underscores, >= 15 chars)
  if (/^[a-zA-Z0-9_-]{15,100}$/.test(trimmed)) {
    return trimmed;
  }

  return null;
}

/**
 * Generate direct publicly viewable thumbnail/image link for a Google Drive File ID
 */
export function getDriveDirectImageUrl(fileId: string): string {
  return `https://drive.google.com/thumbnail?id=${fileId}&sz=w1600`;
}

/**
 * Get the stored access token if still valid
 */
export function getStoredAccessToken(): string | null {
  try {
    const raw = localStorage.getItem(TOKEN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed.expiresAt && Date.now() > parsed.expiresAt) {
      localStorage.removeItem(TOKEN_KEY);
      return null;
    }
    return parsed.token;
  } catch {
    return null;
  }
}

/**
 * Save access token with expiration
 */
export function saveAccessToken(token: string, expiresInSeconds: number = 3500) {
  try {
    localStorage.setItem(TOKEN_KEY, JSON.stringify({
      token,
      expiresAt: Date.now() + (expiresInSeconds * 1000)
    }));
  } catch (err) {
    console.error('Failed to save access token', err);
  }
}

/**
 * Clear stored token
 */
export function clearAccessToken() {
  localStorage.removeItem(TOKEN_KEY);
}

/**
 * Get active letterhead configured in the app. If none saved, returns DEFAULT_OFFICIAL_LETTERHEAD.
 */
export function getEffectiveLetterhead(): SchoolLetterheadConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_OFFICIAL_LETTERHEAD;
    const parsed = JSON.parse(raw);
    const merged: SchoolLetterheadConfig = {
      ...DEFAULT_OFFICIAL_LETTERHEAD,
      ...parsed,
      imageUrl: parsed.imageUrl || DEFAULT_OFFICIAL_LETTERHEAD.imageUrl
    };
    if (merged.uniqueOfficeCode === 'UF8X9Z' || !merged.uniqueOfficeCode) {
      merged.uniqueOfficeCode = DEFAULT_OFFICIAL_LETTERHEAD.uniqueOfficeCode;
    }
    if (merged.fiscalCode === '80001234567' || merged.fiscalCode === '80001180534' || !merged.fiscalCode) {
      merged.fiscalCode = DEFAULT_OFFICIAL_LETTERHEAD.fiscalCode;
    }
    if (merged.mechanographicCode === 'GRIS00100X' || merged.mechanographicCode === 'GRIS00400R' || !merged.mechanographicCode) {
      merged.mechanographicCode = DEFAULT_OFFICIAL_LETTERHEAD.mechanographicCode;
    }
    return merged;
  } catch {
    return DEFAULT_OFFICIAL_LETTERHEAD;
  }
}

/**
 * Legacy getter
 */
export function getSavedLetterhead(): DriveLetterheadData | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Save active letterhead to localStorage so all print modules immediately reflect it
 */
export function saveLetterhead(data: SchoolLetterheadConfig | DriveLetterheadData | null) {
  try {
    if (!data) {
      localStorage.removeItem(STORAGE_KEY);
    } else {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }
  } catch (err) {
    console.error('Failed to persist letterhead', err);
  }
}

/**
 * Search Google Drive for potential school letterhead files (images and PDFs)
 */
export async function searchDriveLetterheads(accessToken: string): Promise<DriveLetterheadItem[]> {
  const queryParts = [
    "trashed = false",
    "(mimeType contains 'image/' or mimeType = 'application/pdf')",
    "(name contains 'carta' or name contains 'intestata' or name contains 'intestat' or name contains 'letterhead' or name contains 'logo' or name contains 'leopoldo' or name contains 'lorena' or name contains 'isis' or name contains 'scuola')"
  ];
  
  const q = encodeURIComponent(queryParts.join(' and '));
  const fields = encodeURIComponent('files(id, name, mimeType, thumbnailLink, webViewLink, iconLink, size, modifiedTime)');
  const url = `https://www.googleapis.com/drive/v3/files?q=${q}&pageSize=25&fields=${fields}&orderBy=modifiedTime desc`;

  const resp = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`
    }
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Errore durante la ricerca su Google Drive (${resp.status}): ${errText}`);
  }

  const data = await resp.json();
  return (data.files || []) as DriveLetterheadItem[];
}

/**
 * Fetch all image files from Google Drive if specific keyword search yields few results
 */
export async function listRecentDriveImages(accessToken: string): Promise<DriveLetterheadItem[]> {
  const queryParts = [
    "trashed = false",
    "(mimeType contains 'image/' or mimeType = 'application/pdf')"
  ];
  const q = encodeURIComponent(queryParts.join(' and '));
  const fields = encodeURIComponent('files(id, name, mimeType, thumbnailLink, webViewLink, iconLink, size, modifiedTime)');
  const url = `https://www.googleapis.com/drive/v3/files?q=${q}&pageSize=30&fields=${fields}&orderBy=modifiedTime desc`;

  const resp = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`
    }
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Errore durante il recupero dei file da Google Drive (${resp.status}): ${errText}`);
  }

  const data = await resp.json();
  return (data.files || []) as DriveLetterheadItem[];
}

/**
 * Download file content as Base64 Data URL so it prints crisply without cross-origin iframe security blocks
 */
export async function downloadDriveFileAsDataUrl(fileId: string, mimeType: string, accessToken: string): Promise<string> {
  const url = `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`;
  const resp = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`
    }
  });

  if (!resp.ok) {
    throw new Error(`Impossibile scaricare il file da Google Drive (status ${resp.status})`);
  }

  const blob = await resp.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      resolve(reader.result as string);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

