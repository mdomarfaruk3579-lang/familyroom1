import { useEffect, useState, useMemo, useCallback, lazy, Suspense } from 'react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { Member } from '../types';
import MemberCard from '../components/MemberCard';
import { parseBirthday, getBirthdayWindowStatus } from '../utils/birthdayUtils';
import { useLanguage } from '../LanguageContext';

const BirthdayModal = lazy(() => import('../components/BirthdayModal'));
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, Link } from 'react-router-dom';
import { Cake, Search, X } from 'lucide-react';

import { defaultFamilyMembers } from '../data/defaultMembers';

export default function Home() {
  const navigate = useNavigate();
  const { t, lang } = useLanguage();
  const [members, setMembers] = useState<Member[]>(() => {
    try {
      const cached = localStorage.getItem('family_members_cache');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {}
    return defaultFamilyMembers;
  });
  const [activeParentId, setActiveParentId] = useState<string | null>(null);
  const [activeGrandchildId, setActiveGrandchildId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  
  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  
  // Birthday modal state
  const [showBirthdayModal, setShowBirthdayModal] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const q = query(collection(db, 'members'), orderBy('order', 'asc'));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        if (!isMounted) return;
        if (!snapshot.empty) {
          const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Member));
          try {
            const nextJson = JSON.stringify(data);
            const prevJson = localStorage.getItem('family_members_cache');
            if (nextJson !== prevJson) {
              setMembers(data);
              localStorage.setItem('family_members_cache', nextJson);
            }
          } catch {
            setMembers(data);
          }
        }
        setLoading(false);
      },
      (error) => {
        if (!isMounted) return;
        console.warn("Firestore Home onSnapshot Notice (quota/offline):", error);
        setLoading(false);
        if (error?.message?.includes('Quota') || error?.code === 'resource-exhausted') {
          window.dispatchEvent(new CustomEvent('firestore_quota_exceeded'));
        }
      }
    );
    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  const grandpas = useMemo(() => members.filter(m => m.type === 'grandpa'), [members]);
  const grandmas = useMemo(() => members.filter(m => m.type === 'grandma'), [members]);
  const sons = useMemo(() => members.filter(m => m.type === 'son'), [members]);
  const daughters = useMemo(() => members.filter(m => m.type === 'daughter'), [members]);
  const activeGrandchildren = useMemo(() => members.filter(m => m.type === 'grandchild' && m.parentId === activeParentId), [members, activeParentId]);

  // Compute upcoming/recent birthdays count in window (next 30 days & last 5 days)
  const upcomingCount = useMemo(() => {
    return members.filter(m => {
      const bday = parseBirthday(m.dob) || parseBirthday(m.birthYear);
      if (!bday) return false;
      const status = getBirthdayWindowStatus(bday.day, bday.month, bday.year, 'birthday');
      return status !== null;
    }).length;
  }, [members]);

  // Compute upcoming wedding anniversaries count in next 30 days
  const upcomingAnniversaryCount = useMemo(() => {
    const seenCouples = new Set<string>();
    let count = 0;
    members.forEach(m => {
      const spouse = members.find(other => other.id !== m.id && (other.id === m.spouseId || other.spouseId === m.id));
      const mDate = m.marriageDate || spouse?.marriageDate;
      if (!mDate) return;
      const key = [m.id, spouse?.id].filter(Boolean).sort().join('_');
      if (seenCouples.has(key)) return;
      seenCouples.add(key);
      const parsed = parseBirthday(mDate);
      if (!parsed) return;
      const status = getBirthdayWindowStatus(parsed.day, parsed.month, parsed.year, 'anniversary');
      if (status !== null) count++;
    });
    return count;
  }, [members]);

  const totalUpcomingEvents = upcomingCount + upcomingAnniversaryCount;

  // Filter search results across Bangla and English text (including English name)
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return members.filter(m => {
      const name = (m.name || '').toLowerCase();
      const nameEn = (m.nameEn || '').toLowerCase();
      const role = (m.role || '').toLowerCase();
      const bio = (m.bio || '').toLowerCase();
      const dob = (m.dob || '').toLowerCase();
      const birthYear = (m.birthYear || '').toLowerCase();
      return name.includes(q) || nameEn.includes(q) || role.includes(q) || bio.includes(q) || dob.includes(q) || birthYear.includes(q);
    });
  }, [members, searchQuery]);

  const handleParentClick = useCallback((id: string) => {
    setActiveParentId(prev => prev === id ? null : id);
    setActiveGrandchildId(null);
  }, []);

  const handleGrandchildClick = useCallback((id: string) => {
    setActiveGrandchildId(prev => prev === id ? null : id);
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#0E7C86]/20 border-t-[#0F223A]"></div>
      </div>
    );
  }

  const renderGreatChildren = (
    grandchildId: string, 
    parentPosition: 'left' | 'right' | 'middle' = 'middle'
  ) => {
    if (activeGrandchildId !== grandchildId) return null;
    
    const grandchildMember = members.find(m => m.id === grandchildId);
    const spouse = members.find(m => m.spouseId === grandchildId || (grandchildMember?.spouseId && m.id === grandchildMember.spouseId));
    
    const greatGrandchildren = members.filter(m => m.type === 'great-grandchild' && m.parentId === grandchildId);
    if (greatGrandchildren.length === 0 && !spouse) return null;

    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.97 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-col items-center overflow-visible w-full mt-2 relative z-30"
      >
        <div className="w-px h-6 tree-line-v"></div>
        
        {spouse && (
          <div className="flex flex-col items-center mb-2 z-10">
            <div className="glass-chip text-[#0F223A] px-3 py-0.5 rounded-full text-[9px] font-bold mb-2">
              {t('spouse')}
            </div>
            <MemberCard member={spouse} />
            {greatGrandchildren.length > 0 && <div className="w-px h-6 tree-line-v mt-2 -mb-6"></div>}
          </div>
        )}

        {greatGrandchildren.length > 0 && (
          <div 
            className="relative flex flex-col gap-8 w-max items-center transition-transform duration-300 [--card-half:1.9rem] sm:[--card-half:2.5rem] md:[--card-half:3rem]"
            style={{
              transform: parentPosition === 'left' && greatGrandchildren.length > 1
                ? 'translateX(calc(50% - var(--card-half)))'
                : parentPosition === 'right' && greatGrandchildren.length > 1
                ? 'translateX(calc(-50% + var(--card-half)))'
                : 'none',
              maxWidth: 'calc(100vw - 1.5rem)'
            }}
          >
            <div className="inline-flex gap-1 sm:gap-4 relative w-max pt-6">
              {greatGrandchildren.length > 1 && (
                <div className="absolute top-0 left-0 right-0 px-[1.9rem] sm:px-[2.5rem] md:px-[3rem] -z-10">
                  <div className="h-px tree-line-h w-full"></div>
                </div>
              )}
              
              {greatGrandchildren.map(ggc => {
                const greatGreatGrandchildren = members.filter(m => m.type === 'great-great-grandchild' && m.parentId === ggc.id);
                const ggcSpouse = members.find(m => m.spouseId === ggc.id || (ggc.spouseId && m.id === ggc.spouseId));
                
                return (
                  <div key={ggc.id} className="flex flex-col items-center relative">
                    <div className="w-px h-6 tree-line-v absolute -top-6 -z-10"></div>
                    <MemberCard member={ggc} />
                    
                    {(ggcSpouse || greatGreatGrandchildren.length > 0) && (
                      <div className="flex flex-col items-center mt-2 relative w-full z-10">
                        <div className="w-px h-6 tree-line-v"></div>
                        
                        {ggcSpouse && (
                          <div className="flex flex-col items-center mb-2 z-10">
                            <div className="glass-chip text-[#0F223A] px-3 py-0.5 rounded-full text-[9px] font-bold mb-2">
                              {t('spouse')}
                            </div>
                            <MemberCard member={ggcSpouse} />
                            {greatGreatGrandchildren.length > 0 && <div className="w-px h-6 tree-line-v mt-2 -mb-8"></div>}
                          </div>
                        )}

                        {greatGreatGrandchildren.length > 0 && (
                          <div className="flex gap-2 sm:gap-4 relative pt-6">
                            {greatGreatGrandchildren.length > 1 && (
                              <div className="absolute top-0 left-0 right-0 px-[1.5rem] sm:px-[2rem] -z-10">
                                <div className="h-px tree-line-h w-full"></div>
                              </div>
                            )}
                            {greatGreatGrandchildren.map(gggc => (
                              <div key={gggc.id} className="flex flex-col items-center relative">
                                <div className="w-px h-6 tree-line-v absolute -top-6 -z-10"></div>
                                <MemberCard member={gggc} />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </motion.div>
    );
  };

  const renderChildren = (parentId: string, parentType: string, parentName: string, index: number, total: number) => {
    const parentMember = members.find(m => m.id === parentId);
    const spouse = members.find(m => m.spouseId === parentId || (parentMember?.spouseId && m.id === parentMember.spouseId));
    
    if (activeParentId !== parentId || (activeGrandchildren.length === 0 && !spouse)) return null;
    
    let position: 'left' | 'right' | 'middle' = 'middle';
    if (total > 1) {
      if (index === 0) position = 'left';
      else if (index === total - 1) position = 'right';
    }

    const rows: Member[][] = [];
    const maxPerRow = 4;
    for (let i = 0; i < activeGrandchildren.length; i += maxPerRow) {
      rows.push(activeGrandchildren.slice(i, i + maxPerRow));
    }

    const isDaughter2 = parentType === 'daughter' && index === 1;

    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.97 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-col items-center overflow-visible w-full mt-2 relative z-30"
      >
        <div className="w-px h-6 tree-line-v"></div>
        
        {spouse && (
          <div className="flex flex-col items-center mb-2 z-10">
            <div className="glass-chip text-[#0F223A] px-3 py-0.5 rounded-full text-[9px] font-bold mb-2">
              {t('spouse')}
            </div>
            <MemberCard member={spouse} />
            {activeGrandchildren.length > 0 && <div className="w-px h-6 tree-line-v mt-2 -mb-8"></div>}
          </div>
        )}

        {activeGrandchildren.length > 0 && (
          <div 
            className="relative flex flex-col gap-8 w-max items-center transition-transform duration-300 [--card-half:1.9rem] sm:[--card-half:2.5rem] md:[--card-half:3rem] [--d2-shift:4.05rem] sm:[--d2-shift:6rem] md:[--d2-shift:7rem]"
            style={{
              transform: isDaughter2
                ? 'translateX(var(--d2-shift))'
                : position === 'left'
                ? 'translateX(calc(50% - var(--card-half)))'
                : position === 'right'
                ? 'translateX(calc(-50% + var(--card-half)))'
                : 'none',
              maxWidth: 'calc(100vw - 1.5rem)'
            }}
          >
            {rows.map((row, rowIndex) => (
              <div 
                key={rowIndex} 
                className={`inline-flex gap-1 sm:gap-4 relative w-max ${
                  rowIndex === 0 ? 'pt-6' : 'pt-4'
                }`}
              >
                {row.length > 1 && (
                  <div className="absolute top-0 left-0 right-0 px-[1.9rem] sm:px-[2.5rem] md:px-[3rem] -z-10">
                    <div className="h-px tree-line-h w-full"></div>
                  </div>
                )}
                
                {rowIndex < rows.length - 1 && (
                  <div className={`w-px tree-line-v absolute top-0 -z-20 ${
                    position === 'left' ? 'left-[1.9rem] sm:left-[2.5rem] md:left-[3rem]' :
                    position === 'right' ? 'right-[1.9rem] sm:right-[2.5rem] md:right-[3rem]' :
                    'left-1/2 -translate-x-1/2'
                  }`} style={{ height: 'calc(100% + 2rem)' }}></div>
                )}
                
                {row.map((gc, gcIndex) => {
                  const subPosition = isDaughter2 
                    ? (gcIndex >= 2 ? 'right' : gcIndex === 0 ? 'left' : 'middle')
                    : position;
                  return (
                    <div 
                      key={gc.id} 
                      className="flex flex-col items-center relative"
                    >
                      <div className="w-px h-6 tree-line-v absolute -top-6 -z-10"></div>
                      <MemberCard 
                        member={gc} 
                        isActive={activeGrandchildId === gc.id}
                        onClick={() => handleGrandchildClick(gc.id)}
                      />
                      {activeGrandchildId === gc.id && (
                        <motion.button
                          initial={{ opacity: 0, y: -6, scale: 0.92 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                          onClick={() => navigate(`/member/${gc.id}`)}
                          className="mt-2 text-[10px] glass-dark-btn text-amber-100 px-2.5 py-0.5 rounded-full cursor-pointer font-semibold"
                        >
                          {t('viewDetails')}
                        </motion.button>
                      )}
                      <AnimatePresence>
                        {renderGreatChildren(gc.id, subPosition)}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </motion.div>
    );
  };

  return (
    <div className="flex flex-col items-center w-full max-w-full pb-24 sm:pb-28 pt-2 sm:pt-4">
      {/* Top Banner: Frosted Glass Action Buttons + Editorial Title + Glass Search Bar */}
      <div className="text-center mb-8 sm:mb-10 w-full max-w-xl px-4 flex flex-col items-center">
        {/* 1. Top Action Buttons (Side-by-side on mobile, sleek frosted glass, calm motion) */}
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
          className="flex items-center justify-center flex-nowrap gap-2 sm:gap-3 mb-4 w-full max-w-full px-1"
        >
          {/* Left: সামনে যাদের জন্মদিন */}
          <motion.button
            data-tour="events"
            whileHover={{ scale: 1.03, y: -1.5 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => setShowBirthdayModal(true)}
            className="glass-dark-btn glass-shimmer glass-shimmer-dark inline-flex items-center gap-1.5 sm:gap-2 px-3 py-1.5 sm:px-4 sm:py-1.5 rounded-full text-amber-100 cursor-pointer select-none shrink-0 whitespace-nowrap"
          >
            <Cake className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span className="text-[10px] min-[360px]:text-[11px] sm:text-xs font-bold font-serif whitespace-nowrap">
              {upcomingAnniversaryCount > 0 ? 'জন্মদিন ও বিবাহবার্ষিকী' : 'সামনে যাদের জন্মদিন'}
            </span>
            {totalUpcomingEvents > 0 && (
              <span className="bg-amber-300/95 text-[#122626] text-[9px] sm:text-[10px] font-bold px-1.5 py-0.2 rounded-full font-mono tabular-nums shrink-0">
                {totalUpcomingEvents}
              </span>
            )}
          </motion.button>

          {/* Right: ফ্যামিলি গেম */}
          <motion.button
            data-tour="games"
            whileHover={{ scale: 1.03, y: -1.5 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => navigate('/games')}
            className="glass-dark-btn glass-shimmer glass-shimmer-dark inline-flex items-center gap-1.5 sm:gap-2 px-3 py-1.5 sm:px-4 sm:py-1.5 rounded-full text-amber-100 cursor-pointer select-none shrink-0 whitespace-nowrap"
          >
            <span className="text-xs sm:text-sm leading-none shrink-0">🎮</span>
            <span className="text-[10px] min-[360px]:text-[11px] sm:text-xs font-bold font-serif whitespace-nowrap">
              ফ্যামিলি গেম
            </span>
            <span className="bg-amber-300/95 text-[#122626] text-[9px] sm:text-[10px] font-bold px-1.5 py-0.2 rounded-full font-mono shrink-0">
              ৫টি গেম
            </span>
          </motion.button>
        </motion.div>

        {/* 2. Title: ফ্যামিলি চার্ট / Family Chart */}
        <Link to="/statistics" className="group inline-block">
          <motion.h1 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ scale: 1.02 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="text-4xl sm:text-6xl font-serif font-extrabold mb-1.5 tracking-tight cursor-pointer select-none"
          >
            <span className="text-transparent bg-clip-text bg-gradient-to-br from-[#0F223A] via-[#0E6E78] to-[#B56E4B]">
              {t('familyChart')}
            </span>
          </motion.h1>
        </Link>

        {/* Subtle decorative filigree hairline under title */}
        <div className="w-32 h-px bg-gradient-to-r from-transparent via-[#0E7C86]/70 to-transparent mb-3.5" />

        {/* 3. Frosted Glass Search Bar */}
        <div data-tour="search" className="w-full max-w-sm relative z-40">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-[#0E7C86] absolute left-4 pointer-events-none z-10" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className="glass-input w-full pl-10 pr-9 py-2.5 text-xs sm:text-sm rounded-full focus:outline-none text-[#0F223A] placeholder:text-slate-500 font-medium"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 p-1 text-slate-500 hover:text-[#0F223A] rounded-full hover:bg-white/60 transition cursor-pointer"
                title="Clear"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Glassy Quick Search Dropdown Results */}
          <AnimatePresence>
            {searchQuery.trim() && (
              <motion.div 
                initial={{ opacity: 0, y: 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.98 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                className="glass-panel absolute top-full mt-2.5 left-0 right-0 rounded-2xl p-2 z-50 max-h-64 overflow-y-auto text-left"
              >
                <div className="px-2.5 py-1 text-[10px] font-bold text-[#0F223A]/65 uppercase tracking-wider border-b border-[#0F223A]/10 mb-1">
                  {t('searchResults')} ({searchResults.length})
                </div>
                {searchResults.length === 0 ? (
                  <p className="text-xs text-slate-600 py-4 text-center">{t('noSearchResults')}</p>
                ) : (
                  <div className="flex flex-col gap-1">
                    {searchResults.map(m => (
                      <div
                        key={m.id}
                        onClick={() => {
                          navigate(`/member/${m.id}`);
                          setSearchQuery('');
                        }}
                        className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-white/80 cursor-pointer transition-all duration-200 border border-transparent hover:border-[#0E7C86]/25"
                      >
                        <div className="w-8 h-8 rounded-full overflow-hidden border border-[#0E7C86]/50 shrink-0 bg-[#E8F1F5]">
                          {m.photoUrl ? (
                            <img src={m.photoUrl} alt={m.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs font-bold text-[#0F223A]">
                              {m.name.slice(0, 1)}
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-[#0F223A] truncate">
                            {m.name}
                            {m.nameEn && <span className="text-slate-500 font-normal ml-1 font-sans">({m.nameEn})</span>}
                          </p>
                          <p className="text-[10px] text-[#0E7C86] truncate font-medium">
                            {m.role} {m.dob ? `• ${m.dob}` : ''}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="w-full max-w-screen-2xl mx-auto px-2 sm:px-6 flex flex-col items-center overflow-x-auto overflow-y-visible">
        {/* Top Level: Grandpa & Grandma */}
        <div className="flex gap-4 sm:gap-12 relative z-10">
          {grandpas.map(m => <MemberCard key={m.id} member={m} />)}
          {grandmas.map(m => <MemberCard key={m.id} member={m} />)}
        </div>

        {/* Connection Line */}
        <div className="flex flex-col items-center my-2 relative w-full">
          <div className="w-px h-6 tree-line-v"></div>
          <div className="glass-chip text-[#0F223A] px-5 py-1 rounded-full font-serif font-bold text-sm sm:text-base z-10">
            {t('sonAndDaughter')}
          </div>
          <div className="w-px h-6 tree-line-v"></div>
          <div className="w-[80%] md:w-[60%] h-px tree-line-h absolute bottom-0"></div>
        </div>

        {/* Middle Level: Sons */}
        <div data-tour="tree" className="w-full mt-2">
          <div className="flex items-center justify-center gap-4 mb-3">
            <div className="h-px tree-line-h flex-grow max-w-[120px]"></div>
            <h3 data-jessy-heading="true" className="text-center text-[#0F223A] font-serif font-bold text-2xl sm:text-3xl px-4">{t('sons')}</h3>
            <div className="h-px tree-line-h flex-grow max-w-[120px]"></div>
          </div>
          <div className="grid grid-cols-4 gap-1.5 sm:gap-6 px-1 sm:px-4 w-full max-w-5xl mx-auto justify-items-center">
            {sons.map((m, index) => (
              <div key={m.id} className="flex flex-col items-center w-full">
                <div className="w-px h-4 sm:h-6 tree-line-v mb-0"></div>
                <MemberCard 
                  member={m} 
                  isActive={activeParentId === m.id}
                  onClick={() => handleParentClick(m.id)}
                />
                {activeParentId === m.id && (
                  <motion.button
                    initial={{ opacity: 0, y: -6, scale: 0.92 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                    onClick={() => navigate(`/member/${m.id}`)}
                    className="mt-2 text-[10px] glass-dark-btn text-amber-100 px-2.5 py-0.5 rounded-full cursor-pointer font-semibold"
                  >
                    {t('viewDetails')}
                  </motion.button>
                )}
                <AnimatePresence>
                  {renderChildren(m.id, m.type, m.name, index, sons.length)}
                </AnimatePresence>
              </div>
            ))}
          </div>
        </div>

        {/* Middle Level: Daughters */}
        {daughters.length > 0 && (
          <div className="w-full mt-10">
            <div className="flex items-center justify-center gap-4 mb-4">
              <div className="h-px tree-line-h flex-grow max-w-[120px]"></div>
              <h3 data-jessy-heading="true" className="text-center text-[#0F223A] font-serif font-bold text-2xl sm:text-3xl px-4">{t('daughters')}</h3>
              <div className="h-px tree-line-h flex-grow max-w-[120px]"></div>
            </div>
            <div className="grid grid-cols-5 gap-1.5 sm:gap-6 px-1 sm:px-4 w-full max-w-5xl mx-auto justify-items-center">
              {daughters.map((m, index) => (
                <div key={m.id} className="flex flex-col items-center w-full">
                  <div className="w-px h-4 sm:h-6 tree-line-v mb-0"></div>
                  <MemberCard 
                    member={m} 
                    isActive={activeParentId === m.id}
                    onClick={() => handleParentClick(m.id)}
                  />
                  {activeParentId === m.id && (
                    <motion.button
                      initial={{ opacity: 0, y: -6, scale: 0.92 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                      onClick={() => navigate(`/member/${m.id}`)}
                      className="mt-2 text-[10px] glass-dark-btn text-amber-100 px-2.5 py-0.5 rounded-full cursor-pointer font-semibold"
                    >
                      {t('viewDetails')}
                    </motion.button>
                  )}
                  <AnimatePresence>
                    {renderChildren(m.id, m.type, m.name, index, daughters.length)}
                  </AnimatePresence>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Birthday Greetings & Celebration Modal (lazy-loaded only when opened) */}
      <AnimatePresence>
        {showBirthdayModal && (
          <Suspense fallback={null}>
            <BirthdayModal 
              members={members} 
              isOpen={showBirthdayModal} 
              onClose={() => setShowBirthdayModal(false)} 
            />
          </Suspense>
        )}
      </AnimatePresence>
    </div>
  );
}
