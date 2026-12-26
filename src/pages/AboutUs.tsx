import React, { useEffect, useState } from 'react';
import { doc, getDoc, setDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { isQuotaError, notifyQuotaExceeded } from '../utils/membersCache';
import { DeveloperProfile } from '../types';
import { useAuth } from '../AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Pencil, Trash2, Image as ImageIcon, Save, X, Phone, Mail,
  Globe, RotateCcw, CheckCircle2, MapPin, ArrowUpRight, Copy, Check,
  Link2, Briefcase, Camera, Sparkles, Pin, BadgeCheck, User
} from 'lucide-react';

const DEFAULT_DEV_PROFILE: DeveloperProfile = {
  name: 'মো: ওমর ফারুক (Md. Omar Faruk)',
  title: 'ফুল-স্ট্যাক সফটওয়্যার ইঞ্জিনিয়ার ও প্রযুক্তি উদ্যোক্তা',
  bio: 'পারিবারিক ঐতিহ্য, দীর্ঘ বংশলতিকা এবং প্রজন্ম থেকে প্রজন্মে ছড়িয়ে থাকা অমূল্য স্মৃতিসমূহকে আধুনিক ক্লাউড প্রযুক্তির সাথে সমন্বয় করে এই ডিজিটাল ফ্যামিলি রুমটি তৈরি করা হয়েছে। দ্রুতগতির ব্রাউজিং, সর্বোচ্চ ডেটা সুরক্ষা এবং নান্দনিক অভিজ্ঞতাই আমাদের মূল লক্ষ্য।',
  photoUrl: '',
  phone: '+880 1700-000000',
  email: 'mdomarfaruk3579@gmail.com',
  socialLinks: {
    location: 'বাংলাদেশ',
    tagline: 'ফ্যামিলি রুম · নির্মাতা ও পরিকল্পক',
    quote: 'প্রযুক্তির হাত ধরে বেঁচে থাকুক আমাদের পারিবারিক বন্ধন ও স্মৃতি।',
    facebook: 'https://facebook.com',
    whatsapp: '+8801700000000',
    github: 'https://github.com',
    linkedin: 'https://linkedin.com',
    website: 'https://familyroom.app',
    instagram: '',
    youtube: '',
    highlight1Title: 'আধুনিক ওয়েব আর্কিটেকচার',
    highlight1Desc: 'রিয়েল-টাইম ক্লাউড সিঙ্ক, দ্রুত লোডিং এবং মোবাইল-বান্ধব মসৃণ অভিজ্ঞতা।',
    highlight2Title: 'নিরাপদ ডেটা সংরক্ষণ',
    highlight2Desc: 'সুরক্ষিত অ্যাডমিন কন্ট্রোল ও নিরাপদ রেকর্ড ব্যবস্থাপনা।',
    highlight3Title: 'পারিবারিক ঐতিহ্যের সেতুবন্ধন',
    highlight3Desc: 'প্রজন্ম থেকে প্রজন্মে ভালোবাসা, ছবি ও ইতিহাসের যত্নশীল সংরক্ষণ।',
  },
};

function mergeProfile(raw?: Partial<DeveloperProfile> | null): DeveloperProfile {
  return {
    ...DEFAULT_DEV_PROFILE,
    ...(raw || {}),
    socialLinks: {
      ...DEFAULT_DEV_PROFILE.socialLinks,
      ...(raw?.socialLinks || {}),
    },
  };
}

function getInitials(fullName: string): string {
  const paren = fullName.match(/\(([^)]+)\)/);
  const target = (paren?.[1] || fullName).replace(/md\.?/gi, '').trim();
  const words = target.split(/\s+/).filter(Boolean);
  if (words.length >= 2) return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
  return (words[0] || 'OF').slice(0, 2).toUpperCase();
}

export default function AboutUs() {
  const { isAdmin } = useAuth();
  const [developerProfile, setDeveloperProfile] = useState<DeveloperProfile>(() => {
    try {
      const cached = localStorage.getItem('developer_profile_cache');
      if (cached) return mergeProfile(JSON.parse(cached));
    } catch {
      // ignore storage errors
    }
    return DEFAULT_DEV_PROFILE;
  });

  const [editingProfile, setEditingProfile] = useState<DeveloperProfile | null>(null);
  const [editTab, setEditTab] = useState<'basic' | 'contact' | 'highlights'>('basic');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [copiedField, setCopiedField] = useState<'phone' | 'email' | null>(null);
  const [profileTab, setProfileTab] = useState<'intro' | 'contact' | 'highlights'>('intro');

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [message]);

  useEffect(() => {
    let active = true;
    const TS_KEY = 'developer_profile_cache_ts';
    const TTL_MS = 30 * 60 * 1000;
    try {
      const hasCache = Boolean(localStorage.getItem('developer_profile_cache'));
      const ts = Number(localStorage.getItem(TS_KEY) || 0);
      if (hasCache && ts > 0 && Date.now() - ts < TTL_MS) {
        return () => { active = false; };
      }
    } catch {
      // ignore
    }

    getDoc(doc(db, 'developer_profile', 'main'))
      .then((snap) => {
        if (!active) return;
        if (snap.exists()) {
          const merged = mergeProfile(snap.data() as DeveloperProfile);
          setDeveloperProfile(merged);
          try {
            localStorage.setItem('developer_profile_cache', JSON.stringify(merged));
            localStorage.setItem(TS_KEY, String(Date.now()));
          } catch {
            // ignore storage errors
          }
        } else {
          setDeveloperProfile(DEFAULT_DEV_PROFILE);
          try {
            localStorage.setItem(TS_KEY, String(Date.now()));
          } catch {}
        }
      })
      .catch((err) => {
        if (isQuotaError(err)) notifyQuotaExceeded();
        console.warn('Could not load developer profile from Firestore, using cached/default:', err);
      });

    return () => {
      active = false;
    };
  }, []);

  const openEditor = (tab: 'basic' | 'contact' | 'highlights' = 'basic') => {
    setEditingProfile(mergeProfile(developerProfile));
    setEditTab(tab);
  };

  const handleCopy = async (value: string, field: 'phone' | 'email') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setMessage({
        text: field === 'phone' ? 'ফোন নম্বর কপি হয়েছে' : 'ইমেইল কপি হয়েছে',
        type: 'success',
      });
      window.setTimeout(() => setCopiedField(null), 1800);
    } catch {
      setMessage({ text: 'কপি করা সম্ভব হয়নি', type: 'error' });
    }
  };

  const compressImage = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let { width, height } = img;
          const maxDim = 900;
          if (width > height && width > maxDim) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else if (height > maxDim) {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.84));
        };
        img.onerror = reject;
      };
      reader.onerror = reject;
    });

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setMessage({ text: 'ছবি ৫ মেগাবাইটের কম হতে হবে', type: 'error' });
      return;
    }
    setUploading(true);
    try {
      const compressed = await compressImage(file);
      setEditingProfile((prev) => (prev ? { ...prev, photoUrl: compressed } : null));
      setMessage({ text: 'ছবি প্রস্তুত হয়েছে — সংরক্ষণ করুন', type: 'success' });
    } catch {
      setMessage({ text: 'ছবি আপলোডে সমস্যা হয়েছে', type: 'error' });
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    if (!editingProfile?.name?.trim()) {
      setMessage({ text: 'নাম দেওয়া আবশ্যক', type: 'error' });
      return;
    }
    setSaving(true);
    try {
      const s = editingProfile.socialLinks || {};
      const dataToSave: DeveloperProfile = {
        name: editingProfile.name.trim(),
        title: (editingProfile.title || '').trim(),
        bio: (editingProfile.bio || '').trim(),
        photoUrl: (editingProfile.photoUrl || '').trim(),
        phone: (editingProfile.phone || '').trim(),
        email: (editingProfile.email || '').trim(),
        socialLinks: {
          location: (s.location || '').trim(),
          tagline: (s.tagline || '').trim(),
          quote: (s.quote || '').trim(),
          facebook: (s.facebook || '').trim(),
          whatsapp: (s.whatsapp || '').trim(),
          github: (s.github || '').trim(),
          linkedin: (s.linkedin || '').trim(),
          website: (s.website || '').trim(),
          instagram: (s.instagram || '').trim(),
          youtube: (s.youtube || '').trim(),
          highlight1Title: (s.highlight1Title || '').trim(),
          highlight1Desc: (s.highlight1Desc || '').trim(),
          highlight2Title: (s.highlight2Title || '').trim(),
          highlight2Desc: (s.highlight2Desc || '').trim(),
          highlight3Title: (s.highlight3Title || '').trim(),
          highlight3Desc: (s.highlight3Desc || '').trim(),
        },
        updatedAt: Date.now(),
      };

      await setDoc(doc(db, 'developer_profile', 'main'), dataToSave, { merge: false });
      setDeveloperProfile(dataToSave);
      try {
        localStorage.setItem('developer_profile_cache', JSON.stringify(dataToSave));
        localStorage.setItem('developer_profile_cache_ts', String(Date.now()));
      } catch {
        // ignore storage errors
      }
      setEditingProfile(null);
      setMessage({ text: 'প্রোফাইল সফলভাবে সংরক্ষিত হয়েছে', type: 'success' });
    } catch (error: any) {
      setMessage({ text: `সংরক্ষণে ত্রুটি: ${error?.message || 'অজানা সমস্যা'}`, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setSaving(true);
    try {
      await deleteDoc(doc(db, 'developer_profile', 'main'));
      setDeveloperProfile(DEFAULT_DEV_PROFILE);
      try {
        localStorage.removeItem('developer_profile_cache');
        localStorage.removeItem('developer_profile_cache_ts');
      } catch {
        // ignore storage errors
      }
      setEditingProfile(null);
      setDeleteConfirm(false);
      setMessage({ text: 'প্রোফাইল ডিফল্ট তথ্যে রিসেট হয়েছে', type: 'success' });
    } catch (error: any) {
      setMessage({ text: `রিসেটে সমস্যা: ${error?.message || 'অজানা সমস্যা'}`, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const normalizeUrl = (url: string) => (url.startsWith('http') ? url : `https://${url}`);
  const updateSocial = (key: keyof NonNullable<DeveloperProfile['socialLinks']>, value: string) => {
    setEditingProfile((prev) =>
      prev ? { ...prev, socialLinks: { ...(prev.socialLinks || {}), [key]: value } } : null
    );
  };

  const nameMatch = developerProfile.name.match(/^([^(]+?)(?:\s*\(([^)]+)\))?$/);
  const primaryName = nameMatch?.[1]?.trim() || developerProfile.name;
  const secondaryName = nameMatch?.[2]?.trim() || '';
  const links = developerProfile.socialLinks || {};

  const socialEntries = [
    links.facebook ? { key: 'facebook', label: 'Facebook', href: normalizeUrl(links.facebook) } : null,
    links.whatsapp
      ? {
          key: 'whatsapp',
          label: 'WhatsApp',
          href: links.whatsapp.startsWith('http')
            ? links.whatsapp
            : `https://wa.me/${links.whatsapp.replace(/[^0-9]/g, '')}`,
        }
      : null,
    links.instagram ? { key: 'instagram', label: 'Instagram', href: normalizeUrl(links.instagram) } : null,
    links.github ? { key: 'github', label: 'GitHub', href: normalizeUrl(links.github) } : null,
    links.linkedin ? { key: 'linkedin', label: 'LinkedIn', href: normalizeUrl(links.linkedin) } : null,
    links.youtube ? { key: 'youtube', label: 'YouTube', href: normalizeUrl(links.youtube) } : null,
    links.website ? { key: 'website', label: 'Website', href: normalizeUrl(links.website) } : null,
  ].filter(Boolean) as { key: string; label: string; href: string }[];

  const highlights = [
    links.highlight1Title || links.highlight1Desc
      ? { num: '০১', title: links.highlight1Title, desc: links.highlight1Desc }
      : null,
    links.highlight2Title || links.highlight2Desc
      ? { num: '০২', title: links.highlight2Title, desc: links.highlight2Desc }
      : null,
    links.highlight3Title || links.highlight3Desc
      ? { num: '০৩', title: links.highlight3Title, desc: links.highlight3Desc }
      : null,
  ].filter(Boolean) as { num: string; title?: string; desc?: string }[];

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="max-w-5xl mx-auto py-8 sm:py-14 px-3 sm:px-6 pb-20"
    >
      {/* Toast Feedback */}
      <AnimatePresence>
        {message && (
          <motion.div
            initial={{ opacity: 0, y: -14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -14 }}
            className={`fixed top-20 right-4 z-50 px-4 py-2.5 rounded-xl shadow-lg text-xs sm:text-sm font-medium flex items-center gap-2 border ${
              message.type === 'success'
                ? 'bg-[#0D2E38]/95 text-white border-[#5EEAD4]/35'
                : 'bg-red-900/95 text-white border-red-400/35'
            }`}
          >
            {message.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-[#5EEAD4]" />
            ) : (
              <X className="w-4 h-4 text-red-300" />
            )}
            <span>{message.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Facebook-Style Profile Shell */}
      <article className="rounded-2xl sm:rounded-3xl bg-white border border-[#E2E8F0] shadow-[0_14px_48px_rgba(15,34,58,0.08)] overflow-hidden">
        {/* 1. Scenic Layered Cover Photo Banner */}
        <div
          className="relative h-40 sm:h-56 md:h-64 w-full overflow-hidden"
          style={{
            background:
              'linear-gradient(125deg, #07162A 0%, #0F3554 38%, #0E6973 72%, #23364D 100%)',
          }}
        >
          {/* Decorative soft aurora light washes */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -right-12 w-72 h-72 rounded-full opacity-45"
            style={{
              background: 'radial-gradient(circle, rgba(232,201,155,0.48) 0%, transparent 70%)',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-20 left-8 w-80 h-80 rounded-full opacity-40"
            style={{
              background: 'radial-gradient(circle, rgba(94,234,212,0.34) 0%, transparent 70%)',
            }}
          />
          {/* Subtle architectural grid lines */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.14]"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(255,255,255,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.22) 1px, transparent 1px)',
              backgroundSize: '42px 42px',
            }}
          />
          {/* Subtle cover vignette */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#061224]/70 to-transparent"
          />

          {/* Top-left subtle brand watermark */}
          <div className="relative z-10 flex items-center justify-between p-4 sm:p-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/12 backdrop-blur-sm border border-white/20 text-[#FFF5E2] text-[11px] sm:text-xs font-medium">
              <Sparkles className="w-3.5 h-3.5 text-[#F5D692]" />
              <span className="font-tiro truncate max-w-[200px] sm:max-w-none">
                {links.tagline || 'ফ্যামিলি রুম · নির্মাতা ও পরিকল্পক'}
              </span>
            </div>

            {isAdmin && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openEditor('basic')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/92 hover:bg-white text-[#0F223A] text-xs font-semibold transition cursor-pointer shadow-sm"
                >
                  <Pencil className="w-3.5 h-3.5 text-[#0E7C86]" />
                  <span className="hidden sm:inline">এডিট</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteConfirm(true)}
                  className="inline-flex items-center justify-center p-1.5 rounded-lg bg-white/85 hover:bg-red-50 text-red-700 transition cursor-pointer shadow-sm"
                  title="ডিফল্ট তথ্যে রিসেট করুন"
                  aria-label="প্রোফাইল রিসেট"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Right-side subtle ornamental English wordmark on larger screens */}
          <div className="hidden sm:flex pointer-events-none select-none flex-col items-end absolute right-6 bottom-5 text-right">
            <span className="font-cinzel text-[10px] tracking-[0.3em] uppercase text-[#F5D692]/80">
              Family Room Archive
            </span>
            <span className="font-cormorant italic text-2xl text-white/85 leading-tight">
              Creator Profile
            </span>
          </div>
        </div>

        {/* 2. Avatar + Name + Action Buttons Row */}
        <div className="px-4 sm:px-7 md:px-9 pb-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            {/* Avatar + Name */}
            <div className="flex flex-col sm:flex-row sm:items-end gap-3.5 sm:gap-5 -mt-16 sm:-mt-20 relative z-10 min-w-0">
              {/* Circular Facebook-style avatar */}
              <div className="relative w-32 h-32 sm:w-36 sm:h-36 md:w-40 md:h-40 shrink-0 mx-auto sm:mx-0">
                <div className="w-full h-full rounded-full p-1 bg-white shadow-[0_12px_32px_rgba(15,34,58,0.22)]">
                  <div className="w-full h-full rounded-full overflow-hidden bg-gradient-to-br from-[#0B1D33] via-[#13344A] to-[#0E5D68] flex items-center justify-center">
                    {developerProfile.photoUrl ? (
                      <img
                        src={developerProfile.photoUrl}
                        alt={developerProfile.name}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center text-[#F3DFB8] select-none">
                        <span className="font-cormorant text-5xl sm:text-6xl font-bold leading-none">
                          {getInitials(developerProfile.name)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Verified badge or Admin camera trigger */}
                {isAdmin ? (
                  <button
                    type="button"
                    onClick={() => openEditor('basic')}
                    className="absolute bottom-1.5 right-1.5 w-9 h-9 rounded-full bg-[#E4E6EB] hover:bg-[#D8DADF] border-2 border-white text-[#0F223A] flex items-center justify-center shadow-md transition cursor-pointer"
                    title="ছবি পরিবর্তন করুন"
                    aria-label="ছবি পরিবর্তন করুন"
                  >
                    <Camera className="w-4 h-4" />
                  </button>
                ) : (
                  <div
                    className="absolute bottom-2 right-2 w-8 h-8 rounded-full bg-[#0E7C86] border-2 border-white text-white flex items-center justify-center shadow-md"
                    title="ভেরিফায়েড প্রোফাইল"
                  >
                    <BadgeCheck className="w-4 h-4" />
                  </div>
                )}
              </div>

              {/* Name & Headline */}
              <div className="text-center sm:text-left sm:pb-2 min-w-0">
                <div className="flex items-center justify-center sm:justify-start gap-1.5 flex-wrap">
                  <h1 className="font-bn-display text-2xl sm:text-3xl font-bold text-[#0F223A] leading-tight break-words">
                    {primaryName}
                  </h1>
                  <BadgeCheck className="w-5 h-5 text-[#1877F2] shrink-0" />
                </div>
                {secondaryName && (
                  <p className="font-cormorant italic text-lg sm:text-xl text-[#52697D] leading-snug break-words">
                    {secondaryName}
                  </p>
                )}
                {developerProfile.title && (
                  <p className="font-anek text-xs sm:text-sm font-medium text-[#0E7C86] mt-0.5 break-words">
                    {developerProfile.title}
                  </p>
                )}
                {links.location && (
                  <div className="mt-1 inline-flex sm:flex items-center justify-center sm:justify-start gap-1 text-xs text-[#64748B]">
                    <MapPin className="w-3.5 h-3.5 text-[#C88A5B] shrink-0" />
                    <span>{links.location}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Facebook-style Action Buttons */}
            <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2 sm:pb-2 shrink-0">
              {developerProfile.phone && (
                <a
                  href={`tel:${developerProfile.phone}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F223A] hover:bg-[#173558] text-white text-xs sm:text-sm font-semibold transition shadow-sm whitespace-nowrap"
                >
                  <Phone className="w-3.5 h-3.5 text-[#F5D692]" />
                  <span>কল করুন</span>
                </a>
              )}
              {developerProfile.email && (
                <a
                  href={`mailto:${developerProfile.email}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#EBF2F7] hover:bg-[#DCE7F0] text-[#0F223A] text-xs sm:text-sm font-semibold transition whitespace-nowrap"
                >
                  <Mail className="w-3.5 h-3.5 text-[#0E7C86]" />
                  <span>ইমেইল</span>
                </a>
              )}
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => openEditor('basic')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#E4E6EB] hover:bg-[#D8DADF] text-[#0F223A] text-xs sm:text-sm font-semibold transition cursor-pointer whitespace-nowrap"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>প্রোফাইল এডিট</span>
                </button>
              )}
            </div>
          </div>

          {/* 3. Facebook-Style Profile Navigation Tabs */}
          <div className="mt-5 pt-1 border-t border-[#E2E8F0] flex items-center gap-1 sm:gap-2 overflow-x-auto">
            {(
              [
                { id: 'intro', label: 'পরিচিতি', icon: User },
                { id: 'contact', label: 'যোগাযোগ ও লিংক', icon: Link2 },
                { id: 'highlights', label: 'মূল বৈশিষ্ট্য', icon: Sparkles },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const active = profileTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setProfileTab(id)}
                  className={`relative inline-flex items-center gap-1.5 px-3.5 sm:px-5 py-3 text-xs sm:text-sm font-semibold rounded-t-lg transition cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-[#0E7C86]'
                      : 'text-[#52697D] hover:bg-[#F1F5F9] hover:text-[#0F223A]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                  {active && (
                    <motion.span
                      layoutId="about-fb-tab-indicator"
                      className="absolute inset-x-1 bottom-0 h-[3px] rounded-full bg-[#0E7C86]"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </article>

      {/* 4. Below-Header Authentic Facebook-Style Profile Content */}
      <div className="mt-4 sm:mt-5">
        {profileTab === 'intro' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
            {/* Left Sidebar: Intro Card */}
            <aside className="lg:col-span-5 space-y-4">
              <section className="rounded-2xl bg-white border border-[#E2E8F0] shadow-[0_6px_24px_rgba(15,34,58,0.05)] p-5">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-bn-display text-lg font-bold text-[#0F223A]">পরিচিতি</h2>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => openEditor('basic')}
                      className="text-xs font-semibold text-[#0E7C86] hover:underline cursor-pointer"
                    >
                      সম্পাদনা
                    </button>
                  )}
                </div>

                {links.quote && (
                  <p className="font-tiro text-sm text-[#334E68] text-center italic leading-relaxed px-3 py-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] mb-4 break-words">
                    “{links.quote}”
                  </p>
                )}

                <ul className="space-y-3 text-xs sm:text-sm text-[#1E3348]">
                  {developerProfile.title && (
                    <li className="flex items-start gap-3">
                      <Briefcase className="w-4 h-4 text-[#0E7C86] shrink-0 mt-0.5" />
                      <span className="leading-snug break-words">{developerProfile.title}</span>
                    </li>
                  )}
                  {links.location && (
                    <li className="flex items-start gap-3">
                      <MapPin className="w-4 h-4 text-[#C88A5B] shrink-0 mt-0.5" />
                      <span className="leading-snug break-words">
                        অবস্থান: <strong className="font-semibold text-[#0F223A]">{links.location}</strong>
                      </span>
                    </li>
                  )}
                  {developerProfile.phone && (
                    <li className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <Phone className="w-4 h-4 text-[#0E7C86] shrink-0" />
                        <a
                          href={`tel:${developerProfile.phone}`}
                          className="font-mono text-xs sm:text-[13px] font-semibold text-[#0F223A] hover:text-[#0E7C86] truncate"
                        >
                          {developerProfile.phone}
                        </a>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(developerProfile.phone!, 'phone')}
                        className="p-1.5 rounded-lg text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F223A] transition cursor-pointer shrink-0"
                        aria-label="ফোন নম্বর কপি করুন"
                      >
                        {copiedField === 'phone' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </li>
                  )}
                  {developerProfile.email && (
                    <li className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <Mail className="w-4 h-4 text-[#0E7C86] shrink-0" />
                        <a
                          href={`mailto:${developerProfile.email}`}
                          className="font-mono text-xs sm:text-[13px] font-semibold text-[#0F223A] hover:text-[#0E7C86] truncate"
                        >
                          {developerProfile.email}
                        </a>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(developerProfile.email!, 'email')}
                        className="p-1.5 rounded-lg text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F223A] transition cursor-pointer shrink-0"
                        aria-label="ইমেইল কপি করুন"
                      >
                        {copiedField === 'email' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </li>
                  )}
                </ul>

                {socialEntries.length > 0 && (
                  <div className="mt-5 pt-4 border-t border-[#E2E8F0]">
                    <p className="text-[11px] font-semibold text-[#64748B] mb-2.5">
                      সোশ্যাল লিংকসমূহ
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {socialEntries.map((item) => (
                        <a
                          key={item.key}
                          href={item.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#F1F5F9] hover:bg-[#0F223A] text-[#1E3348] hover:text-white text-xs font-semibold transition"
                        >
                          <span>{item.label}</span>
                          <ArrowUpRight className="w-3 h-3 opacity-75" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            </aside>

            {/* Right Feed: Pinned Story Post & Highlights */}
            <div className="lg:col-span-7 space-y-4">
              {/* Pinned Welcome Post Card */}
              <section className="rounded-2xl bg-white border border-[#E2E8F0] shadow-[0_6px_24px_rgba(15,34,58,0.05)] p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-full overflow-hidden bg-gradient-to-br from-[#0B1D33] to-[#0E5D68] text-[#F3DFB8] flex items-center justify-center shrink-0 ring-2 ring-[#E8C99B]/50">
                      {developerProfile.photoUrl ? (
                        <img
                          src={developerProfile.photoUrl}
                          alt={developerProfile.name}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <span className="font-cormorant text-lg font-bold">
                          {getInitials(developerProfile.name)}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <span className="font-bn-display text-sm sm:text-base font-bold text-[#0F223A] truncate">
                          {primaryName}
                        </span>
                        <BadgeCheck className="w-4 h-4 text-[#1877F2] shrink-0" />
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-[#64748B]">
                        <Pin className="w-3 h-3 text-[#C88A5B]" />
                        <span>পিন করা পরিচিতি · ফ্যামিলি রুম</span>
                      </div>
                    </div>
                  </div>
                </div>

                <p className="font-tiro text-[#22384D] text-[15px] sm:text-[16px] leading-[1.95] whitespace-pre-line break-words">
                  {developerProfile.bio}
                </p>

                <div className="mt-5 pt-3.5 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#64748B]">
                  <span className="font-tiro">
                    ফ্যামিলি রুম · ডিজিটাল পারিবারিক ঐতিহ্য সংরক্ষণাগার
                  </span>
                  <button
                    type="button"
                    onClick={() => setProfileTab('contact')}
                    className="font-semibold text-[#0E7C86] hover:underline cursor-pointer"
                  >
                    যোগাযোগ দেখুন →
                  </button>
                </div>
              </section>

              {/* Featured Highlights Grid inside Feed */}
              {highlights.length > 0 && (
                <section className="rounded-2xl bg-white border border-[#E2E8F0] shadow-[0_6px_24px_rgba(15,34,58,0.05)] p-5 sm:p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-bn-display text-lg font-bold text-[#0F223A]">
                      মূল বৈশিষ্ট্যসমূহ
                    </h2>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => openEditor('highlights')}
                        className="text-xs font-semibold text-[#0E7C86] hover:underline cursor-pointer"
                      >
                        সম্পাদনা
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {highlights.map((item) => (
                      <div
                        key={item.num}
                        className="p-4 rounded-xl bg-gradient-to-br from-[#F8FAFC] to-[#F1F6FA] border border-[#E2E8F0] flex flex-col"
                      >
                        <span className="font-bn-display text-xl font-bold text-[#C88A5B] leading-none mb-2">
                          {item.num}
                        </span>
                        {item.title && (
                          <h3 className="font-bn-display text-sm sm:text-[15px] font-bold text-[#0F223A] mb-1.5 leading-snug break-words">
                            {item.title}
                          </h3>
                        )}
                        {item.desc && (
                          <p className="font-anek text-xs text-[#4A6277] leading-relaxed break-words">
                            {item.desc}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </div>
        )}

        {profileTab === 'contact' && (
          <section className="rounded-2xl bg-white border border-[#E2E8F0] shadow-[0_6px_24px_rgba(15,34,58,0.05)] p-5 sm:p-7 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="font-bn-display text-xl font-bold text-[#0F223A]">যোগাযোগ ও প্রোফাইল লিংক</h2>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => openEditor('contact')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EBF2F7] hover:bg-[#DCE7F0] text-[#0F223A] text-xs font-semibold cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5 text-[#0E7C86]" />
                  <span>সম্পাদনা</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {developerProfile.phone && (
                <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#0F223A] text-[#F5D692] flex items-center justify-center shrink-0">
                      <Phone className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[11px] font-medium text-[#64748B] block">ফোন নম্বর</span>
                      <a
                        href={`tel:${developerProfile.phone}`}
                        className="font-mono text-sm font-semibold text-[#0F223A] hover:text-[#0E7C86] truncate block"
                      >
                        {developerProfile.phone}
                      </a>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(developerProfile.phone!, 'phone')}
                    className="p-2 rounded-lg bg-white border border-[#E2E8F0] text-[#52697D] hover:text-[#0F223A] cursor-pointer shrink-0"
                    aria-label="ফোন নম্বর কপি করুন"
                  >
                    {copiedField === 'phone' ? (
                      <Check className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>
              )}

              {developerProfile.email && (
                <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#0E7C86] text-white flex items-center justify-center shrink-0">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[11px] font-medium text-[#64748B] block">ইমেইল ঠিকানা</span>
                      <a
                        href={`mailto:${developerProfile.email}`}
                        className="font-mono text-sm font-semibold text-[#0F223A] hover:text-[#0E7C86] truncate block"
                      >
                        {developerProfile.email}
                      </a>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(developerProfile.email!, 'email')}
                    className="p-2 rounded-lg bg-white border border-[#E2E8F0] text-[#52697D] hover:text-[#0F223A] cursor-pointer shrink-0"
                    aria-label="ইমেইল কপি করুন"
                  >
                    {copiedField === 'email' ? (
                      <Check className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>
              )}
            </div>

            {socialEntries.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
                {socialEntries.map((item) => (
                  <a
                    key={item.key}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] hover:border-[#0E7C86]/45 px-4 py-3.5 flex items-center justify-between transition"
                  >
                    <span className="text-sm font-semibold text-[#0F223A] group-hover:text-[#0E7C86]">
                      {item.label}
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-[#64748B] group-hover:text-[#0E7C86]" />
                  </a>
                ))}
              </div>
            )}
          </section>
        )}

        {profileTab === 'highlights' && (
          <section className="rounded-2xl bg-white border border-[#E2E8F0] shadow-[0_6px_24px_rgba(15,34,58,0.05)] p-5 sm:p-7">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-bn-display text-xl font-bold text-[#0F223A]">মূল বৈশিষ্ট্যসমূহ</h2>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => openEditor('highlights')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EBF2F7] hover:bg-[#DCE7F0] text-[#0F223A] text-xs font-semibold cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5 text-[#0E7C86]" />
                  <span>সম্পাদনা</span>
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {highlights.map((item) => (
                <div
                  key={item.num}
                  className="p-5 rounded-2xl bg-gradient-to-br from-[#FAFBFD] to-[#EEF5F7] border border-[#DCE6EC]"
                >
                  <span className="font-bn-display text-3xl font-bold text-[#C88A5B] leading-none block mb-3">
                    {item.num}
                  </span>
                  {item.title && (
                    <h3 className="font-bn-display text-lg font-bold text-[#0F223A] mb-2 leading-snug break-words">
                      {item.title}
                    </h3>
                  )}
                  {item.desc && (
                    <p className="font-anek text-sm text-[#4A6277] leading-[1.8] break-words">
                      {item.desc}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* CLEAN TABBED EDIT MODAL (Admin Only — Everything Editable!) */}
      <AnimatePresence>
        {editingProfile && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#09182D]/72 p-3 sm:p-5 overflow-y-auto"
            onClick={() => setEditingProfile(null)}
          >
            <motion.div
              initial={{ scale: 0.96, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, y: 16 }}
              className="bg-[#FAF9F6] rounded-2xl max-w-2xl w-full shadow-2xl border border-[#0F223A]/10 overflow-hidden my-6 max-h-[90vh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="px-6 py-5 border-b border-[#0F223A]/10 flex items-center justify-between bg-white">
                <div>
                  <h3 className="font-serif text-xl font-bold text-[#0F223A]">
                    প্রোফাইল সম্পাদনা
                  </h3>
                  <p className="text-xs text-[#60768A] mt-0.5">
                    নাম, ছবি, পরিচিতি, যোগাযোগ ও নিচের বৈশিষ্ট্য—সবকিছু পরিবর্তনযোগ্য
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingProfile(null)}
                  className="p-2 rounded-lg text-[#60768A] hover:text-[#0F223A] hover:bg-[#0F223A]/5 cursor-pointer"
                  aria-label="বন্ধ করুন"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Segmented Tabs */}
              <div className="px-6 pt-4 bg-white border-b border-[#0F223A]/10 flex gap-6 text-xs sm:text-sm font-semibold">
                {(
                  [
                    { id: 'basic', label: 'পরিচিতি ও ছবি' },
                    { id: 'contact', label: 'যোগাযোগ ও লিংক' },
                    { id: 'highlights', label: 'মূল বৈশিষ্ট্য (৩টি)' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setEditTab(tab.id)}
                    className={`pb-3 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                      editTab === tab.id
                        ? 'border-[#0E7C86] text-[#0F223A]'
                        : 'border-transparent text-[#60768A] hover:text-[#0F223A]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Modal Body */}
              <div className="p-6 overflow-y-auto flex-1 space-y-5 text-left">
                {editTab === 'basic' && (
                  <>
                    {/* Photo Upload or URL or Remove */}
                    <div className="flex flex-col sm:flex-row items-center gap-4 pb-5 border-b border-[#0F223A]/10">
                      <div className="w-20 h-24 rounded-xl overflow-hidden bg-[#0F223A] text-[#F3DFB8] flex items-center justify-center shrink-0">
                        {editingProfile.photoUrl ? (
                          <img
                            src={editingProfile.photoUrl}
                            alt="Preview"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="font-cormorant text-2xl font-semibold">
                            {getInitials(editingProfile.name)}
                          </span>
                        )}
                      </div>
                      <div className="flex-1 w-full space-y-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F223A] hover:bg-[#173558] text-white text-xs font-semibold transition-colors">
                            <ImageIcon className="w-3.5 h-3.5 text-[#E8C99B]" />
                            <span>{uploading ? 'প্রসেস হচ্ছে...' : 'ছবি আপলোড'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={handleImageUpload}
                              disabled={uploading}
                            />
                          </label>
                          {editingProfile.photoUrl && (
                            <button
                              type="button"
                              onClick={() => setEditingProfile({ ...editingProfile, photoUrl: '' })}
                              className="px-3 py-2 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs font-medium cursor-pointer"
                            >
                              ছবি সরান
                            </button>
                          )}
                        </div>
                        <input
                          type="text"
                          value={editingProfile.photoUrl?.startsWith('data:') ? '' : editingProfile.photoUrl || ''}
                          onChange={(e) => setEditingProfile({ ...editingProfile, photoUrl: e.target.value })}
                          placeholder="অথবা ছবির সরাসরি লিংক (https://...) পেস্ট করুন"
                          className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg bg-white outline-none focus:border-[#0E7C86]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#0F223A] mb-1.5">
                          পূর্ণ নাম * (যেমন: বাংলা (English))
                        </label>
                        <input
                          type="text"
                          value={editingProfile.name}
                          onChange={(e) => setEditingProfile({ ...editingProfile, name: e.target.value })}
                          className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg bg-white outline-none focus:border-[#0E7C86]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#0F223A] mb-1.5">
                          পদবি / পেশা
                        </label>
                        <input
                          type="text"
                          value={editingProfile.title}
                          onChange={(e) => setEditingProfile({ ...editingProfile, title: e.target.value })}
                          className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg bg-white outline-none focus:border-[#0E7C86]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#0F223A] mb-1.5">
                          অবস্থান / ঠিকানা
                        </label>
                        <input
                          type="text"
                          value={editingProfile.socialLinks?.location || ''}
                          onChange={(e) => updateSocial('location', e.target.value)}
                          placeholder="ঢাকা, বাংলাদেশ"
                          className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg bg-white outline-none focus:border-[#0E7C86]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#0F223A] mb-1.5">
                          শীর্ষ ট্যাগলাইন
                        </label>
                        <input
                          type="text"
                          value={editingProfile.socialLinks?.tagline || ''}
                          onChange={(e) => updateSocial('tagline', e.target.value)}
                          placeholder="ফ্যামিলি রুম · নির্মাতা"
                          className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg bg-white outline-none focus:border-[#0E7C86]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#0F223A] mb-1.5">
                        ছোট উক্তি / বার্তা (ছবির নিচে)
                      </label>
                      <input
                        type="text"
                        value={editingProfile.socialLinks?.quote || ''}
                        onChange={(e) => updateSocial('quote', e.target.value)}
                        placeholder="সংক্ষিপ্ত একটি সুন্দর কথা..."
                        className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg bg-white outline-none focus:border-[#0E7C86]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#0F223A] mb-1.5">
                        বিস্তারিত পরিচিতি (Bio)
                      </label>
                      <textarea
                        rows={4}
                        value={editingProfile.bio}
                        onChange={(e) => setEditingProfile({ ...editingProfile, bio: e.target.value })}
                        className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg bg-white outline-none focus:border-[#0E7C86] leading-relaxed"
                      />
                    </div>
                  </>
                )}

                {editTab === 'contact' && (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="flex items-center gap-1.5 text-xs font-semibold text-[#0F223A] mb-1.5">
                          <Phone className="w-3.5 h-3.5 text-[#0E7C86]" />
                          <span>ফোন নম্বর</span>
                        </label>
                        <input
                          type="text"
                          value={editingProfile.phone || ''}
                          onChange={(e) => setEditingProfile({ ...editingProfile, phone: e.target.value })}
                          placeholder="+880 1XXXXXXXXX"
                          className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#CBD5E1] rounded-lg bg-white outline-none focus:border-[#0E7C86]"
                        />
                      </div>
                      <div>
                        <label className="flex items-center gap-1.5 text-xs font-semibold text-[#0F223A] mb-1.5">
                          <Mail className="w-3.5 h-3.5 text-[#0E7C86]" />
                          <span>ইমেইল</span>
                        </label>
                        <input
                          type="email"
                          value={editingProfile.email || ''}
                          onChange={(e) => setEditingProfile({ ...editingProfile, email: e.target.value })}
                          placeholder="name@email.com"
                          className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#CBD5E1] rounded-lg bg-white outline-none focus:border-[#0E7C86]"
                        />
                      </div>
                    </div>

                    <div className="pt-4 border-t border-[#0F223A]/10">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F223A] mb-3">
                        <Link2 className="w-3.5 h-3.5 text-[#0E7C86]" />
                        <span>সোশ্যাল মিডিয়া ও ওয়েব লিংক</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        {(
                          [
                            ['facebook', 'Facebook', 'https://facebook.com/...'],
                            ['whatsapp', 'WhatsApp', '+8801700000000'],
                            ['instagram', 'Instagram', 'https://instagram.com/...'],
                            ['github', 'GitHub', 'https://github.com/...'],
                            ['linkedin', 'LinkedIn', 'https://linkedin.com/in/...'],
                            ['youtube', 'YouTube', 'https://youtube.com/...'],
                          ] as const
                        ).map(([key, label, placeholder]) => (
                          <div key={key}>
                            <label className="block text-[11px] font-medium text-[#52697D] mb-1">
                              {label}
                            </label>
                            <input
                              type="text"
                              value={editingProfile.socialLinks?.[key] || ''}
                              onChange={(e) => updateSocial(key, e.target.value)}
                              placeholder={placeholder}
                              className="w-full px-3 py-2 text-xs font-mono border border-[#CBD5E1] rounded-lg bg-white outline-none focus:border-[#0E7C86]"
                            />
                          </div>
                        ))}
                        <div className="sm:col-span-2">
                          <label className="flex items-center gap-1 text-[11px] font-medium text-[#52697D] mb-1">
                            <Globe className="w-3 h-3" />
                            <span>Website / Portfolio</span>
                          </label>
                          <input
                            type="text"
                            value={editingProfile.socialLinks?.website || ''}
                            onChange={(e) => updateSocial('website', e.target.value)}
                            placeholder="https://..."
                            className="w-full px-3 py-2 text-xs font-mono border border-[#CBD5E1] rounded-lg bg-white outline-none focus:border-[#0E7C86]"
                          />
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {editTab === 'highlights' && (
                  <div className="space-y-5">
                    <p className="text-xs text-[#52697D]">
                      নিচের তিনটি শিরোনাম ও বিবরণ প্রোফাইলের নিচের সারিতে পরিচ্ছন্নভাবে দেখানো হবে। ফাঁকা রাখলে সেটি লুকানো থাকবে।
                    </p>
                    {(
                      [
                        ['০১', 'highlight1Title', 'highlight1Desc'],
                        ['০২', 'highlight2Title', 'highlight2Desc'],
                        ['০৩', 'highlight3Title', 'highlight3Desc'],
                      ] as const
                    ).map(([num, titleKey, descKey]) => (
                      <div key={num} className="pb-4 border-b border-[#0F223A]/10 last:border-b-0 space-y-2">
                        <span className="text-xs font-mono font-semibold text-[#C88A5B]">{num}</span>
                        <input
                          type="text"
                          value={editingProfile.socialLinks?.[titleKey] || ''}
                          onChange={(e) => updateSocial(titleKey, e.target.value)}
                          placeholder="শিরোনাম"
                          className="w-full px-3.5 py-2 text-sm font-semibold border border-[#CBD5E1] rounded-lg bg-white outline-none focus:border-[#0E7C86]"
                        />
                        <textarea
                          rows={2}
                          value={editingProfile.socialLinks?.[descKey] || ''}
                          onChange={(e) => updateSocial(descKey, e.target.value)}
                          placeholder="সংক্ষিপ্ত বিবরণ..."
                          className="w-full px-3.5 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white outline-none focus:border-[#0E7C86]"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-4 border-t border-[#0F223A]/10 bg-white flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setDeleteConfirm(true)}
                  className="text-xs font-semibold text-red-600 hover:text-red-700 cursor-pointer"
                >
                  ডিফল্টে রিসেট করুন
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingProfile(null)}
                    className="px-4 py-2 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#475569] hover:bg-slate-50 cursor-pointer"
                  >
                    বাতিল
                  </button>
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#0F223A] hover:bg-[#173558] text-white text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {saving ? (
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <Save className="w-3.5 h-3.5 text-[#E8C99B]" />
                    )}
                    <span>{saving ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reset Confirmation Modal */}
      <AnimatePresence>
        {deleteConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-[#09182D]/72 p-4"
            onClick={() => setDeleteConfirm(false)}
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="bg-white rounded-2xl p-6 sm:p-7 max-w-sm w-full text-center shadow-2xl border border-[#0F223A]/10"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-3">
                <RotateCcw className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-lg font-bold text-[#0F223A] mb-1.5">
                প্রোফাইল রিসেট করবেন?
              </h3>
              <p className="text-xs sm:text-sm text-[#52697D] mb-6 leading-relaxed">
                বর্তমান কাস্টম তথ্য মুছে ডিফল্ট প্রোফাইল তথ্য ফিরিয়ে আনা হবে।
              </p>
              <div className="flex justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setDeleteConfirm(false)}
                  className="px-4 py-2 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#475569] hover:bg-slate-50 cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
                >
                  রিসেট করুন
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
