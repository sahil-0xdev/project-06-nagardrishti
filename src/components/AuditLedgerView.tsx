import { AlertOctagon, CheckCircle2, Link2, RotateCcw, ShieldCheck, Zap } from 'lucide-react';
import { shortHash } from '../algorithms/auditLedger';
import { translations } from '../i18n/translations';
import type { AuditBlock, AuditVerificationResult, Language } from '../types/civic';

interface AuditLedgerViewProps {
  lang: Language;
  ledger: AuditBlock[];
  verification: AuditVerificationResult;
  tamperedActive: boolean;
  onVerify: () => void;
  onSimulateTamper: () => void;
  onRestoreTamper: () => void;
}

const ACTION_BADGE: Record<AuditBlock['action'], string> = {
  GENESIS: 'bg-slate-500/20 text-slate-300 ring-slate-500/30',
  GRIEVANCE_CREATED: 'bg-sky-500/15 text-sky-600 dark:text-sky-300 ring-sky-500/30',
  HOTSPOT_DETECTED: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 ring-amber-500/30',
  ROUTE_DISPATCHED: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 ring-emerald-500/30',
  STATUS_RESOLVED: 'bg-purple-500/15 text-purple-700 dark:text-purple-300 ring-purple-500/30',
  PROOF_VERIFIED: 'bg-green-500/15 text-green-700 dark:text-green-300 ring-green-500/30',
  TICKET_REOPENED: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 ring-rose-500/30',
  RISK_PREDICTED: 'bg-orange-500/15 text-orange-700 dark:text-orange-300 ring-orange-500/30',
};

export function AuditLedgerView({
  lang,
  ledger,
  verification,
  tamperedActive,
  onVerify,
  onSimulateTamper,
  onRestoreTamper,
}: AuditLedgerViewProps) {
  const t = translations[lang];
  const invalidSet = new Set(verification.invalidIndices);

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 lg:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900/70">
        <div className="min-w-0 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 ring-1 ring-sky-500/30 dark:text-sky-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Web Crypto API · SHA-256 Hash Chain
          </div>
          <h2 className="mt-2 text-xl font-bold text-slate-900 dark:text-white">{t.ledgerTitle}</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            {t.ledgerSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onVerify}
            className="flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 shadow-sm shadow-emerald-500/25 hover:bg-emerald-400"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            {t.verifyChain}
          </button>
          {!tamperedActive ? (
            <button
              type="button"
              onClick={onSimulateTamper}
              disabled={ledger.length < 2}
              className="flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-500/20 disabled:opacity-40 dark:text-rose-300"
            >
              <Zap className="h-3.5 w-3.5" />
              {t.simulateTamper}
            </button>
          ) : (
            <button
              type="button"
              onClick={onRestoreTamper}
              className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t.restoreChain}
            </button>
          )}
        </div>
      </div>

      {/* Verification Status Banner */}
      <div
        className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-semibold ${
          verification.valid
            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
            : 'border-rose-500/50 bg-rose-500/15 text-rose-700 dark:text-rose-300'
        }`}
      >
        <div className="flex items-center gap-2">
          {verification.valid ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertOctagon className="h-4 w-4 shrink-0" />
          )}
          <span>
            {verification.valid
              ? `${t.chainValid} (${verification.checkedCount} blocks verified)`
              : `${t.chainTampered} (First broken block: #${verification.firstInvalidIndex})`}
          </span>
        </div>
        <span className="font-mono text-[10px] opacity-80">ALGO: SHA-256</span>
      </div>

      {/* Block List (newest first) */}
      <div className="space-y-2.5">
        {[...ledger].reverse().map((block) => {
          const isBroken = invalidSet.has(block.index);
          return (
            <div
              key={`${block.index}-${block.hash}`}
              className={`rounded-2xl border p-4 transition ${
                isBroken
                  ? 'border-rose-500/70 bg-rose-500/10'
                  : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/70'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-100">
                    #{block.index}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ${ACTION_BADGE[block.action]}`}
                  >
                    {block.action}
                  </span>
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    {block.entityId}
                  </span>
                  {isBroken && (
                    <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                      HASH MISMATCH
                    </span>
                  )}
                </div>
                <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                  {new Date(block.timestamp).toLocaleString()}
                </span>
              </div>

              <p className="mt-2 break-words text-xs font-medium text-slate-900 dark:text-slate-100">
                {block.summary}
              </p>

              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-200 pt-2 font-mono text-[10px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <Link2 className="h-3 w-3 text-slate-400" />
                  prev: <span className="text-slate-700 dark:text-slate-300">{shortHash(block.prevHash)}</span>
                </span>
                <span>
                  hash:{' '}
                  <span
                    className={
                      isBroken
                        ? 'font-bold text-rose-500'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }
                  >
                    {shortHash(block.hash)}
                  </span>
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
