import React, { useState, useRef, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Member } from '../types';
import { useLanguage } from '../LanguageContext';
import { X, Gift, Download, Upload, Share2, Check, Cake, User, AlertCircle, Heart, Mail } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { QRCodeSVG } from 'qrcode.react';

interface BirthdayModalProps {
  members: Member[];
  isOpen: boolean;
  onClose: () => void;
  initialSelectedMember?: Member | null;
  defaultTab?: 'birthdays' | 'anniversaries';
}

const bnToEnMap: Record<string, string> = {
  '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
  '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
};

const enToBnMap: Record<string, string> = {
  '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪',
  '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯',
};

export function toBengaliNumeral(num: number | string): string {
  return String(num).replace(/[0-9]/g, d => enToBnMap[d] || d);
}

export function toBengaliOrdinal(num: number): string {
  const bn = toBengaliNumeral(num);
  if (num === 1) return `${bn}ম`;
  if (num === 2) return `${bn}য়`;
  if (num === 3) return `${bn}য়`;
  if (num === 4) return `${bn}র্থ`;
  return `${bn}তম`;
}

const monthNamesMap: Record<string, number> = {
  'jan': 1, 'january': 1, 'জানুয়ারি': 1, 'জানুয়ারি': 1,
  'feb': 2, 'february': 2, 'ফেব্রুয়ারি': 2, 'ফেব্রুয়ারি': 2,
  'mar': 3, 'march': 3, 'মার্চ': 3,
  'apr': 4, 'april': 4, 'এপ্রিল': 4,
  'may': 5, 'মে': 5,
  'jun': 6, 'june': 6, 'জুন': 6,
  'jul': 7, 'july': 7, 'জুলাই': 7,
  'aug': 8, 'august': 8, 'আগস্ট': 8,
  'sep': 9, 'september': 9, 'সেপ্টেম্বর': 9,
  'oct': 10, 'october': 10, 'অক্টোবর': 10,
  'nov': 11, 'november': 11, 'নভেম্বর': 11,
  'dec': 12, 'december': 12, 'ডিসেম্বর': 12,
};

// Robust helper to parse DOB / Marriage Date
export function parseBirthday(dobStr?: string): { day: number; month: number; year?: number } | null {
  if (!dobStr || typeof dobStr !== 'string') return null;
  let str = dobStr.replace(/[০-৯]/g, d => bnToEnMap[d] || d).trim();
  str = str.replace(/[\u200B-\u200D\uFEFF]/g, '');

  const lowerStr = str.toLowerCase();
  for (const [mName, mNum] of Object.entries(monthNamesMap)) {
    if (lowerStr.includes(mName)) {
      const nums = str.match(/\d+/g);
      if (nums && nums.length >= 1) {
        const day = parseInt(nums[0], 10);
        const year = nums[1] ? parseInt(nums[1], 10) : undefined;
        if (day >= 1 && day <= 31) {
          return { day, month: mNum, year };
        }
      }
    }
  }

  // 1. Try YYYY-MM-DD or YYYY/MM/DD
  const ymdMatch = str.match(/(?:^|[^\d])(\d{4})\s*[\/\-\.]\s*(\d{1,2})\s*[\/\-\.]\s*(\d{1,2})(?:$|[^\d])/);
  if (ymdMatch) {
    const year = parseInt(ymdMatch[1], 10);
    const month = parseInt(ymdMatch[2], 10);
    const day = parseInt(ymdMatch[3], 10);
    if (day >= 1 && day <= 31 && month >= 1 && month <= 12) {
      return { day, month, year };
    }
  }

  // 2. Try DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY
  const dmyMatch = str.match(/(?:^|[^\d])(\d{1,2})\s*[\/\-\.]\s*(\d{1,2})(?:\s*[\/\-\.]\s*(\d{2,4}))?(?:$|[^\d])/);
  if (dmyMatch) {
    const day = parseInt(dmyMatch[1], 10);
    const month = parseInt(dmyMatch[2], 10);
    let year = dmyMatch[3] ? parseInt(dmyMatch[3], 10) : undefined;
    if (year && year < 100) year += 1900;
    if (day >= 1 && day <= 31 && month >= 1 && month <= 12) {
      return { day, month, year };
    }
  }

  return null;
}

export interface BirthdayStatus {
  day: number;
  month: number;
  year?: number;
  daysDiff: number; // -5 to 30
  isToday: boolean;
  isUpcoming: boolean;
  isPassed: boolean;
  statusText: string;
}

// Window check: within next 30 days (0 to 30) OR passed within last 5 days (-5 to -1)
export function getBirthdayWindowStatus(day: number, month: number, year?: number, eventType: 'birthday' | 'anniversary' = 'birthday'): BirthdayStatus | null {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const currentYear = now.getFullYear();

  const eventThisYear = new Date(currentYear, month - 1, day, 0, 0, 0, 0);
  const eventNextYear = new Date(currentYear + 1, month - 1, day, 0, 0, 0, 0);
  const eventLastYear = new Date(currentYear - 1, month - 1, day, 0, 0, 0, 0);

  const diffThis = Math.round((eventThisYear.getTime() - today.getTime()) / 86400000);
  const diffNext = Math.round((eventNextYear.getTime() - today.getTime()) / 86400000);
  const diffLast = Math.round((eventLastYear.getTime() - today.getTime()) / 86400000);

  let diff: number | null = null;
  if (diffThis >= -5 && diffThis <= 30) diff = diffThis;
  else if (diffNext >= -5 && diffNext <= 30) diff = diffNext;
  else if (diffLast >= -5 && diffLast <= 30) diff = diffLast;

  if (diff === null) return null;

  const isToday = diff === 0;
  const isPassed = diff < 0 && diff >= -5;
  const isUpcoming = diff > 0 && diff <= 30;

  const eventLabel = eventType === 'anniversary' ? 'বিবাহবার্ষিকী' : 'জন্মদিন';

  let statusText = '';
  if (isToday) {
    statusText = `আজকে ${eventLabel}! 🎉`;
  } else if (isPassed) {
    if (diff === -1) {
      statusText = `গতকাল ${eventLabel} ছিল`;
    } else {
      statusText = `${toBengaliNumeral(Math.abs(diff))} দিন আগে ${eventLabel} ছিল`;
    }
  } else {
    statusText = `আর ${toBengaliNumeral(diff)} দিন বাকি`;
  }

  return {
    day,
    month,
    year,
    daysDiff: diff,
    isToday,
    isPassed,
    isUpcoming,
    statusText,
  };
}

export interface CoupleAnniversary {
  coupleKey: string;
  primaryMember: Member;
  spouseMember?: Member;
  marriageDateStr: string;
  parsedDate: { day: number; month: number; year?: number };
  status: BirthdayStatus;
  yearsCount?: number;
  milestoneText: string;
}

export default function BirthdayModal({
  members,
  isOpen,
  onClose,
  initialSelectedMember,
  defaultTab = 'birthdays',
}: BirthdayModalProps) {
  const { t, translateRole } = useLanguage();
  const [activeTab, setActiveTab] = useState<'birthdays' | 'anniversaries'>(defaultTab);

  // Birthday selection & card state
  const navigate = useNavigate();
  const [selectedMember, setSelectedMember] = useState<Member | null>(initialSelectedMember || null);
  const [selectedCouple, setSelectedCouple] = useState<CoupleAnniversary | null>(null);

  const [customPhoto, setCustomPhoto] = useState<string | null>(null);
  const [senderName, setSenderName] = useState<string>('');
  const [downloading, setDownloading] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const cardRef = useRef<HTMLDivElement>(null);
  const anniversaryCardRef = useRef<HTMLDivElement>(null);

  // Compute all members with upcoming birthdays (next 30 days & last 5 days)
  const upcomingList = useMemo(() => {
    return members
      .map(m => {
        const bday = parseBirthday(m.dob) || parseBirthday(m.birthYear);
        if (!bday) return null;
        const status = getBirthdayWindowStatus(bday.day, bday.month, bday.year, 'birthday');
        if (!status) return null;
        return {
          member: m,
          bday,
          status,
        };
      })
      .filter((item): item is { 
        member: Member; 
        bday: { day: number; month: number; year?: number }; 
        status: BirthdayStatus 
      } => item !== null)
      .sort((a, b) => {
        if (a.status.isToday && !b.status.isToday) return -1;
        if (!a.status.isToday && b.status.isToday) return 1;
        if (a.status.isUpcoming && b.status.isUpcoming) {
          return a.status.daysDiff - b.status.daysDiff;
        }
        if (a.status.isUpcoming && a.status.daysDiff > 0 && b.status.isPassed) return -1;
        if (a.status.isPassed && b.status.isUpcoming && b.status.daysDiff > 0) return 1;
        return b.status.daysDiff - a.status.daysDiff;
      });
  }, [members]);

  // Compute upcoming wedding anniversaries (next 30 days & last 5 days)
  const upcomingAnniversaries = useMemo(() => {
    const seenCoupleKeys = new Set<string>();
    const list: CoupleAnniversary[] = [];
    const nowYear = new Date().getFullYear();

    members.forEach(m => {
      // Check if member or their spouse has marriageDate
      const spouse = members.find(
        other => other.id !== m.id && (other.id === m.spouseId || other.spouseId === m.id)
      );

      const marriageDateStr = m.marriageDate || spouse?.marriageDate;
      if (!marriageDateStr) return;

      const coupleKey = [m.id, spouse?.id].filter(Boolean).sort().join('_');
      if (seenCoupleKeys.has(coupleKey)) return;
      seenCoupleKeys.add(coupleKey);

      const parsed = parseBirthday(marriageDateStr);
      if (!parsed) return;

      const status = getBirthdayWindowStatus(parsed.day, parsed.month, parsed.year, 'anniversary');
      if (!status) return;

      const yearsCount = parsed.year ? Math.max(1, nowYear - parsed.year) : undefined;
      const milestoneText = yearsCount ? `${toBengaliOrdinal(yearsCount)} বিবাহবার্ষিকী` : 'শুভ বিবাহবার্ষিকী';

      // Designate husband and wife
      const isFemale = m.type === 'daughter' || m.type === 'grandma' || (m.role && m.role.includes('মেয়ে'));
      const primary = isFemale && spouse ? spouse : m;
      const second = primary.id === m.id ? spouse : m;

      list.push({
        coupleKey,
        primaryMember: primary,
        spouseMember: second,
        marriageDateStr,
        parsedDate: parsed,
        status,
        yearsCount,
        milestoneText,
      });
    });

    return list.sort((a, b) => {
      if (a.status.isToday && !b.status.isToday) return -1;
      if (!a.status.isToday && b.status.isToday) return 1;
      if (a.status.isUpcoming && b.status.isUpcoming) {
        return a.status.daysDiff - b.status.daysDiff;
      }
      return b.status.daysDiff - a.status.daysDiff;
    });
  }, [members]);

  // All couples in family for fallback when none in window
  const allFamilyCouples = useMemo(() => {
    const seen = new Set<string>();
    const list: CoupleAnniversary[] = [];
    const nowYear = new Date().getFullYear();

    members.forEach(m => {
      const spouse = members.find(
        other => other.id !== m.id && (other.id === m.spouseId || other.spouseId === m.id)
      );
      if (!spouse && !m.marriageDate && m.maritalStatus !== 'married') return;

      const coupleKey = [m.id, spouse?.id].filter(Boolean).sort().join('_');
      if (seen.has(coupleKey)) return;
      seen.add(coupleKey);

      const marriageDateStr = m.marriageDate || spouse?.marriageDate || '01/01/2015';
      const parsed = parseBirthday(marriageDateStr) || { day: 1, month: 1, year: 2015 };
      const status = getBirthdayWindowStatus(parsed.day, parsed.month, parsed.year, 'anniversary') || {
        day: parsed.day,
        month: parsed.month,
        year: parsed.year,
        daysDiff: 999,
        isToday: false,
        isUpcoming: false,
        isPassed: false,
        statusText: `${toBengaliNumeral(parsed.day)}/${toBengaliNumeral(parsed.month)} তারিখে`,
      };

      const yearsCount = parsed.year ? Math.max(1, nowYear - parsed.year) : undefined;
      const milestoneText = yearsCount ? `${toBengaliOrdinal(yearsCount)} বিবাহবার্ষিকী` : 'শুভ বিবাহবার্ষিকী';

      list.push({
        coupleKey,
        primaryMember: m,
        spouseMember: spouse,
        marriageDateStr: m.marriageDate || spouse?.marriageDate || 'তারিখ সংরক্ষিত নেই',
        parsedDate: parsed,
        status,
        yearsCount,
        milestoneText,
      });
    });

    return list;
  }, [members]);

  // Default selection
  useEffect(() => {
    if (!selectedMember && upcomingList.length > 0) {
      setSelectedMember(upcomingList[0].member);
    } else if (!selectedMember && members.length > 0) {
      setSelectedMember(members[0]);
    }
  }, [selectedMember, upcomingList, members]);

  useEffect(() => {
    if (!selectedCouple && upcomingAnniversaries.length > 0) {
      setSelectedCouple(upcomingAnniversaries[0]);
    } else if (!selectedCouple && allFamilyCouples.length > 0) {
      setSelectedCouple(allFamilyCouples[0]);
    }
  }, [selectedCouple, upcomingAnniversaries, allFamilyCouples]);

  const triggerConfetti = () => {
    const end = Date.now() + 1000;
    const colors = ['#D4AF37', '#1A3636', '#FFDF73', '#FFFFFF', '#2E7D61', '#E11D48'];

    (function frame() {
      confetti({
        particleCount: 6,
        angle: 60,
        spread: 55,
        origin: { x: 0, y: 0.7 },
        colors,
      });
      confetti({
        particleCount: 6,
        angle: 120,
        spread: 55,
        origin: { x: 1, y: 0.7 },
        colors,
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    })();
  };

  const handleSelectMember = (m: Member) => {
    setSelectedMember(m);
    setCustomPhoto(null);
    setDownloadSuccess(false);
    setDownloadError(null);
    triggerConfetti();
  };

  const handleSelectCouple = (c: CoupleAnniversary) => {
    setSelectedCouple(c);
    setCustomPhoto(null);
    setDownloadSuccess(false);
    setDownloadError(null);
    triggerConfetti();
  };

  const handleCustomPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setCustomPhoto(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Download card image
  const downloadCardImage = async () => {
    const targetRef = activeTab === 'birthdays' ? cardRef.current : anniversaryCardRef.current;
    if (!targetRef) return;

    setDownloading(true);
    setDownloadSuccess(false);
    setDownloadError(null);

    try {
      if (document.fonts) {
        await document.fonts.ready;
      }

      const htmlToImage = await import('html-to-image');
      const dataUrl = await htmlToImage.toPng(targetRef, {
        quality: 1,
        pixelRatio: 2,
        cacheBust: true,
        skipAutoScale: true,
      });

      const baseName = activeTab === 'birthdays' 
        ? (selectedMember?.name || 'birthday') 
        : `${selectedCouple?.primaryMember.name || 'couple'}-anniversary`;
      const cleanName = baseName.trim().replace(/[^a-zA-Z0-9\u0980-\u09FF]/g, '-') || 'card';
      const fileName = `${activeTab === 'birthdays' ? 'Birthday' : 'Anniversary'}-Card-${cleanName}.png`;

      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      setTimeout(() => {
        if (document.body.contains(link)) {
          document.body.removeChild(link);
        }
      }, 1000);

      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 4000);
    } catch (err: any) {
      console.error("Failed to download card image:", err);
      try {
        const htmlToImage = await import('html-to-image');
        const dataUrl = await htmlToImage.toPng(targetRef, {
          quality: 0.95,
          pixelRatio: 1.5,
          cacheBust: false,
        });

        const fileName = `${activeTab === 'birthdays' ? 'Birthday' : 'Anniversary'}-Card.png`;
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        setTimeout(() => {
          if (document.body.contains(link)) document.body.removeChild(link);
        }, 1000);

        setDownloadSuccess(true);
        setTimeout(() => setDownloadSuccess(false), 4000);
      } catch (fallbackErr: any) {
        setDownloadError("কার্ড ডাউনলোড করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।");
        setTimeout(() => setDownloadError(null), 4000);
      }
    } finally {
      setDownloading(false);
    }
  };

  const handleShare = async () => {
    if (activeTab === 'birthdays') {
      if (navigator.share && selectedMember) {
        try {
          await navigator.share({
            title: `${selectedMember.name} - শুভ জন্মদিন`,
            text: `পরিবারের পক্ষ থেকে ${selectedMember.name}-কে জন্মদিনের প্রাণঢালা শুভেচ্ছা ও ভালোবাসা! 🎉✨`,
            url: 'https://familyroom1.vercel.app/',
          });
        } catch {}
      } else {
        navigator.clipboard.writeText('https://familyroom1.vercel.app/');
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } else {
      const coupleNames = selectedCouple
        ? `${selectedCouple.primaryMember.name} ও ${selectedCouple.spouseMember?.name || 'স্ত্রী/স্বামী'}`
        : 'দম্পতি';
      if (navigator.share && selectedCouple) {
        try {
          await navigator.share({
            title: `${coupleNames} - শুভ বিবাহবার্ষিকী`,
            text: `পরিবারের পক্ষ থেকে ${coupleNames}-এর বৈবাহিক জীবনের অব্যাহত সুখ ও বরকত কামনা করছি! 💍❤️`,
            url: 'https://familyroom1.vercel.app/',
          });
        } catch {}
      } else {
        navigator.clipboard.writeText('https://familyroom1.vercel.app/');
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    }
  };

  if (!isOpen) return null;

  // Selected member's birthday status
  const selectedBday = selectedMember ? (parseBirthday(selectedMember.dob) || parseBirthday(selectedMember.birthYear)) : null;
  const selectedStatus = selectedBday ? getBirthdayWindowStatus(selectedBday.day, selectedBday.month, selectedBday.year, 'birthday') : null;

  return (
    <div 
      className="fixed inset-0 z-[9999] overflow-y-auto bg-black/78 flex justify-center items-start pt-14 sm:pt-16 pb-10 px-3 sm:px-6"
      onClick={onClose}
    >
      <motion.div 
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 16 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="relative bg-[#F4F8FC]/98 w-full max-w-4xl rounded-3xl shadow-[0_28px_80px_rgba(7,21,38,0.42)] border border-white/85 overflow-hidden flex flex-col my-auto max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Header with Tab Navigation */}
        <div className="sticky top-0 z-30 bg-gradient-to-r from-[#0C1F38] via-[#133A52] to-[#0E5D68] text-white px-4 sm:px-6 py-3 flex flex-col gap-2.5 border-b border-[#E8C99B]/30 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xl">{activeTab === 'birthdays' ? '🎂' : '💍'}</span>
              <h2 className="text-base sm:text-lg font-serif font-bold text-[#F3DEC0]">
                {activeTab === 'birthdays' ? 'সামনে যাদের জন্মদিন' : 'সামনে যাদের বিবাহবার্ষিকী'}
              </h2>
            </div>
            <button 
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-white/10 text-stone-300 hover:text-white transition cursor-pointer"
              title="বন্ধ করুন"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* 2 Primary Tabs: জন্মদিন vs বিবাহবার্ষিকী */}
          <div className="flex items-center gap-2 bg-stone-900/60 p-1 rounded-2xl border border-white/10 self-start">
            <button
              onClick={() => {
                setActiveTab('birthdays');
                setDownloadSuccess(false);
                setDownloadError(null);
              }}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === 'birthdays'
                  ? 'bg-gradient-to-r from-amber-400 to-amber-300 text-stone-950 shadow-sm'
                  : 'text-stone-300 hover:text-white'
              }`}
            >
              <span>🎂 জন্মদিন</span>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-black/20">
                {upcomingList.length}
              </span>
            </button>

            <button
              onClick={() => {
                setActiveTab('anniversaries');
                setDownloadSuccess(false);
                setDownloadError(null);
              }}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === 'anniversaries'
                  ? 'bg-gradient-to-r from-amber-400 to-amber-300 text-stone-950 shadow-sm'
                  : 'text-stone-300 hover:text-white'
              }`}
            >
              <span>💍 বিবাহবার্ষিকী</span>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-black/20">
                {upcomingAnniversaries.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                navigate('/invitations');
              }}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer text-[#F3DEC0] hover:bg-white/15 border border-[#E8C99B]/35"
              title="আমন্ত্রণ কার্ড স্টুডিও খুলুন"
            >
              <Mail className="w-3.5 h-3.5 text-[#E8C99B]" />
              <span>আমন্ত্রণ কার্ড</span>
            </button>
          </div>
        </div>

        {/* TAB 1: BIRTHDAYS VIEW */}
        {activeTab === 'birthdays' && (
          <div className="p-4 sm:p-6 overflow-y-auto flex-1 flex flex-col md:flex-row gap-6">
            {/* Left Column: Birthdays List */}
            <div className="w-full md:w-5/12 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-stone-800 uppercase tracking-wider">
                  জন্মদিন তালিকা ({upcomingList.length})
                </span>
                <span className="text-[10px] text-stone-500 font-medium">
                  (আগামী ৩০ দিন ও বিগত ৫ দিন)
                </span>
              </div>

              {upcomingList.length === 0 ? (
                <div className="p-6 rounded-2xl bg-white border border-stone-200 text-center text-stone-500 text-sm">
                  <Gift className="w-8 h-8 text-amber-500 mx-auto mb-2 opacity-50" />
                  <p className="font-medium text-stone-700">বর্তমানে কারো জন্মদিন আসন্ন বা সম্প্রতি শেষ হয়নি</p>
                  <p className="text-xs text-stone-400 mt-2">
                    যেকোনো সদস্যের জন্মদিনের শুভেচ্ছা কার্ড দেখতে নির্বাচন করুন:
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5 justify-center max-h-40 overflow-y-auto">
                    {members.slice(0, 10).map(m => (
                      <button
                        key={m.id}
                        onClick={() => handleSelectMember(m)}
                        className="px-2.5 py-1 text-xs rounded-full bg-stone-100 hover:bg-amber-100 text-stone-800 font-medium transition cursor-pointer"
                      >
                        {m.name}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-2 max-h-[55vh] overflow-y-auto pr-1">
                  {upcomingList.map(({ member: m, bday, status }) => {
                    const isSelected = selectedMember?.id === m.id;

                    return (
                      <div
                        key={m.id}
                        onClick={() => handleSelectMember(m)}
                        className={`p-3 rounded-2xl border cursor-pointer transition-all duration-300 flex items-center justify-between ${
                          isSelected 
                            ? 'glass-card-active text-white' 
                            : 'glass-card hover:bg-white/80 text-stone-800'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full overflow-hidden border border-amber-400/60 bg-stone-100 shrink-0">
                            {m.photoUrl ? (
                              <img src={m.photoUrl} alt={m.name} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center font-bold text-xs text-stone-700">
                                {m.name.slice(0, 1)}
                              </div>
                            )}
                          </div>
                          <div>
                            <h4 className="font-serif font-bold text-sm leading-tight">{m.name}</h4>
                            <p className={`text-[11px] ${isSelected ? 'text-amber-300' : 'text-stone-500'}`}>
                              {translateRole(m.role)} • {toBengaliNumeral(bday.day.toString().padStart(2, '0'))}/{toBengaliNumeral(bday.month.toString().padStart(2, '0'))}
                            </p>
                          </div>
                        </div>

                        <div className="text-right">
                          {status.isToday ? (
                            <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500 text-white animate-pulse shadow-xs">
                              আজকে জন্মদিন! 🎂
                            </span>
                          ) : status.isPassed ? (
                            <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-medium ${
                              isSelected ? 'bg-amber-500/30 text-amber-200' : 'bg-stone-100 text-stone-600'
                            }`}>
                              {status.statusText}
                            </span>
                          ) : (
                            <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                              isSelected ? 'bg-amber-400 text-stone-900 font-bold' : 'bg-stone-100 text-stone-700'
                            }`}>
                              {status.statusText}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right Column: Birthday Card Canvas */}
            <div className="w-full md:w-7/12 flex flex-col items-center">
              {selectedMember ? (
                <div className="flex flex-col items-center w-full">
                  {/* Luxury Editorial Birthday Poster Canvas (1:1 Print Quality) */}
                  <div 
                    ref={cardRef}
                    className="w-[320px] h-[320px] sm:w-[390px] sm:h-[390px] md:w-[410px] md:h-[410px] rounded-[28px] p-5 sm:p-6 shadow-[0_24px_60px_rgba(7,20,38,0.45)] relative flex flex-col justify-between overflow-hidden select-none text-center"
                    style={{
                      background: `
                        radial-gradient(circle at 50% 34%, rgba(232, 201, 155, 0.22) 0%, rgba(200, 138, 91, 0.08) 28%, transparent 58%),
                        radial-gradient(circle at 15% 88%, rgba(14, 124, 134, 0.36) 0%, transparent 50%),
                        radial-gradient(circle at 86% 12%, rgba(92, 198, 210, 0.16) 0%, transparent 45%),
                        linear-gradient(155deg, #061224 0%, #0C2544 45%, #0D394A 78%, #07192B 100%)
                      `,
                      border: '1.5px solid rgba(232, 201, 155, 0.5)',
                    }}
                  >
                    {/* Fine Sunburst / Architectural Halo SVG Behind Portrait */}
                    <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-25" viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice">
                      <g stroke="#E8C99B" strokeWidth="0.6" strokeOpacity="0.45" fill="none">
                        <circle cx="200" cy="176" r="76" strokeDasharray="3 5" />
                        <circle cx="200" cy="176" r="108" strokeOpacity="0.25" />
                        <circle cx="200" cy="176" r="142" strokeOpacity="0.14" strokeDasharray="2 7" />
                        {Array.from({ length: 16 }).map((_, i) => {
                          const angle = (i * 22.5 * Math.PI) / 180;
                          const x1 = 200 + Math.cos(angle) * 80;
                          const y1 = 176 + Math.sin(angle) * 80;
                          const x2 = 200 + Math.cos(angle) * (i % 2 === 0 ? 132 : 104);
                          const y2 = 176 + Math.sin(angle) * (i % 2 === 0 ? 132 : 104);
                          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} strokeOpacity={i % 2 === 0 ? '0.4' : '0.2'} />;
                        })}
                      </g>
                    </svg>

                    {/* Double Gallery Heirloom Frame */}
                    <div className="absolute inset-[10px] rounded-[20px] pointer-events-none" style={{ border: '1px solid rgba(232, 201, 155, 0.42)' }} />
                    <div className="absolute inset-[16px] rounded-[15px] pointer-events-none" style={{ border: '1px dashed rgba(116, 208, 218, 0.28)' }} />

                    {/* Bespoke Vector Corner Filigrees */}
                    {[
                      'top-[10px] left-[10px]',
                      'top-[10px] right-[10px] scale-x-[-1]',
                      'bottom-[10px] left-[10px] scale-y-[-1]',
                      'bottom-[10px] right-[10px] scale-[-1]',
                    ].map((pos, idx) => (
                      <svg key={idx} className={`absolute w-8 h-8 pointer-events-none ${pos}`} viewBox="0 0 36 36" fill="none">
                        <path d="M2 24 C2 10, 10 2, 24 2" stroke="#E8C99B" strokeWidth="1.2" strokeOpacity="0.85" />
                        <path d="M6 18 C6 11, 11 6, 18 6" stroke="#78D4DE" strokeWidth="0.9" strokeOpacity="0.6" />
                        <polygon points="8,4 11,7 8,10 5,7" fill="#E8C99B" fillOpacity="0.85" />
                      </svg>
                    ))}

                    {/* Top Masthead Bar */}
                    <div className="relative z-20 flex items-start justify-between w-full px-2 pt-0.5">
                      <div className="text-left">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <span className="inline-block w-4 h-[1px] bg-[#E8C99B]" />
                          <span className="text-[7.5px] sm:text-[8.5px] font-semibold tracking-[0.26em] uppercase text-[#9ADCE3]">
                            Celebrating Life
                          </span>
                        </div>
                        <h4
                          className="font-serif font-bold text-[11px] sm:text-[13px] tracking-[0.16em] uppercase leading-tight text-[#F5E0BE]"
                          style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                        >
                          Birthday Edition
                        </h4>
                        <p className="text-[7px] sm:text-[8px] text-[#B8D7E4]/75 font-mono tracking-wider mt-0.5">
                          familyroom1.vercel.app
                        </p>
                      </div>

                      <div className="bg-white p-[4px] rounded-xl shadow-lg border border-[#E8C99B]/80 shrink-0">
                        <QRCodeSVG 
                          value="https://familyroom1.vercel.app/" 
                          size={32} 
                          level="H"
                          fgColor="#0C2544"
                          bgColor="#FFFFFF"
                        />
                      </div>
                    </div>

                    {/* Centerpiece: Sculpted Portrait Medallion + Typography */}
                    <div className="relative z-10 flex flex-col items-center justify-center my-auto px-3">
                      <div className="relative mb-2.5">
                        {/* Outer Metallic Gold Bezel */}
                        <div
                          className="w-[96px] h-[96px] sm:w-[116px] sm:h-[116px] rounded-full p-[3px] shadow-[0_14px_34px_rgba(0,0,0,0.45)]"
                          style={{
                            background: 'linear-gradient(135deg, #F8E8C8 0%, #C88A5B 38%, #63CED8 72%, #F3DEC0 100%)',
                          }}
                        >
                          <div className="w-full h-full rounded-full overflow-hidden border-[3px] border-[#0A203A] bg-[#0D2B45] flex items-center justify-center">
                            {(customPhoto || selectedMember.photoUrl) ? (
                              <img 
                                src={customPhoto || selectedMember.photoUrl} 
                                alt={selectedMember.name} 
                                crossOrigin="anonymous"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full bg-gradient-to-br from-[#123859] to-[#0B4A54] flex items-center justify-center text-3xl font-serif font-bold text-[#F5E0BE]">
                                {selectedMember.name.slice(0, 1)}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Floating Date Ribbon Below Portrait */}
                        {selectedBday && (
                          <div
                            className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap px-2.5 py-[2px] rounded-full text-[8px] sm:text-[9px] font-bold tracking-wide shadow-md"
                            style={{
                              background: 'linear-gradient(90deg, #F3DEC0 0%, #D9A66E 50%, #F3DEC0 100%)',
                              color: '#091A30',
                              border: '1px solid #091A30',
                            }}
                          >
                            {selectedStatus?.isToday
                              ? 'TODAY • বিশেষ দিন'
                              : `${toBengaliNumeral(selectedBday.day.toString().padStart(2, '0'))}/${toBengaliNumeral(selectedBday.month.toString().padStart(2, '0'))}`}
                          </div>
                        )}
                      </div>

                      <h3
                        className="text-[24px] sm:text-[31px] font-bold leading-none tracking-wide mt-2"
                        style={{
                          fontFamily: "'Playfair Display', Georgia, serif",
                          color: '#F6E1BF',
                          textShadow: '0 2px 12px rgba(232, 201, 155, 0.25)',
                        }}
                      >
                        {selectedStatus?.isPassed ? 'শুভ জন্মদিন' : 'Happy Birthday'}
                      </h3>

                      <div className="flex items-center justify-center gap-2 w-44 my-1.5">
                        <span className="flex-1 h-[1px]" style={{ background: 'linear-gradient(90deg, transparent, #E8C99B)' }} />
                        <span className="text-[9px] text-[#78D4DE]">◆</span>
                        <span className="flex-1 h-[1px]" style={{ background: 'linear-gradient(90deg, #E8C99B, transparent)' }} />
                      </div>

                      <h4 className="text-[15px] sm:text-[18px] font-serif font-bold text-white tracking-wide leading-snug">
                        {selectedMember.name}
                      </h4>
                      {selectedMember.nameEn && (
                        <p className="text-[8.5px] sm:text-[9.5px] uppercase tracking-[0.18em] text-[#9ADCE3] mt-0.5">
                          {selectedMember.nameEn}
                        </p>
                      )}

                      <p
                        className="text-[9.5px] sm:text-[10.5px] text-[#DCEBF2]/90 italic mt-2 max-w-[270px] sm:max-w-[300px] leading-relaxed px-2"
                        style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                      >
                        {selectedStatus?.isPassed
                          ? '“দেরিতে হলেও পরিবারের পক্ষ থেকে জন্মদিনের প্রাণঢালা শুভেচ্ছা, সুস্বাস্থ্য ও দীর্ঘায়ু কামনা করছি।”'
                          : '“Wishing you a year illuminated by good health, quiet grace, abundant joy, and lasting peace.”'}
                      </p>
                    </div>

                    {/* Footer Signature Band */}
                    <div className="relative z-10 px-3 pb-0.5 flex flex-col items-center">
                      <div className="w-28 h-[1px] mb-1.5" style={{ background: 'linear-gradient(90deg, transparent, rgba(232,201,155,0.65), transparent)' }} />
                      <span className="text-[6.5px] sm:text-[7.5px] uppercase tracking-[0.26em] text-[#9ADCE3]/85 font-semibold">
                        With Warm Wishes
                      </span>
                      <div
                        className="text-[12px] sm:text-[13.5px] text-[#F5E0BE] font-semibold tracking-wide mt-0.5"
                        style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                      >
                        {senderName.trim() ? senderName.trim() : 'শুভাকাঙ্ক্ষী • পরিবারের সকলে'}
                      </div>
                      <div className="text-[6.5px] sm:text-[7px] text-[#B8D7E4]/65 font-mono tracking-[0.12em] mt-1">
                        Designed by Md. Omar Faruk • Family Room Archive
                      </div>
                    </div>
                  </div>

                  {/* Sender Name Input & Buttons */}
                  <div className="w-full max-w-[320px] sm:max-w-[390px] md:max-w-[410px] mt-3.5">
                    <label className="block text-[11px] font-semibold text-[#0F223A] mb-1 text-left flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-[#0E7C86]" />
                      <span>কার্ডে আপনার নাম লিখুন (কাস্টমাইজেশন):</span>
                    </label>
                    <input 
                      type="text" 
                      value={senderName} 
                      onChange={(e) => setSenderName(e.target.value)}
                      placeholder="যেমন: মোঃ ওমর / শুভাকাঙ্ক্ষী..."
                      className="glass-input w-full px-3.5 py-2 text-xs rounded-xl focus:outline-none text-[#0F223A] placeholder:text-slate-400 font-medium"
                      maxLength={50}
                    />
                  </div>

                  {downloadSuccess && (
                    <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} className="mt-2 text-xs font-semibold text-[#0B5A62] bg-[#0E7C86]/12 border border-[#0E7C86]/30 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-[#0E7C86]" />
                      <span>কার্ডটি সফলভাবে ডাউনলোড হয়েছে!</span>
                    </motion.div>
                  )}

                  {downloadError && (
                    <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} className="mt-2 text-xs font-semibold text-rose-800 bg-rose-100 border border-rose-300 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                      <span>{downloadError}</span>
                    </motion.div>
                  )}

                  <div className="flex flex-wrap items-center justify-center gap-2 mt-3 w-full max-w-[320px] sm:max-w-[390px] md:max-w-[410px]">
                    <label className="glass-chip flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold text-[#0F223A] cursor-pointer transition">
                      <Upload className="w-3.5 h-3.5 text-[#0E7C86]" />
                      <span>{t('customPhotoOptional')}</span>
                      <input type="file" accept="image/*" onChange={handleCustomPhotoUpload} className="hidden" />
                    </label>

                    <button
                      onClick={downloadCardImage}
                      disabled={downloading}
                      className="flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold bg-gradient-to-r from-[#F3DEC0] via-[#E2B880] to-[#F3DEC0] hover:brightness-105 text-[#0F223A] shadow-sm transition transform active:scale-95 disabled:opacity-50 cursor-pointer border border-[#C88A5B]/45"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{downloading ? t('downloading') : t('downloadCard')}</span>
                    </button>

                    <button
                      onClick={handleShare}
                      className="glass-dark-btn flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold text-white transition cursor-pointer"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-[#78D4DE]" /> : <Share2 className="w-3.5 h-3.5 text-[#F3DEC0]" />}
                      <span>{copied ? 'কপি হয়েছে' : t('shareCard')}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-full p-8 text-center text-stone-500">
                  <Cake className="w-12 h-12 text-amber-500/50 mb-3" />
                  <p className="font-serif text-base text-stone-800 font-semibold">
                    কার্ড দেখতে তালিকা থেকে একজন সদস্য নির্বাচন করুন
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: WEDDING ANNIVERSARIES VIEW */}
        {activeTab === 'anniversaries' && (
          <div className="p-4 sm:p-6 overflow-y-auto flex-1 flex flex-col md:flex-row gap-6">
            {/* Left Column: Anniversaries List */}
            <div className="w-full md:w-5/12 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-stone-800 uppercase tracking-wider">
                  বিবাহবার্ষিকী তালিকা ({upcomingAnniversaries.length})
                </span>
                <span className="text-[10px] text-stone-500 font-medium">
                  (আগামী ৩০ দিন)
                </span>
              </div>

              {upcomingAnniversaries.length === 0 ? (
                <div className="p-6 rounded-2xl bg-white border border-stone-200 text-center text-stone-500 text-sm">
                  <Heart className="w-8 h-8 text-rose-500 mx-auto mb-2 opacity-60" />
                  <p className="font-medium text-stone-700">আগামী ৩০ দিনে কারো বিবাহবার্ষিকী নেই</p>
                  <p className="text-xs text-stone-400 mt-2">
                    কার্ড তৈরি করতে পরিবারের যেকোনো দম্পতিকে নির্বাচন করুন:
                  </p>
                  <div className="mt-3 flex flex-col gap-1.5 max-h-48 overflow-y-auto">
                    {allFamilyCouples.map(c => (
                      <button
                        key={c.coupleKey}
                        onClick={() => handleSelectCouple(c)}
                        className="p-2 text-xs rounded-xl bg-stone-50 hover:bg-amber-100 text-stone-800 font-medium transition text-left flex items-center justify-between"
                      >
                        <span className="truncate">
                          {c.primaryMember.name} ও {c.spouseMember?.name || 'দম্পতি'}
                        </span>
                        <span className="text-[10px] text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 shrink-0">
                          {c.milestoneText}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-2 max-h-[55vh] overflow-y-auto pr-1">
                  {upcomingAnniversaries.map((c) => {
                    const isSelected = selectedCouple?.coupleKey === c.coupleKey;
                    const spouseName = c.spouseMember?.name || 'স্ত্রী / স্বামী';

                    return (
                      <div
                        key={c.coupleKey}
                        onClick={() => handleSelectCouple(c)}
                        className={`p-3 rounded-2xl border cursor-pointer transition-all duration-300 flex items-center justify-between ${
                          isSelected 
                            ? 'glass-card-active text-white' 
                            : 'glass-card hover:bg-white/80 text-stone-800'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          {/* Interlocked Mini Avatars */}
                          <div className="relative flex items-center shrink-0">
                            <div className="w-9 h-9 rounded-full overflow-hidden border border-amber-400/80 bg-stone-100 shadow-xs z-10">
                              {c.primaryMember.photoUrl ? (
                                <img src={c.primaryMember.photoUrl} alt="" className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center font-bold text-xs">
                                  {c.primaryMember.name.slice(0, 1)}
                                </div>
                              )}
                            </div>
                            <div className="w-9 h-9 rounded-full overflow-hidden border border-amber-400/80 bg-stone-200 shadow-xs -ml-3">
                              {c.spouseMember?.photoUrl ? (
                                <img src={c.spouseMember.photoUrl} alt="" className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center font-bold text-xs">
                                  {spouseName.slice(0, 1)}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="min-w-0">
                            <h4 className="font-serif font-bold text-xs sm:text-sm leading-tight truncate max-w-[150px]">
                              {c.primaryMember.name} ও {spouseName}
                            </h4>
                            <p className={`text-[10px] ${isSelected ? 'text-amber-300' : 'text-stone-500'}`}>
                              💍 {c.milestoneText} • {toBengaliNumeral(c.parsedDate.day)}/{toBengaliNumeral(c.parsedDate.month)}
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          {c.status.isToday ? (
                            <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500 text-white animate-pulse shadow-xs">
                              আজকে বিবাহবার্ষিকী! 💍
                            </span>
                          ) : (
                            <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                              isSelected ? 'bg-amber-400 text-stone-900 font-bold' : 'bg-stone-100 text-stone-700'
                            }`}>
                              {c.status.statusText}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right Column: Anniversary Card Canvas */}
            <div className="w-full md:w-7/12 flex flex-col items-center">
              {selectedCouple ? (
                <div className="flex flex-col items-center w-full">
                  {/* Unique Botanical Ivory & Emerald Wedding Anniversary Poster (Overflow-Proof) */}
                  <div
                    ref={anniversaryCardRef}
                    className="w-full max-w-[330px] sm:max-w-[395px] md:max-w-[415px] min-h-[455px] sm:min-h-[505px] box-border rounded-[26px] p-[10px] shadow-[0_26px_64px_rgba(12,38,32,0.42)] relative flex select-none text-center"
                    style={{
                      background: 'linear-gradient(150deg, #0B2D26 0%, #114036 52%, #08231D 100%)',
                    }}
                  >
                    {/* Inner Cotton-Ivory Invitation Sheet */}
                    <div
                      className="w-full flex-1 rounded-[18px] relative flex flex-col justify-between overflow-hidden px-4 py-4 sm:px-6 sm:py-5"
                      style={{
                        background: `
                          radial-gradient(circle at 50% 32%, rgba(255, 255, 255, 0.92) 0%, rgba(252, 245, 232, 0.85) 55%, rgba(242, 229, 206, 0.95) 100%)
                        `,
                        border: '1.5px solid #C8A15A',
                      }}
                    >
                      {/* Delicate Inner Hairline Frame */}
                      <div
                        className="absolute inset-[8px] rounded-[12px] pointer-events-none"
                        style={{ border: '1px solid rgba(197, 155, 67, 0.45)' }}
                      />

                      {/* Botanical Jasmine & Olive Sprigs SVG (Contained Safely Inside Corners) */}
                      <svg
                        className="absolute top-[6px] left-[6px] w-[72px] h-[72px] sm:w-[86px] sm:h-[86px] pointer-events-none opacity-80"
                        viewBox="0 0 90 90"
                        fill="none"
                      >
                        <path d="M6 80 C12 48, 36 18, 80 8" stroke="#1D5A4B" strokeWidth="1.2" strokeLinecap="round" />
                        <path d="M22 46 C14 38, 12 26, 20 22 C26 28, 28 38, 22 46 Z" fill="#2B705E" fillOpacity="0.34" stroke="#1D5A4B" strokeWidth="0.7" />
                        <path d="M38 28 C34 18, 40 10, 48 12 C48 20, 44 26, 38 28 Z" fill="#2B705E" fillOpacity="0.28" stroke="#1D5A4B" strokeWidth="0.7" />
                        <path d="M30 40 C38 42, 46 38, 48 30 C40 30, 32 34, 30 40 Z" fill="#C8A15A" fillOpacity="0.38" stroke="#9B7532" strokeWidth="0.7" />
                        <circle cx="18" cy="54" r="3" fill="#FFFDF8" stroke="#C8A15A" strokeWidth="1" />
                        <circle cx="29" cy="30" r="2.2" fill="#9E2A47" fillOpacity="0.6" />
                        <circle cx="56" cy="18" r="2.6" fill="#FFFDF8" stroke="#C8A15A" strokeWidth="0.9" />
                      </svg>

                      <svg
                        className="absolute bottom-[6px] right-[6px] w-[72px] h-[72px] sm:w-[86px] sm:h-[86px] pointer-events-none opacity-80 rotate-180"
                        viewBox="0 0 90 90"
                        fill="none"
                      >
                        <path d="M6 80 C12 48, 36 18, 80 8" stroke="#1D5A4B" strokeWidth="1.2" strokeLinecap="round" />
                        <path d="M22 46 C14 38, 12 26, 20 22 C26 28, 28 38, 22 46 Z" fill="#2B705E" fillOpacity="0.34" stroke="#1D5A4B" strokeWidth="0.7" />
                        <path d="M38 28 C34 18, 40 10, 48 12 C48 20, 44 26, 38 28 Z" fill="#2B705E" fillOpacity="0.28" stroke="#1D5A4B" strokeWidth="0.7" />
                        <path d="M30 40 C38 42, 46 38, 48 30 C40 30, 32 34, 30 40 Z" fill="#C8A15A" fillOpacity="0.38" stroke="#9B7532" strokeWidth="0.7" />
                        <circle cx="18" cy="54" r="3" fill="#FFFDF8" stroke="#C8A15A" strokeWidth="1" />
                        <circle cx="29" cy="30" r="2.2" fill="#9E2A47" fillOpacity="0.6" />
                        <circle cx="56" cy="18" r="2.6" fill="#FFFDF8" stroke="#C8A15A" strokeWidth="0.9" />
                      </svg>

                      {/* 1. Header Bar */}
                      <div className="relative z-10 flex items-center justify-between gap-2 w-full px-1 pt-1">
                        {/* Subtle Monogram Emblem */}
                        <div
                          className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center shrink-0"
                          style={{
                            border: '1px solid #C59B43',
                            background: 'rgba(13, 51, 43, 0.06)',
                          }}
                        >
                          <svg className="w-5 h-5" viewBox="0 0 28 20" fill="none">
                            <circle cx="10.5" cy="10" r="5.5" stroke="#0D332B" strokeWidth="1.4" />
                            <circle cx="17.5" cy="10" r="5.5" stroke="#B68934" strokeWidth="1.4" />
                          </svg>
                        </div>

                        <div className="flex-1 min-w-0 px-1 text-center">
                          <p className="text-[7px] sm:text-[8px] font-semibold tracking-[0.26em] uppercase text-[#8A6A2C]">
                            With Gratitude &amp; Love
                          </p>
                          <h4
                            className="font-serif font-bold text-[12px] sm:text-[14px] tracking-[0.08em] uppercase text-[#0D332B] leading-tight"
                            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                          >
                            Wedding Anniversary
                          </h4>
                        </div>

                        <div
                          className="bg-white p-[3px] rounded-lg shadow-sm shrink-0"
                          style={{ border: '1px solid rgba(197, 155, 67, 0.65)' }}
                        >
                          <QRCodeSVG
                            value="https://familyroom1.vercel.app/"
                            size={28}
                            level="H"
                            fgColor="#0D332B"
                            bgColor="#FFFFFF"
                          />
                        </div>
                      </div>

                      {/* 2. Cathedral Double-Arch Dual Portrait Pavilion */}
                      <div className="relative z-10 flex flex-col items-center justify-center my-3 sm:my-4">
                        <div className="text-[11px] sm:text-[12px] font-serif font-bold text-[#9E2A47] tracking-wide mb-2">
                          {selectedCouple.milestoneText}
                        </div>

                        <div
                          className="relative px-3.5 pt-3.5 pb-4 rounded-t-[90px] rounded-b-[20px] flex items-center justify-center gap-2.5 sm:gap-3.5 shadow-[0_14px_30px_rgba(13,51,43,0.18)]"
                          style={{
                            background: 'linear-gradient(165deg, #0E3B31 0%, #165144 60%, #0C2F27 100%)',
                            border: '1.5px solid #D4B06A',
                          }}
                        >
                          {/* Primary Member Arched Portrait */}
                          <div
                            className="w-[88px] h-[108px] sm:w-[106px] sm:h-[128px] rounded-t-full rounded-b-xl p-[2.5px] shrink-0"
                            style={{
                              background: 'linear-gradient(160deg, #F6E4BE 0%, #C59B43 60%, #E7CE99 100%)',
                            }}
                          >
                            <div className="w-full h-full rounded-t-full rounded-b-[9px] overflow-hidden bg-[#0A2620] flex items-center justify-center">
                              {selectedCouple.primaryMember.photoUrl ? (
                                <img
                                  src={selectedCouple.primaryMember.photoUrl}
                                  alt={selectedCouple.primaryMember.name}
                                  crossOrigin="anonymous"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full bg-gradient-to-b from-[#174A3E] to-[#0B2A23] flex items-center justify-center text-3xl font-serif font-bold text-[#F3DFB8]">
                                  {selectedCouple.primaryMember.name.slice(0, 1)}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Spouse Arched Portrait */}
                          <div
                            className="w-[88px] h-[108px] sm:w-[106px] sm:h-[128px] rounded-t-full rounded-b-xl p-[2.5px] shrink-0"
                            style={{
                              background: 'linear-gradient(160deg, #E7CE99 0%, #C59B43 55%, #F6E4BE 100%)',
                            }}
                          >
                            <div className="w-full h-full rounded-t-full rounded-b-[9px] overflow-hidden bg-[#0A2620] flex items-center justify-center">
                              {(customPhoto || selectedCouple.spouseMember?.photoUrl) ? (
                                <img
                                  src={customPhoto || selectedCouple.spouseMember?.photoUrl}
                                  alt={selectedCouple.spouseMember?.name || ''}
                                  crossOrigin="anonymous"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full bg-gradient-to-b from-[#174A3E] to-[#0B2A23] flex items-center justify-center text-3xl font-serif font-bold text-[#F3DFB8]">
                                  {selectedCouple.spouseMember?.name ? selectedCouple.spouseMember.name.slice(0, 1) : '&'}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Crimson Wax Seal Crest at Bottom Center Junction */}
                          <div
                            className="absolute -bottom-3.5 left-1/2 -translate-x-1/2 w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center shadow-lg"
                            style={{
                              background: 'radial-gradient(circle at 35% 30%, #C23C5E 0%, #9E2A47 62%, #6B172C 100%)',
                              border: '2px solid #F6E4BE',
                            }}
                          >
                            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none">
                              <path
                                d="M12 20s-6.5-4.1-8.6-7.8C1.7 9.1 3.3 5.8 6.9 5.8c1.9 0 3.4 1.1 5.1 2.7 1.7-1.6 3.2-2.7 5.1-2.7 3.6 0 5.2 3.3 3.5 6.4C18.5 15.9 12 20 12 20z"
                                fill="#FFF5E6"
                              />
                            </svg>
                          </div>
                        </div>
                      </div>

                      {/* 3. Couple Names, Date & Blessing (Strictly Wrapped & Contained) */}
                      <div className="relative z-10 w-full px-1 sm:px-2 mt-2 flex flex-col items-center">
                        <div className="w-full text-center break-words">
                          <h4
                            className="text-[14px] sm:text-[17px] font-serif font-bold text-[#0D332B] leading-snug break-words"
                            style={{ textWrap: 'balance' } as React.CSSProperties}
                          >
                            {selectedCouple.primaryMember.name}
                          </h4>
                          <div
                            className="text-[13px] sm:text-[15px] italic font-serif text-[#B68934] leading-none my-0.5"
                            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                          >
                            &amp;
                          </div>
                          <h4
                            className="text-[14px] sm:text-[17px] font-serif font-bold text-[#0D332B] leading-snug break-words"
                            style={{ textWrap: 'balance' } as React.CSSProperties}
                          >
                            {selectedCouple.spouseMember?.name || 'স্ত্রী/স্বামী'}
                          </h4>
                        </div>

                        <div className="flex items-center justify-center gap-2 w-full max-w-[230px] my-2">
                          <span className="flex-1 h-[1px] bg-[#C59B43]/55" />
                          <span className="text-[9px] sm:text-[10px] font-mono text-[#7D5B22] font-semibold whitespace-nowrap">
                            {selectedCouple.marriageDateStr}
                          </span>
                          <span className="flex-1 h-[1px] bg-[#C59B43]/55" />
                        </div>

                        <p className="text-[10px] sm:text-[11px] text-[#2F463F] leading-relaxed max-w-[265px] sm:max-w-[300px] mx-auto break-words">
                          “আল্লাহ তায়ালা আপনাদের দাম্পত্য জীবনকে আজীবন ভালোবাসা, শান্তি ও অফুরন্ত বরকতে ভরিয়ে রাখুন।”
                        </p>
                      </div>

                      {/* 4. Signature Footer */}
                      <div className="relative z-10 w-full px-2 pt-3 mt-2 flex flex-col items-center">
                        <div className="w-24 h-[1px] bg-gradient-to-r from-transparent via-[#C59B43]/70 to-transparent mb-1.5" />
                        <span className="text-[7px] sm:text-[8px] uppercase tracking-[0.22em] text-[#8A6A2C] font-semibold">
                          With Prayers &amp; Blessings
                        </span>
                        <div className="text-[11.5px] sm:text-[13px] font-serif font-bold text-[#0D332B] leading-snug mt-0.5 break-words max-w-full">
                          {senderName.trim() ? senderName.trim() : 'শুভকামনায়: পরিবারের সকলে'}
                        </div>
                        <div className="text-[6.5px] sm:text-[7.5px] text-[#5C6F69] font-mono tracking-[0.06em] mt-1">
                          Md. Omar Faruk · Family Room Archive
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Sender Name Input & Buttons */}
                  <div className="w-full max-w-[320px] sm:max-w-[390px] md:max-w-[410px] mt-3.5">
                    <label className="block text-[11px] font-semibold text-[#0F223A] mb-1 text-left flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-[#0E7C86]" />
                      <span>কার্ডে আপনার নাম লিখুন (কাস্টমাইজেশন):</span>
                    </label>
                    <input 
                      type="text" 
                      value={senderName} 
                      onChange={(e) => setSenderName(e.target.value)}
                      placeholder="যেমন: মোঃ ওমর / পরিবারের সকলে..."
                      className="glass-input w-full px-3.5 py-2 text-xs rounded-xl focus:outline-none text-[#0F223A] placeholder:text-slate-400 font-medium"
                      maxLength={50}
                    />
                  </div>

                  {downloadSuccess && (
                    <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} className="mt-2 text-xs font-semibold text-[#0B5A62] bg-[#0E7C86]/12 border border-[#0E7C86]/30 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-[#0E7C86]" />
                      <span>বিবাহবার্ষিকী কার্ডটি সফলভাবে ডাউনলোড হয়েছে!</span>
                    </motion.div>
                  )}

                  {downloadError && (
                    <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} className="mt-2 text-xs font-semibold text-rose-800 bg-rose-100 border border-rose-300 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                      <span>{downloadError}</span>
                    </motion.div>
                  )}

                  <div className="flex flex-wrap items-center justify-center gap-2 mt-3 w-full max-w-[320px] sm:max-w-[390px] md:max-w-[410px]">
                    <label className="glass-chip flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold text-[#0F223A] cursor-pointer transition">
                      <Upload className="w-3.5 h-3.5 text-[#0E7C86]" />
                      <span>কাস্টম ছবি</span>
                      <input type="file" accept="image/*" onChange={handleCustomPhotoUpload} className="hidden" />
                    </label>

                    <button
                      onClick={downloadCardImage}
                      disabled={downloading}
                      className="flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold bg-gradient-to-r from-[#F3DEC0] via-[#E2B880] to-[#F3DEC0] hover:brightness-105 text-[#0F223A] shadow-sm transition transform active:scale-95 disabled:opacity-50 cursor-pointer border border-[#C88A5B]/45"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{downloading ? 'ডাউনলোড হচ্ছে...' : 'কার্ড ডাউনলোড'}</span>
                    </button>

                    <button
                      onClick={handleShare}
                      className="glass-dark-btn flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold text-white transition cursor-pointer"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-[#78D4DE]" /> : <Share2 className="w-3.5 h-3.5 text-[#F3DEC0]" />}
                      <span>{copied ? 'কপি হয়েছে' : 'শেয়ার'}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-full p-8 text-center text-stone-500">
                  <Heart className="w-12 h-12 text-rose-400/50 mb-3" />
                  <p className="font-serif text-base text-stone-800 font-semibold">
                    কার্ড দেখতে তালিকা থেকে একজন দম্পতি নির্বাচন করুন
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
