import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  LocateFixed,
  MapPin,
  Mic,
  MicOff,
  Sparkles,
  ThumbsUp,
  X,
} from 'lucide-react';
import { shortHash } from '../algorithms/auditLedger';
import { classifyGrievanceLocal, findNearbyDuplicates } from '../algorithms/triage';
import { CATEGORY_COLORS, SEVERITY_COLORS, translations } from '../i18n/translations';
import { triageGrievanceSmart } from '../services/geminiTriage';
import type {
  CityDataset,
  Grievance,
  Language,
  LatLng,
  TriageResult,
} from '../types/civic';

interface SpeechRecognitionEventLike {
  results: ArrayLike<{ 0: { transcript: string } }>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface ReportModalProps {
  open: boolean;
  city: CityDataset;
  lang: Language;
  grievances: Grievance[];
  pickedCoords: LatLng | null;
  onStartPickOnMap: () => void;
  onClose: () => void;
  onUpvoteDuplicate: (id: string) => void;
  onSubmitGrievance: (payload: {
    title: string;
    description: string;
    locationHint: string;
    reporterName: string;
    coords: LatLng;
    photoDataUrl?: string;
    triage: TriageResult;
    channel: Grievance['reporterChannel'];
  }) => Promise<Grievance>;
}

export function ReportModal({
  open,
  city,
  lang,
  grievances,
  pickedCoords,
  onStartPickOnMap,
  onClose,
  onUpvoteDuplicate,
  onSubmitGrievance,
}: ReportModalProps) {
  const t = translations[lang];

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [locationHint, setLocationHint] = useState('');
  const [reporterName, setReporterName] = useState('');
  const [coords, setCoords] = useState<LatLng>(city.center);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);
  const [recording, setRecording] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const [channel, setChannel] = useState<Grievance['reporterChannel']>('web');
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<Grievance | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    if (pickedCoords) setCoords(pickedCoords);
  }, [pickedCoords]);

  useEffect(() => {
    if (!pickedCoords) setCoords(city.center);
  }, [city.id]);

  // Live instant offline triage preview
  const liveTriage = useMemo(
    () => classifyGrievanceLocal(title, description),
    [title, description],
  );

  // Nearby duplicate check
  const duplicates = useMemo(() => {
    if (title.trim().length < 4 && description.trim().length < 6) return [];
    return findNearbyDuplicates(grievances, coords, liveTriage.category, title, description);
  }, [grievances, coords, liveTriage.category, title, description]);

  if (!open) return null;

  const handleUseGps = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        });
      },
      () => {
        setCoords(city.center);
      },
      { timeout: 6000 },
    );
  };

  const handleVoiceToggle = () => {
    setVoiceError('');
    if (recording && recognitionRef.current) {
      recognitionRef.current.stop();
      setRecording(false);
      return;
    }

    const SpeechCtor = (
      window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionLike;
        webkitSpeechRecognition?: new () => SpeechRecognitionLike;
      }
    ).SpeechRecognition || (
      window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike }
    ).webkitSpeechRecognition;

    if (!SpeechCtor) {
      setVoiceError(t.voiceUnsupported);
      return;
    }

    const recog = new SpeechCtor();
    recog.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
    recog.interimResults = false;
    recog.continuous = false;

    recog.onresult = (e) => {
      const spoken = e.results?.[0]?.[0]?.transcript?.trim();
      if (spoken) {
        if (!title.trim()) setTitle(spoken.slice(0, 72));
        setDescription((prev) => (prev ? `${prev} ${spoken}` : spoken));
        setChannel(lang === 'hi' ? 'voice_hi' : 'voice_en');
      }
    };
    recog.onerror = () => setRecording(false);
    recog.onend = () => setRecording(false);

    recognitionRef.current = recog;
    setRecording(true);
    recog.start();
  };

  const handlePhotoUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setPhotoDataUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    try {
      const smartTriage = await triageGrievanceSmart(title.trim(), description.trim(), photoDataUrl);
      const created = await onSubmitGrievance({
        title: title.trim(),
        description: description.trim() || title.trim(),
        locationHint: locationHint.trim() || `${city.name} Ward Area`,
        reporterName: reporterName.trim() || (lang === 'hi' ? 'नागरिक' : 'Anonymous Citizen'),
        coords,
        photoDataUrl,
        triage: smartTriage,
        channel,
      });
      setReceipt(created);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetAndClose = () => {
    setTitle('');
    setDescription('');
    setLocationHint('');
    setReporterName('');
    setPhotoDataUrl(undefined);
    setReceipt(null);
    setVoiceError('');
    setChannel('web');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-950/70 p-3 pb-[max(1rem,env(safe-area-inset-bottom,0px))] backdrop-blur-sm sm:p-4">
      <div className="max-h-[92vh] max-h-[92dvh] w-full max-w-xl overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700/80 dark:bg-slate-900">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:px-5 sm:py-3.5 dark:border-slate-800 dark:bg-slate-900/95">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">{t.reportTitle}</h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">{t.reportSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            aria-label="Close modal"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {receipt ? (
          <div className="space-y-4 p-4 pb-safe sm:p-5">
            <div className="flex items-center gap-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4">
              <CheckCircle2 className="h-8 w-8 shrink-0 text-emerald-500" />
              <div>
                <div className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
                  {t.receiptTitle}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">{t.submitSuccess}</p>
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs dark:border-slate-800 dark:bg-slate-950">
              <div className="flex justify-between">
                <span className="text-slate-500">Ticket ID</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  {receipt.ticketCode}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Category / Priority</span>
                <span className="font-semibold" style={{ color: CATEGORY_COLORS[receipt.category] }}>
                  {t.categories[receipt.category]} · P{receipt.severity}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">AI Engine</span>
                <span className="font-mono text-sky-500">{receipt.aiSource}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">SLA Target</span>
                <span className="font-semibold">{receipt.slaHours}h</span>
              </div>
              <div className="border-t border-slate-200 pt-2 dark:border-slate-800">
                <div className="text-[10px] uppercase text-slate-500">SHA-256 Ledger Seal</div>
                <div className="mt-0.5 break-all font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                  {receipt.auditHash}
                </div>
                <div className="mt-0.5 text-[10px] text-slate-400">
                  Short: {shortHash(receipt.auditHash)}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleResetAndClose}
              className="w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400"
            >
              {t.done}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 p-4 pb-safe sm:p-5">
            {/* Voice + Quick Location Bar */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleVoiceToggle}
                className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                  recording
                    ? 'animate-pulse bg-rose-500 text-white'
                    : 'bg-sky-500/15 text-sky-700 ring-1 ring-sky-500/35 hover:bg-sky-500/25 dark:text-sky-300'
                }`}
              >
                {recording ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                {recording ? t.voiceStop : `${t.voiceRecord} (${lang === 'hi' ? 'HI' : 'EN'})`}
              </button>
              <button
                type="button"
                onClick={handleUseGps}
                className="flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:border-emerald-500 dark:border-slate-700 dark:text-slate-200"
              >
                <LocateFixed className="h-3.5 w-3.5 text-emerald-500" />
                {t.useGps}
              </button>
              <button
                type="button"
                onClick={onStartPickOnMap}
                className="flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:border-emerald-500 dark:border-slate-700 dark:text-slate-200"
              >
                <MapPin className="h-3.5 w-3.5 text-amber-500" />
                {t.pickOnMap}
              </button>
              <span className="ml-auto hidden font-mono text-[10px] text-slate-500 sm:inline dark:text-slate-400">
                {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
              </span>
            </div>

            {voiceError && (
              <p className="rounded-lg bg-amber-500/15 px-3 py-2 text-[11px] text-amber-700 dark:text-amber-300">
                {voiceError}
              </p>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t.titleLabel} *
              </label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  lang === 'hi'
                    ? 'जैसे: अमीनाबाद में कचरा और खुली नाली जाम'
                    : 'e.g., Overflowing garbage & blocked drain near school'
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t.descLabel}
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  lang === 'hi'
                    ? 'समस्या की पूरी जानकारी लिखें या माइक से बोलें...'
                    : 'Describe severity, duration, or nearby hospital/school...'
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {t.locationLabel}
                </label>
                <input
                  value={locationHint}
                  onChange={(e) => setLocationHint(e.target.value)}
                  placeholder="e.g., Near Metro Gate 2"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {t.reporterLabel}
                </label>
                <input
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                  placeholder="e.g., Aarav Singh"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
            </div>

            {/* Photo Upload */}
            <div className="flex items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-slate-400 px-3 py-2 text-xs font-medium text-slate-600 transition hover:border-emerald-500 hover:text-emerald-600 dark:border-slate-600 dark:text-slate-300">
                <Camera className="h-3.5 w-3.5" />
                {t.photoLabel}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handlePhotoUpload(e.target.files?.[0])}
                />
              </label>
              {photoDataUrl && (
                <div className="relative h-12 w-16 overflow-hidden rounded-lg ring-1 ring-emerald-500/40">
                  <img src={photoDataUrl} alt="Uploaded preview" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setPhotoDataUrl(undefined)}
                    className="absolute right-0.5 top-0.5 rounded-full bg-slate-950/80 p-0.5 text-white"
                  >
                    <X className="h-2.5 w-2.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Live AI Triage Card */}
            {(title.trim() || description.trim()) && (
              <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-3">
                <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                  <span className="inline-flex items-center gap-1">
                    <Sparkles className="h-3.5 w-3.5" />
                    {t.aiPreview}
                  </span>
                  <span className="font-mono text-[10px]">
                    {Math.round(liveTriage.confidence * 100)}% conf · SLA {liveTriage.slaHours}h
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <span
                    className="rounded-md px-2 py-0.5 text-[10px] font-bold text-white"
                    style={{ backgroundColor: CATEGORY_COLORS[liveTriage.category] }}
                  >
                    {t.categories[liveTriage.category]}
                  </span>
                  <span
                    className="rounded-md px-2 py-0.5 text-[10px] font-bold text-white"
                    style={{ backgroundColor: SEVERITY_COLORS[liveTriage.severity] }}
                  >
                    Priority P{liveTriage.severity}
                  </span>
                  {liveTriage.estimatedKg > 0 && (
                    <span className="text-[10px] text-slate-600 dark:text-slate-300">
                      Est. ~{liveTriage.estimatedKg} kg
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                  {liveTriage.summary}
                </p>
              </div>
            )}

            {/* Duplicate Detection Warning */}
            {duplicates.length > 0 && (
              <div className="space-y-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {t.duplicateWarning}
                </div>
                {duplicates.map((m) => (
                  <div
                    key={m.grievance.id}
                    className="flex items-center justify-between gap-2 rounded-lg bg-white/80 p-2 text-[11px] dark:bg-slate-950/70"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-slate-900 dark:text-white">
                        {m.grievance.title}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {m.distanceMeters}m away · {Math.round(m.similarityScore * 100)}% match ·{' '}
                        {m.grievance.upvotes} upvotes
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onUpvoteDuplicate(m.grievance.id);
                        handleResetAndClose();
                      }}
                      className="flex shrink-0 items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1 text-[10px] font-bold text-slate-950 hover:bg-amber-400"
                    >
                      <ThumbsUp className="h-3 w-3" />
                      {t.upvoteExisting}
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="sticky bottom-0 -mx-4 mt-2 flex items-center justify-end gap-2 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:-mx-5 sm:px-5 dark:border-slate-800 dark:bg-slate-900/95">
              <button
                type="button"
                onClick={handleResetAndClose}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                disabled={submitting || !title.trim()}
                className="rounded-xl bg-emerald-500 px-5 py-2 text-xs font-bold text-slate-950 shadow-sm shadow-emerald-500/30 hover:bg-emerald-400 disabled:opacity-50"
              >
                {submitting ? 'Sealing SHA-256…' : t.submitNew}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
