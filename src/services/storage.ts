import type { AuditBlock, CityId, Grievance } from '../types/civic';

const STORAGE_KEY_GRIEVANCES = 'nagardrishti_grievances_v1';
const STORAGE_KEY_LEDGER = 'nagardrishti_ledger_v1';
const SESSION_KEY_GEMINI = 'nagardrishti_gemini_api_key';

export function loadStoredGrievances(): Record<CityId, Grievance[]> | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_GRIEVANCES);
    if (!raw) return null;
    return JSON.parse(raw) as Record<CityId, Grievance[]>;
  } catch {
    return null;
  }
}

export function saveStoredGrievances(data: Record<CityId, Grievance[]>): void {
  try {
    localStorage.setItem(STORAGE_KEY_GRIEVANCES, JSON.stringify(data));
  } catch {
    // Quota exceeded (e.g., large base64 photos); silently skip persistence
  }
}

export function loadStoredLedger(): AuditBlock[] | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_LEDGER);
    if (!raw) return null;
    return JSON.parse(raw) as AuditBlock[];
  } catch {
    return null;
  }
}

export function saveStoredLedger(chain: AuditBlock[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_LEDGER, JSON.stringify(chain));
  } catch {
    // Ignore storage quota issues
  }
}

export function clearAllStoredData(): void {
  localStorage.removeItem(STORAGE_KEY_GRIEVANCES);
  localStorage.removeItem(STORAGE_KEY_LEDGER);
}

/**
 * Stores user's optional BYO Gemini key ONLY in sessionStorage (cleared when tab closes).
 */
export function getGeminiApiKey(): string {
  const fromSession = sessionStorage.getItem(SESSION_KEY_GEMINI)?.trim();
  if (fromSession) return fromSession;
  const fromEnv = (import.meta.env.VITE_GEMINI_API_KEY as string | undefined)?.trim();
  return fromEnv ?? '';
}

export function setGeminiApiKey(key: string): void {
  const trimmed = key.trim();
  if (!trimmed) {
    sessionStorage.removeItem(SESSION_KEY_GEMINI);
  } else {
    sessionStorage.setItem(SESSION_KEY_GEMINI, trimmed);
  }
}

export function downloadJson(filename: string, payload: unknown): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadCsv(filename: string, rows: Record<string, string | number | undefined>[]): void {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const escape = (val: string | number | undefined): string => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [
    headers.join(','),
    ...rows.map((r) => headers.map((h) => escape(r[h])).join(',')),
  ].join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
