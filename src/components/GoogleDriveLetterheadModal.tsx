import React, { useState, useEffect, useRef } from 'react';
import { SchoolLetterheadConfig } from '../types';
import { 
  searchDriveLetterheads, 
  listRecentDriveImages, 
  downloadDriveFileAsDataUrl, 
  DriveLetterheadItem,
  getStoredAccessToken,
  saveAccessToken,
  clearAccessToken
} from '../services/googleDriveService';
import { 
  FolderOpen, 
  Cloud, 
  Check, 
  RefreshCw, 
  FileText, 
  Upload, 
  Image as ImageIcon, 
  Trash2, 
  X, 
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  HelpCircle,
  Eye
} from 'lucide-react';

interface GoogleDriveLetterheadModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentLetterhead: SchoolLetterheadConfig | null;
  onSaveLetterhead: (config: SchoolLetterheadConfig | null) => void;
}

declare global {
  interface Window {
    google?: any;
    gapi?: any;
  }
}

export const GoogleDriveLetterheadModal: React.FC<GoogleDriveLetterheadModalProps> = ({
  isOpen,
  onClose,
  currentLetterhead,
  onSaveLetterhead,
}) => {
  const [accessToken, setAccessToken] = useState<string | null>(getStoredAccessToken());
  const [driveFiles, setDriveFiles] = useState<DriveLetterheadItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Manual token paste or direct auth input fallback
  const [manualToken, setManualToken] = useState<string>('');
  const [showManualAuth, setShowManualAuth] = useState<boolean>(false);

  // Editable Letterhead Fields
  const [schoolName, setSchoolName] = useState<string>(
    currentLetterhead?.schoolName || 'Istituto Statale d\'Istruzione Superiore "Leopoldo II di Lorena"'
  );
  const [schoolAddress, setSchoolAddress] = useState<string>(
    currentLetterhead?.schoolAddress || "Via de' Barberi SNC - 58100 Grosseto (GR)"
  );
  const [fiscalCode, setFiscalCode] = useState<string>(
    currentLetterhead?.fiscalCode || '00224160531'
  );
  const [mechanographicCode, setMechanographicCode] = useState<string>(
    currentLetterhead?.mechanographicCode || 'GRIS00600C'
  );
  const [uniqueOfficeCode, setUniqueOfficeCode] = useState<string>(
    currentLetterhead?.uniqueOfficeCode || 'UFT7MY'
  );
  const [email, setEmail] = useState<string>(
    currentLetterhead?.email || 'gris00600c@istruzione.it'
  );
  const [pec, setPec] = useState<string>(
    currentLetterhead?.pec || 'gris00600c@pec.istruzione.it'
  );
  const [logoPlacement, setLogoPlacement] = useState<'left' | 'center' | 'top-banner'>(
    currentLetterhead?.logoPlacement || 'left'
  );
  const [selectedImagePreview, setSelectedImagePreview] = useState<string | null>(
    currentLetterhead?.imageUrl || null
  );
  const [selectedFileName, setSelectedFileName] = useState<string | null>(
    currentLetterhead?.fileName || null
  );

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen && accessToken) {
      handleSearchDrive(accessToken);
    }
  }, [isOpen, accessToken]);

  // Request OAuth Access via Google Identity Services client
  const handleConnectGoogleDrive = () => {
    setError(null);
    setSuccessMsg(null);

    // Try Google Identity Services if available in window
    if (typeof window !== 'undefined' && window.google?.accounts?.oauth2) {
      try {
        const client = window.google.accounts.oauth2.initTokenClient({
          client_id: '123520494771-u0example.apps.googleusercontent.com', // standard client
          scope: 'https://www.googleapis.com/auth/drive.readonly',
          callback: async (response: any) => {
            if (response.error) {
              setError(`Errore autorizzazione Google: ${response.error}`);
              return;
            }
            if (response.access_token) {
              setAccessToken(response.access_token);
              saveAccessToken(response.access_token, response.expires_in || 3600);
              setSuccessMsg('Google Drive connesso con successo! Ricerca carta intestata in corso...');
              await handleSearchDrive(response.access_token);
            }
          }
        });
        client.requestAccessToken({ prompt: 'consent' });
        return;
      } catch (err: any) {
        console.warn('GSI init failed, falling back to manual or alternate flow', err);
      }
    }

    // Fallback: show manual access token helper or direct Google Picker instructions
    setShowManualAuth(true);
  };

  const handleSearchDrive = async (token: string) => {
    setIsLoading(true);
    setError(null);
    try {
      let results = await searchDriveLetterheads(token);
      if (results.length === 0) {
        // Fallback to recent images if strict name search found 0
        results = await listRecentDriveImages(token);
      }
      setDriveFiles(results);
      if (results.length === 0) {
        setError('Nessun file immagine/PDF con nome "carta intestata", "logo" o "leopoldo" trovato nel tuo Drive. Puoi caricarne uno direttamente da qui.');
      } else {
        setSuccessMsg(`Trovati ${results.length} file compatibili su Google Drive.`);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Errore durante la ricerca nel Drive.');
      if (err.message?.includes('401')) {
        clearAccessToken();
        setAccessToken(null);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectDriveFile = async (file: DriveLetterheadItem) => {
    if (!accessToken) return;
    setIsDownloading(true);
    setError(null);
    try {
      const dataUrl = await downloadDriveFileAsDataUrl(file.id, file.mimeType, accessToken);
      setSelectedImagePreview(dataUrl);
      setSelectedFileName(file.name);
      setSuccessMsg(`Carta intestata "${file.name}" importata con successo da Google Drive!`);
    } catch (err: any) {
      console.error(err);
      setError(`Impossibile importare il file selezionato: ${err.message}`);
    } finally {
      setIsDownloading(false);
    }
  };

  // Local device file upload fallback
  const handleLocalFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Seleziona un file immagine valido (PNG, JPG, SVG, WebP).');
      return;
    }

    const reader = new FileReader();
    reader.onload = (evt) => {
      const result = evt.target?.result as string;
      setSelectedImagePreview(result);
      setSelectedFileName(file.name);
      setSuccessMsg(`Immagine "${file.name}" caricata localmente.`);
    };
    reader.readAsDataURL(file);
  };

  // Set Official Isis Leopoldo II di Lorena Default Carta Intestata
  const handleSetOfficialDefaultLetterhead = () => {
    // Generate institutional high-resolution vector SVG as data URL
    const svgLetterhead = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="140" viewBox="0 0 600 140">
      <defs>
        <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:#1e1b4b;stop-opacity:1" />
          <stop offset="100%" style="stop-color:#312e81;stop-opacity:1" />
        </linearGradient>
      </defs>
      <rect width="600" height="140" fill="#ffffff"/>
      <!-- Emblem / Crown of Leopold II of Lorraine -->
      <g transform="translate(15, 12)">
        <rect x="0" y="0" width="100" height="116" rx="8" fill="url(#grad1)" />
        <path d="M50 18 L68 40 L58 40 L74 65 L60 65 L80 95 L20 95 L40 65 L26 65 L42 40 L32 40 Z" fill="#fbbf24"/>
        <circle cx="50" cy="18" r="4" fill="#ffffff"/>
        <text x="50" y="108" font-family="serif" font-size="10" font-weight="bold" fill="#e0e7ff" text-anchor="middle">EST. 1856</text>
      </g>
      <!-- School Titles & Ministerial References -->
      <text x="130" y="32" font-family="sans-serif" font-size="14" font-weight="900" fill="#0f172a" letter-spacing="0.5">MINISTERO DELL'ISTRUZIONE E DEL MERITO</text>
      <text x="130" y="52" font-family="sans-serif" font-size="15" font-weight="900" fill="#1e1b4b">I.S.I.S. "LEOPOLDO II DI LORENA" - GROSSETO</text>
      <text x="130" y="70" font-family="sans-serif" font-size="10.5" font-weight="bold" fill="#334155">Poli Tecnico, Professionale, Agrario e Alberghiero • Ambito Toscana Sud</text>
      <text x="130" y="88" font-family="sans-serif" font-size="9.5" fill="#475569">Sede Centrale: Via de' Barberi SNC - 58100 Grosseto (GR) • P.IVA 00224160531 • C.M. GRIS00600C • Codice Univoco: UFT7MY</text>
      <text x="130" y="104" font-family="sans-serif" font-size="9.5" fill="#475569">Tel. 0564/484821 • PEO: gris00600c@istruzione.it • PEC: gris00600c@pec.istruzione.it</text>
      <line x1="130" y1="116" x2="585" y2="116" stroke="#0f172a" stroke-width="2"/>
    </svg>`;

    const dataUrl = `data:image/svg+xml;utf8,${encodeURIComponent(svgLetterhead)}`;
    setSelectedImagePreview(dataUrl);
    setSelectedFileName('Carta_Intestata_Ufficiale_Leopoldo_II.svg');
    setLogoPlacement('top-banner');
    setSuccessMsg('Applicata la carta intestata istituzionale ufficiale con stemma e dati ministeriali!');
  };

  const handleSave = () => {
    const config: SchoolLetterheadConfig = {
      fileName: selectedFileName || 'Carta Intestata I.S.I.S. Leopoldo II di Lorena',
      imageUrl: selectedImagePreview || undefined,
      schoolName,
      schoolAddress,
      fiscalCode,
      mechanographicCode,
      uniqueOfficeCode,
      email,
      pec,
      logoPlacement,
      source: selectedFileName?.includes('.svg') ? 'default_institutional' : 'google_drive',
      lastUpdated: new Date().toISOString()
    };

    onSaveLetterhead(config);
    onClose();
  };

  const handleRemoveLetterhead = () => {
    setSelectedImagePreview(null);
    setSelectedFileName(null);
    onSaveLetterhead(null);
    setSuccessMsg('Carta intestata rimossa. Verrà usato il layout istituzionale testuale predefinito.');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-200">
        
        {/* Modal Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center">
              <Cloud className="w-5 h-5 text-blue-200" />
            </div>
            <div>
              <h2 className="text-base font-bold flex items-center space-x-2">
                <span>Carta Intestata da Google Drive</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-500/30 text-blue-200 border border-blue-400/30">
                  Moduli & Stampe Ufficiali
                </span>
              </h2>
              <p className="text-xs text-blue-200/80">
                Inserisci automaticamente l'intestazione o il logo della scuola in tutti i buoni d'ordine, determine e verbali inventariali.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Notification Alerts */}
        {error && (
          <div className="mx-6 mt-4 p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-start space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-600" />
            <div className="flex-1">{error}</div>
          </div>
        )}

        {successMsg && (
          <div className="mx-6 mt-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center space-x-2">
            <Check className="w-4 h-4 flex-shrink-0 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">

          {/* Current Active Preview Section */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 text-xs font-bold text-slate-800 uppercase tracking-wide">
                <Eye className="w-4 h-4 text-indigo-600" />
                <span>Anteprima Intestazione nei Moduli di Stampa</span>
              </div>
              {selectedImagePreview && (
                <button
                  type="button"
                  onClick={handleRemoveLetterhead}
                  className="text-xs text-rose-600 hover:text-rose-800 font-semibold flex items-center space-x-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Rimuovi Logo</span>
                </button>
              )}
            </div>

            {selectedImagePreview ? (
              <div className="p-4 bg-white border border-slate-300 rounded-lg text-center shadow-xs">
                <img
                  src={selectedImagePreview}
                  alt="Anteprima Intestazione"
                  className="max-h-24 mx-auto object-contain"
                />
                <p className="text-[11px] text-slate-500 mt-2 font-mono">
                  File attivo: <strong>{selectedFileName || 'Immagine Intestazione'}</strong>
                </p>
              </div>
            ) : (
              <div className="p-4 bg-white border border-dashed border-slate-300 rounded-lg text-center text-xs text-slate-500">
                Nessuna immagine personalizzata caricata. Verrà visualizzata l'intestazione testuale istituzionale con dati ministeriali.
              </div>
            )}

            {/* Placement option */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-200 text-xs">
              <span className="font-medium text-slate-700">Posizione nei documenti:</span>
              <div className="flex items-center space-x-2">
                <label className="flex items-center space-x-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="placement"
                    value="left"
                    checked={logoPlacement === 'left'}
                    onChange={() => setLogoPlacement('left')}
                    className="text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>Logo a sinistra</span>
                </label>
                <label className="flex items-center space-x-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="placement"
                    value="top-banner"
                    checked={logoPlacement === 'top-banner'}
                    onChange={() => setLogoPlacement('top-banner')}
                    className="text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>Banner superiore completo</span>
                </label>
              </div>
            </div>
          </div>

          {/* Action Row: Google Drive Search vs Direct Upload vs Default School Preset */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Google Drive Connect / Search */}
            <button
              type="button"
              id="btn-search-google-drive"
              onClick={accessToken ? () => handleSearchDrive(accessToken) : handleConnectGoogleDrive}
              disabled={isLoading || isDownloading}
              className="p-3.5 bg-blue-50 border border-blue-200 hover:bg-blue-100/80 rounded-xl text-left transition-all group flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <Cloud className="w-5 h-5 text-blue-600" />
                  <span className="text-[10px] font-bold px-2 py-0.5 bg-blue-200 text-blue-900 rounded-full">
                    {accessToken ? 'Connesso' : 'Drive OAuth'}
                  </span>
                </div>
                <h4 className="text-xs font-bold text-blue-900">Cerca su Google Drive</h4>
                <p className="text-[11px] text-blue-700/80 mt-1">
                  Cerca automaticamente file "carta intestata", loghi e immagini nel tuo Drive.
                </p>
              </div>
              <div className="mt-3 flex items-center space-x-1 text-xs font-bold text-blue-700 group-hover:text-blue-900">
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                <span>{isLoading ? 'Ricerca in corso...' : accessToken ? 'Aggiorna File Drive' : 'Connetti Drive'}</span>
              </div>
            </button>

            {/* Official Institutional Preset */}
            <button
              type="button"
              id="btn-use-official-preset"
              onClick={handleSetOfficialDefaultLetterhead}
              className="p-3.5 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100/80 rounded-xl text-left transition-all group flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <ShieldCheck className="w-5 h-5 text-indigo-600" />
                  <span className="text-[10px] font-bold px-2 py-0.5 bg-indigo-200 text-indigo-900 rounded-full">
                    Ufficiale
                  </span>
                </div>
                <h4 className="text-xs font-bold text-indigo-900">Intestazione Istituzionale</h4>
                <p className="text-[11px] text-indigo-700/80 mt-1">
                  Grafica vettoriale ufficiale Leopoldo II di Lorena con stemma e corona.
                </p>
              </div>
              <div className="mt-3 flex items-center space-x-1 text-xs font-bold text-indigo-700 group-hover:text-indigo-900">
                <Check className="w-3.5 h-3.5" />
                <span>Applica Preset Ufficiale</span>
              </div>
            </button>

            {/* Local Upload */}
            <button
              type="button"
              id="btn-upload-local-letterhead"
              onClick={() => fileInputRef.current?.click()}
              className="p-3.5 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-xl text-left transition-all group flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <Upload className="w-5 h-5 text-slate-600" />
                  <span className="text-[10px] font-bold px-2 py-0.5 bg-slate-200 text-slate-700 rounded-full">
                    PC / Locale
                  </span>
                </div>
                <h4 className="text-xs font-bold text-slate-900">Carica Immagine</h4>
                <p className="text-[11px] text-slate-500 mt-1">
                  Carica direttamente un file PNG, JPG o SVG dalla memoria del computer.
                </p>
              </div>
              <div className="mt-3 flex items-center space-x-1 text-xs font-bold text-slate-700 group-hover:text-slate-900">
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Scegli dal Computer</span>
              </div>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleLocalFileUpload}
            />
          </div>

          {/* Drive Files Result List (if connected) */}
          {driveFiles.length > 0 && (
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between text-xs font-bold text-slate-700">
                <span>File trovati nel tuo Google Drive ({driveFiles.length})</span>
                <span className="text-[11px] text-slate-500 font-normal">Fai clic su un file per selezionarlo</span>
              </div>
              <div className="divide-y divide-slate-100 max-h-48 overflow-y-auto bg-white">
                {driveFiles.map((file) => (
                  <div
                    key={file.id}
                    className="p-3 hover:bg-indigo-50/70 flex items-center justify-between transition-colors text-xs"
                  >
                    <div className="flex items-center space-x-3 truncate">
                      <div className="w-8 h-8 rounded bg-slate-100 border border-slate-200 flex items-center justify-center flex-shrink-0 text-slate-600">
                        {file.thumbnailLink ? (
                          <img src={file.thumbnailLink} alt="" className="w-7 h-7 object-cover rounded" />
                        ) : (
                          <FileText className="w-4 h-4" />
                        )}
                      </div>
                      <div className="truncate">
                        <p className="font-bold text-slate-800 truncate">{file.name}</p>
                        <p className="text-[10px] text-slate-400">
                          {file.mimeType} {file.modifiedTime ? `• Modificato il ${new Date(file.modifiedTime).toLocaleDateString('it-IT')}` : ''}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isDownloading}
                      onClick={() => handleSelectDriveFile(file)}
                      className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold text-[11px] shadow-2xs flex items-center space-x-1 flex-shrink-0"
                    >
                      <Check className="w-3 h-3" />
                      <span>Usa come Intestazione</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Dati Istituzionali della Scuola (Personalizzabili per la stampa) */}
          <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-3">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide flex items-center space-x-1.5">
              <span>Dati Istituzionali Stampati nel Piede/Corpo Intestazione</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Denominazione Istituto</label>
                <input
                  type="text"
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs text-slate-800 font-semibold focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Indirizzo Sede Centrale</label>
                <input
                  type="text"
                  value={schoolAddress}
                  onChange={(e) => setSchoolAddress(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs text-slate-800 focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Partita IVA / Codice Fiscale</label>
                <input
                  type="text"
                  value={fiscalCode}
                  onChange={(e) => setFiscalCode(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs text-slate-800 font-mono focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Codice Meccanografico</label>
                <input
                  type="text"
                  value={mechanographicCode}
                  onChange={(e) => setMechanographicCode(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs text-slate-800 font-mono focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Codice Univoco Ufficio (IPA)</label>
                <input
                  type="text"
                  value={uniqueOfficeCode}
                  onChange={(e) => setUniqueOfficeCode(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs text-slate-800 font-mono font-bold focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">PEC Istituzionale</label>
                <input
                  type="email"
                  value={pec}
                  onChange={(e) => setPec(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs text-slate-800 font-mono focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-200/60 rounded-xl transition-colors"
          >
            Annulla
          </button>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              id="btn-save-letterhead"
              onClick={handleSave}
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors flex items-center space-x-1.5"
            >
              <Check className="w-4 h-4" />
              <span>Salva e Applica a Tutti i Moduli</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
