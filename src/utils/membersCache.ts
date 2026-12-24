import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { db } from '../firebase';
import { Member } from '../types';

export const MEMBERS_CACHE_KEY = 'family_members_cache';
export const MEMBERS_CACHE_TS_KEY = 'family_members_cache_ts';
export const MEMBERS_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
export const DEFAULT_MEMBERS_LIMIT = 250;

let inFlightMembersPromise: Promise<Member[]> | null = null;
let memoryMembers: Member[] | null = null;
let memoryMembersTs = 0;

export function isQuotaError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { code?: string; message?: string };
  const msg = typeof err.message === 'string' ? err.message.toLowerCase() : '';
  return (
    err.code === 'resource-exhausted' ||
    msg.includes('quota') ||
    msg.includes('rate exceeded') ||
    msg.includes('rate limit')
  );
}

export function notifyQuotaExceeded(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('firestore_quota_exceeded'));
  }
}

export function readMembersCache(): Member[] | null {
  if (memoryMembers && memoryMembers.length > 0) {
    return memoryMembers;
  }
  try {
    const raw = localStorage.getItem(MEMBERS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      memoryMembers = parsed as Member[];
      const tsRaw = localStorage.getItem(MEMBERS_CACHE_TS_KEY);
      memoryMembersTs = tsRaw ? Number(tsRaw) || 0 : 0;
      return memoryMembers;
    }
  } catch {
    // ignore storage/parse failures
  }
  return null;
}

export function getMembersCacheTimestamp(): number {
  if (memoryMembersTs > 0) return memoryMembersTs;
  try {
    const raw = localStorage.getItem(MEMBERS_CACHE_TS_KEY);
    return raw ? Number(raw) || 0 : 0;
  } catch {
    return 0;
  }
}

export function isMembersCacheFresh(ttlMs: number = MEMBERS_CACHE_TTL_MS): boolean {
  const cached = readMembersCache();
  if (!cached || cached.length === 0) return false;
  const ts = getMembersCacheTimestamp();
  if (!ts) return false;
  return Date.now() - ts < ttlMs;
}

export function writeMembersCache(list: Member[]): boolean {
  const now = Date.now();
  memoryMembers = list;
  memoryMembersTs = now;
  try {
    const nextJson = JSON.stringify(list);
    const prevJson = localStorage.getItem(MEMBERS_CACHE_KEY);
    localStorage.setItem(MEMBERS_CACHE_TS_KEY, String(now));
    if (nextJson !== prevJson) {
      localStorage.setItem(MEMBERS_CACHE_KEY, nextJson);
      return true;
    }
    return false;
  } catch {
    return true;
  }
}

export function invalidateMembersCache(): void {
  memoryMembersTs = 0;
  try {
    localStorage.removeItem(MEMBERS_CACHE_TS_KEY);
  } catch {
    // ignore
  }
}

export async function fetchMembersOnce(options?: {
  force?: boolean;
  ttlMs?: number;
  maxDocs?: number;
}): Promise<Member[]> {
  const force = options?.force ?? false;
  const ttlMs = options?.ttlMs ?? MEMBERS_CACHE_TTL_MS;
  const maxDocs = options?.maxDocs ?? DEFAULT_MEMBERS_LIMIT;

  if (!force && isMembersCacheFresh(ttlMs)) {
    return readMembersCache() || [];
  }

  if (inFlightMembersPromise) {
    return inFlightMembersPromise;
  }

  inFlightMembersPromise = (async () => {
    try {
      const q = query(collection(db, 'members'), orderBy('order', 'asc'), limit(maxDocs));
      const snapshot = await getDocs(q);
      if (!snapshot.empty) {
        const data = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Member));
        writeMembersCache(data);
        return data;
      }
      return readMembersCache() || [];
    } catch (error) {
      console.warn('Firestore members fetch notice (quota/offline):', error);
      if (isQuotaError(error)) {
        notifyQuotaExceeded();
      }
      return readMembersCache() || [];
    } finally {
      inFlightMembersPromise = null;
    }
  })();

  return inFlightMembersPromise;
}
