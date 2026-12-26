import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  increment,
  limit,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, storage } from '../../../firebase';
import { PREMIUM_FONT_PAIRINGS } from '../constants/categories';
import { RichInvitationTemplate, STARTER_TEMPLATES } from '../constants/templates';
import { isDarkHex } from '../utils/colorContrast';
import {
  CardDesignData,
  CardElement,
  DigitalInvitationData,
  InvitationProject,
  InvitationRsvp,
  StudioLanguage,
  StudioOverviewStats,
  StudioPreferences,
} from '../types';

export const STUDIO_PLANNED_COLLECTIONS = [
  'invitation_categories',
  'invitation_templates',
  'invitation_projects',
  'digital_invitations',
  'invitation_rsvps',
  'invitation_guests',
  'invitation_assets',
  'invitation_analytics',
] as const;

export function getFirebaseRefs() {
  return { auth, db, storage };
}

const PROJECTS_PREFIX = 'fr_invitation_studio_v2_';
const PUBLIC_INDEX_KEY = 'fr_invitation_public_index_v2';
const FAVORITES_PREFIX = 'fr_invitation_favs_v1_';
const RSVPS_KEY = 'fr_invitation_rsvps_v2';
const PREFS_KEY = 'fr_invitation_prefs_v2';

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function getStorageKey(uid?: string | null): string {
  return `${PROJECTS_PREFIX}${uid || 'guest'}`;
}

export function loadStudioProjects(uid?: string | null): InvitationProject[] {
  try {
    const raw = localStorage.getItem(getStorageKey(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveStudioProjects(uid: string | null | undefined, projects: InvitationProject[]): void {
  try {
    localStorage.setItem(getStorageKey(uid), JSON.stringify(projects));
    syncPublicIndex(projects);
  } catch {
    // Ignore storage quota errors safely
  }
}

export function upsertStudioProject(
  uid: string | null | undefined,
  project: InvitationProject
): InvitationProject[] {
  const existing = loadStudioProjects(uid);
  const idx = existing.findIndex((p) => p.id === project.id);
  const stamped: InvitationProject = {
    ...project,
    ownerUid: uid || 'guest',
    updatedAt: new Date().toISOString(),
  };
  const next = idx >= 0
    ? existing.map((p, i) => (i === idx ? stamped : p))
    : [stamped, ...existing];
  saveStudioProjects(uid, next);
  return next;
}

export function deleteStudioProject(
  uid: string | null | undefined,
  projectId: string
): InvitationProject[] {
  const existing = loadStudioProjects(uid);
  const removed = existing.find((p) => p.id === projectId);
  const next = existing.filter((p) => p.id !== projectId);
  saveStudioProjects(uid, next);
  if (removed?.shareSlug) {
    removeFromPublicIndex(removed.shareSlug);
  }
  return next;
}

function readPublicIndex(): Record<string, InvitationProject> {
  try {
    const raw = localStorage.getItem(PUBLIC_INDEX_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function syncPublicIndex(projects: InvitationProject[]): void {
  try {
    const index = readPublicIndex();
    for (const p of projects) {
      if (p.kind === 'digital' && p.status === 'published' && p.shareSlug) {
        index[p.shareSlug] = p;
      } else if (p.shareSlug && index[p.shareSlug]?.id === p.id) {
        delete index[p.shareSlug];
      }
    }
    localStorage.setItem(PUBLIC_INDEX_KEY, JSON.stringify(index));
  } catch {
    // ignore
  }
}

function removeFromPublicIndex(slug: string): void {
  try {
    const index = readPublicIndex();
    delete index[slug];
    localStorage.setItem(PUBLIC_INDEX_KEY, JSON.stringify(index));
  } catch {
    // ignore
  }
}

export function findPublishedInvitationBySlug(slug?: string): InvitationProject | null {
  if (!slug) return null;
  const clean = slug.trim().toLowerCase();
  const index = readPublicIndex();
  if (index[clean]) return index[clean];
  return null;
}

export function slugifyEventTitle(input: string): string {
  const ascii = (input || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 48);
  if (ascii.length >= 3) return ascii;
  return `family-event-${Date.now().toString(36).slice(-5)}`;
}

export function loadFavoriteTemplateIds(uid?: string | null): string[] {
  try {
    const raw = localStorage.getItem(`${FAVORITES_PREFIX}${uid || 'guest'}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveFavoriteTemplateIds(uid: string | null | undefined, ids: string[]): void {
  try {
    localStorage.setItem(`${FAVORITES_PREFIX}${uid || 'guest'}`, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

export function loadAllRsvps(): InvitationRsvp[] {
  try {
    const raw = localStorage.getItem(RSVPS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function addRsvp(rsvp: Omit<InvitationRsvp, 'id' | 'submittedAt'>): InvitationRsvp {
  const entry: InvitationRsvp = {
    ...rsvp,
    id: makeId('rsvp'),
    submittedAt: new Date().toISOString(),
  };
  try {
    const current = loadAllRsvps();
    localStorage.setItem(RSVPS_KEY, JSON.stringify([entry, ...current]));
  } catch {
    // ignore
  }
  return entry;
}

// ─────────────────────────────────────────────────────────────────────────────
// FIRESTORE CLOUD SYNC (Bounded queries, graceful localStorage fallback)
// ─────────────────────────────────────────────────────────────────────────────
const DIGITAL_INV_COL = 'digital_invitations';
const RSVP_COL = 'invitation_rsvps';

function stripUndefined<T extends Record<string, any>>(obj: T): T {
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined) continue;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      out[k] = stripUndefined(v);
    } else {
      out[k] = v;
    }
  }
  return out as T;
}

/**
 * Publishes or updates a digital invitation in Firestore so ANY user/device can open /invite/:slug
 * and Admin can inspect/manage/delete it.
 */
export async function syncDigitalInvitationToCloud(project: InvitationProject): Promise<boolean> {
  if (!db || project.kind !== 'digital' || !project.digitalData) return false;
  try {
    const cleanSlug = slugifyEventTitle(project.shareSlug || project.title || project.id);
    const safeTitle = (project.title || project.digitalData.title || 'Invitation').trim().slice(0, 190) || 'Invitation';
    const rawCover = project.digitalData.coverImageUrl;
    // Keep Firestore documents lean: skip oversized inline base64 images > 240 KB
    const safeCover =
      rawCover && rawCover.startsWith('data:') && rawCover.length > 240000
        ? undefined
        : rawCover;

    const nowIso = new Date().toISOString();
    const payload = stripUndefined({
      id: project.id.slice(0, 118),
      shareSlug: cleanSlug,
      title: safeTitle,
      categoryId: (project.categoryId || 'general').slice(0, 78),
      ownerUid: (project.ownerUid || 'guest').slice(0, 118),
      ownerName: (project.ownerName || 'অতিথি ব্যবহারকারী').slice(0, 148),
      ownerEmail: (project.ownerEmail || '').slice(0, 178),
      status: project.status === 'published' || project.status === 'archived' ? project.status : 'draft',
      eventDate: (project.eventDate || project.digitalData.eventDateIso || '').slice(0, 58),
      viewCount: typeof project.viewCount === 'number' && project.viewCount >= 0 ? Math.floor(project.viewCount) : 0,
      kind: 'digital' as const,
      sizePreset: (project.sizePreset || '5x7').slice(0, 28),
      isFavorite: Boolean(project.isFavorite),
      templateId: (project.templateId || '').slice(0, 98),
      digitalData: stripUndefined({
        ...project.digitalData,
        coverImageUrl: safeCover,
      }),
      createdAt: (project.createdAt || nowIso).slice(0, 58),
      updatedAt: (project.updatedAt || nowIso).slice(0, 58),
    });

    await setDoc(doc(db, DIGITAL_INV_COL, payload.id), payload, { merge: true });
    return true;
  } catch (err) {
    console.warn('Firestore digital invitation sync skipped:', err);
    return false;
  }
}

export async function fetchPublishedInvitationBySlug(slug?: string): Promise<InvitationProject | null> {
  if (!slug) return null;
  const clean = slug.trim().toLowerCase();
  if (clean.length < 2) return null;

  // Query ONLY by shareSlug (no composite index required in Firestore production/Vercel)
  if (db) {
    try {
      const q = query(
        collection(db, DIGITAL_INV_COL),
        where('shareSlug', '==', clean),
        limit(5)
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        const docs = snap.docs.map((docSnap) => ({
          ...(docSnap.data() as InvitationProject),
          id: docSnap.id,
        }));
        const published = docs
          .filter((d) => d.status === 'published')
          .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
        if (published.length > 0) {
          return published[0];
        }
      }
    } catch (err) {
      console.warn('Firestore slug lookup fallback to localStorage:', err);
    }
  }

  return findPublishedInvitationBySlug(clean);
}

export async function incrementInvitationView(invitationId: string): Promise<void> {
  if (!db || !invitationId) return;
  const sessionKey = `fr_inv_viewed_${invitationId}`;
  try {
    if (sessionStorage.getItem(sessionKey)) return;
    sessionStorage.setItem(sessionKey, '1');
    await updateDoc(doc(db, DIGITAL_INV_COL, invitationId), {
      viewCount: increment(1),
    });
  } catch {
    // Non-critical analytics update
  }
}

export async function submitPublicRsvp(
  rsvp: Omit<InvitationRsvp, 'id' | 'submittedAt'>
): Promise<InvitationRsvp> {
  const entry = addRsvp(rsvp);
  if (db) {
    try {
      const payload = stripUndefined({
        id: entry.id,
        invitationId: entry.invitationId,
        invitationTitle: entry.invitationTitle || '',
        shareSlug: entry.shareSlug || '',
        guestName: entry.guestName.slice(0, 140),
        phone: (entry.phone || '').slice(0, 38),
        status: entry.status,
        guestCount: Math.max(0, Math.min(50, Number(entry.guestCount) || 0)),
        message: (entry.message || '').slice(0, 950),
        submittedAt: entry.submittedAt,
      });
      await setDoc(doc(db, RSVP_COL, entry.id), payload);
    } catch (err) {
      console.warn('Firestore RSVP sync skipped (kept locally):', err);
    }
  }
  return entry;
}

export async function fetchAllAdminInvitations(): Promise<InvitationProject[]> {
  const merged = new Map<string, InvitationProject>();

  // Include local public index as fallback
  const localIdx = readPublicIndex();
  for (const p of Object.values(localIdx)) {
    merged.set(p.id, p);
  }

  if (db) {
    try {
      const snap = await getDocs(query(collection(db, DIGITAL_INV_COL), limit(250)));
      snap.forEach((docSnap) => {
        const d = docSnap.data() as InvitationProject;
        merged.set(docSnap.id, { ...d, id: docSnap.id });
      });
    } catch (err) {
      console.warn('Admin fetch invitations fallback to local:', err);
    }
  }

  return Array.from(merged.values()).sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
}

export async function fetchAllAdminRsvps(): Promise<InvitationRsvp[]> {
  const merged = new Map<string, InvitationRsvp>();
  for (const r of loadAllRsvps()) {
    merged.set(r.id, r);
  }

  if (db) {
    try {
      const snap = await getDocs(query(collection(db, RSVP_COL), limit(500)));
      snap.forEach((docSnap) => {
        const d = docSnap.data() as InvitationRsvp;
        merged.set(docSnap.id, { ...d, id: docSnap.id });
      });
    } catch (err) {
      console.warn('Admin fetch RSVPs fallback to local:', err);
    }
  }

  return Array.from(merged.values()).sort((a, b) => (b.submittedAt || '').localeCompare(a.submittedAt || ''));
}

export async function deleteAdminInvitation(invitationId: string, shareSlug?: string): Promise<void> {
  if (shareSlug) removeFromPublicIndex(shareSlug);
  if (db) {
    await deleteDoc(doc(db, DIGITAL_INV_COL, invitationId));
  }
}

export async function deleteAdminRsvp(rsvpId: string): Promise<void> {
  try {
    const remaining = loadAllRsvps().filter((r) => r.id !== rsvpId);
    localStorage.setItem(RSVPS_KEY, JSON.stringify(remaining));
  } catch {}
  if (db) {
    await deleteDoc(doc(db, RSVP_COL, rsvpId));
  }
}

export function loadStudioPreferences(): StudioPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) {
      return { defaultLang: 'bn', defaultExportFormat: 'png', defaultExportScale: 3 };
    }
    const parsed = JSON.parse(raw);
    return {
      defaultLang: parsed.defaultLang === 'en' ? 'en' : 'bn',
      defaultExportFormat: parsed.defaultExportFormat === 'jpg' || parsed.defaultExportFormat === 'pdf' ? parsed.defaultExportFormat : 'png',
      defaultExportScale: parsed.defaultExportScale === 2 ? 2 : 3,
    };
  } catch {
    return { defaultLang: 'bn', defaultExportFormat: 'png', defaultExportScale: 3 };
  }
}

export function saveStudioPreferences(prefs: StudioPreferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

export function clearWorkspaceData(uid?: string | null): void {
  try {
    const existing = loadStudioProjects(uid);
    for (const p of existing) {
      if (p.shareSlug) removeFromPublicIndex(p.shareSlug);
    }
    localStorage.removeItem(getStorageKey(uid));
    localStorage.removeItem(`${FAVORITES_PREFIX}${uid || 'guest'}`);
  } catch {
    // ignore
  }
}

export function computeStudioStats(
  projects: InvitationProject[],
  favoriteCount = 0,
  rsvpCount = 0
): StudioOverviewStats {
  return {
    totalDesigns: projects.filter((p) => p.kind === 'card').length,
    totalInvitations: projects.filter((p) => p.kind === 'digital').length,
    publishedCount: projects.filter((p) => p.status === 'published').length,
    draftCount: projects.filter((p) => p.status === 'draft').length,
    favoriteCount,
    rsvpCount,
  };
}

function getLayoutFrameElement(tpl: RichInvitationTemplate): CardElement {
  const strokeColor = tpl.accentColor;
  if (tpl.layout === 'arch-floral') {
    return {
      id: makeId('el'),
      type: 'shape',
      label: 'Arch Frame',
      shapeKind: 'arch-frame',
      x: 50,
      y: 50,
      width: 86,
      height: 88,
      rotation: 0,
      opacity: 0.78,
      strokeColor,
      strokeWidth: 2,
    };
  }
  if (tpl.layout === 'alpona-bengali') {
    return {
      id: makeId('el'),
      type: 'shape',
      label: 'Alpona Motif',
      shapeKind: 'alpona-rosette',
      x: 50,
      y: 19,
      width: 34,
      height: 24,
      rotation: 0,
      opacity: 0.7,
      strokeColor,
      fillColor: strokeColor,
      strokeWidth: 1.5,
    };
  }
  if (tpl.layout === 'crescent-islamic') {
    return {
      id: makeId('el'),
      type: 'shape',
      label: 'Crescent',
      shapeKind: 'crescent',
      x: 50,
      y: 20,
      width: 24,
      height: 18,
      rotation: 0,
      opacity: 0.85,
      fillColor: strokeColor,
      strokeColor,
      strokeWidth: 1,
    };
  }
  if (tpl.layout === 'geometric-luxe') {
    return {
      id: makeId('el'),
      type: 'shape',
      label: 'Diamond Frame',
      shapeKind: 'diamond-frame',
      x: 50,
      y: 50,
      width: 84,
      height: 86,
      rotation: 0,
      opacity: 0.55,
      strokeColor,
      strokeWidth: 1.6,
    };
  }
  if (tpl.layout === 'botanical-oval') {
    return {
      id: makeId('el'),
      type: 'shape',
      label: 'Oval Frame',
      shapeKind: 'oval-frame',
      x: 50,
      y: 50,
      width: 82,
      height: 84,
      rotation: 0,
      opacity: 0.7,
      strokeColor,
      strokeWidth: 1.8,
    };
  }
  return {
    id: makeId('el'),
    type: 'shape',
    label: 'Classic Frame',
    shapeKind: 'rect-frame',
    x: 50,
    y: 50,
    width: 86,
    height: 88,
    rotation: 0,
    opacity: 0.65,
    strokeColor,
    strokeWidth: 1.6,
  };
}

export function buildCardDataFromTemplate(
  tpl: RichInvitationTemplate,
  lang: StudioLanguage
): CardDesignData {
  const isBn = lang === 'bn';
  const font = PREMIUM_FONT_PAIRINGS.find((f) => f.id === tpl.fontPairingId) || PREMIUM_FONT_PAIRINGS[0];
  const elements: CardElement[] = [
    getLayoutFrameElement(tpl),
    {
      id: makeId('el'),
      type: 'text',
      label: isBn ? 'শিরোনাম ট্যাগ' : 'Eyebrow',
      x: 50,
      y: 31,
      width: 78,
      height: 8,
      rotation: 0,
      opacity: 1,
      text: isBn ? tpl.sampleEyebrowBn : tpl.sampleEyebrowEn,
      fontFamily: font.bodyFont,
      fontSize: 12,
      fontWeight: 600,
      fontStyle: 'normal',
      color: tpl.accentColor,
      textAlign: 'center',
      letterSpacing: 0.16,
      lineHeight: 1.3,
    },
    {
      id: makeId('el'),
      type: 'text',
      label: isBn ? 'মূল শিরোনাম' : 'Headline',
      x: 50,
      y: 47,
      width: 82,
      height: 18,
      rotation: 0,
      opacity: 1,
      text: isBn ? tpl.sampleHeadlineBn : tpl.sampleHeadlineEn,
      fontFamily: font.headingFont,
      fontSize: 34,
      fontWeight: 700,
      fontStyle: 'normal',
      color: tpl.textColor,
      textAlign: 'center',
      letterSpacing: 0.01,
      lineHeight: 1.18,
    },
    {
      id: makeId('el'),
      type: 'shape',
      label: 'Divider',
      shapeKind: 'divider',
      x: 50,
      y: 59,
      width: 28,
      height: 3,
      rotation: 0,
      opacity: 0.85,
      strokeColor: tpl.accentColor,
      strokeWidth: 2,
    },
    {
      id: makeId('el'),
      type: 'text',
      label: isBn ? 'তারিখ ও সময়' : 'Date & Time',
      x: 50,
      y: 67,
      width: 76,
      height: 8,
      rotation: 0,
      opacity: 1,
      text: isBn ? tpl.sampleDateBn : tpl.sampleDateEn,
      fontFamily: font.bodyFont,
      fontSize: 15,
      fontWeight: 600,
      fontStyle: 'normal',
      color: tpl.textColor,
      textAlign: 'center',
      letterSpacing: 0.02,
      lineHeight: 1.4,
    },
    {
      id: makeId('el'),
      type: 'text',
      label: isBn ? 'স্থান ও ঠিকানা' : 'Venue',
      x: 50,
      y: 74,
      width: 76,
      height: 8,
      rotation: 0,
      opacity: 0.9,
      text: isBn ? tpl.sampleVenueBn : tpl.sampleVenueEn,
      fontFamily: font.bodyFont,
      fontSize: 13,
      fontWeight: 400,
      fontStyle: 'normal',
      color: tpl.mutedColor,
      textAlign: 'center',
      letterSpacing: 0.02,
      lineHeight: 1.4,
    },
  ];

  return {
    backgroundColor: tpl.previewBg,
    elements,
  };
}

export function createCardProjectFromTemplate(
  uid: string | null | undefined,
  tpl: RichInvitationTemplate,
  lang: StudioLanguage
): InvitationProject {
  const now = new Date().toISOString();
  return {
    id: makeId('card'),
    ownerUid: uid || 'guest',
    title: lang === 'bn' ? tpl.titleBn : tpl.titleEn,
    kind: 'card',
    categoryId: tpl.categoryId,
    templateId: tpl.id,
    sizePreset: tpl.sizeLabel.includes('Square') ? 'square' : tpl.sizeLabel.includes('4 × 6') ? '4x6' : tpl.sizeLabel.includes('A5') ? 'a5' : '5x7',
    status: 'draft',
    isFavorite: false,
    cardData: buildCardDataFromTemplate(tpl, lang),
    createdAt: now,
    updatedAt: now,
  };
}

export function createDefaultCardProject(
  uid: string | null | undefined,
  lang: StudioLanguage
): InvitationProject {
  const starter = STARTER_TEMPLATES[0];
  return createCardProjectFromTemplate(uid, starter, lang);
}

export function buildDigitalDataFromTemplate(
  tpl: RichInvitationTemplate,
  lang: StudioLanguage
): DigitalInvitationData {
  const isBn = lang === 'bn';
  const defaultEventDate = new Date(Date.now() + 21 * 24 * 60 * 60 * 1000);
  const isoLocal = `${defaultEventDate.getFullYear()}-${String(defaultEventDate.getMonth() + 1).padStart(2, '0')}-${String(defaultEventDate.getDate()).padStart(2, '0')}T19:00`;

  const isDark = isDarkHex(tpl.previewBg);
  const layoutStyle =
    tpl.layout === 'crescent-islamic'
      ? 'crescent-islamic'
      : tpl.layout === 'alpona-bengali' || tpl.layout === 'royal-medallion'
      ? 'alpona-bengali'
      : tpl.layout === 'arch-floral'
      ? 'arch-floral'
      : tpl.layout === 'festive-confetti' || tpl.layout === 'scalloped-ticket'
      ? 'festive'
      : 'editorial';

  return {
    themeBg: tpl.previewBg,
    themeSurface: isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF',
    accentColor: tpl.accentColor,
    textColor: tpl.textColor,
    mutedColor: tpl.mutedColor,
    fontPairingId: tpl.fontPairingId,
    layoutStyle,
    animationStyle: 'royal-fade',
    envelopeEnabled: true,
    envelopeColor: isDark ? '#0F3D34' : '#E8DCC8',
    envelopeFlapColor: isDark ? '#0A2E27' : '#DDD0B8',
    envelopeAccent: tpl.accentColor,
    envelopeSealColor: isDark ? tpl.accentColor : '#9E2A47',
    envelopeSealText: '♥',
    envelopeTextColor: isDark ? '#FFF7E4' : '#3B2F22',
    envelopeMessage: isBn ? 'খামটি খুলতে সিলের উপর ট্যাপ করুন' : 'Tap the wax seal to open your invitation',
    eyebrow: isBn ? tpl.sampleEyebrowBn : tpl.sampleEyebrowEn,
    openingGreeting:
      tpl.layout === 'crescent-islamic'
        ? 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ'
        : isBn
        ? 'পরম করুণাময়ের নামে শুরু'
        : 'With blessings & gratitude',
    title: isBn ? tpl.sampleHeadlineBn : tpl.sampleHeadlineEn,
    subtitle: isBn
      ? 'সপরিবারে আপনার সদয় উপস্থিতি আমাদের আনন্দকে আরও পূর্ণ করবে'
      : 'Together with our families, we joyfully invite you to celebrate with us',
    eventDateIso: isoLocal,
    eventDateLabel: isBn ? tpl.sampleDateBn : tpl.sampleDateEn,
    venueName: isBn ? tpl.sampleVenueBn : tpl.sampleVenueEn,
    venueAddress: isBn ? 'গুলশান, ঢাকা-১২১২, বাংলাদেশ' : 'Gulshan, Dhaka 1212, Bangladesh',
    mapUrl: 'https://maps.google.com/?q=Dhaka,Bangladesh',
    story: isBn
      ? 'একটি সুন্দর সন্ধ্যা, প্রিয়জনদের ভালোবাসা আর স্মৃতিময় মুহূর্তের জন্য আমরা আপনাকে সাদর আমন্ত্রণ জানাচ্ছি।'
      : 'Join us for an unforgettable evening filled with warmth, blessings, music, and family togetherness.',
    hostLine: isBn ? 'আমন্ত্রণক্রমে: পরিবার ও স্বজনবৃন্দ' : 'Hosted with love by our Family',
    dressCode: isBn ? 'ঐতিহ্যবাহী / ফরমাল পোশাক' : 'Traditional / Formal Attire',
    giftNote: isBn
      ? 'আপনার উপস্থিতি ও দোয়াই আমাদের জন্য সবচেয়ে বড় উপহার।'
      : 'Your presence and heartfelt blessings are the greatest gift of all.',
    contactPhone: '+880 1700-000000',
    whatsappNumber: '',
    showCountdown: true,
    rsvpEnabled: true,
    schedule: isBn
      ? [
          { id: makeId('sch'), time: 'সন্ধ্যা ৬:৩০', title: 'অতিথি অভ্যর্থনা', note: 'ওয়েলকাম ড্রিঙ্ক ও শুভেচ্ছা বিনিময়' },
          { id: makeId('sch'), time: 'রাত ৮:০০', title: 'মূল অনুষ্ঠান ও ছবি তোলা', note: 'পরিবার ও বন্ধুদের সাথে' },
          { id: makeId('sch'), time: 'রাত ৯:০০', title: 'নৈশভোজ', note: 'ঐতিহ্যবাহী বাঙালি ভোজ' },
        ]
      : [
          { id: makeId('sch'), time: '6:30 PM', title: 'Guest Arrival', note: 'Welcome drinks & greetings' },
          { id: makeId('sch'), time: '8:00 PM', title: 'Main Ceremony', note: 'Portraits with family & friends' },
          { id: makeId('sch'), time: '9:00 PM', title: 'Dinner Reception', note: 'Traditional banquet dinner' },
        ],
  };
}

export function createDigitalProjectFromTemplate(
  uid: string | null | undefined,
  tpl: RichInvitationTemplate,
  lang: StudioLanguage
): InvitationProject {
  const now = new Date().toISOString();
  const digitalData = buildDigitalDataFromTemplate(tpl, lang);
  return {
    id: makeId('inv'),
    ownerUid: uid || 'guest',
    title: lang === 'bn' ? tpl.titleBn : tpl.titleEn,
    kind: 'digital',
    categoryId: tpl.categoryId,
    templateId: tpl.id,
    sizePreset: '5x7',
    status: 'draft',
    shareSlug: slugifyEventTitle(tpl.titleEn),
    isFavorite: false,
    eventDate: digitalData.eventDateIso,
    digitalData,
    createdAt: now,
    updatedAt: now,
  };
}

export function createDefaultDigitalProject(
  uid: string | null | undefined,
  lang: StudioLanguage
): InvitationProject {
  const digitalTpl = STARTER_TEMPLATES.find((t) => t.kind === 'digital') || STARTER_TEMPLATES[0];
  return createDigitalProjectFromTemplate(uid, digitalTpl, lang);
}
