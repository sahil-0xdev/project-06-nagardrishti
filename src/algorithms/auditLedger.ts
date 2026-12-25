import type { AuditBlock, AuditVerificationResult, CityId } from '../types/civic';

/**
 * Computes a real SHA-256 hex digest using the browser Web Crypto API.
 * Falls back cleanly only in non-secure environments lacking crypto.subtle.
 */
export async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(input);
    const buf = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Deterministic fallback hash for non-HTTPS legacy contexts
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  return (
    (h1 >>> 0).toString(16).padStart(8, '0') +
    (h2 >>> 0).toString(16).padStart(8, '0')
  ).repeat(4);
}

function canonicalBlockBody(block: Omit<AuditBlock, 'hash'>): string {
  return JSON.stringify({
    index: block.index,
    timestamp: block.timestamp,
    action: block.action,
    cityId: block.cityId,
    entityId: block.entityId,
    summary: block.summary,
    payload: block.payload,
    prevHash: block.prevHash,
  });
}

export const GENESIS_PREV_HASH = '0'.repeat(64);

export async function createGenesisBlock(cityId: CityId): Promise<AuditBlock> {
  const body: Omit<AuditBlock, 'hash'> = {
    index: 0,
    timestamp: new Date(Date.now() - 86_400_000 * 2).toISOString(),
    action: 'GENESIS',
    cityId,
    entityId: `UP-NODE-${cityId.toUpperCase()}`,
    summary: `Initialized tamper-evident civic telemetry ledger for ${cityId.toUpperCase()}`,
    payload: JSON.stringify({ protocol: 'NagarDrishti-Audit-v1', hash: 'SHA-256' }),
    prevHash: GENESIS_PREV_HASH,
  };
  const hash = await sha256Hex(canonicalBlockBody(body));
  return { ...body, hash };
}

export async function appendAuditBlock(
  chain: AuditBlock[],
  entry: {
    action: AuditBlock['action'];
    cityId: CityId;
    entityId: string;
    summary: string;
    payload: Record<string, unknown>;
    timestamp?: string;
  },
): Promise<AuditBlock[]> {
  const prev = chain[chain.length - 1];
  const body: Omit<AuditBlock, 'hash'> = {
    index: chain.length,
    timestamp: entry.timestamp ?? new Date().toISOString(),
    action: entry.action,
    cityId: entry.cityId,
    entityId: entry.entityId,
    summary: entry.summary,
    payload: JSON.stringify(entry.payload),
    prevHash: prev ? prev.hash : GENESIS_PREV_HASH,
  };
  const hash = await sha256Hex(canonicalBlockBody(body));
  return [...chain, { ...body, hash }];
}

/**
 * Re-hashes every block and checks prevHash linkage to detect any post-hoc alteration.
 */
export async function verifyAuditChain(chain: AuditBlock[]): Promise<AuditVerificationResult> {
  const invalidIndices: number[] = [];

  for (let i = 0; i < chain.length; i++) {
    const block = chain[i];
    const expectedPrev = i === 0 ? GENESIS_PREV_HASH : chain[i - 1].hash;
    const recomputed = await sha256Hex(
      canonicalBlockBody({
        index: block.index,
        timestamp: block.timestamp,
        action: block.action,
        cityId: block.cityId,
        entityId: block.entityId,
        summary: block.summary,
        payload: block.payload,
        prevHash: block.prevHash,
      }),
    );

    if (block.prevHash !== expectedPrev || block.hash !== recomputed) {
      invalidIndices.push(i);
    }
  }

  return {
    valid: invalidIndices.length === 0,
    checkedCount: chain.length,
    firstInvalidIndex: invalidIndices.length > 0 ? invalidIndices[0] : null,
    invalidIndices,
  };
}

export function shortHash(hash: string): string {
  if (!hash) return '—';
  return `${hash.slice(0, 10)}…${hash.slice(-6)}`;
}
