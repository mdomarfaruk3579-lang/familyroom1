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
  Link2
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

      {/* Quiet Editorial Top Bar */}
      <div className="flex items-center justify-between gap-4 mb-6 sm:mb-8">
        <div className="flex items-center gap-2 text-xs text-[#39506B] font-medium tracking-wide">
          <span>আমাদের সম্পর্কে</span>
          {links.tagline && (
            <>
              <span aria-hidden="true" className="text-[#C88A5B]">·</span>
              <span className="truncate">{links.tagline}</span>
            </>
          )}
        </div>

        {isAdmin && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openEditor('basic')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F223A] hover:bg-[#173558] text-[#FAF5EC] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Pencil className="w-3.5 h-3.5 text-[#E8C99B]" />
              <span>প্রোফাইল এডিট</span>
            </button>
            <button
              type="button"
              onClick={() => setDeleteConfirm(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#0F223A]/15 bg-white/60 hover:bg-red-50 hover:border-red-200 text-[#7F1D1D] text-xs font-medium transition-colors cursor-pointer"
              title="ডিফল্ট তথ্যে রিসেট করুন"
              aria-label="প্রোফাইল রিসেট"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Minimal, Airy Editorial Profile Sheet */}
      <article className="relative rounded-[28px] bg-white/95 border border-white/95 shadow-[0_24px_70px_rgba(15,34,58,0.08)] overflow-hidden">
        {/* Subtle Champagne-Teal Top Hairline */}
        <div
          aria-hidden="true"
          className="h-[3px] w-full bg-gradient-to-r from-[#0F223A] via-[#0E7C86] to-[#C88A5B]"
        />

        {/* Soft Ambient Wash */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 -right-32 w-96 h-96 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(14,124,134,0.10) 0%, transparent 70%)' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -left-24 w-80 h-80 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(200,138,91,0.12) 0%, transparent 70%)' }}
        />

        <div className="relative z-10 p-6 sm:p-10 md:p-14">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 items-start">
            {/* LEFT: Minimal Sculpted Portrait Column */}
            <div className="md:col-span-4 flex flex-col items-center md:items-start">
              <div className="relative w-full max-w-[260px] aspect-[4/5] rounded-2xl overflow-hidden bg-gradient-to-br from-[#0F223A] via-[#15364C] to-[#0E5D68] shadow-[0_20px_48px_rgba(15,34,58,0.16)] group">
                {developerProfile.photoUrl ? (
                  <img
                    src={developerProfile.photoUrl}
                    alt={developerProfile.name}
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-[#F3DFB8] select-none">
                    <span className="font-cormorant text-6xl font-semibold tracking-wider leading-none">
                      {getInitials(developerProfile.name)}
                    </span>
                    <span className="w-8 h-px bg-[#E8C99B]/55 my-3" />
                    <span className="text-[11px] tracking-[0.22em] uppercase text-[#CBE7EA]/90 font-medium">
                      Family Room
                    </span>
                  </div>
                )}

                {/* Delicate Inner Frame Hairline */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-3 rounded-xl border border-white/25"
                />
              </div>

              {/* Quiet Meta Lines Under Portrait */}
              <div className="mt-5 w-full max-w-[260px] space-y-1.5 text-center md:text-left">
                {links.location && (
                  <div className="inline-flex md:flex items-center justify-center md:justify-start gap-1.5 text-xs text-[#39506B]">
                    <MapPin className="w-3.5 h-3.5 text-[#0E7C86] shrink-0" />
                    <span>{links.location}</span>
                  </div>
                )}
                {links.quote && (
                  <p className="text-xs italic text-[#4A647A] leading-relaxed pt-1">
                    “{links.quote}”
                  </p>
                )}
              </div>
            </div>

            {/* RIGHT: Refined Editorial Typography Column */}
            <div className="md:col-span-8 flex flex-col justify-between">
              <div>
                {developerProfile.title && (
                  <p className="text-xs sm:text-[13px] font-semibold text-[#0E7C86] tracking-wide mb-2.5">
                    {developerProfile.title}
                  </p>
                )}

                <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#0F223A] tracking-tight leading-[1.15]">
                  {primaryName}
                </h1>
                {secondaryName && (
                  <p className="font-cormorant italic text-xl sm:text-2xl text-[#52697D] mt-1">
                    {secondaryName}
                  </p>
                )}

                <div className="w-14 h-[2px] bg-[#C88A5B] my-6" />

                <p className="text-[#263C52] text-[15px] sm:text-base leading-[1.85] whitespace-pre-line max-w-[60ch]">
                  {developerProfile.bio}
                </p>
              </div>

              {/* Minimal Hairline Contact Rows */}
              {(developerProfile.phone || developerProfile.email) && (
                <div className="mt-9 pt-6 border-t border-[#0F223A]/10 grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {developerProfile.phone && (
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <span className="text-[11px] text-[#60768A] block mb-1">ফোন</span>
                        <a
                          href={`tel:${developerProfile.phone}`}
                          className="text-sm sm:text-[15px] font-mono font-semibold text-[#0F223A] hover:text-[#0E7C86] transition-colors truncate block"
                        >
                          {developerProfile.phone}
                        </a>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(developerProfile.phone!, 'phone')}
                        className="mt-4 p-2 rounded-lg text-[#52697D] hover:text-[#0F223A] hover:bg-[#0F223A]/5 transition-colors cursor-pointer shrink-0"
                        aria-label="ফোন নম্বর কপি করুন"
                        title="কপি করুন"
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
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <span className="text-[11px] text-[#60768A] block mb-1">ইমেইল</span>
                        <a
                          href={`mailto:${developerProfile.email}`}
                          className="text-sm sm:text-[15px] font-mono font-semibold text-[#0F223A] hover:text-[#0E7C86] transition-colors truncate block"
                        >
                          {developerProfile.email}
                        </a>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(developerProfile.email!, 'email')}
                        className="mt-4 p-2 rounded-lg text-[#52697D] hover:text-[#0F223A] hover:bg-[#0F223A]/5 transition-colors cursor-pointer shrink-0"
                        aria-label="ইমেইল কপি করুন"
                        title="কপি করুন"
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
              )}

              {/* Minimal Social Text Links with Hover Arrow */}
              {socialEntries.length > 0 && (
                <div className="mt-7 pt-6 border-t border-[#0F223A]/10 flex flex-wrap items-center gap-x-6 gap-y-3">
                  {socialEntries.map((item) => (
                    <a
                      key={item.key}
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group inline-flex items-center gap-1 text-sm font-medium text-[#1E354B] hover:text-[#0E7C86] transition-colors border-b border-transparent hover:border-[#0E7C86]/60 pb-0.5"
                    >
                      <span>{item.label}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#7A8FA1] group-hover:text-[#0E7C86] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Bottom Editable 3-Column Editorial Highlights (Zero Nested Boxes) */}
          {highlights.length > 0 && (
            <div className="mt-12 pt-8 border-t border-[#0F223A]/10 grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-10">
              {highlights.map((item) => (
                <div key={item.num} className="flex flex-col">
                  <span className="font-mono text-xs text-[#C88A5B] font-semibold mb-1.5">
                    {item.num}
                  </span>
                  {item.title && (
                    <h2 className="font-serif text-lg font-bold text-[#0F223A] mb-1.5 leading-snug">
                      {item.title}
                    </h2>
                  )}
                  {item.desc && (
                    <p className="text-sm text-[#4A6277] leading-relaxed">
                      {item.desc}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Subtle Quick Edit Footer Row for Admins */}
          {isAdmin && (
            <div className="mt-10 pt-5 border-t border-[#0F223A]/8 flex flex-wrap items-center justify-end gap-4 text-xs text-[#52697D]">
              <button
                type="button"
                onClick={() => openEditor('basic')}
                className="hover:text-[#0F223A] transition-colors cursor-pointer"
              >
                পরিচিতি ও ছবি সম্পাদনা
              </button>
              <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
              <button
                type="button"
                onClick={() => openEditor('contact')}
                className="hover:text-[#0F223A] transition-colors cursor-pointer"
              >
                যোগাযোগ ও লিংক
              </button>
              <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
              <button
                type="button"
                onClick={() => openEditor('highlights')}
                className="hover:text-[#0F223A] transition-colors cursor-pointer"
              >
                মূল বৈশিষ্ট্যসমূহ
              </button>
            </div>
          )}
        </div>
      </article>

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
