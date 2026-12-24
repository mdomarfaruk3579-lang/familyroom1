import { useEffect, useState, useMemo } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { Member } from '../types';
import { fetchMembersOnce, readMembersCache, writeMembersCache } from '../utils/membersCache';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, User, Baby, Heart, ArrowLeft, ChevronDown, ChevronUp, X, Globe, Crown, Award, Edit3, Check, Save, UserPlus, Trash2, Sparkles } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../LanguageContext';
import { useAuth } from '../AuthContext';
import { isProbashi, getCountryDisplay } from '../data/countries';

const UNMARRIED_ROLE_PRESETS = [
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

const isOmarFaruk = (m: Member): boolean => {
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

const getUnmarriedRank = (role: string): number => {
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

const getAvatarFallback = (m: Member) =>
  m.photoUrl ||
  `https://api.dicebear.com/9.x/${m.gender === 'female' ? 'lorelei' : 'micah'}/svg?seed=${encodeURIComponent(m.name || 'family')}&backgroundColor=e8f1f5`;

export default function Statistics() {
  const navigate = useNavigate();
  const { lang } = useLanguage();
  const { isAdmin } = useAuth();
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedFamilyId, setExpandedFamilyId] = useState<string | null>(null);
  const [selectedStatKey, setSelectedStatKey] = useState<string | null>(null);

  // Admin inline Edit Mode inside অবিবাহিত সংঘ modal
  const [editUnmarriedMode, setEditUnmarriedMode] = useState(false);
  const [draftRoles, setDraftRoles] = useState<Record<string, { role: string; order: string }>>({});
  const [savingMemberId, setSavingMemberId] = useState<string | null>(null);
  const [addMemberId, setAddMemberId] = useState('');
  const [addMemberRole, setAddMemberRole] = useState('সদস্য');
  const [modalNotice, setModalNotice] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    let active = true;
    const cached = readMembersCache();
    if (cached && cached.length > 0) {
      setMembers(cached);
      setLoading(false);
    }

    fetchMembersOnce({ maxDocs: 250 }).then((data) => {
      if (!active) return;
      if (data.length > 0) {
        setMembers(data);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const grandpas = useMemo(() => members.filter(m => m.type === 'head' || m.type === 'grandpa'), [members]);
  const grandmas = useMemo(() => members.filter(m => m.type === 'head' || m.type === 'grandma'), [members]);
  const sons = useMemo(() => members.filter(m => m.type === 'son'), [members]);
  const daughters = useMemo(() => members.filter(m => m.type === 'daughter'), [members]);
  const probashiMembers = useMemo(() => members.filter(m => isProbashi(m.currentlyLiveIn)), [members]);
  const deshiMembers = useMemo(() => members.filter(m => !isProbashi(m.currentlyLiveIn)), [members]);
  const grandchildren = useMemo(() => members.filter(m => m.type === 'grandchild'), [members]);

  const getFamilyMembers = useMemo(() => (rootId: string) => {
    const familyIds = new Set<string>();
    const queue = [rootId];

    while (queue.length > 0) {
      const currentId = queue.shift()!;
      if (familyIds.has(currentId)) continue;
      
      familyIds.add(currentId);
      const currentMember = members.find(m => m.id === currentId);
      
      const spouses = members.filter(m => m.spouseId === currentId || (currentMember?.spouseId && m.id === currentMember.spouseId));
      spouses.forEach(s => {
        if (!familyIds.has(s.id)) queue.push(s.id);
      });
      
      const children = members.filter(m => m.parentId === currentId || spouses.some(s => m.parentId === s.id));
      children.forEach(c => {
        if (!familyIds.has(c.id)) queue.push(c.id);
      });
    }
    
    return Array.from(familyIds)
      .map(id => members.find(m => m.id === id)!)
      .filter(Boolean)
      .sort((a, b) => {
        const typeOrder = { 'son': 1, 'daughter': 1, 'spouse': 2, 'grandchild': 3, 'great-grandchild': 4, 'great-great-grandchild': 5 };
        const orderA = typeOrder[a.type as keyof typeof typeOrder] || 99;
        const orderB = typeOrder[b.type as keyof typeof typeOrder] || 99;
        if (orderA !== orderB) return orderA - orderB;
        return (a.order || 0) - (b.order || 0);
      });
  }, [members]);

  // 1. ছেলেদের বউ (৪ ছেলের বউ)
  const sonsWives = useMemo(() => {
    return members.filter(m => {
      const isSpouseOfSon = sons.some(s => s.id === m.spouseId || s.spouseId === m.id);
      const hasSonSpouseRole = m.role && (m.role.includes('পুত্রবধূ') || m.role.includes('ছেলের বউ'));
      return isSpouseOfSon || hasSonSpouseRole;
    });
  }, [members, sons]);

  // 2. মেয়েদের জামাই (৫ মেয়ের জামাই)
  const daughtersHusbands = useMemo(() => {
    return members.filter(m => {
      const isSpouseOfDaughter = daughters.some(d => d.id === m.spouseId || d.spouseId === m.id);
      const hasDaughterSpouseRole = m.role && (m.role.includes('জামাই') || m.role.includes('মেয়ের জামাই'));
      return isSpouseOfDaughter || hasDaughterSpouseRole;
    });
  }, [members, daughters]);

  // 3. নাতি/নাত্নির বউ/জামাই
  const grandchildrenSpouses = useMemo(() => {
    return members.filter(m => {
      const isSpouseOfGrandchild = grandchildren.some(g => g.id === m.spouseId || g.spouseId === m.id);
      const hasGcSpouseRole = m.role && (m.role.includes('নাতির বউ') || m.role.includes('নাতনির জামাই') || m.role.includes('নাতি/নাত্নির'));
      return isSpouseOfGrandchild || hasGcSpouseRole;
    });
  }, [members, grandchildren]);

  // 4. আমাদের বংশ: ৪ ছেলেদের পরিবারের লোকজন (মেয়েদের না)
  const ourLineage = useMemo(() => {
    const familySet = new Set<string>();
    sons.forEach(son => {
      const branch = getFamilyMembers(son.id);
      branch.forEach(m => familySet.add(m.id));
    });
    return Array.from(familySet)
      .map(id => members.find(m => m.id === id)!)
      .filter(Boolean);
  }, [members, sons, getFamilyMembers]);

  // 5. ফুফুদের বংশ: মেয়েদের পরিবারের লোকজন
  const auntsLineage = useMemo(() => {
    const familySet = new Set<string>();
    daughters.forEach(daughter => {
      const branch = getFamilyMembers(daughter.id);
      branch.forEach(m => familySet.add(m.id));
    });
    return Array.from(familySet)
      .map(id => members.find(m => m.id === id)!)
      .filter(Boolean);
  }, [members, daughters, getFamilyMembers]);

  // 6. শিশু (৮ বছরের কম)
  const childrenMembers = useMemo(() => {
    return members.filter(m => Boolean(m.isChild) || m.childAgeCategory === '৮ বছরের কম');
  }, [members]);

  // 7. অবিবাহিত সংঘ (পদ অনুযায়ী সাজানো; ডিফল্ট সভাপতি মোঃ ওমর ফারুক)
  const unmarriedMembers = useMemo(() => {
    const rawList = members.filter(m => {
      const status = (m.maritalStatus || '').trim().toLowerCase();
      if (status) {
        return status.includes('অবিবাহিত') || status.includes('unmarried') || status.includes('single');
      }
      if (m.unmarriedRole && m.unmarriedRole.trim()) return true;
      if (isOmarFaruk(m)) return true;
      const hasSpouse = Boolean(m.spouseId) || members.some(o => o.spouseId === m.id);
      if (hasSpouse || m.marriageDate) return false;
      return m.type !== 'spouse' && m.type !== 'grandpa' && m.type !== 'grandma' && m.type !== 'head';
    });

    const hasExplicitPresident = rawList.some(m => {
      const r = (m.unmarriedRole || '').trim();
      return r.includes('সভাপতি') && !r.includes('সহ') && !r.includes('উপ');
    });

    return rawList
      .map(m => {
        let effectiveRole = (m.unmarriedRole || '').trim();
        if (!effectiveRole) {
          effectiveRole = !hasExplicitPresident && isOmarFaruk(m)
            ? 'সভাপতি, অবিবাহিত সংঘ'
            : 'সদস্য';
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
  }, [members]);

  const unmarriedIds = useMemo(() => new Set(unmarriedMembers.map(u => u.member.id)), [unmarriedMembers]);
  const nonUnmarriedMembers = useMemo(
    () => members.filter(m => !unmarriedIds.has(m.id)).sort((a, b) => (a.name || '').localeCompare(b.name || '')),
    [members, unmarriedIds]
  );

  const showNotice = (text: string, type: 'success' | 'error' = 'success') => {
    setModalNotice({ text, type });
    setTimeout(() => setModalNotice(null), 2800);
  };

  const syncLocalMembers = (updater: (prev: Member[]) => Member[]) => {
    setMembers(prev => {
      const next = updater(prev);
      writeMembersCache(next);
      return next;
    });
  };

  const handleSaveUnmarriedMember = async (member: Member) => {
    if (!isAdmin) return;
    const draft = draftRoles[member.id];
    const roleVal = (draft?.role ?? '').trim() || 'সদস্য';
    const parsedOrder = draft?.order?.trim() ? Number(draft.order.trim()) : null;
    const orderVal = parsedOrder !== null && !Number.isNaN(parsedOrder) ? parsedOrder : null;

    setSavingMemberId(member.id);
    try {
      await setDoc(
        doc(db, 'members', member.id),
        {
          maritalStatus: 'অবিবাহিত',
          unmarriedRole: roleVal,
          unmarriedOrder: orderVal,
        },
        { merge: true }
      );
      syncLocalMembers(prev =>
        prev.map(m =>
          m.id === member.id
            ? { ...m, maritalStatus: 'অবিবাহিত', unmarriedRole: roleVal, unmarriedOrder: orderVal ?? undefined }
            : m
        )
      );
      showNotice(`${member.name} এর পদ সংরক্ষিত হয়েছে`);
    } catch (err: any) {
      showNotice(err?.message || 'সংরক্ষণ ব্যর্থ হয়েছে', 'error');
    } finally {
      setSavingMemberId(null);
    }
  };

  const handleRemoveFromUnmarried = async (member: Member) => {
    if (!isAdmin) return;
    setSavingMemberId(member.id);
    try {
      await setDoc(
        doc(db, 'members', member.id),
        {
          maritalStatus: 'বিবাহিত',
          unmarriedRole: null,
          unmarriedOrder: null,
        },
        { merge: true }
      );
      syncLocalMembers(prev =>
        prev.map(m =>
          m.id === member.id
            ? { ...m, maritalStatus: 'বিবাহিত', unmarriedRole: undefined, unmarriedOrder: undefined }
            : m
        )
      );
      showNotice(`${member.name} কে তালিকা থেকে সরানো হয়েছে`);
    } catch (err: any) {
      showNotice(err?.message || 'আপডেট ব্যর্থ হয়েছে', 'error');
    } finally {
      setSavingMemberId(null);
    }
  };

  const handleAddToUnmarried = async () => {
    if (!isAdmin || !addMemberId) return;
    const target = members.find(m => m.id === addMemberId);
    if (!target) return;
    const roleVal = addMemberRole.trim() || 'সদস্য';
    const orderVal = roleVal.includes('সভাপতি') && !roleVal.includes('সহ') ? 1 : null;

    setSavingMemberId(addMemberId);
    try {
      await setDoc(
        doc(db, 'members', addMemberId),
        {
          maritalStatus: 'অবিবাহিত',
          unmarriedRole: roleVal,
          unmarriedOrder: orderVal,
        },
        { merge: true }
      );
      syncLocalMembers(prev =>
        prev.map(m =>
          m.id === addMemberId
            ? { ...m, maritalStatus: 'অবিবাহিত', unmarriedRole: roleVal, unmarriedOrder: orderVal ?? undefined }
            : m
        )
      );
      setAddMemberId('');
      setAddMemberRole('সদস্য');
      showNotice(`${target.name} কে অবিবাহিত সংঘে যোগ করা হয়েছে`);
    } catch (err: any) {
      showNotice(err?.message || 'যোগ করতে সমস্যা হয়েছে', 'error');
    } finally {
      setSavingMemberId(null);
    }
  };

  const toggleEditUnmarriedMode = () => {
    if (!isAdmin) return;
    if (!editUnmarriedMode) {
      const nextDrafts: Record<string, { role: string; order: string }> = {};
      unmarriedMembers.forEach(({ member, effectiveRole }) => {
        nextDrafts[member.id] = {
          role: effectiveRole,
          order: member.unmarriedOrder !== undefined && member.unmarriedOrder !== null ? String(member.unmarriedOrder) : '',
        };
      });
      setDraftRoles(nextDrafts);
    }
    setEditUnmarriedMode(prev => !prev);
  };

  const stats = useMemo(() => [
    { key: 'total', title: lang === 'bn' ? 'মোট সদস্য' : 'Total Members', count: members.length, icon: Users, color: 'text-[#1A5A96]', members: members, isProbashi: false },
    { key: 'unmarried', title: lang === 'bn' ? 'অবিবাহিত' : 'Unmarried', count: unmarriedMembers.length, icon: Crown, color: 'text-[#0E7C86]', members: unmarriedMembers.map(u => u.member), isProbashi: false, isUnmarried: true, subtitle: 'অবিবাহিত সংঘ' },
    { key: 'our', title: 'আমাদের বংশ', count: ourLineage.length, icon: Users, color: 'text-[#0F223A]', members: ourLineage, isProbashi: false, subtitle: '৪ ছেলের পরিবারবর্গ' },
    { key: 'aunts', title: 'ফুফুদের বংশ', count: auntsLineage.length, icon: Users, color: 'text-[#B55464]', members: auntsLineage, isProbashi: false, subtitle: 'মেয়েদের পরিবারবর্গ' },
    { key: 'sonsWives', title: 'ছেলেদের বউ', count: sonsWives.length, icon: Heart, color: 'text-[#B87344]', members: sonsWives, isProbashi: false, subtitle: '৪ ছেলের বউ' },
    { key: 'daughtersHusbands', title: 'মেয়েদের জামাই', count: daughtersHusbands.length, icon: Users, color: 'text-[#0E7C86]', members: daughtersHusbands, isProbashi: false, subtitle: '৫ মেয়ের জামাই' },
    { key: 'gcSpouses', title: 'নাতি/নাত্নির বউ/জামাই', count: grandchildrenSpouses.length, icon: Heart, color: 'text-[#845687]', members: grandchildrenSpouses, isProbashi: false },
    { key: 'children', title: 'শিশু', count: childrenMembers.length, icon: Baby, color: 'text-[#C88A5B]', members: childrenMembers, isProbashi: false, subtitle: '৮ বছরের কম' },
    { key: 'grandparents', title: lang === 'bn' ? 'দাদা-দাদি' : 'Grandparents', count: grandpas.length + grandmas.length, icon: User, color: 'text-[#314D8C]', members: [...grandpas, ...grandmas], isProbashi: false },
    { key: 'sons', title: lang === 'bn' ? 'ছেলে' : 'Sons', count: sons.length, icon: User, color: 'text-[#1E6BA8]', members: sons, isProbashi: false },
    { key: 'daughters', title: lang === 'bn' ? 'মেয়ে' : 'Daughters', count: daughters.length, icon: User, color: 'text-[#B35D82]', members: daughters, isProbashi: false },
    { key: 'probashi', title: lang === 'bn' ? 'প্রবাসী' : 'Living Abroad', count: probashiMembers.length, icon: Globe, color: 'text-[#0E7C86]', members: probashiMembers, isProbashi: true },
    { key: 'spouses', title: lang === 'bn' ? 'স্ত্রী/স্বামী' : 'Spouses', count: members.filter(m => m.type === 'spouse').length, icon: Heart, color: 'text-[#BD4F6C]', members: members.filter(m => m.type === 'spouse'), isProbashi: false },
    { key: 'gc', title: lang === 'bn' ? 'নাতি-নাতনি' : 'Grandchildren', count: members.filter(m => m.type === 'grandchild').length, icon: Baby, color: 'text-[#1C827A]', members: members.filter(m => m.type === 'grandchild'), isProbashi: false },
    { key: 'ggc', title: lang === 'bn' ? 'নাতি-নাতনির সন্তান' : 'Great-Grandchildren', count: members.filter(m => m.type === 'great-grandchild' || m.type === 'great-great-grandchild').length, icon: Baby, color: 'text-[#158391]', members: members.filter(m => m.type === 'great-grandchild' || m.type === 'great-great-grandchild'), isProbashi: false },
    { key: 'male', title: lang === 'bn' ? 'পুরুষ' : 'Male', count: members.filter(m => m.gender === 'male').length, icon: User, color: 'text-[#1A5D91]', members: members.filter(m => m.gender === 'male'), isProbashi: false },
    { key: 'female', title: lang === 'bn' ? 'মহিলা' : 'Female', count: members.filter(m => m.gender === 'female').length, icon: User, color: 'text-[#B65B7A]', members: members.filter(m => m.gender === 'female'), isProbashi: false }
  ], [members, grandpas, grandmas, sons, daughters, probashiMembers, sonsWives, daughtersHusbands, grandchildrenSpouses, ourLineage, auntsLineage, childrenMembers, unmarriedMembers, lang]);

  const selectedStatCategory = useMemo(
    () => stats.find(s => s.key === selectedStatKey) || null,
    [stats, selectedStatKey]
  );

  const rootFamilies = useMemo(() => {
    return members
      .filter(m => m.type === 'son' || m.type === 'daughter')
      .sort((a, b) => (a.order || 0) - (b.order || 0));
  }, [members]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#0E7C86]/20 border-t-[#0F223A]"></div>
      </div>
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-6xl mx-auto py-8 px-4"
    >
      <div className="flex items-center justify-between flex-wrap gap-3 mb-6">
        <Link to="/" className="inline-flex items-center gap-2 text-[#0F223A] hover:text-[#0E7C86] glass-chip px-3.5 py-1.5 rounded-full text-sm font-medium transition-colors">
          <ArrowLeft className="w-4 h-4" /> ফ্যামিলি ট্রিতে ফিরে যান
        </Link>
        <Link 
          to="/islamic" 
          className="glass-dark-btn glass-shimmer glass-shimmer-dark inline-flex items-center gap-2 px-4 py-1.5 sm:py-2 rounded-full text-[#F3DEC0] hover:scale-105 active:scale-95 transition-all text-xs sm:text-sm font-semibold group"
        >
          <span className="text-base group-hover:rotate-12 transition-transform">🌙</span>
          <span className="tracking-wide">ফ্যামিলি ইসলামিক</span>
        </Link>
      </div>

      <div className="text-center mb-12">
        <motion.h1 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-4xl sm:text-5xl font-serif font-bold bg-gradient-to-r from-[#0F223A] via-[#0E6E78] to-[#B56E4B] bg-clip-text text-transparent mb-4"
        >
          পরিবারের পরিসংখ্যান
        </motion.h1>
        <div className="w-24 h-1 bg-gradient-to-r from-[#0E7C86] via-[#C88A5B] to-[#9C6B98] mx-auto rounded-full"></div>
        <p className="mt-6 text-[#3E5168] max-w-2xl mx-auto text-lg">
          আমাদের ক্রমবর্ধমান পরিবারের একটি বিস্তারিত পরিসংখ্যান। দেখুন কীভাবে আমাদের পরিবার প্রজন্মের পর প্রজন্ম ধরে বিস্তৃত হয়েছে।
        </p>
      </div>

      {/* TOP SECTION: Family Accordions */}
      <div className="mb-16">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-serif font-bold text-[#0F223A] mb-3">পরিবার ভিত্তিক পরিসংখ্যান</h2>
          <div className="w-16 h-1 bg-gradient-to-r from-[#0E7C86] to-[#C88A5B] mx-auto rounded-full"></div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {rootFamilies.map((root, index) => {
            const familyMembers = getFamilyMembers(root.id);
            const isExpanded = expandedFamilyId === root.id;

            return (
              <motion.div 
                key={root.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="glass-panel rounded-2xl overflow-hidden"
              >
                <button 
                  onClick={() => setExpandedFamilyId(isExpanded ? null : root.id)}
                  className="w-full flex items-center justify-between p-5 text-left hover:bg-white/45 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-[#0E7C86]/45 ring-2 ring-[#E8C99B]/50 shrink-0">
                      {root.photoUrl ? (
                        <img src={root.photoUrl} alt={root.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <img src={getAvatarFallback(root)} alt="Avatar" className="w-full h-full object-cover p-1" />
                      )}
                    </div>
                    <div>
                      <h3 className="font-serif font-bold text-lg text-[#0F223A]">{root.name} এর পরিবার</h3>
                      <p className="text-sm text-[#0E7C86] font-medium">{familyMembers.length} জন সদস্য (তিনি সহ)</p>
                    </div>
                  </div>
                  {isExpanded ? <ChevronUp className="w-5 h-5 text-[#3E5168]" /> : <ChevronDown className="w-5 h-5 text-[#3E5168]" />}
                </button>

                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="border-t border-[#0F223A]/10"
                    >
                      <div className="p-4 bg-white/30">
                        <ul className="space-y-2">
                          {familyMembers.map((member) => (
                            <li key={member.id} className="flex items-center justify-between p-3 glass-card rounded-xl">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full overflow-hidden border border-[#0E7C86]/25 shrink-0">
                                  {member.photoUrl ? (
                                    <img src={member.photoUrl} alt={member.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                  ) : (
                                    <img src={getAvatarFallback(member)} alt="Avatar" className="w-full h-full object-cover p-0.5" />
                                  )}
                                </div>
                                <div>
                                  <p className="text-[#0F223A] font-bold text-sm leading-tight">{member.name}</p>
                                </div>
                              </div>
                              <span className="text-xs bg-[#0E7C86]/10 text-[#0F223A] border border-[#0E7C86]/20 px-2 py-1 rounded-md font-medium whitespace-nowrap">
                                {member.role}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* BOTTOM SECTION: Stat Boxes Grid */}
      <div className="mb-16">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-serif font-bold text-[#0F223A] mb-3">সদস্য বিন্যাস</h2>
          <div className="w-16 h-1 bg-gradient-to-r from-[#0E7C86] to-[#C88A5B] mx-auto rounded-full mb-8"></div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
          {stats.map((stat, idx) => {
            const Icon = stat.icon;
            const isSpecialUnmarried = Boolean(stat.isUnmarried);
            return (
              <motion.div
                key={stat.key}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04 }}
                onClick={() => {
                  setEditUnmarriedMode(false);
                  setSelectedStatKey(stat.key);
                }}
                className={`glass-card glass-shimmer p-6 rounded-3xl flex flex-col items-center justify-center cursor-pointer hover:-translate-y-1.5 relative ${
                  isSpecialUnmarried ? 'ring-1 ring-[#0E7C86]/35 shadow-[0_14px_34px_rgba(14,124,134,0.16)]' : ''
                }`}
              >
                {isSpecialUnmarried && (
                  <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-gradient-to-r from-[#0E7C86] to-[#C88A5B]" />
                )}
                <div className={`p-3 rounded-2xl mb-3 shadow-xs border ${
                  isSpecialUnmarried
                    ? 'bg-gradient-to-br from-[#0E7C86]/15 to-[#C88A5B]/20 border-[#0E7C86]/30'
                    : 'bg-white/70 border-white/85'
                } ${stat.color}`}>
                  <Icon className="w-8 h-8" />
                </div>
                <span className="text-3xl sm:text-4xl font-bold text-[#0F223A] mb-1 font-serif tabular-nums">{stat.count}</span>
                <span className="text-xs sm:text-sm text-[#3E5168] font-semibold text-center">{stat.title}</span>
                {stat.subtitle && (
                  <span className="text-[10px] text-[#0E7C86] font-semibold mt-0.5 text-center">{stat.subtitle}</span>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Stats Modal */}
      <AnimatePresence>
        {selectedStatCategory && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-[#071526]/72 z-50 flex items-center justify-center p-4"
            onClick={() => {
              setSelectedStatKey(null);
              setEditUnmarriedMode(false);
            }}
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0, y: 16 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className={`bg-[#F4F8FC]/98 rounded-3xl w-full ${selectedStatCategory.isUnmarried ? 'max-w-3xl' : 'max-w-2xl'} max-h-[88vh] overflow-hidden shadow-[0_28px_80px_rgba(7,21,38,0.42)] border border-white/85 flex flex-col`}
              onClick={e => e.stopPropagation()}
            >
              {/* Header */}
              <div className="bg-gradient-to-r from-[#0C1F38] via-[#133A52] to-[#0E5D68] p-5 sm:p-6 text-white flex justify-between items-center sticky top-0 z-10 border-b border-[#E8C99B]/25">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="bg-white/15 border border-[#E8C99B]/40 p-2.5 rounded-2xl shrink-0">
                    {selectedStatCategory.isUnmarried ? (
                      <Crown className="w-6 h-6 text-[#F0D3A5]" />
                    ) : (
                      <Users className="w-6 h-6 text-[#E8C99B]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-xl sm:text-2xl font-serif font-bold truncate">
                      {selectedStatCategory.isUnmarried ? 'অবিবাহিত সংঘ' : selectedStatCategory.title}
                    </h2>
                    <p className="text-[#D4E6F0] text-xs sm:text-sm opacity-90">
                      {selectedStatCategory.isUnmarried
                        ? `পদ অনুযায়ী তালিকা • মোট সদস্য: ${selectedStatCategory.count} জন`
                        : `মোট সদস্য: ${selectedStatCategory.count} জন`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {selectedStatCategory.isUnmarried && isAdmin && (
                    <button
                      type="button"
                      onClick={toggleEditUnmarriedMode}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border ${
                        editUnmarriedMode
                          ? 'bg-[#E8C99B] text-[#0F223A] border-[#F5E0BE] shadow-md'
                          : 'bg-white/12 hover:bg-white/22 text-white border-white/25'
                      }`}
                    >
                      {editUnmarriedMode ? <Check className="w-3.5 h-3.5" /> : <Edit3 className="w-3.5 h-3.5" />}
                      <span className="hidden sm:inline">{editUnmarriedMode ? 'সম্পাদনা শেষ' : 'পদ সম্পাদনা'}</span>
                    </button>
                  )}
                  <button 
                    type="button"
                    onClick={() => {
                      setSelectedStatKey(null);
                      setEditUnmarriedMode(false);
                    }}
                    className="bg-white/10 hover:bg-white/22 p-2 rounded-full transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Probashi Statistics Header Banner */}
              {(selectedStatCategory.isProbashi || selectedStatCategory.title === 'প্রবাসী') && (
                <div className="bg-gradient-to-r from-[#0F3D4A] via-[#133A52] to-[#0C1F38] p-4 sm:p-5 border-b border-[#0E7C86]/35 text-white">
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-[#0E7C86]/25 border border-[#5AD2DC]/40 flex items-center justify-center text-[#96EDF3] shrink-0">
                        <Globe className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-[10px] sm:text-[11px] uppercase tracking-wider text-[#96EDF3] font-semibold">পারিবারিক ভৌগোলিক বিস্তার</span>
                        <h4 className="text-sm sm:text-base font-bold text-white">
                          🇧🇩 বর্তমানে দেশে আছেন: <span className="text-[#F0D3A5] font-mono text-base sm:text-lg">{deshiMembers.length}</span> জন
                        </h4>
                      </div>
                    </div>
                    <div className="px-4 py-1.5 rounded-full bg-white/15 border border-white/25 text-xs sm:text-sm font-bold text-[#F0D3A5]">
                      ✈️ বর্তমানে প্রবাসে আছেন: <span className="font-mono text-base text-white">{probashiMembers.length}</span> জন
                    </div>
                  </div>
                </div>
              )}

              {/* Toast notice inside modal */}
              <AnimatePresence>
                {modalNotice && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className={`mx-5 mt-3 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-center border ${
                      modalNotice.type === 'error'
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-[#0E7C86]/12 text-[#0B5A62] border-[#0E7C86]/30'
                    }`}
                  >
                    {modalNotice.text}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Modal Body */}
              <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
                {selectedStatCategory.isUnmarried ? (
                  <>
                    {/* Admin Add Member Bar */}
                    {isAdmin && editUnmarriedMode && (
                      <div className="glass-panel rounded-2xl p-4 border border-[#0E7C86]/25 space-y-3">
                        <div className="flex items-center gap-2 text-sm font-bold text-[#0F223A]">
                          <UserPlus className="w-4 h-4 text-[#0E7C86]" />
                          <span>অবিবাহিত সংঘে সদস্য যোগ করুন</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                          <select
                            value={addMemberId}
                            onChange={e => setAddMemberId(e.target.value)}
                            className="sm:col-span-5 glass-input rounded-xl px-3 py-2 text-xs sm:text-sm text-[#0F223A] outline-none"
                          >
                            <option value="">-- সদস্য নির্বাচন করুন --</option>
                            {nonUnmarriedMembers.map(m => (
                              <option key={m.id} value={m.id}>
                                {m.name} ({m.role || m.type})
                              </option>
                            ))}
                          </select>
                          <select
                            value={addMemberRole}
                            onChange={e => setAddMemberRole(e.target.value)}
                            className="sm:col-span-4 glass-input rounded-xl px-3 py-2 text-xs sm:text-sm text-[#0F223A] outline-none"
                          >
                            {UNMARRIED_ROLE_PRESETS.map(r => (
                              <option key={r} value={r}>{r}</option>
                            ))}
                          </select>
                          <button
                            type="button"
                            disabled={!addMemberId || savingMemberId === addMemberId}
                            onClick={handleAddToUnmarried}
                            className="sm:col-span-3 glass-dark-btn text-white rounded-xl px-3 py-2 text-xs sm:text-sm font-bold disabled:opacity-45 cursor-pointer"
                          >
                            + যোগ করুন
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Edit Mode Inline List */}
                    {isAdmin && editUnmarriedMode ? (
                      <div className="space-y-2.5">
                        {unmarriedMembers.map(({ member, effectiveRole }) => {
                          const draft = draftRoles[member.id] ?? {
                            role: effectiveRole,
                            order: member.unmarriedOrder !== undefined ? String(member.unmarriedOrder) : '',
                          };
                          return (
                            <div
                              key={member.id}
                              className="glass-card p-3.5 rounded-2xl flex flex-col sm:flex-row sm:items-center gap-3 border border-white/85"
                            >
                              <div className="flex items-center gap-3 sm:w-48 shrink-0">
                                <img
                                  src={getAvatarFallback(member)}
                                  alt={member.name}
                                  className="w-11 h-11 rounded-full object-cover border-2 border-[#0E7C86]/40 shrink-0"
                                  referrerPolicy="no-referrer"
                                />
                                <div className="min-w-0">
                                  <p className="font-bold text-[#0F223A] text-sm truncate">{member.name}</p>
                                  <p className="text-[11px] text-[#0E7C86] truncate">{member.role || 'সদস্য'}</p>
                                </div>
                              </div>

                              <div className="flex-1 grid grid-cols-1 sm:grid-cols-12 gap-2">
                                <select
                                  value={UNMARRIED_ROLE_PRESETS.includes(draft.role) ? draft.role : '__custom__'}
                                  onChange={e => {
                                    const val = e.target.value;
                                    if (val !== '__custom__') {
                                      setDraftRoles(prev => ({
                                        ...prev,
                                        [member.id]: { ...draft, role: val },
                                      }));
                                    }
                                  }}
                                  className="sm:col-span-5 glass-input rounded-lg px-2 py-1.5 text-xs text-[#0F223A] outline-none"
                                >
                                  {UNMARRIED_ROLE_PRESETS.map(r => (
                                    <option key={r} value={r}>{r}</option>
                                  ))}
                                  <option value="__custom__">কাস্টম পদ লিখুন...</option>
                                </select>
                                <input
                                  type="text"
                                  value={draft.role}
                                  onChange={e =>
                                    setDraftRoles(prev => ({
                                      ...prev,
                                      [member.id]: { ...draft, role: e.target.value },
                                    }))
                                  }
                                  placeholder="পদের নাম (যেমন: সভাপতি, অবিবাহিত সংঘ)"
                                  className="sm:col-span-5 glass-input rounded-lg px-2.5 py-1.5 text-xs text-[#0F223A] outline-none"
                                />
                                <input
                                  type="number"
                                  min={1}
                                  value={draft.order}
                                  onChange={e =>
                                    setDraftRoles(prev => ({
                                      ...prev,
                                      [member.id]: { ...draft, order: e.target.value },
                                    }))
                                  }
                                  placeholder="ক্রম"
                                  title="একই পদের মধ্যে ক্রম নির্ধারণ করুন"
                                  className="sm:col-span-2 glass-input rounded-lg px-2 py-1.5 text-xs text-[#0F223A] outline-none text-center"
                                />
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0 justify-end">
                                <button
                                  type="button"
                                  disabled={savingMemberId === member.id}
                                  onClick={() => handleSaveUnmarriedMember(member)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0E7C86] hover:bg-[#0B636B] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                                >
                                  <Save className="w-3.5 h-3.5" /> সেভ
                                </button>
                                <button
                                  type="button"
                                  disabled={savingMemberId === member.id}
                                  onClick={() => handleRemoveFromUnmarried(member)}
                                  title="অবিবাহিত তালিকা থেকে সরান"
                                  className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition-colors cursor-pointer disabled:opacity-50"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : unmarriedMembers.length > 0 ? (
                      (() => {
                        const presidents = unmarriedMembers.filter(u => u.rank === 1);
                        const committee = unmarriedMembers.filter(u => u.rank > 1 && u.rank < 99);
                        const regularMembers = unmarriedMembers.filter(u => u.rank === 99);

                        return (
                          <div className="space-y-6">
                            {/* President Spotlight */}
                            {presidents.length > 0 && (
                              <div className="space-y-3">
                                {presidents.map(({ member, effectiveRole }) => (
                                  <motion.div
                                    key={member.id}
                                    initial={{ opacity: 0, y: 12 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    onClick={() => navigate(`/member/${member.id}`)}
                                    className="relative overflow-hidden rounded-3xl p-5 sm:p-6 cursor-pointer group bg-gradient-to-br from-[#0F2442] via-[#153B54] to-[#0E5D68] text-white border border-[#E8C99B]/45 shadow-[0_18px_48px_rgba(12,31,56,0.28)]"
                                  >
                                    <div className="glass-shimmer glass-shimmer-dark absolute inset-0 rounded-3xl pointer-events-none" />
                                    <div className="pointer-events-none absolute -top-12 -right-12 w-40 h-40 rounded-full" style={{ background: 'radial-gradient(circle, rgba(232,201,155,0.25) 0%, transparent 70%)' }} />
                                    <div className="pointer-events-none absolute -bottom-10 -left-10 w-36 h-36 rounded-full" style={{ background: 'radial-gradient(circle, rgba(76,212,222,0.22) 0%, transparent 70%)' }} />

                                    <div className="relative z-10 flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
                                      <div className="relative shrink-0">
                                        <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden border-[3px] border-[#F0D3A5] ring-4 ring-[#0E7C86]/45 shadow-[0_12px_30px_rgba(0,0,0,0.35)] group-hover:scale-105 transition-transform duration-300 bg-[#E8F1F5]">
                                          <img
                                            src={getAvatarFallback(member)}
                                            alt={member.name}
                                            className="w-full h-full object-cover"
                                            referrerPolicy="no-referrer"
                                          />
                                        </div>
                                        <div className="absolute -top-2 -right-1 w-9 h-9 rounded-full bg-gradient-to-br from-[#F5E0BE] via-[#C88A5B] to-[#9E5F33] flex items-center justify-center shadow-lg border-2 border-[#0F2442]">
                                          <Crown className="w-4.5 h-4.5 text-[#0F223A]" />
                                        </div>
                                      </div>

                                      <div className="flex-1 min-w-0">
                                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8C99B]/18 border border-[#E8C99B]/55 text-[#F5E0BE] text-[11px] sm:text-xs font-bold tracking-wide mb-2">
                                          <Sparkles className="w-3.5 h-3.5 text-[#F5E0BE]" />
                                          <span>{effectiveRole}</span>
                                        </div>
                                        <h3 className="text-2xl sm:text-3xl font-serif font-bold text-white leading-tight">
                                          {member.name}
                                        </h3>
                                        {member.nameEn && (
                                          <p className="text-xs sm:text-sm text-[#BFE3EB] italic mt-0.5">{member.nameEn}</p>
                                        )}
                                        <div className="mt-2.5 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                                          {member.role && (
                                            <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-white/12 border border-white/20 text-white/95 font-medium">
                                              {member.role}
                                            </span>
                                          )}
                                          {member.currentlyLiveIn && (
                                            <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#0E7C86]/35 border border-[#7AE0E8]/35 text-[#D5F8FA] font-medium">
                                              {getCountryDisplay(member.currentlyLiveIn).flag} {getCountryDisplay(member.currentlyLiveIn).name}
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  </motion.div>
                                ))}
                              </div>
                            )}

                            {/* Committee / Office Bearers */}
                            {committee.length > 0 && (
                              <div>
                                <div className="flex items-center gap-2 mb-3">
                                  <Award className="w-4 h-4 text-[#C88A5B]" />
                                  <h4 className="text-sm font-bold text-[#0F223A] tracking-wide">কার্যনির্বাহী কমিটি</h4>
                                  <div className="flex-1 h-px bg-gradient-to-r from-[#0E7C86]/35 to-transparent" />
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                  {committee.map(({ member, effectiveRole }) => (
                                    <div
                                      key={member.id}
                                      onClick={() => navigate(`/member/${member.id}`)}
                                      className="glass-card glass-shimmer p-4 rounded-2xl flex items-center gap-3.5 cursor-pointer hover:-translate-y-0.5 group border border-[#0E7C86]/25"
                                    >
                                      <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-[#C88A5B] ring-2 ring-[#0E7C86]/20 shrink-0">
                                        <img
                                          src={getAvatarFallback(member)}
                                          alt={member.name}
                                          className="w-full h-full object-cover"
                                          referrerPolicy="no-referrer"
                                        />
                                      </div>
                                      <div className="min-w-0 flex-1">
                                        <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-gradient-to-r from-[#0E7C86]/15 to-[#C88A5B]/20 text-[#0B5A62] border border-[#0E7C86]/25 mb-1">
                                          {effectiveRole}
                                        </span>
                                        <h5 className="font-bold text-[#0F223A] text-sm truncate">{member.name}</h5>
                                        {member.role && (
                                          <p className="text-[11px] text-[#3E5168] truncate">{member.role}</p>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Regular Members */}
                            {regularMembers.length > 0 && (
                              <div>
                                <div className="flex items-center gap-2 mb-3">
                                  <Users className="w-4 h-4 text-[#0E7C86]" />
                                  <h4 className="text-sm font-bold text-[#0F223A] tracking-wide">
                                    সদস্যবৃন্দ ({regularMembers.length} জন)
                                  </h4>
                                  <div className="flex-1 h-px bg-gradient-to-r from-[#0E7C86]/30 to-transparent" />
                                </div>
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                                  {regularMembers.map(({ member, effectiveRole }) => (
                                    <div
                                      key={member.id}
                                      onClick={() => navigate(`/member/${member.id}`)}
                                      className="glass-card glass-shimmer p-4 rounded-2xl flex flex-col items-center text-center cursor-pointer hover:-translate-y-1 group"
                                    >
                                      <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-[#0E7C86]/30 group-hover:border-[#C88A5B] transition-colors mb-2.5">
                                        <img
                                          src={getAvatarFallback(member)}
                                          alt={member.name}
                                          className="w-full h-full object-cover"
                                          referrerPolicy="no-referrer"
                                        />
                                      </div>
                                      <h3 className="font-bold text-[#0F223A] text-sm mb-1 leading-tight">{member.name}</h3>
                                      <span className="text-[10px] font-bold bg-[#0E7C86]/12 text-[#0B5E66] border border-[#0E7C86]/25 px-2.5 py-0.5 rounded-full mb-1">
                                        {effectiveRole}
                                      </span>
                                      {member.role && (
                                        <span className="text-[10px] text-[#4E6075]">{member.role}</span>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })()
                    ) : (
                      <div className="text-center py-10 text-[#3E5168]">
                        <User className="w-12 h-12 mx-auto mb-3 opacity-25" />
                        <p>অবিবাহিত সংঘে এখনো কোনো সদস্য নেই।</p>
                      </div>
                    )}
                  </>
                ) : selectedStatCategory.members.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {selectedStatCategory.members.map(m => {
                      const country = getCountryDisplay(m.currentlyLiveIn);
                      return (
                        <div 
                          key={m.id} 
                          onClick={() => navigate(`/member/${m.id}`)}
                          className="glass-card glass-shimmer p-4 rounded-2xl flex flex-col items-center text-center cursor-pointer hover:-translate-y-1 group"
                        >
                          <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-[#0E7C86]/25 group-hover:border-[#C88A5B] transition-colors mb-3">
                            <img 
                              src={getAvatarFallback(m)} 
                              alt={m.name} 
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          </div>
                          <h3 className="font-bold text-[#0F223A] text-sm mb-1">{m.name}</h3>
                          <div className="flex flex-col gap-1 items-center">
                            <span className="text-[10px] bg-[#0E7C86]/10 text-[#0F223A] border border-[#0E7C86]/18 px-2.5 py-0.5 rounded-full font-medium">
                              {m.role || (
                                m.type === 'head' || m.type === 'grandpa' || m.type === 'grandma' ? 'দাদা-দাদি' : 
                                m.type === 'son' ? 'ছেলে' : 
                                m.type === 'daughter' ? 'মেয়ে' : 
                                m.type === 'spouse' ? 'স্ত্রী/স্বামী' : 
                                m.type === 'grandchild' ? 'নাতি/নাতনি' : 'পরবর্তী প্রজন্ম'
                              )}
                            </span>
                            {m.currentlyLiveIn && (
                              <span className="text-[10px] bg-[#0E7C86]/10 text-[#0B5A62] border border-[#0E7C86]/25 px-2 py-0.5 rounded-full font-medium flex items-center gap-1">
                                <span>{country.flag}</span>
                                <span>{country.name}</span>
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-10 text-[#3E5168]">
                    <User className="w-12 h-12 mx-auto mb-3 opacity-25" />
                    <p>এই ক্যাটাগরিতে কোনো সদস্য নেই।</p>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
