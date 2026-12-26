import { Member } from '../types';

export const UNMARRIED_ROLE_PRESETS = [
  'সভাপতি, অবিবাহিত সংঘ',
  'সহ-সভাপতি, অবিবাহিত সংঘ',
  'সাধারণ সম্পাদক, অবিবাহিত সংঘ',
  'যুগ্ম সাধারণ সম্পাদক, অবিবাহিত সংঘ',
  'সাংগঠনিক সম্পাদক, অবিবাহিত সংঘ',
  'কোষাধ্যক্ষ, অবিবাহিত সংঘ',
  'প্রচার সম্পাদক, অবিবাহিত সংঘ',
  'দপ্তর সম্পাদক, অবিবাহিত সংঘ',
  'সদস্য',
];

export const isOmarFaruk = (m: Member): boolean => {
  const name = (m.name || '').toLowerCase();
  const nameEn = (m.nameEn || '').toLowerCase();
  const email = (m.email || '').toLowerCase();
  return (
    email === 'mdomarfaruk3579@gmail.com' ||
    nameEn.includes('omar faruk') ||
    nameEn.includes('md omar') ||
    name.includes('ওমর ফারুক')
  );
};

export const getUnmarriedRank = (role: string): number => {
  const r = role.trim().toLowerCase();
  if (!r || r === 'সদস্য' || r === 'member') return 99;
  if (r.includes('সভাপতি') && !r.includes('সহ') && !r.includes('উপ')) return 1;
  if (r.includes('সহ-সভাপতি') || r.includes('সহ সভাপতি') || r.includes('উপ-সভাপতি') || r.includes('vice')) return 2;
  if (r.includes('সাধারণ সম্পাদক') && !r.includes('যুগ্ম') && !r.includes('সহ')) return 3;
  if (r.includes('যুগ্ম') || r.includes('সহ-সম্পাদক') || r.includes('সহ সম্পাদক')) return 4;
  if (r.includes('সাংগঠনিক সম্পাদক')) return 5;
  if (r.includes('কোষাধ্যক্ষ')) return 6;
  if (r.includes('প্রচার সম্পাদক') || r.includes('দপ্তর সম্পাদক')) return 7;
  return 8;
};

export interface UnmarriedClubEntry {
  member: Member;
  effectiveRole: string;
  rank: number;
  customOrder: number;
}

export function getUnmarriedClubMembers(members: Member[]): UnmarriedClubEntry[] {
  const rawList = members.filter((m) => {
    const status = (m.maritalStatus || '').trim().toLowerCase();
    if (status) {
      return status.includes('অবিবাহিত') || status.includes('unmarried') || status.includes('single');
    }
    if (m.unmarriedRole && m.unmarriedRole.trim()) return true;
    if (isOmarFaruk(m)) return true;
    const hasSpouse = Boolean(m.spouseId) || members.some((o) => o.spouseId === m.id);
    if (hasSpouse || m.marriageDate) return false;
    return m.type !== 'spouse' && m.type !== 'grandpa' && m.type !== 'grandma' && m.type !== 'head';
  });

  const hasExplicitPresident = rawList.some((m) => {
    const r = (m.unmarriedRole || '').trim();
    return r.includes('সভাপতি') && !r.includes('সহ') && !r.includes('উপ');
  });

  return rawList
    .map((m) => {
      let effectiveRole = (m.unmarriedRole || '').trim();
      if (!effectiveRole) {
        effectiveRole =
          !hasExplicitPresident && isOmarFaruk(m) ? 'সভাপতি, অবিবাহিত সংঘ' : 'সদস্য';
      }
      return {
        member: m,
        effectiveRole,
        rank: getUnmarriedRank(effectiveRole),
        customOrder: typeof m.unmarriedOrder === 'number' ? m.unmarriedOrder : 999,
      };
    })
    .sort((a, b) => {
      if (a.rank !== b.rank) return a.rank - b.rank;
      if (a.customOrder !== b.customOrder) return a.customOrder - b.customOrder;
      return (a.member.order || 999) - (b.member.order || 999);
    });
}

export function getMemberUnmarriedClubRole(
  member: Member,
  allMembers: Member[]
): { effectiveRole: string; displayLabel: string; rank: number } | null {
  const list = getUnmarriedClubMembers(allMembers.length > 0 ? allMembers : [member]);
  const entry = list.find((item) => item.member.id === member.id);
  if (!entry) return null;

  const clean = entry.effectiveRole.trim();
  const displayLabel = clean.includes('অবিবাহিত সংঘ')
    ? clean
    : `${clean}, অবিবাহিত সংঘ`;

  return {
    effectiveRole: clean,
    displayLabel,
    rank: entry.rank,
  };
}
