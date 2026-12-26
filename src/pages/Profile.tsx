import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { Member } from '../types';
import { fetchMembersOnce, isQuotaError, notifyQuotaExceeded, readMembersCache, writeMembersCache } from '../utils/membersCache';
import { Calendar, Info, Image as ImageIcon, Edit, ArrowLeft, Heart, Plus, Cake, Phone, Mail, Globe, ChevronDown, ChevronUp, Clock, CheckCircle2, Crown, Award } from 'lucide-react';
import { useAuth } from '../AuthContext';
import { useLanguage } from '../LanguageContext';
import MemberCard from '../components/MemberCard';
import { motion } from 'framer-motion';
import { getCountryDisplay } from '../data/countries';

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

const getMemberUnmarriedClubRole = (
  member: Member,
  allMembers: Member[]
): { effectiveRole: string; displayLabel: string; rank: number } | null => {
  const list = allMembers.length > 0 ? allMembers : [member];
  const rawList = list.filter((m) => {
    const status = (m.maritalStatus || '').trim().toLowerCase();
    if (status) {
      return status.includes('অবিবাহিত') || status.includes('unmarried') || status.includes('single');
    }
    if (m.unmarriedRole && m.unmarriedRole.trim()) return true;
    if (isOmarFaruk(m)) return true;
    const hasSpouse = Boolean(m.spouseId) || list.some((o) => o.spouseId === m.id);
    if (hasSpouse || m.marriageDate) return false;
    return m.type !== 'spouse' && m.type !== 'grandpa' && m.type !== 'grandma' && m.type !== 'head';
  });

  if (!rawList.some((m) => m.id === member.id)) return null;

  const hasExplicitPresident = rawList.some((m) => {
    const r = (m.unmarriedRole || '').trim();
    return r.includes('সভাপতি') && !r.includes('সহ') && !r.includes('উপ');
  });

  let effectiveRole = (member.unmarriedRole || '').trim();
  if (!effectiveRole) {
    effectiveRole =
      !hasExplicitPresident && isOmarFaruk(member) ? 'সভাপতি, অবিবাহিত সংঘ' : 'সদস্য';
  }

  const displayLabel = effectiveRole.includes('অবিবাহিত সংঘ')
    ? effectiveRole
    : `${effectiveRole}, অবিবাহিত সংঘ`;

  return {
    effectiveRole,
    displayLabel,
    rank: getUnmarriedRank(effectiveRole),
  };
};

export default function Profile() {
  const { id } = useParams<{ id: string }>();
  const [member, setMember] = useState<Member | null>(null);
  const [spouse, setSpouse] = useState<Member | null>(null);
  const [father, setFather] = useState<Member | null>(null);
  const [mother, setMother] = useState<Member | null>(null);
  const [children, setChildren] = useState<Member[]>([]);
  const [allMembers, setAllMembers] = useState<Member[]>(() => readMembersCache() || []);
  const { isAdmin } = useAuth();
  const { t, lang, translateRole } = useLanguage();
  const [isBioExpanded, setIsBioExpanded] = useState(false);

  const toggleTimelineEnd = async () => {
    if (!isAdmin || !member) return;
    const nextValue = !member.timelineEnded;
    try {
      await updateDoc(doc(db, 'members', member.id), {
        timelineEnded: nextValue
      });
      const updatedMember = { ...member, timelineEnded: nextValue };
      setMember(updatedMember);
      const cached = readMembersCache();
      if (cached) {
        writeMembersCache(cached.map((m) => (m.id === member.id ? updatedMember : m)));
      }
    } catch (err) {
      if (isQuotaError(err)) notifyQuotaExceeded();
      console.error('Error toggling timeline end:', err);
    }
  };

  useEffect(() => {
    if (!id) return;

    // Helper to resolve relatives from a list of members
    const resolveRelatives = (current: Member, list: Member[]) => {
      // Spouse
      const spouseFound = list.find(m => m.spouseId === current.id || (current.spouseId && m.id === current.spouseId));
      setSpouse(spouseFound || null);

      // Children
      const kids = list.filter(m => m.parentId === current.id).sort((a, b) => a.order - b.order);
      setChildren(kids);

      // Father
      const fatherFound = list.find(m => 
        (current.fatherId && m.id === current.fatherId) ||
        (current.parentId && m.id === current.parentId && (m.gender === 'male' || m.type === 'son' || m.type === 'grandpa')) ||
        (current.fatherName && m.name === current.fatherName)
      );
      setFather(fatherFound || null);

      // Mother
      const motherFound = list.find(m => 
        (current.motherId && m.id === current.motherId) ||
        (current.motherName && m.name === current.motherName) ||
        (fatherFound && (m.spouseId === fatherFound.id || fatherFound.spouseId === m.id))
      );
      setMother(motherFound || null);
    };

    // Initial cache load for instant render
    const cached = readMembersCache();
    if (cached) {
      setAllMembers(cached);
      const found = cached.find(m => m.id === id);
      if (found) {
        setMember(found);
        resolveRelatives(found, cached);
      }
    }

    // Fetch once via shared TTL cache (avoids 4 nested real-time listeners leaking reads)
    let active = true;
    fetchMembersOnce({ maxDocs: 250 }).then((list) => {
      if (!active || list.length === 0) return;
      setAllMembers(list);
      const found = list.find(m => m.id === id);
      if (found) {
        setMember(found);
        resolveRelatives(found, list);
      }
    });

    return () => {
      active = false;
    };
  }, [id]);

  if (!member) {
    return (
      <div className="flex justify-center items-center h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#0E7C86]/20 border-t-[#0F223A]"></div>
      </div>
    );
  }

  const seed = encodeURIComponent(member.name || member.role || 'family');
  const avatarStyle = member.gender === 'female' ? 'lorelei' : 'micah';
  const avatarUrl = `https://api.dicebear.com/9.x/${avatarStyle}/svg?seed=${seed}&backgroundColor=EAE6DF`;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className="max-w-4xl mx-auto py-8 px-4"
    >
      <div className="flex items-center justify-between flex-wrap gap-3 mb-6">
        <Link to="/" className="inline-flex items-center gap-2 text-[#0F223A] hover:text-[#0E7C86] font-medium transition-colors cursor-pointer glass-chip px-3.5 py-1.5 rounded-full text-sm">
          <ArrowLeft className="w-4 h-4" /> {t('backToFamilyTree')}
        </Link>
        <Link 
          to="/islamic" 
          className="glass-dark-btn glass-shimmer glass-shimmer-dark inline-flex items-center gap-2 px-4 py-1.5 sm:py-2 rounded-full text-[#F3DEC0] hover:scale-105 active:scale-95 transition-all text-xs sm:text-sm font-semibold group cursor-pointer"
        >
          <span className="text-base group-hover:rotate-12 transition-transform">🌙</span>
          <span className="tracking-wide">ফ্যামিলি ইসলামিক</span>
        </Link>
      </div>

      <div className="glass-panel rounded-3xl p-6 sm:p-8 relative">
        {isAdmin && (
          <Link 
            to={`/admin?edit=${member.id}`}
            className="absolute top-6 right-6 flex items-center gap-1.5 bg-gradient-to-r from-[#E8C99B] to-[#D4A673] hover:brightness-105 text-[#0F223A] px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full transition-all shadow-xs text-xs sm:text-sm font-semibold cursor-pointer"
          >
            <Edit className="w-4 h-4" /> {t('editProfile')}
          </Link>
        )}

        <div className="flex flex-col md:flex-row gap-6 sm:gap-8 items-center md:items-start">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="w-36 h-36 sm:w-44 sm:h-44 rounded-full overflow-hidden border-4 border-white/85 ring-2 ring-[#0E7C86]/45 shadow-xl shrink-0 bg-[#E8F1F5]"
          >
            {member.photoUrl ? (
              <img src={member.photoUrl} alt={member.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover p-2" />
            )}
          </motion.div>
          
          <div className="flex-1 text-center md:text-left">
            <h1 className="text-3xl sm:text-4xl font-serif font-bold text-[#0F223A] mb-0.5">
              {member.name}
            </h1>
            {member.nameEn && (
              <p className="text-sm sm:text-base font-serif italic text-[#0E7C86] font-medium mb-3 tracking-wide">
                {member.nameEn}
              </p>
            )}
            <div className="inline-block px-3.5 py-1 bg-gradient-to-r from-[#0F2442] to-[#0E5D68] text-[#F3DEC0] rounded-full font-medium mb-4 tracking-wide text-xs sm:text-sm shadow-xs">
              {translateRole(member.role)}
            </div>
            
            {/* Dates & Location */}
            <div className="flex flex-col gap-1.5 mb-4 text-xs sm:text-sm text-stone-600 items-center md:items-start">
              {member.dob && (
                <div className="flex items-center gap-1.5 font-medium text-stone-900">
                  <Cake className="w-4 h-4 text-amber-600" />
                  <span>{t('dob')}: <strong className="font-mono text-amber-800">{member.dob}</strong></span>
                </div>
              )}

              {/* currently live in - directly below Date of Birth */}
              {(() => {
                const countryInfo = getCountryDisplay(member.currentlyLiveIn);
                return (
                  <div className="flex items-center gap-1.5 font-medium text-emerald-900 bg-emerald-50/80 border border-emerald-200/80 px-3 py-1 rounded-full text-xs w-fit">
                    <span className="text-sm">{countryInfo.flag}</span>
                    <span>currently live in - <strong>{countryInfo.name}</strong></span>
                  </div>
                );
              })()}

              {/* Child status */}
              {(member.isChild || member.childAgeCategory) && (
                <div className="flex items-center gap-1.5 font-medium text-amber-900 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full text-xs w-fit">
                  <span className="text-sm">👶</span>
                  <span>শিশু (<strong>{member.childAgeCategory || '৮ বছরের কম'}</strong>)</span>
                </div>
              )}

              {/* Marital Status & Marriage Date */}
              {member.maritalStatus && (
                <div className="flex items-center gap-1.5 font-medium text-stone-800 text-xs sm:text-sm">
                  <Heart className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                  <span>বৈবাহিক অবস্থা: <strong>{member.maritalStatus}</strong></span>
                </div>
              )}

              {(() => {
                const unmarriedClubInfo = getMemberUnmarriedClubRole(member, allMembers);
                if (!unmarriedClubInfo) return null;
                const isPresident = unmarriedClubInfo.rank === 1;
                return (
                  <div
                    className={`inline-flex items-center gap-1.5 font-bold px-3.5 py-1 rounded-full text-xs w-fit border shadow-2xs ${
                      isPresident
                        ? 'bg-gradient-to-r from-[#0F2442] via-[#153B54] to-[#0E5D68] text-[#F5E0BE] border-[#E8C99B]/60'
                        : 'text-[#0B5A62] bg-gradient-to-r from-[#0E7C86]/14 to-[#E8C99B]/30 border-[#0E7C86]/35'
                    }`}
                  >
                    {isPresident ? (
                      <Crown className="w-3.5 h-3.5 text-[#F5E0BE] shrink-0" />
                    ) : (
                      <Award className="w-3.5 h-3.5 text-[#0E7C86] shrink-0" />
                    )}
                    <span>{unmarriedClubInfo.displayLabel}</span>
                  </div>
                );
              })()}

              {member.marriageDate && (
                <div className="flex items-center gap-1.5 font-medium text-rose-900 bg-rose-50/80 border border-rose-200/80 px-3 py-1 rounded-full text-xs w-fit">
                  <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500 shrink-0" />
                  <span>বিবাহের তারিখ: <strong className="font-mono">{member.marriageDate}</strong></span>
                </div>
              )}

              {/* Parents: Father & Mother */}
              {(member.fatherName || member.motherName) && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-stone-700 pt-0.5">
                  {member.fatherName && (
                    <div className="flex items-center gap-1">
                      <span className="text-stone-400 font-medium">পিতা:</span>
                      <strong className="text-stone-800">{member.fatherName}</strong>
                    </div>
                  )}
                  {member.fatherName && member.motherName && <span className="text-stone-300">•</span>}
                  {member.motherName && (
                    <div className="flex items-center gap-1">
                      <span className="text-stone-400 font-medium">মাতা:</span>
                      <strong className="text-stone-800">{member.motherName}</strong>
                    </div>
                  )}
                </div>
              )}

              {(member.isDeceased || member.deathYear) && (
                <div className="flex items-center gap-1.5 text-stone-700 bg-stone-100 border border-stone-200/90 px-3 py-1 rounded-full text-xs w-fit">
                  <span className="font-semibold">{member.gender === 'female' ? 'মরহুমা' : 'মরহুম'}</span>
                  {member.deathYear ? <span>(মৃত্যু: {member.deathYear})</span> : <span>(ইন্তেকাল করেছেন)</span>}
                </div>
              )}
            </div>

            {/* Contact & Social Links */}
            {(member.phone || member.email || member.socialLinks?.facebook || member.socialLinks?.whatsapp || member.socialLinks?.instagram) && (
              <div className="flex flex-wrap items-center gap-2 mb-4 justify-center md:justify-start">
                {member.phone && (
                  <a
                    href={`tel:${member.phone}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs border border-emerald-200 hover:bg-emerald-100 transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="font-mono">{member.phone}</span>
                  </a>
                )}
                {member.email && (
                  <a
                    href={`mailto:${member.email}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-800 text-xs border border-blue-200 hover:bg-blue-100 transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5 text-blue-600" />
                    <span>{member.email}</span>
                  </a>
                )}
                {member.socialLinks?.facebook && (
                  <a
                    href={member.socialLinks.facebook.startsWith('http') ? member.socialLinks.facebook : `https://${member.socialLinks.facebook}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 rounded-full bg-stone-100 hover:bg-[#1877F2]/10 text-stone-700 hover:text-[#1877F2] transition-colors border border-stone-200"
                    title="Facebook"
                  >
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                    </svg>
                  </a>
                )}
                {member.socialLinks?.whatsapp && (
                  <a
                    href={member.socialLinks.whatsapp.startsWith('http') ? member.socialLinks.whatsapp : `https://wa.me/${member.socialLinks.whatsapp.replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 rounded-full bg-stone-100 hover:bg-[#25D366]/10 text-stone-700 hover:text-[#25D366] transition-colors border border-stone-200"
                    title="WhatsApp"
                  >
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M12.031 0C5.396 0 .016 5.38.016 12.015c0 2.118.552 4.187 1.6 6.012L0 24l6.166-1.618a11.97 11.97 0 0 0 5.865 1.528h.005c6.635 0 12.016-5.38 12.016-12.015C24.052 5.38 18.671 0 12.031 0zm-.005 21.99a9.96 9.96 0 0 1-5.078-1.385l-.364-.216-3.768.988 1.006-3.673-.238-.378a9.96 9.96 0 0 1-1.528-5.31c0-5.502 4.478-9.98 9.98-9.98 2.666 0 5.172 1.038 7.057 2.924a9.93 9.93 0 0 1 2.923 7.056c0 5.503-4.478 9.98-9.988 9.98z" />
                    </svg>
                  </a>
                )}
                {member.socialLinks?.instagram && (
                  <a
                    href={member.socialLinks.instagram.startsWith('http') ? member.socialLinks.instagram : `https://instagram.com/${member.socialLinks.instagram.replace('@', '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 rounded-full bg-stone-100 hover:bg-[#E1306C]/10 text-stone-700 hover:text-[#E1306C] transition-colors border border-stone-200"
                    title="Instagram"
                  >
                    <Globe className="w-4 h-4" />
                  </a>
                )}
              </div>
            )}
            
            {/* Bio with compact 'See more' toggle */}
            {member.bio && (
              <div className="glass-card p-4 rounded-2xl text-left">
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2 font-bold text-[#0F223A] text-xs sm:text-sm">
                    <Info className="w-4 h-4 text-amber-600" />
                    <span>{t('shortBio')}</span>
                  </div>
                  {member.bio.length > 120 && (
                    <button
                      type="button"
                      onClick={() => setIsBioExpanded(!isBioExpanded)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 hover:text-amber-900 bg-amber-100 hover:bg-amber-200/80 px-2.5 py-0.5 rounded-full transition-colors cursor-pointer"
                    >
                      <span>{isBioExpanded ? 'সংক্ষেপ করুন' : 'আরও দেখুন'}</span>
                      {isBioExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  )}
                </div>
                
                <div className="relative">
                  <div 
                    className={`text-stone-700 leading-relaxed text-xs sm:text-sm whitespace-pre-line transition-all duration-300 ${
                      !isBioExpanded && member.bio.length > 120 ? 'max-h-20 sm:max-h-24 overflow-hidden' : ''
                    }`}
                    dangerouslySetInnerHTML={{ __html: member.bio.replace(/\n/g, '<br/>') }}
                  />
                  {!isBioExpanded && member.bio.length > 120 && (
                    <div 
                      onClick={() => setIsBioExpanded(true)}
                      className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-stone-50 via-stone-50/80 to-transparent cursor-pointer flex items-end justify-center pb-0.5"
                    >
                      <span className="text-[10px] font-bold text-amber-800 bg-white/90 px-2 py-0.5 rounded-full shadow-2xs border border-amber-200">
                        আরও পড়তে ক্লিক করুন...
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Life Timeline Milestones with Start & End Points */}
        {member.timeline && member.timeline.length > 0 && (
          <div className="mt-8 pt-6 border-t border-stone-200">
            {/* Header with normal font & size matching other sections */}
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2 font-bold text-[#0F223A] text-xs sm:text-sm">
                <Calendar className="w-4 h-4 text-amber-600" />
                <span>{t('timelineTitle')}</span>
              </div>

              {/* Admin Quick Toggle for Timeline End */}
              {isAdmin && (
                <button
                  type="button"
                  onClick={toggleTimelineEnd}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer shadow-2xs ${
                    member.timelineEnded 
                      ? 'bg-amber-100 text-amber-900 border-amber-300 hover:bg-amber-200' 
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200 border-stone-300'
                  }`}
                  title="অ্যাডমিন হিসেবে টাইমলাইন সমাপ্তি চালু বা বন্ধ করুন"
                >
                  <CheckCircle2 className={`w-3 h-3 ${member.timelineEnded ? 'text-amber-800' : 'text-stone-400'}`} />
                  <span>টাইমলাইন সমাপ্তি: {member.timelineEnded ? 'অন (সমাপ্ত)' : 'অফ (চলমান)'}</span>
                </button>
              )}
            </div>

            <div className="relative pl-6 sm:pl-7 ml-3 sm:ml-4">
              {/* Connecting golden line that terminates strictly at the ending point dot */}
              <div 
                className="absolute left-0 top-2.5 w-0.5 bg-gradient-to-b from-amber-400 via-amber-500 to-amber-600"
                style={{
                  height: member.timelineEnded ? 'calc(100% - 14px)' : 'calc(100% - 24px)'
                }}
              />

              {/* 1. Timeline Start Point */}
              <div className="relative mb-3 -ml-[31px] sm:-ml-[35px] flex items-center gap-2 z-10">
                <div className="w-5 h-5 rounded-full bg-amber-500 border-2 border-white shadow-xs flex items-center justify-center shrink-0">
                  <div className="w-1.5 h-1.5 rounded-full bg-white"></div>
                </div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-amber-50 border border-amber-200/90 rounded-full text-[10px] sm:text-[11px] font-bold text-amber-900 shadow-2xs">
                  <span>যাত্রার সূচনা</span>
                  {member.dob && <span className="font-mono text-amber-700">({member.dob})</span>}
                </div>
              </div>

              {/* 2. Timeline Milestone Items (Compact & Unique Luxury UI) */}
              <div className="space-y-2.5 my-2.5">
                {member.timeline.map((item, i) => (
                  <div key={i} className="relative group">
                    {/* Compact Node Dot on the line */}
                    <div className="absolute -left-[29px] sm:-left-[33px] top-2.5 w-2.5 h-2.5 rounded-full bg-amber-500 border-2 border-white shadow-xs ring-2 ring-amber-200/60 group-hover:scale-125 transition-transform z-10" />
                    
                    {/* Compact Unique Milestone Card */}
                    <div className="glass-card glass-shimmer p-2.5 sm:p-3 rounded-xl">
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <div className="inline-flex items-center gap-1 text-[9px] sm:text-[10px] font-mono font-bold text-amber-900 bg-amber-100/80 px-1.5 py-0.2 rounded-md">
                          <Clock className="w-2.5 h-2.5 text-amber-700" />
                          <span>{item.dateOrYear}</span>
                        </div>
                      </div>
                      <h4 className="text-xs sm:text-[13px] font-bold text-stone-900 leading-snug">
                        {item.title}
                      </h4>
                      {item.description && (
                        <p className="text-[11px] text-stone-600 mt-0.5 leading-relaxed whitespace-pre-line">
                          {item.description}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* 3. Timeline Ending Point (Line stops strictly right here, no line underneath) */}
              {member.timelineEnded && (
                <div className="relative mt-3 -ml-[31px] sm:-ml-[35px] flex items-center gap-2 z-10">
                  <div className={`w-5 h-5 rounded-full border-2 border-white shadow-xs flex items-center justify-center shrink-0 ${
                    member.deathYear
                      ? 'bg-stone-800 text-white' 
                      : 'bg-amber-600 text-white'
                  }`}>
                    <div className="w-1.5 h-1.5 rounded-full bg-white"></div>
                  </div>
                  <div className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold shadow-2xs border ${
                    member.deathYear
                      ? 'bg-stone-100 text-stone-800 border-stone-300' 
                      : 'bg-amber-50 text-amber-900 border-amber-300'
                  }`}>
                    <CheckCircle2 className="w-3 h-3 text-amber-700" />
                    <span>{member.deathYear ? `জীবনাবসান (${member.deathYear})` : 'টাইমলাইন সমাপ্তি'}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Gallery */}
        {member.gallery && member.gallery.length > 0 && (
          <div className="mt-8 pt-6 border-t border-stone-200">
            <div className="flex items-center gap-2 font-serif font-bold text-lg text-[#0F223A] mb-4">
              <ImageIcon className="w-5 h-5 text-amber-600" />
              <span>{t('familyGallery')}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {member.gallery.map((url, idx) => (
                <div key={idx} className="aspect-square rounded-2xl overflow-hidden shadow-xs border border-stone-200">
                  <img src={url} alt={`Gallery ${idx}`} className="w-full h-full object-cover hover:scale-105 transition-transform duration-300" referrerPolicy="no-referrer" />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Immediate Family Section (নিকটাত্মীয়) */}
      <div className="mt-12">
        <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#0F223A] mb-6 flex items-center gap-2 border-b border-stone-200 pb-2">
          <Heart className="w-5 h-5 sm:w-6 sm:h-6 text-amber-600" /> 
          <span>{lang === 'bn' ? 'নিকটাত্মীয়' : 'Immediate Family'}</span>
        </h2>
        
        <div className="flex flex-wrap gap-6 sm:gap-8 justify-center md:justify-start">
          {/* 1. Father (পিতা) */}
          {(father || member.fatherName) && (
            <div className="flex flex-col items-center">
              <span className="text-xs sm:text-sm font-semibold text-stone-600 mb-2">পিতা (Father)</span>
              {father ? (
                <MemberCard member={father} />
              ) : (
                <div className="w-20 sm:w-24 p-3 rounded-2xl glass-card text-center flex flex-col items-center justify-center">
                  <div className="w-10 h-10 rounded-full bg-amber-200/80 flex items-center justify-center font-bold text-amber-900 mb-1 text-xs">
                    {member.fatherName?.slice(0, 1)}
                  </div>
                  <h4 className="text-[11px] font-bold text-stone-900 truncate max-w-full">{member.fatherName}</h4>
                  <span className="text-[9px] text-amber-800">পিতা</span>
                </div>
              )}
            </div>
          )}

          {/* 2. Mother (মাতা) */}
          {(mother || member.motherName) && (
            <div className="flex flex-col items-center">
              <span className="text-xs sm:text-sm font-semibold text-stone-600 mb-2">মাতা (Mother)</span>
              {mother ? (
                <MemberCard member={mother} />
              ) : (
                <div className="w-20 sm:w-24 p-3 rounded-2xl glass-card text-center flex flex-col items-center justify-center">
                  <div className="w-10 h-10 rounded-full bg-rose-200/80 flex items-center justify-center font-bold text-rose-900 mb-1 text-xs">
                    {member.motherName?.slice(0, 1)}
                  </div>
                  <h4 className="text-[11px] font-bold text-stone-900 truncate max-w-full">{member.motherName}</h4>
                  <span className="text-[9px] text-rose-800">মাতা</span>
                </div>
              )}
            </div>
          )}

          {/* 3. Spouse (স্বামী / স্ত্রী) */}
          <div className="flex flex-col items-center">
            <span className="text-xs sm:text-sm font-semibold text-stone-600 mb-2">{t('spouse')}</span>
            {spouse ? (
              <MemberCard member={spouse} />
            ) : isAdmin ? (
              <Link to={`/admin?addSpouseFor=${member.id}`} className="w-20 sm:w-24 h-24 sm:h-28 rounded-2xl border-2 border-dashed border-amber-400 flex flex-col items-center justify-center text-amber-700 hover:bg-stone-50 transition-colors">
                <Plus className="w-6 h-6 mb-1" />
                <span className="text-[10px] font-medium">{lang === 'bn' ? 'স্বামী/স্ত্রী যোগ করুন' : 'Add Spouse'}</span>
              </Link>
            ) : (
              <p className="text-stone-400 italic text-xs mt-4">{lang === 'bn' ? 'যোগ করা হয়নি' : 'Not added'}</p>
            )}
          </div>
          
          {/* 4. Children (সন্তানসন্ততি) */}
          <div className="flex flex-col items-center md:items-start w-full md:w-auto">
            <span className="text-xs sm:text-sm font-semibold text-stone-600 mb-2">{t('children')}</span>
            {children.length > 0 ? (
              <div className="flex flex-wrap gap-4">
                {children.map(child => (
                  <MemberCard key={child.id} member={child} />
                ))}
              </div>
            ) : (
              <p className="text-stone-400 italic text-xs mt-4">{t('noChildren')}</p>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
